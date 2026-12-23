import crypto from 'node:crypto';

import { env } from '../config/env.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { durationToMs } from '../utils/time.js';
import { objectIdOf } from './user.service.js';

export function hashRefreshToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createRefreshTokenValue(tokenId = crypto.randomUUID()) {
  return `${tokenId}.${crypto.randomBytes(48).toString('base64url')}`;
}

export function getTokenId(refreshToken) {
  return refreshToken?.split('.')?.[0];
}

export async function issueRefreshToken({
  user,
  context,
  familyId = crypto.randomUUID(),
  replacedToken,
}) {
  const tokenId = crypto.randomUUID();
  const refreshToken = createRefreshTokenValue(tokenId);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + durationToMs(env.JWT_REFRESH_TTL));

  // Expired sessions are useless; clear them as new ones are issued.
  await RefreshToken.deleteMany({ expiresAt: { $lt: now } });
  await RefreshToken.create({
    schoolId: objectIdOf(user.schoolId),
    userId: user._id,
    tokenId,
    familyId,
    tokenHash: hashRefreshToken(refreshToken),
    issuedAt: now,
    expiresAt,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
  });

  if (replacedToken) {
    replacedToken.revokedAt = now;
    replacedToken.replacedByTokenId = tokenId;
    await replacedToken.save();
  }

  return { refreshToken, tokenId, familyId, expiresAt };
}

export async function findRefreshToken(refreshToken) {
  const tokenId = getTokenId(refreshToken);
  if (!tokenId) return null;
  const tokenRecord = await RefreshToken.findOne({ tokenId }).select('+tokenHash');
  if (!tokenRecord) return null;
  return hashRefreshToken(refreshToken) === tokenRecord.tokenHash ? tokenRecord : null;
}

export async function revokeTokenFamily({ userId, familyId }) {
  await RefreshToken.updateMany(
    { userId, familyId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}

export async function revokeAllUserTokens(userId) {
  await RefreshToken.updateMany({ userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
}
