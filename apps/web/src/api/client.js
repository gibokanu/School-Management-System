import { env } from '../config/env.js';

let accessToken = null;
let refreshPromise = null;
let onSessionExpired = () => undefined;

export function setAccessToken(token) {
  accessToken = token;
}

export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

export async function apiRequest(path, options = {}) {
  const { body, skipAuthRetry = false, ...fetchOptions } = options;
  const response = await fetch(`${env.VITE_API_URL}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...options.headers,
    },
    ...fetchOptions,
    ...(body ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
  });

  const payload = await response.json().catch(() => null);

  if (response.status === 401 && !skipAuthRetry && path !== '/auth/login') {
    if (!refreshPromise) {
      refreshPromise = apiRequest('/auth/refresh', { method: 'POST', skipAuthRetry: true })
        .then((refreshPayload) => {
          setAccessToken(refreshPayload.data.accessToken);
          return refreshPayload;
        })
        .catch((error) => {
          setAccessToken(null);
          onSessionExpired();
          throw error;
        })
        .finally(() => {
          refreshPromise = null;
        });
    }
    await refreshPromise;
    return apiRequest(path, { ...options, skipAuthRetry: true });
  }

  if (!response.ok) {
    const error = new Error(payload?.error?.message ?? 'Request failed.');
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}
