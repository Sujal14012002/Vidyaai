import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getToken, setToken } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));

  const logout = useCallback(() => { setToken(null); setUser(null); }, []);

  useEffect(() => {
    if (!getToken()) return undefined;
    api.me().then((r) => setUser(r.user)).catch(logout).finally(() => setLoading(false));
    return undefined;
  }, [logout]);

  useEffect(() => {
    window.addEventListener('auth:logout', logout);
    return () => window.removeEventListener('auth:logout', logout);
  }, [logout]);

  const authenticate = useCallback(async (fn, payload) => {
    const r = await fn(payload);
    setToken(r.token);
    setUser(r.user);
  }, []);

  const value = {
    user, loading, logout, setUser,
    login: (p) => authenticate(api.login, p),
    register: (p) => authenticate(api.register, p),
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
