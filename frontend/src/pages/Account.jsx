import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp, useLoad, LANGUAGES } from '../context.jsx';
import { api } from '../api.js';
import { Async, Empty, ErrorBox, Ext, Field, Page, useAction } from '../components/ui.jsx';

export function Notifications() {
  const { t, date, refreshUnread } = useApp();
  const q = useLoad('/notifications');
  const a = useAction();
  const act = (path) => a.run(async () => { await api(path, { method: 'POST', body: {} }); await q.reload(); refreshUnread(); });
  return <Page title={{ en: 'Notifications', hi: 'सूचनाएँ' }}><ErrorBox error={a.error} /><Async q={q}>{d => d.items.length ? <>{d.unread > 0 && <button className="btn small" onClick={() => act('/notifications/read-all')}>{t({ en: 'Mark all as read', hi: 'सब पढ़ा हुआ करें' })}</button>}
    <ul className="rows">{d.items.map(n => <li key={n.id} className={n.read_at ? 'row' : 'row unread'}><div className="grow"><h3>{t(n.title)}{!n.read_at && <span className="sr"> ({t({ en: 'new', hi: 'नई' })})</span>}</h3><p>{t(n.body)}</p><p className="hint">{date(n.created_at)}{n.deadline && ` · ${t({ en: 'Date', hi: 'तारीख़' })}: ${date(n.deadline)}`}</p>
      <div className="bar">{n.action && <Link className="btn small primary" to={n.action.to} onClick={() => !n.read_at && act(`/notifications/${n.id}/read`)}>{t(n.action.label)}</Link>}{n.scheme_id && !n.action?.to.startsWith('/schemes') && <Link className="btn small" to={`/schemes/${n.scheme_id}`}>{t({ en: 'View scheme', hi: 'योजना देखें' })}</Link>}{n.source_url && <Ext className="btn small" href={n.source_url}>{t({ en: 'Official page', hi: 'आधिकारिक पन्ना' })}</Ext>}{!n.read_at && <button className="btn small text" onClick={() => act(`/notifications/${n.id}/read`)}>{t({ en: 'Mark as read', hi: 'पढ़ लिया' })}</button>}<button className="btn small text" onClick={() => act(`/notifications/${n.id}/dismiss`)}>{t({ en: 'Dismiss', hi: 'हटाएँ' })}</button></div></div></li>)}</ul></>
    : <Empty title={t({ en: 'No notifications', hi: 'कोई सूचना नहीं' })}>{t({ en: 'We will tell you here about missing documents, dates and follow-ups.', hi: 'बाक़ी दस्तावेज़, तारीख़ों और स्थिति जाँचने की याद यहाँ मिलेगी।' })}</Empty>}</Async></Page>;
}
const CONSENTS = [
  ['store_documents', { en: 'Store copies of my documents', hi: 'मेरे दस्तावेज़ों की प्रति सहेजें' }, { en: 'Needed to upload files. Turning this off stops new uploads; delete old files from My Documents.', hi: 'फ़ाइल अपलोड के लिए ज़रूरी। बंद करने पर नई फ़ाइल नहीं जुड़ेगी; पुरानी फ़ाइलें "मेरे दस्तावेज़" से हटाएँ।' }],
  ['assistant_data', { en: 'Let the assistant read my profile, documents list and applications', hi: 'सहायक को मेरी प्रोफ़ाइल, दस्तावेज़ सूची और आवेदन देखने दें' }, { en: 'For answers that fit you. Without this it answers only from your message.', hi: 'आपके हिसाब से जवाब के लिए। इसके बिना केवल आपके संदेश से जवाब मिलेगा।' }],
  ['external_ai', { en: 'Use Google Gemini when our own reading fails', hi: 'जब हम ख़ुद न पढ़ पाएँ तो Google Gemini का उपयोग करें' }, { en: 'Sends the unclear document image or question to Google. Off unless you turn it on.', hi: 'अस्पष्ट दस्तावेज़ की तस्वीर या सवाल Google को भेजा जाता है। आपके चालू किए बिना बंद रहता है।' }],
];
export function Settings() {
  const { t, lang, setLang, user, setUser, meta } = useApp();
  const [del, setDel] = useState(false);
  const [pw, setPw] = useState('');
  const a = useAction();
  const out = () => window.location.assign('/'); // full reload, so nothing private stays in memory on a shared phone
  return <Page title={{ en: 'Settings', hi: 'सेटिंग्स' }} lead={user.email || null}><ErrorBox error={a.error} />
    <h2>{t({ en: 'Language', hi: 'भाषा' })}</h2><div className="seg" role="group">{LANGUAGES.map(l => <button key={l.code} aria-pressed={lang === l.code} onClick={() => setLang(l.code)}>{l.name}</button>)}</div>
    <h2>{t({ en: 'Permissions', hi: 'अनुमतियाँ' })}</h2>{CONSENTS.filter(c => c[0] !== 'external_ai' || meta.external_ai).map(([k, l, why]) => <label className="tick big" key={k}><input type="checkbox" checked={user.consents[k]} disabled={a.busy} onChange={e => { const granted = e.target.checked; a.run(async () => { const r = await api('/consents', { method: 'PUT', body: { key: k, granted } }); setUser({ ...user, consents: r.consents }); }); }} /><span>{t(l)}<small>{t(why)}</small></span></label>)}
    <h2>{t({ en: 'My data', hi: 'मेरा डेटा' })}</h2><div className="bar"><a className="btn" href="/api/me/export" download>{t({ en: 'Download my data', hi: 'मेरा डेटा डाउनलोड करें' })}</a><button className="btn" disabled={a.busy} onClick={() => a.run(async () => { await api('/auth/logout', { method: 'POST', body: {} }); out(); })}>{t({ en: 'Log out', hi: 'लॉग आउट' })}</button></div>
    <h2>{t({ en: 'Delete account', hi: 'खाता हटाएँ' })}</h2>{del ? <form className="panel" onSubmit={e => { e.preventDefault(); a.run(async () => { await api('/me', { method: 'DELETE', body: { password: pw } }); out(); }); }}><p>{t({ en: 'This removes your profile, documents, applications and letters for good.', hi: 'आपकी प्रोफ़ाइल, दस्तावेज़, आवेदन और पत्र हमेशा के लिए हट जाएँगे।' })}</p>{!user.is_demo && <Field def={{ type: 'password', label: { en: 'Your password', hi: 'आपका पासवर्ड' }, autoComplete: 'current-password', max: 200 }} value={pw} onChange={setPw} />}<div className="bar"><button className="btn danger" disabled={a.busy}>{t({ en: 'Delete everything', hi: 'सब कुछ हटाएँ' })}</button><button type="button" className="btn" onClick={() => setDel(false)}>{t({ en: 'Cancel', hi: 'रद्द करें' })}</button></div></form> : <button className="btn danger" onClick={() => setDel(true)}>{t({ en: 'Delete my account', hi: 'मेरा खाता हटाएँ' })}</button>}</Page>;
}
