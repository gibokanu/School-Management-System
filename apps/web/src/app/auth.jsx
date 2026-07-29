import { useCallback, useEffect, useMemo, useState } from 'react';

import { apiRequest, setAccessToken, setSessionExpiredHandler } from '../api/client.js';
import { AuthContext } from './auth-context.jsx';

export function AuthProvider({ children }) {
  const [session, setSession] = useState({
    status: 'loading',
    user: null,
    accessToken: null,
    error: null,
  });

  const establishSession = useCallback((payload) => {
    setAccessToken(payload.accessToken);
    setSession({
      status: 'authenticated',
      user: payload.user,
      accessToken: payload.accessToken,
      error: null,
    });
  }, []);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setSession({ status: 'anonymous', user: null, accessToken: null, error: null });
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(clearSession);
    let active = true;
    apiRequest('/auth/refresh', { method: 'POST', skipAuthRetry: true })
      .then((payload) => {
        if (active) establishSession(payload.data);
      })
      .catch(() => {
        if (active) clearSession();
      });
    return () => {
      active = false;
    };
  }, [clearSession, establishSession]);

  const login = useCallback(
    async (credentials) => {
      const payload = await apiRequest('/auth/login', {
        method: 'POST',
        body: credentials,
        skipAuthRetry: true,
      });
      establishSession(payload.data);
      return payload.data;
    },
    [establishSession],
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST', skipAuthRetry: true });
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const logoutAll = useCallback(async () => {
    try {
      await apiRequest('/auth/logout-all', { method: 'POST' });
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const changePassword = useCallback(
    async (values) => {
      await apiRequest('/auth/change-password', { method: 'PATCH', body: values });
      clearSession();
    },
    [clearSession],
  );

  const value = useMemo(
    () => ({
      ...session,
      isAuthenticated: session.status === 'authenticated',
      login,
      logout,
      logoutAll,
      changePassword,
      clearSession,
    }),
    [changePassword, clearSession, login, logout, logoutAll, session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
