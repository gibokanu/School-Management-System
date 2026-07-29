import { env } from '../config/env.js';

export function refreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/api/v1/auth',
  };
}

export function csrfCookieOptions() {
  return {
    httpOnly: false,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
  };
}

export function setRefreshCookie(res, refreshToken) {
  res.cookie(env.COOKIE_NAME, refreshToken, refreshCookieOptions());
}

export function clearRefreshCookie(res) {
  res.clearCookie(env.COOKIE_NAME, refreshCookieOptions());
}
