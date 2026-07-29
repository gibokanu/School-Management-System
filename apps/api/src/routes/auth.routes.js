import crypto from 'node:crypto';

import { z } from 'zod';
import express from 'express';
import rateLimit from 'express-rate-limit';

import { env } from '../config/env.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireTrustedOrigin } from '../middleware/csrf-protection.js';
import { User } from '../models/User.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { AUDIT_ACTIONS, recordAuditEvent } from '../services/audit.service.js';
import {
  findRefreshToken,
  issueRefreshToken,
  revokeAllUserTokens,
  revokeTokenFamily,
} from '../services/token.service.js';
import { normalizeEmail, objectIdOf, serializeUser } from '../services/user.service.js';
import { AppError } from '../utils/app-error.js';
import { clearRefreshCookie, csrfCookieOptions, setRefreshCookie } from '../utils/cookies.js';
import { signAccessToken } from '../utils/jwt.js';
import { assertStrongPassword, comparePassword, hashPassword } from '../utils/password.js';
import { getRequestContext } from '../utils/request-context.js';
import { successResponse } from '../utils/responses.js';

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  skip: () => env.NODE_ENV === 'test',
  standardHeaders: true,
  legacyHeaders: false,
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(1),
});

function validate(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) throw result.error;
  return result.data;
}

function createAccessToken(user) {
  return signAccessToken({
    sub: user._id.toString(),
    schoolId: objectIdOf(user.schoolId)?.toString(),
    role: user.role,
    capabilities: user.capabilities,
  });
}

function setCsrfCookie(res) {
  const csrfToken = crypto.randomBytes(24).toString('base64url');
  res.cookie('ssms_csrf', csrfToken, csrfCookieOptions());
  return csrfToken;
}

async function loadActiveUser(userId) {
  const user = await User.findById(userId).select('+passwordHash').populate('schoolId');
  if (!user || user.status !== 'active') return null;
  return user;
}

router.post('/login', loginLimiter, async (req, res, next) => {
  const context = getRequestContext(req);
  try {
    const credentials = validate(loginSchema, req.body);
    const user = await User.findOne({ normalizedEmail: normalizeEmail(credentials.email) })
      .select('+passwordHash')
      .populate('schoolId');

    const valid =
      user &&
      user.status === 'active' &&
      (await comparePassword(credentials.password, user.passwordHash));
    if (!valid) {
      await recordAuditEvent({
        schoolId: objectIdOf(user?.schoolId),
        actorId: user?._id,
        action: AUDIT_ACTIONS.LOGIN_FAILED,
        entityType: 'User',
        entityId: user?._id,
        reason: 'Invalid credentials or disabled user.',
        ...context,
      });
      throw new AppError('INVALID_CREDENTIALS', 'Invalid email or password.', 401);
    }

    user.lastLoginAt = new Date();
    await user.save();
    const tokenData = await issueRefreshToken({ user, context });
    const accessToken = createAccessToken(user);
    const csrfToken = setCsrfCookie(res);
    setRefreshCookie(res, tokenData.refreshToken);

    await recordAuditEvent({
      schoolId: objectIdOf(user.schoolId),
      actorId: user._id,
      action: AUDIT_ACTIONS.LOGIN_SUCCESS,
      entityType: 'User',
      entityId: user._id,
      ...context,
    });

    return res.json(
      successResponse({ accessToken, csrfToken, user: serializeUser(user, user.schoolId) }),
    );
  } catch (error) {
    return next(error);
  }
});

router.post('/refresh', requireTrustedOrigin, async (req, res, next) => {
  const context = getRequestContext(req);
  try {
    const refreshToken = req.cookies?.[env.COOKIE_NAME] ?? req.body?.refreshToken;
    const tokenRecord = await findRefreshToken(refreshToken);
    if (!tokenRecord) {
      await recordAuditEvent({
        action: AUDIT_ACTIONS.TOKEN_REFRESH_FAILED,
        entityType: 'RefreshToken',
        reason: 'Missing or invalid refresh token.',
        ...context,
      });
      throw new AppError('INVALID_REFRESH_TOKEN', 'Session has expired.', 401);
    }

    const user = await loadActiveUser(tokenRecord.userId);
    if (!user || tokenRecord.expiresAt <= new Date()) {
      await recordAuditEvent({
        schoolId: tokenRecord.schoolId,
        actorId: tokenRecord.userId,
        action: AUDIT_ACTIONS.TOKEN_REFRESH_FAILED,
        entityType: 'RefreshToken',
        entityId: tokenRecord._id,
        reason: 'Expired token or inactive user.',
        ...context,
      });
      throw new AppError('INVALID_REFRESH_TOKEN', 'Session has expired.', 401);
    }

    if (tokenRecord.revokedAt || tokenRecord.replacedByTokenId) {
      await revokeTokenFamily({ userId: tokenRecord.userId, familyId: tokenRecord.familyId });
      await recordAuditEvent({
        schoolId: tokenRecord.schoolId,
        actorId: tokenRecord.userId,
        action: AUDIT_ACTIONS.TOKEN_REUSE_DETECTED,
        entityType: 'RefreshToken',
        entityId: tokenRecord._id,
        reason: 'Revoked or replaced token reused.',
        ...context,
      });
      throw new AppError('INVALID_REFRESH_TOKEN', 'Session has expired.', 401);
    }

    const rotated = await issueRefreshToken({
      user,
      context,
      familyId: tokenRecord.familyId,
      replacedToken: tokenRecord,
    });
    const accessToken = createAccessToken(user);
    const csrfToken = setCsrfCookie(res);
    setRefreshCookie(res, rotated.refreshToken);
    await recordAuditEvent({
      schoolId: objectIdOf(user.schoolId),
      actorId: user._id,
      action: AUDIT_ACTIONS.TOKEN_REFRESHED,
      entityType: 'RefreshToken',
      entityId: tokenRecord._id,
      ...context,
    });
    return res.json(
      successResponse({ accessToken, csrfToken, user: serializeUser(user, user.schoolId) }),
    );
  } catch (error) {
    clearRefreshCookie(res);
    return next(error);
  }
});

router.post('/logout', requireTrustedOrigin, async (req, res, next) => {
  const context = getRequestContext(req);
  try {
    const tokenRecord = await findRefreshToken(
      req.cookies?.[env.COOKIE_NAME] ?? req.body?.refreshToken,
    );
    if (tokenRecord && !tokenRecord.revokedAt) {
      tokenRecord.revokedAt = new Date();
      await tokenRecord.save();
      await recordAuditEvent({
        schoolId: tokenRecord.schoolId,
        actorId: tokenRecord.userId,
        action: AUDIT_ACTIONS.LOGOUT,
        entityType: 'RefreshToken',
        entityId: tokenRecord._id,
        ...context,
      });
    }
    clearRefreshCookie(res);
    return res.json(successResponse({ loggedOut: true }));
  } catch (error) {
    return next(error);
  }
});

router.post('/logout-all', requireTrustedOrigin, authenticate, async (req, res, next) => {
  const context = getRequestContext(req);
  try {
    await revokeAllUserTokens(req.user.sub);
    await recordAuditEvent({
      schoolId: req.user.schoolId,
      actorId: req.user.sub,
      action: AUDIT_ACTIONS.LOGOUT_ALL,
      entityType: 'User',
      entityId: req.user.sub,
      ...context,
    });
    clearRefreshCookie(res);
    return res.json(successResponse({ loggedOutAll: true }));
  } catch (error) {
    return next(error);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.sub).populate('schoolId');
    if (!user || user.status !== 'active')
      throw new AppError('AUTHENTICATION_REQUIRED', 'Authentication token is invalid.', 401);
    return res.json(successResponse({ user: serializeUser(user, user.schoolId) }));
  } catch (error) {
    return next(error);
  }
});

router.patch('/change-password', requireTrustedOrigin, authenticate, async (req, res, next) => {
  const context = getRequestContext(req);
  try {
    const data = validate(changePasswordSchema, req.body);
    assertStrongPassword(data.newPassword);
    const user = await User.findById(req.user.sub).select('+passwordHash');
    if (!user || user.status !== 'active')
      throw new AppError('AUTHENTICATION_REQUIRED', 'Authentication token is invalid.', 401);
    if (!(await comparePassword(data.currentPassword, user.passwordHash))) {
      throw new AppError('INVALID_CREDENTIALS', 'Current password is invalid.', 400);
    }
    if (await comparePassword(data.newPassword, user.passwordHash)) {
      throw new AppError(
        'PASSWORD_REUSE',
        'New password must be different from the current password.',
        400,
      );
    }
    user.passwordHash = await hashPassword(data.newPassword);
    user.mustChangePassword = false;
    await user.save();
    await RefreshToken.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    await recordAuditEvent({
      schoolId: objectIdOf(user.schoolId),
      actorId: user._id,
      action: AUDIT_ACTIONS.PASSWORD_CHANGED,
      entityType: 'User',
      entityId: user._id,
      ...context,
    });
    clearRefreshCookie(res);
    return res.json(successResponse({ passwordChanged: true }));
  } catch (error) {
    return next(error);
  }
});

export const authRouter = router;
