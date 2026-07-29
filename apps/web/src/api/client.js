import { env } from '../config/env.js';

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${env.VITE_API_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload?.error?.message ?? 'Request failed.');
  }

  return payload;
}
