import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

// Text lives next to where it is used: t({ en, hi }). A new language is a new key; missing
// translations fall back to English.
export const LANGUAGES = [{ code: 'hi', name: 'हिन्दी' }, { code: 'en', name: 'English' }];

export function AppProvider({ children }) {
  const [lang, setLangState] = useState(() => localStorage.getItem('ls_lang') || (navigator.language?.startsWith('hi') ? 'hi' : 'en'));
  const [user, setUser] = useState(undefined); // undefined = still loading
  const [meta, setMeta] = useState(null);
  const [bootError, setBootError] = useState(null);
  const [unread, setUnread] = useState(0);

  const boot = useCallback(async () => {
    setBootError(null);
    try {
      const [m, me] = await Promise.all([api('/meta'), api('/me')]);
      setMeta(m); setUser(me.user);
    } catch (e) { setBootError(e); }
  }, []);
  useEffect(() => { boot(); }, [boot]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const refreshUnread = useCallback(() => api('/notifications').then(r => setUnread(r.unread)).catch(() => {}), []);
  useEffect(() => { if (user) refreshUnread(); else setUnread(0); }, [user?.id, refreshUnread]);

  const setLang = useCallback(code => {
    setLangState(code); localStorage.setItem('ls_lang', code);
    if (user) api('/me', { method: 'PATCH', body: { language: code } }).catch(() => {});
  }, [user]);
  const t = useCallback(o => (o == null ? '' : typeof o === 'string' ? o : o[lang] || o.en || ''), [lang]);
  const date = useCallback(d => (d ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d}T00:00:00` : d).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''), [lang]);
  const value = useMemo(() => ({ lang, setLang, t, date, user, setUser, meta, unread, refreshUnread, bootError, boot }), [lang, setLang, t, date, user, meta, unread, refreshUnread, bootError, boot]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLoad(path, deps = []) {
  const [state, set] = useState({ data: null, error: null, loading: true });
  const load = useCallback(async () => {
    if (!path) { set({ data: null, error: null, loading: false }); return; }
    set(s => ({ ...s, loading: true, error: null }));
    try { set({ data: await api(path), error: null, loading: false }); } catch (error) { set({ data: null, error, loading: false }); }
  }, [path]);
  useEffect(() => {
    let live = true;
    if (!path) { set({ data: null, error: null, loading: false }); return undefined; }
    set(s => ({ ...s, loading: true, error: null }));
    api(path).then(data => live && set({ data, error: null, loading: false }), error => live && set({ data: null, error, loading: false }));
    return () => { live = false; };
  }, [path, ...deps]);
  return { ...state, reload: load, setData: data => set({ data, error: null, loading: false }) };
}
