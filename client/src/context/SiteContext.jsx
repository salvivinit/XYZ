import { createContext, useContext } from 'react';
import { useFetch } from '../hooks/useFetch';

const Ctx = createContext(null);
export const useSite = () => useContext(Ctx);
export function SiteProvider({ children }) {
  const { data, loading, reload } = useFetch('/settings');
  return <Ctx.Provider value={{ site: data ? { ...data, nav: data.nav?.filter((l) => l.url !== '/team') } : {}, loading, reload }}>{children}</Ctx.Provider>;
}
