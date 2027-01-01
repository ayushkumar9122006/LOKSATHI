import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context.jsx';
import { api } from '../api.js';
import { ErrorBox, Field, Page, useAction } from '../components/ui.jsx';

export function DemoButton() {
  const { t, lang, setUser } = useApp();
  const a = useAction();
  return <><button className="btn big" disabled={a.busy} onClick={() => a.run(async () => setUser((await api('/auth/demo', { method: 'POST', body: { language: lang } })).user))}>{t({ en: 'Try a demo', hi: 'डेमो देखें' })}</button><ErrorBox error={a.error} /></>;
}
export default function Auth({ register }) {
  const { t, lang, user, setUser, meta } = useApp();
  const loc = useLocation();
  const nav = useNavigate();
  const [f, set] = useState({ name: '', email: '', password: '' });
  const a = useAction();
  const from = loc.state?.from || '/';
  if (user) return <Navigate to={from} replace />;
  const submit = e => { e.preventDefault(); a.run(async () => { const r = await api(register ? '/auth/register' : '/auth/login', { method: 'POST', body: { ...f, language: lang } }); setUser(r.user); nav(register && from === '/' ? '/profile' : from, { replace: true }); }); };
  const field = (k, type, label, extra = {}) => <Field def={{ type, label, max: 200, ...extra }} value={f[k]} onChange={v => set({ ...f, [k]: v })} />;
  return <Page key={String(register)} title={register ? { en: 'Create an account', hi: 'खाता बनाएँ' } : { en: 'Log in', hi: 'लॉग इन करें' }} lead={register ? { en: 'An account keeps your profile, documents and applications safe in one place.', hi: 'खाते में आपकी प्रोफ़ाइल, दस्तावेज़ और आवेदन एक जगह सुरक्षित रहते हैं।' } : loc.state?.from ? { en: 'Log in to open this page.', hi: 'यह पन्ना खोलने के लिए लॉग इन करें।' } : null}>
    <form className="form" onSubmit={submit}>
      {register && field('name', 'text', { en: 'Your name', hi: 'आपका नाम' }, { autoComplete: 'name', optional: true })}
      {field('email', 'email', { en: 'Email', hi: 'ईमेल' }, { autoComplete: 'email' })}
      {field('password', 'password', { en: 'Password', hi: 'पासवर्ड' }, { autoComplete: register ? 'new-password' : 'current-password', why: register ? { en: 'At least 8 characters.', hi: 'कम से कम 8 अक्षर।' } : null })}
      <ErrorBox error={a.error} />
      <button className="btn primary big" disabled={a.busy}>{t(register ? { en: 'Create account', hi: 'खाता बनाएँ' } : { en: 'Log in', hi: 'लॉग इन करें' })}</button>
    </form>
    <p>{register ? <Link to="/login" state={loc.state}>{t({ en: 'I already have an account', hi: 'मेरा खाता पहले से है' })}</Link> : <Link to="/register" state={loc.state}>{t({ en: 'Create a new account', hi: 'नया खाता बनाएँ' })}</Link>}</p>
    {meta.demo_enabled && <DemoButton />}
  </Page>;
}
