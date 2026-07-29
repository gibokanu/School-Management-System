import { createContext, useContext } from 'react';

export const AuthContext = createContext({
  isAuthenticated: false,
  user: null,
});

export function useAuth() {
  return useContext(AuthContext);
}
