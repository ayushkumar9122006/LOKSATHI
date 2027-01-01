import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context.jsx';
import { api } from '../api.js';
import { Badge, DOC_STATUS, ErrorBox, Ext, FINAL, Page, SchemeRow, useAction } from '../components/ui.jsx';

const EX = [{ en: 'Find scholarships for students from Bihar', hi: 'मैं बिहार का छात्र हूँ, मुझे कौन-सी छात्रवृत्ति मिल सकती है?' }, { en: 'What documents do I need for Bihar Student Credit Card?', hi: 'स्टूडेंट क्रेडिट कार्ड के लिए क्या दस्तावेज़ चाहिए?' }, { en: 'Show my pending applications', hi: 'मेरे आवेदन दिखाओ' }, { en: 'What should I do next?', hi: 'अब आगे क्या करूँ?' }];
const pick = (o, l) => (o ? (typeof o === 'string' ? o : o[l] || o.en) : '');

function Answer({ r, onSave, onAllow, busy }) {
  const { t, lang } = useApp();
  const l = r.language || lang;
  return <div className="msg bot" lang={l}><p>{pick(r.text, l)}</p>
    {r.needs_permission && <button className="btn primary" disabled={busy} onClick={onAllow}>{t({ en: 'Allow and answer', hi: 'अनुमति दें और जवाब पाएँ' })}</button>}
    {r.schemes.length > 0 && <ul className="rows">{r.schemes.map(x => <SchemeRow key={x.scheme.id} s={x.scheme} status={x.eligibility && { key: x.eligibility.status, label: x.eligibility.status_label }} extra={x.readiness && <span className="hint">{t({ en: `Documents ready: ${x.readiness.ready}/${x.readiness.required}`, hi: `दस्तावेज़ तैयार: ${x.readiness.ready}/${x.readiness.required}` })}</span>} />)}</ul>}
    {r.documents && <ul className="docs">{r.documents.items.map(i => <li key={i.type}><div className="grow">{t(i.label)}</div><Badge status={i.status}>{t(DOC_STATUS[i.status])}</Badge></li>)}</ul>}
    {r.applications?.length > 0 && <ul className="plain">{r.applications.map(a => <li key={a.id}><Link to={`/applications/${a.id}`}>{t(a.scheme_name)}</Link> <Badge>{t(a.state_label)}</Badge></li>)}</ul>}
    {r.plan?.length > 0 && <ol>{r.plan.map(p => <li key={p.key}><Link to={p.to}>{t(p.title)}</Link><br /><small>{t(p.why)}</small></li>)}</ol>}
    {r.ask.length > 0 && <p><strong>{t({ en: 'Please tell me: ', hi: 'कृपया बताएँ: ' })}</strong>{r.ask.map(a => t(a.label)).join(', ')}</p>}
    {r.proposed_profile && !r.saved && <div className="notice"><p>{t({ en: 'You told me: ', hi: 'आपने बताया: ' })}{r.proposed_profile.map(p => `${t(p.label)}: ${t(p.value_label)}`).join('; ')}. {t({ en: 'I used this only for this answer.', hi: 'मैंने इसे केवल इस जवाब के लिए इस्तेमाल किया।' })}</p><button className="btn small" disabled={busy} onClick={onSave}>{t({ en: 'Save to my profile', hi: 'मेरी प्रोफ़ाइल में सहेजें' })}</button></div>}
    {r.saved && <p className="notice ok" role="status">{t({ en: 'Saved to your profile.', hi: 'प्रोफ़ाइल में सहेजा गया।' })}</p>}
    {r.next_steps.length > 0 && <div className="bar">{r.next_steps.map(n => <Link className="btn small" key={n.to + n.label.en} to={n.to}>{t(n.label)}</Link>)}</div>}
    {r.sources.length > 0 && <details><summary>{t({ en: 'Official sources', hi: 'आधिकारिक स्रोत' })} ({r.sources.length})</summary><ul className="plain">{r.sources.map((s, i) => <li key={i}><Ext href={s.url}>{s.title}</Ext></li>)}</ul></details>}
    {r.schemes.some(s => s.eligibility) && <p className="hint">{t(FINAL)}</p>}</div>;
}
export default function Assistant() {
  const { t, user, setUser, meta } = useApp();
  const [log, setLog] = useState([]);
  const [text, setText] = useState('');
  const ctx = useRef(null);
  const end = useRef(null);
  const a = useAction();
  useEffect(() => { if (log.length) end.current?.scrollIntoView({ block: 'start' }); }, [log.length]);
  const ask = m => a.run(async () => { setLog(p => (p.at(-1)?.q === m && !p.at(-1).r ? p : [...p, { q: m }])); const r = await api('/assistant', { method: 'POST', body: { message: m, context_scheme: ctx.current } }); ctx.current = r.context_scheme || ctx.current; setLog(p => p.map((x, i) => (i === p.length - 1 ? { ...x, r } : x))); });
  const send = e => { e.preventDefault(); const m = text.trim(); if (m && !a.busy) { setText(''); ask(m); } };
  const allow = q => a.run(async () => { const r = await api('/consents', { method: 'PUT', body: { key: 'assistant_data', granted: true } }); setUser({ ...user, consents: r.consents }); await ask(q); });
  const save = i => a.run(async () => { await api('/profile', { method: 'PUT', body: { profile: Object.fromEntries(log[i].r.proposed_profile.map(p => [p.key, p.value])) } }); setLog(l => l.map((x, j) => (j === i ? { ...x, r: { ...x.r, saved: true } } : x))); });
  return <Page title={{ en: 'AI assistant', hi: 'AI सहायक' }} lead={{ en: 'Ask in Hindi or English. Eligibility answers come from fixed rules, not from guesses.', hi: 'हिन्दी या अंग्रेज़ी में पूछें। पात्रता के जवाब तय नियमों से आते हैं, अंदाज़े से नहीं।' }}>
    {!log.length && <div className="ex"><p>{t({ en: 'You can ask:', hi: 'आप पूछ सकते हैं:' })}</p>{EX.map(e => <button key={e.en} className="btn" onClick={() => ask(t(e))}>{t(e)}</button>)}</div>}
    <div className="chat" aria-live="polite">{log.map((m, i) => <div key={i} ref={i === log.length - 1 ? end : null}><div className="msg me">{m.q}</div>{m.r ? <Answer r={m.r} busy={a.busy} onSave={() => save(i)} onAllow={() => allow(m.q)} /> : a.busy && <p className="hint">{t({ en: 'Checking the schemes', hi: 'योजनाएँ देखी जा रही हैं' })}</p>}</div>)}</div><ErrorBox error={a.error} onRetry={log.at(-1) && !log.at(-1).r ? () => ask(log.at(-1).q) : null} />
    <form className="askbar" onSubmit={send}><label className="sr" htmlFor="m">{t({ en: 'Your question', hi: 'आपका सवाल' })}</label><textarea id="m" rows={2} maxLength={1000} value={text} placeholder={t({ en: 'Type your question', hi: 'अपना सवाल लिखें' })} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e); }} /><button className="btn primary" disabled={a.busy || !text.trim()}>{t({ en: 'Ask', hi: 'पूछें' })}</button></form>
    <p className="hint">{t({ en: 'Do not type your full Aadhaar number, OTP or bank PIN.', hi: 'पूरा आधार नंबर, OTP या बैंक PIN न लिखें।' })}{!meta.external_ai && ` ${t({ en: 'Running with built-in language rules; no outside AI service is used.', hi: 'अंदरूनी भाषा नियमों से चल रहा है; किसी बाहरी AI सेवा का उपयोग नहीं।' })}`}</p></Page>;
}
