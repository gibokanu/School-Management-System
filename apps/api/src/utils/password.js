import bcrypt from 'bcryptjs';

import { env } from '../config/env.js';
import { AppError } from './app-error.js';

const SALT_ROUNDS = 12;

export function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function assertStrongPassword(password) {
  if (
    typeof password !== 'string' ||
    password.length < env.PASSWORD_MIN_LENGTH ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/[0-9]/.test(password)
  ) {
    throw new AppError(
      'WEAK_PASSWORD',
      `Password must be at least ${env.PASSWORD_MIN_LENGTH} characters and include upper-case, lower-case and numeric characters.`,
      400,
    );
  }
}
