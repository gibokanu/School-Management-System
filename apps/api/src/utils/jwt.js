import jwt from 'jsonwebtoken';

import { env } from '../config/env.js';

export function signAccessToken(payload, options = {}) {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn: '15m', ...options });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET);
}
