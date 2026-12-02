import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setCsrfToken, setAuthToken } from '../services/api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const r = await api.get('/admin/auth/me');
      setCsrfToken(r.csrfToken);
      setAdmin(r.admin);
    } catch (e) {
      setCsrfToken(null);
      if (e.status === 401) setAuthToken(null);
      setAdmin(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = async (email, password) => {
    const r = await api.post('/admin/auth/login', { email, password });
    setCsrfToken(r.csrfToken);
    setAuthToken(r.token);
    setAdmin(r.admin);
  };
  const logout = async () => {
    try {
      await api.post('/admin/auth/logout');
    } finally {
      setCsrfToken(null);
      setAuthToken(null);
      setAdmin(null);
    }
  };

  return <AuthContext.Provider value={{ admin, checking, login, logout }}>{children}</AuthContext.Provider>;
}
