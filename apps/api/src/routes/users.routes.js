import crypto from 'node:crypto';

import { CAPABILITIES, ROLES, ROLE_VALUES, getCapabilitiesForRole } from '@ssms/shared';
import express from 'express';
import { z } from 'zod';

import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { User } from '../models/User.js';
import { AUDIT_ACTIONS, recordAuditEvent } from '../services/audit.service.js';
import { normalizeEmail, objectIdOf, serializeUser } from '../services/user.service.js';
import { AppError } from '../utils/app-error.js';
import { assertStrongPassword, hashPassword } from '../utils/password.js';
import { getRequestContext } from '../utils/request-context.js';
import { successResponse } from '../utils/responses.js';

const router = express.Router();

const createUserSchema = z.object({
  fullName: z.string().min(2).max(160),
  email: z.string().email(),
  phone: z.string().optional(),
  role: z.enum(ROLE_VALUES),
  password: z.string().optional(),
});

const updateUserSchema = z.object({
  fullName: z.string().min(2).max(160).optional(),
  phone: z.string().optional(),
  role: z.enum(ROLE_VALUES).optional(),
  status: z.enum(['active', 'disabled']).optional(),
});

function assertSameSchool(req, user) {
  if (req.user.role === ROLES.SUPER_ADMIN) return;
  if (objectIdOf(user.schoolId)?.toString() !== req.user.schoolId) {
    throw new AppError(
      'FORBIDDEN',
      'You do not have permission to manage this school context.',
      403,
    );
  }
}

function assertCanAssignRole(actor, role) {
  if (role === ROLES.SUPER_ADMIN && actor.role !== ROLES.SUPER_ADMIN) {
    throw new AppError(
      'FORBIDDEN',
      'Only a super administrator can assign the super administrator role.',
      403,
    );
  }
}

async function findScopedUser(req, id) {
  const user = await User.findById(id).populate('schoolId');
  if (!user) throw new AppError('NOT_FOUND', 'User was not found.', 404);
  assertSameSchool(req, user);
  return user;
}

function createTemporaryPassword() {
  return `Temp${crypto.randomBytes(8).toString('base64url')}9`;
}

router.use(authenticate);

router.get('/', authorize(CAPABILITIES.USER_READ), async (req, res, next) => {
  try {
    const filter = req.user.role === ROLES.SUPER_ADMIN ? {} : { schoolId: req.user.schoolId };
    const users = await User.find(filter).sort({ fullName: 1 }).populate('schoolId');
    return res.json(
      successResponse({ users: users.map((user) => serializeUser(user, user.schoolId)) }),
    );
  } catch (error) {
    return next(error);
  }
});

router.get('/:id', authorize(CAPABILITIES.USER_READ), async (req, res, next) => {
  try {
    const user = await findScopedUser(req, req.params.id);
    return res.json(successResponse({ user: serializeUser(user, user.schoolId) }));
  } catch (error) {
    return next(error);
  }
});

router.post('/', authorize(CAPABILITIES.USER_CREATE), async (req, res, next) => {
  const context = getRequestContext(req);
  try {
    const data = createUserSchema.parse(req.body);
    assertCanAssignRole(req.user, data.role);
    const password = data.password ?? createTemporaryPassword();
    assertStrongPassword(password);
    const schoolId = req.user.role === ROLES.SUPER_ADMIN ? req.user.schoolId : req.user.schoolId;
    const user = await User.create({
      schoolId,
      fullName: data.fullName,
      email: normalizeEmail(data.email),
      phone: data.phone,
      role: data.role,
      capabilities: getCapabilitiesForRole(data.role),
      passwordHash: await hashPassword(password),
      mustChangePassword: true,
    });
    await recordAuditEvent({
      schoolId,
      actorId: req.user.sub,
      action: AUDIT_ACTIONS.USER_CREATED,
      entityType: 'User',
      entityId: user._id,
      after: { fullName: user.fullName, email: user.email, role: user.role },
      ...context,
    });
    return res.status(201).json(
      successResponse({
        user: serializeUser(user),
        ...(data.password ? {} : { temporaryPassword: password }),
      }),
    );
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id', authorize(CAPABILITIES.USER_UPDATE), async (req, res, next) => {
  const context = getRequestContext(req);
  try {
    const data = updateUserSchema.parse(req.body);
    const user = await findScopedUser(req, req.params.id);
    if (data.role && data.role !== user.role) {
      assertCanAssignRole(req.user, data.role);
      if (!req.user.capabilities?.includes(CAPABILITIES.ROLE_ASSIGN)) {
        throw new AppError('FORBIDDEN', 'You do not have permission to assign roles.', 403);
      }
    }
    const before = {
      fullName: user.fullName,
      phone: user.phone,
      role: user.role,
      status: user.status,
    };
    Object.assign(user, data);
    if (data.role) user.capabilities = getCapabilitiesForRole(data.role);
    await user.save();
    await recordAuditEvent({
      schoolId: objectIdOf(user.schoolId),
      actorId: req.user.sub,
      action:
        data.role && data.role !== before.role
          ? AUDIT_ACTIONS.ROLE_CHANGED
          : AUDIT_ACTIONS.USER_UPDATED,
      entityType: 'User',
      entityId: user._id,
      before,
      after: { fullName: user.fullName, phone: user.phone, role: user.role, status: user.status },
      ...context,
    });
    return res.json(successResponse({ user: serializeUser(user, user.schoolId) }));
  } catch (error) {
    return next(error);
  }
});

router.post('/:id/disable', authorize(CAPABILITIES.USER_DISABLE), async (req, res, next) => {
  const context = getRequestContext(req);
  try {
    const user = await findScopedUser(req, req.params.id);
    if (user._id.toString() === req.user.sub) {
      throw new AppError('FORBIDDEN', 'You cannot disable your own active account.', 403);
    }
    user.status = 'disabled';
    await user.save();
    await recordAuditEvent({
      schoolId: objectIdOf(user.schoolId),
      actorId: req.user.sub,
      action: AUDIT_ACTIONS.USER_DISABLED,
      entityType: 'User',
      entityId: user._id,
      ...context,
    });
    return res.json(successResponse({ user: serializeUser(user, user.schoolId) }));
  } catch (error) {
    return next(error);
  }
});

router.post('/:id/enable', authorize(CAPABILITIES.USER_DISABLE), async (req, res, next) => {
  const context = getRequestContext(req);
  try {
    const user = await findScopedUser(req, req.params.id);
    user.status = 'active';
    await user.save();
    await recordAuditEvent({
      schoolId: objectIdOf(user.schoolId),
      actorId: req.user.sub,
      action: AUDIT_ACTIONS.USER_ENABLED,
      entityType: 'User',
      entityId: user._id,
      ...context,
    });
    return res.json(successResponse({ user: serializeUser(user, user.schoolId) }));
  } catch (error) {
    return next(error);
  }
});

router.post('/:id/reset-password', authorize(CAPABILITIES.USER_UPDATE), async (req, res, next) => {
  const context = getRequestContext(req);
  try {
    const user = await findScopedUser(req, req.params.id);
    const temporaryPassword = createTemporaryPassword();
    user.passwordHash = await hashPassword(temporaryPassword);
    user.mustChangePassword = true;
    await user.save();
    await recordAuditEvent({
      schoolId: objectIdOf(user.schoolId),
      actorId: req.user.sub,
      action: AUDIT_ACTIONS.PASSWORD_RESET_BY_ADMIN,
      entityType: 'User',
      entityId: user._id,
      summary: { reset: true },
      ...context,
    });
    return res.json(
      successResponse({ user: serializeUser(user, user.schoolId), temporaryPassword }),
    );
  } catch (error) {
    return next(error);
  }
});

export const usersRouter = router;
