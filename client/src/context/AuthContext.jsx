import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [ready, setReady] = useState(false);
  const isAdminArea = window.location.pathname.startsWith('/admin');
  useEffect(() => {
    if (isAdminArea) api.get('/auth/me').then((r) => setAdmin(r.data)).catch(() => {}).finally(() => setReady(true));
    else setReady(true);
    const id = api.interceptors.response.use((r) => r, (e) => {
      if (e.response?.status === 401 && !e.config.url.includes('/auth/')) setAdmin(null);
      return Promise.reject(e);
    });
    return () => api.interceptors.response.eject(id);
  }, [isAdminArea]);
  const login = async (values) => setAdmin((await api.post('/auth/login', values)).data);
  const logout = async () => { await api.post('/auth/logout').catch(() => {}); setAdmin(null); };
  return <Ctx.Provider value={{ admin, ready, login, logout }}>{children}</Ctx.Provider>;
}
