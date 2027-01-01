import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useApp, LANGUAGES } from './context.jsx';
import { ErrorBox, Icon, Loading, Page } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import { Schemes, SchemeDetail, Compare } from './pages/Schemes.jsx';
import Eligibility from './pages/Eligibility.jsx';
import Auth from './pages/Auth.jsx';
import Profile from './pages/Profile.jsx';
import { Documents, DocumentDetail } from './pages/Documents.jsx';
import { Applications, ApplicationDetail, PrepareList, Prepare } from './pages/Applications.jsx';
import Rejection from './pages/Rejection.jsx';
import Assistant from './pages/Assistant.jsx';
import { Notifications, Settings } from './pages/Account.jsx';

const NAV = [
  ['/', 'home', { en: 'Home', hi: 'होम' }], ['/schemes', 'search', { en: 'Discover Schemes', hi: 'योजनाएँ खोजें' }, { en: 'Schemes', hi: 'योजनाएँ' }], ['/eligibility', 'check', { en: 'Eligibility Checker', hi: 'पात्रता जाँच' }],
  ['/profile', 'user', { en: 'My Profile', hi: 'मेरी प्रोफ़ाइल' }], ['/documents', 'doc', { en: 'My Documents', hi: 'मेरे दस्तावेज़' }, { en: 'Documents', hi: 'दस्तावेज़' }], ['/applications', 'list', { en: 'My Applications', hi: 'मेरे आवेदन' }, { en: 'Applications', hi: 'आवेदन' }],
  ['/prepare', 'edit', { en: 'Application Preparation', hi: 'आवेदन की तैयारी' }], ['/rejection', 'shield', { en: 'Rejection Assistance', hi: 'अस्वीकृति में मदद' }], ['/assistant', 'chat', { en: 'AI Assistant', hi: 'AI सहायक' }],
  ['/notifications', 'bell', { en: 'Notifications', hi: 'सूचनाएँ' }], ['/settings', 'gear', { en: 'Settings', hi: 'सेटिंग्स' }],
];
const TABS = ['/', '/schemes', '/documents', '/applications'];

function Private({ children }) {
  const { user } = useApp();
  const loc = useLocation();
  return user ? children : <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
}
const LangSwitch = () => { const { lang, setLang } = useApp(); return <div className="lang" role="group" aria-label="Language / भाषा">{LANGUAGES.map(l => <button key={l.code} lang={l.code} aria-pressed={lang === l.code} onClick={() => setLang(l.code)}>{l.name}</button>)}</div>; };

export default function App() {
  const { t, user, meta, unread, bootError, boot } = useApp();
  const loc = useLocation();
  const [menu, setMenu] = useState(false);
  const menuBtn = useRef(null);
  useEffect(() => { setMenu(false); }, [loc.pathname]);
  useEffect(() => { const f = e => { if (e.key === 'Escape' && menu) { setMenu(false); menuBtn.current?.focus(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [menu]);
  const item = ([to, icon, label]) => <NavLink key={to} to={to} end={to === '/'}><Icon name={icon} /><span>{t(label)}</span>{to === '/notifications' && unread > 0 && <b className="count">{unread}</b>}</NavLink>;
  return <div className="shell">
    <a className="skip" href="#main">{t({ en: 'Skip to content', hi: 'सीधे सामग्री पर जाएँ' })}</a>
    <header className="top"><Link to="/" className="brand"><img src="/favicon.svg" alt="" width="34" height="34" /><span>LOKSATHI</span></Link><LangSwitch />{user === null && <Link className="btn small" to="/login">{t({ en: 'Log in', hi: 'लॉग इन' })}</Link>}</header>
    <nav className="side" aria-label={t({ en: 'Main menu', hi: 'मुख्य मेनू' })}>{NAV.map(item)}</nav>
    <main id="main">
      {user?.is_demo && <p className="notice ask">{t({ en: 'Demo account. The person and their details are made up. It is deleted after a day.', hi: 'डेमो खाता। व्यक्ति और जानकारी काल्पनिक है। एक दिन बाद हट जाता है।' })}</p>}
      {bootError ? <ErrorBox error={bootError} onRetry={boot} /> : !meta || user === undefined ? <Loading rows={4} /> : <Routes>
        <Route path="/" element={<Home />} /><Route path="/login" element={<Auth />} /><Route path="/register" element={<Auth register />} />
        <Route path="/schemes" element={<Schemes />} /><Route path="/schemes/:id" element={<SchemeDetail />} /><Route path="/compare" element={<Compare />} /><Route path="/eligibility" element={<Eligibility />} />
        <Route path="/profile" element={<Private><Profile /></Private>} /><Route path="/documents" element={<Private><Documents /></Private>} /><Route path="/documents/:id" element={<Private><DocumentDetail /></Private>} />
        <Route path="/applications" element={<Private><Applications /></Private>} /><Route path="/applications/:id" element={<Private><ApplicationDetail /></Private>} /><Route path="/prepare" element={<Private><PrepareList /></Private>} /><Route path="/prepare/:id" element={<Private><Prepare /></Private>} />
        <Route path="/rejection" element={<Private><Rejection /></Private>} /><Route path="/rejection/:id" element={<Private><Rejection /></Private>} /><Route path="/assistant" element={<Private><Assistant /></Private>} />
        <Route path="/notifications" element={<Private><Notifications /></Private>} /><Route path="/settings" element={<Private><Settings /></Private>} />
        <Route path="*" element={<Page title={{ en: 'Page not found', hi: 'पन्ना नहीं मिला' }}><Link className="btn primary" to="/">{t({ en: 'Go to Home', hi: 'होम पर जाएँ' })}</Link></Page>} />
      </Routes>}
    </main>
    <footer className="foot"><p>{t({ en: 'LOKSATHI is an independent helper. It is not a government website and never submits an application for you.', hi: 'लोकसाथी एक स्वतंत्र सहायक है। यह सरकारी वेबसाइट नहीं है और आपकी ओर से कभी आवेदन जमा नहीं करता।' })}</p></footer>
    {menu && <div className="sheet" id="menu"><nav aria-label={t({ en: 'More', hi: 'और' })}>{NAV.filter(n => !TABS.includes(n[0])).map(item)}</nav></div>}
    <nav className="tabs" aria-label={t({ en: 'Quick menu', hi: 'त्वरित मेनू' })}>{NAV.filter(n => TABS.includes(n[0])).map(([to, icon, l, short]) => <NavLink key={to} to={to} end={to === '/'}><Icon name={icon} size={22} /><span>{t(short || l)}</span></NavLink>)}
      <button ref={menuBtn} aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(m => !m)}><Icon name={menu ? 'x' : 'more'} size={22} /><span>{t({ en: 'More', hi: 'और' })}</span>{unread > 0 && !menu && <b className="count">{unread}</b>}</button></nav>
  </div>;
}
