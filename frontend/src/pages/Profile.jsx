import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp, useLoad } from '../context.jsx';
import { api } from '../api.js';
import { Async, Confirm, ErrorBox, Field, Page, useAction } from '../components/ui.jsx';

function Form({ d, onSaved }) {
  const { t, meta, setUser, user } = useApp();
  const [sp] = useSearchParams();
  const ask = (sp.get('ask') || '').split(',').filter(k => meta.profile_fields.some(f => f.key === k));
  const back = sp.get('back')?.startsWith('/') && !sp.get('back').startsWith('//') ? sp.get('back') : null;
  const [p, set] = useState(d.profile);
  const [saved, setSaved] = useState(false);
  const a = useAction();
  const field = f => <Field key={f.key} def={f} value={p[f.key]} error={a.error?.fields?.[f.key]} onChange={v => { setSaved(false); set({ ...p, [f.key]: v }); }} />;
  const save = e => { e.preventDefault(); a.run(async () => { const r = await api('/profile', { method: 'PUT', body: { profile: Object.fromEntries(meta.profile_fields.map(f => [f.key, p[f.key] ?? null])) } }); onSaved(r); setSaved(true); if (r.profile.name) setUser({ ...user, name: r.profile.name }); }); };
  const basic = meta.profile_fields.filter(f => f.group === 'basic' && !ask.includes(f.key));
  const extra = meta.profile_fields.filter(f => f.group === 'extra' && !ask.includes(f.key));
  return <><div className="meter" role="img" aria-label={`${d.completion.percent}%`}><span style={{ width: `${d.completion.percent}%` }} /></div><p>{t({ en: `${d.completion.done} of ${d.completion.total} main questions answered`, hi: `${d.completion.total} में से ${d.completion.done} मुख्य सवालों के जवाब दिए` })}</p>
    <form className="form" onSubmit={save}>
      {ask.length > 0 && <section className="panel"><h2>{t({ en: 'Needed for this scheme', hi: 'इस योजना के लिए ज़रूरी' })}</h2>{ask.map(k => field(meta.profile_fields.find(f => f.key === k)))}</section>}
      <h2>{t({ en: 'Main details', hi: 'मुख्य जानकारी' })}</h2>{basic.map(field)}
      <details open={extra.some(f => p[f.key]) || undefined}><summary><h2>{t({ en: 'More questions for some schemes', hi: 'कुछ योजनाओं के लिए और सवाल' })}</h2></summary>{extra.map(field)}</details>
      <ErrorBox error={a.error} />{saved && <p className="notice ok" role="status">{t({ en: 'Saved. Your scheme matches are updated.', hi: 'सहेजा गया। आपकी योजनाओं का मेल अपडेट हो गया।' })} <Link to={back || '/schemes?view=foryou'}>{t(back ? { en: 'Back to the scheme', hi: 'योजना पर वापस' } : { en: 'See my matches', hi: 'मेरे मेल देखें' })}</Link></p>}
      <button className="btn primary big" disabled={a.busy}>{t({ en: 'Save profile', hi: 'प्रोफ़ाइल सहेजें' })}</button></form>
    <hr /><Confirm label={t({ en: 'Erase all profile answers', hi: 'प्रोफ़ाइल के सभी जवाब मिटाएँ' })} question={t({ en: 'Erase every answer in your profile?', hi: 'प्रोफ़ाइल के सभी जवाब मिटाएँ?' })} yes={t({ en: 'Erase', hi: 'मिटाएँ' })} onYes={() => a.run(async () => { const r = await api('/profile', { method: 'DELETE' }); set({}); onSaved(r); })} /></>;
}
export default function Profile() {
  const q = useLoad('/profile');
  return <Page title={{ en: 'My profile', hi: 'मेरी प्रोफ़ाइल' }} lead={{ en: 'We use these answers only to match schemes and prepare your checklist. Leave anything blank if you prefer. We never ask for your full Aadhaar number.', hi: 'इन जवाबों से केवल योजनाएँ मिलाई जाती हैं और आपकी सूची बनती है। जो न बताना चाहें, ख़ाली छोड़ दें। हम पूरा आधार नंबर कभी नहीं माँगते।' }}><Async q={q} rows={6}>{d => <Form d={d} onSaved={q.setData} />}</Async></Page>;
}
