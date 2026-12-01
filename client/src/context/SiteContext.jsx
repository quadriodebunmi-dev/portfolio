import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api.js';

const SiteContext = createContext({ profile: null, settings: null, loading: true });
export const useSite = () => useContext(SiteContext);

export function SiteProvider({ children }) {
  const [state, setState] = useState({ profile: null, settings: null, loading: true, error: null });
  useEffect(() => {
    let alive = true;
    Promise.all([api.get('/profile'), api.get('/site-settings')])
      .then(([p, s]) => alive && setState({ profile: p.profile, settings: s.settings, loading: false, error: null }))
      .catch((error) => alive && setState({ profile: null, settings: null, loading: false, error }));
    return () => {
      alive = false;
    };
  }, []);
  return <SiteContext.Provider value={state}>{children}</SiteContext.Provider>;
}
