import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp, useLoad } from '../context.jsx';
import { api } from '../api.js';
import { Async, Badge, Confirm, DOC_STATUS, Empty, ErrorBox, Ext, FINAL, Field, Icon, Page, Readiness, useAction } from '../components/ui.jsx';

const STEPS = [{ en: 'Research', hi: 'जानकारी' }, { en: 'Documents', hi: 'दस्तावेज़' }, { en: 'Prepared', hi: 'तैयार' }, { en: 'Submitted', hi: 'जमा' }, { en: 'Review', hi: 'जाँच' }, { en: 'Decision', hi: 'फ़ैसला' }];
const Progress = ({ step }) => { const { t } = useApp(); return <ol className="steps">{STEPS.map((s, i) => <li key={i} className={i + 1 < step ? 'past' : i + 1 === step ? 'now' : ''} aria-current={i + 1 === step ? 'step' : undefined}><span>{t(s)}</span></li>)}</ol>; };

function Plan() {
  const { t } = useApp();
  const q = useLoad('/plan');
  const a = useAction();
  return <section id="plan"><h2>{t({ en: 'My action plan', hi: 'मेरी कार्य योजना' })}</h2><ErrorBox error={a.error} /><Async q={q}>{d => d.items.length ? <ol className="plan">{d.items.map((p, i) => <li key={p.key} className={p.done ? 'done' : ''}>
    <Link to={p.to}><span className="n">{p.done ? <Icon name="check" size={16} /> : i + 1}</span><span className="grow"><strong>{t(p.title)}</strong><small>{t(p.why)}</small></span></Link><label className="tick"><input type="checkbox" checked={p.done} disabled={a.busy} onChange={() => a.run(async () => { await api('/plan', { method: 'PUT', body: { key: p.key, done: !p.done } }); await q.reload(); })} />{t({ en: 'Done', hi: 'हो गया' })}</label></li>)}</ol> : <p>{t({ en: 'Nothing is pending.', hi: 'अभी कुछ बाक़ी नहीं।' })}</p>}</Async><p className="hint">{t({ en: 'Ticking a step here does not submit anything to the government.', hi: 'यहाँ निशान लगाने से सरकार को कुछ जमा नहीं होता।' })}</p></section>;
}

export function Applications() {
  const { t, date, meta } = useApp();
  const [s, setS] = useState('');
  const [state, setState] = useState('');
  const q = useLoad(`/applications?q=${encodeURIComponent(s)}&state=${encodeURIComponent(state)}`);
  const states = [...new Map(Object.values(meta.app_states).map(x => [x.label.en, x.label])).values()];
  return <Page title={{ en: 'My applications', hi: 'मेरे आवेदन' }} lead={{ en: 'You update the status here yourself. We cannot see government records.', hi: 'यहाँ स्थिति आप ख़ुद बदलते हैं। हम सरकारी रिकॉर्ड नहीं देख सकते।' }}>
    <div className="bar"><label className="mini grow"><span>{t({ en: 'Search by scheme or number', hi: 'योजना या संख्या से खोजें' })}</span><input type="search" value={s} onChange={e => setS(e.target.value)} /></label><label className="mini"><span>{t({ en: 'Status', hi: 'स्थिति' })}</span><select value={state} onChange={e => setState(e.target.value)}><option value="">{t({ en: 'All', hi: 'सभी' })}</option>{states.map(x => <option key={x.en} value={x.en}>{t(x)}</option>)}</select></label></div>
    <Async q={q}>{d => d.items.length ? <ul className="rows">{d.items.map(a => <li className="row" key={a.id}><div className="grow"><h3><Link to={`/applications/${a.id}`}>{t(a.scheme_name)}</Link></h3><Badge>{t(a.state_label)}</Badge><Progress step={a.step} /><p className="hint">{t({ en: 'Updated', hi: 'अपडेट' })} {date(a.updated_at)}{a.app_number && ` · ${a.app_number}`}{a.user_deadline && ` · ${t({ en: 'Your date', hi: 'आपकी तारीख़' })}: ${date(a.user_deadline)}`}</p></div></li>)}</ul> : d.total ? <Empty title={t({ en: 'Nothing matches your search', hi: 'खोज से कुछ नहीं मिला' })} /> : <Empty title={t({ en: 'No applications yet', hi: 'अभी कोई आवेदन नहीं' })} to="/schemes?view=foryou" action={t({ en: 'Find a scheme', hi: 'योजना खोजें' })}>{t({ en: 'Open a scheme and choose "Start application". We will list what you need.', hi: 'योजना खोलकर "आवेदन शुरू करें" चुनें। हम ज़रूरी चीज़ें बताएँगे।' })}</Empty>}</Async>
    <Plan /></Page>;
}

function StateForm({ app, onDone }) {
  const { t } = useApp();
  const [to, setTo] = useState('');
  const [f, set] = useState({ note: '', app_number: app.app_number || '', applied_on: '', confirmed: false });
  const a = useAction();
  if (!app.next_states.length) return null;
  const go = e => { e.preventDefault(); a.run(async () => { await api(`/applications/${app.id}/state`, { method: 'POST', body: { state: to, ...f } }); setTo(''); onDone(); }); };
  return <form className="panel" onSubmit={go}><h2>{t({ en: 'Update status', hi: 'स्थिति बदलें' })}</h2><Field def={{ type: 'select', empty: { en: 'Choose', hi: 'चुनें' }, label: { en: 'What happened?', hi: 'क्या हुआ?' }, options: app.next_states.map(s => ({ value: s.state, label: s.label })) }} value={to} onChange={setTo} />
    {to === 'submitted' && <><Field def={{ label: { en: 'Application number from the portal or receipt', hi: 'पोर्टल या रसीद की आवेदन संख्या' }, optional: true, max: 60 }} value={f.app_number} onChange={v => set({ ...f, app_number: v })} /><Field def={{ type: 'date', label: { en: 'Date you submitted', hi: 'जमा करने की तारीख़' }, optional: true }} value={f.applied_on} onChange={v => set({ ...f, applied_on: v })} /><label className="tick big"><input type="checkbox" checked={f.confirmed} onChange={e => set({ ...f, confirmed: e.target.checked })} />{t({ en: 'I submitted this myself on the official portal or at the office.', hi: 'मैंने इसे आधिकारिक पोर्टल या कार्यालय में ख़ुद जमा किया है।' })}</label></>}
    {to && <Field def={{ label: { en: 'Note', hi: 'टिप्पणी' }, optional: true, max: 200 }} value={f.note} onChange={v => set({ ...f, note: v })} />}<ErrorBox error={a.error} /><button className="btn primary" disabled={!to || a.busy}>{t({ en: 'Save status', hi: 'स्थिति सहेजें' })}</button></form>;
}
function Details({ app, setData }) {
  const { t } = useApp();
  const [f, set] = useState({ app_number: app.app_number || '', user_deadline: app.user_deadline || '', notes: app.notes || '' });
  const [ok, setOk] = useState(false);
  const a = useAction();
  const up = k => v => { setOk(false); set({ ...f, [k]: v }); };
  return <form className="form" onSubmit={e => { e.preventDefault(); a.run(async () => { setData({ ...app, ...(await api(`/applications/${app.id}`, { method: 'PATCH', body: f })) }); setOk(true); }); }}><h2>{t({ en: 'Details', hi: 'जानकारी' })}</h2>
    <Field def={{ label: { en: 'Application number', hi: 'आवेदन संख्या' }, optional: true, max: 60 }} value={f.app_number} onChange={up('app_number')} /><Field def={{ type: 'date', label: { en: 'Remind me before', hi: 'इस तारीख़ से पहले याद दिलाएँ' }, optional: true, why: { en: 'Enter the last date you saw on the official portal.', hi: 'आधिकारिक पोर्टल पर देखी अंतिम तिथि डालें।' } }} value={f.user_deadline} onChange={up('user_deadline')} /><Field def={{ type: 'textarea', label: { en: 'Notes', hi: 'टिप्पणी' }, optional: true, max: 2000 }} value={f.notes} onChange={up('notes')} />
    <ErrorBox error={a.error} />{ok && <p className="notice ok" role="status">{t({ en: 'Saved.', hi: 'सहेजा गया।' })}</p>}<button className="btn" disabled={a.busy}>{t({ en: 'Save details', hi: 'जानकारी सहेजें' })}</button></form>;
}
export function ApplicationDetail() {
  const { id } = useParams();
  const { t, date } = useApp();
  const nav = useNavigate();
  const q = useLoad(`/applications/${id}`);
  const x = useAction();
  return <Page title={q.data?.scheme_name || { en: 'Application', hi: 'आवेदन' }} back={{ to: '/applications', label: { en: 'My applications', hi: 'मेरे आवेदन' } }}><Async q={q}>{a => <>
    <p><Badge>{t(a.state_label)}</Badge> <span className="hint">{t({ en: 'as recorded by you on', hi: 'आपने दर्ज किया' })} {date(a.state_since)}</span></p><Progress step={a.step} />
    <div className="bar">{a.step <= 3 && a.active && <Link className="btn primary" to={`/prepare/${a.id}`}>{t({ en: 'Open preparation', hi: 'तैयारी खोलें' })}</Link>}{a.state === 'rejected' && <Link className="btn primary" to={`/rejection?application=${a.id}`}>{t({ en: 'Get help with this rejection', hi: 'अस्वीकृति में मदद लें' })}</Link>}{a.apply_url && <Ext className="btn" href={a.apply_url}>{t({ en: 'Official portal', hi: 'आधिकारिक पोर्टल' })}</Ext>}<Link className="btn" to={`/schemes/${a.scheme_id}`}>{t({ en: 'View scheme', hi: 'योजना देखें' })}</Link></div>
    <StateForm key={a.state} app={a} onDone={q.reload} /><Details app={a} setData={q.setData} />
    <h2>{t({ en: 'History', hi: 'इतिहास' })}</h2><ol className="time">{a.timeline.map(e => <li key={e.id}><strong>{t(e.label)}</strong><small>{date(e.at)}{e.reported_by === 'citizen' && ` · ${t({ en: 'recorded by you', hi: 'आपने दर्ज किया' })}`}</small>{e.note && <p>{e.note}</p>}</li>)}</ol>
    <ErrorBox error={x.error} /><Confirm label={t({ en: 'Delete this application', hi: 'यह आवेदन हटाएँ' })} question={t({ en: 'Delete it and its history from LOKSATHI? This does not cancel anything at the department.', hi: 'लोकसाथी से इसे और इसका इतिहास हटाएँ? इससे विभाग में कुछ रद्द नहीं होता।' })} yes={t({ en: 'Delete', hi: 'हटाएँ' })} onYes={() => x.run(async () => { await api(`/applications/${a.id}`, { method: 'DELETE' }); nav('/applications'); })} /></>}</Async></Page>;
}

export function PrepareList() {
  const { t } = useApp();
  const q = useLoad('/applications?active=true');
  return <Page title={{ en: 'Application preparation', hi: 'आवेदन की तैयारी' }} lead={{ en: 'Get your details and documents in order before you fill the official form.', hi: 'आधिकारिक फ़ॉर्म भरने से पहले जानकारी और दस्तावेज़ ठीक कर लें।' }}><Async q={q}>{d => { const l = d.items.filter(a => a.step <= 3); return l.length ? <ul className="rows">{l.map(a => <li className="row" key={a.id}><div className="grow"><h3><Link to={`/prepare/${a.id}`}>{t(a.scheme_name)}</Link></h3><Badge>{t(a.state_label)}</Badge></div></li>)}</ul> : <Empty title={t({ en: 'Nothing to prepare', hi: 'तैयारी के लिए कुछ नहीं' })} to="/schemes?view=foryou" action={t({ en: 'Find a scheme', hi: 'योजना खोजें' })}>{t({ en: 'Choose a scheme and start an application first.', hi: 'पहले योजना चुनकर आवेदन शुरू करें।' })}</Empty>; }}</Async></Page>;
}
export function Prepare() {
  const { id } = useParams();
  const { t, lang } = useApp();
  const q = useLoad(`/applications/${id}`);
  const a = useAction();
  const [ok, setOk] = useState(false);
  const have = type => a.run(async () => { await api('/documents/declare', { method: 'POST', body: { doc_type: type } }); await q.reload(); });
  const pdf = () => a.run(async () => {
    const res = await fetch(`/api/applications/${id}/checklist.pdf?lang=${lang}`);
    if (!res.ok) throw (await res.json()).error;
    const url = URL.createObjectURL(await res.blob());
    Object.assign(document.createElement('a'), { href: url, download: `loksathi-checklist-${id}.pdf` }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  });
  return <Page title={{ en: 'Prepare your application', hi: 'आवेदन तैयार करें' }} back={{ to: `/applications/${id}`, label: { en: 'Application', hi: 'आवेदन' } }}><Async q={q} rows={6}>{d => { const p = d.preparation; const done = !!d.prepared_at && d.step >= 3; const miss = p.info.filter(i => !i.value).map(i => i.field); return <>
    <p className="lead">{t(d.scheme_name)}</p>{p.warnings.map(w => <p className="notice ask" key={w.code}>{t(w)}</p>)}
    <h2>1. {t({ en: 'Your details', hi: 'आपकी जानकारी' })}</h2><dl className="facts">{p.info.map(i => <div key={i.field}><dt>{t(i.label)}</dt><dd>{i.value ? t(i.value) : <Badge status="missing">{t({ en: 'Needed', hi: 'ज़रूरी' })}</Badge>}</dd></div>)}</dl><Link className="btn small" to={`/profile${miss.length ? `?ask=${miss.join(',')}&back=/prepare/${id}` : ''}`}>{t(miss.length ? { en: 'Add missing details', hi: 'बाक़ी जानकारी जोड़ें' } : { en: 'Correct a detail', hi: 'जानकारी ठीक करें' })}</Link>
    <h2>2. {t({ en: 'Your documents', hi: 'आपके दस्तावेज़' })}</h2><Readiness r={p.readiness} /><ul className="docs">{p.readiness.items.map(i => <li key={i.type}><div className="grow">{i.document_id ? <Link to={`/documents/${i.document_id}`}>{t(i.label)}</Link> : t(i.label)}{i.optional && <span className="opt"> ({t({ en: 'if applicable', hi: 'लागू हो तो' })})</span>}{i.note && <p className="hint">{t(i.note)}</p>}</div><Badge status={i.status}>{t(DOC_STATUS[i.status])}</Badge>{i.status === 'missing' && <button className="btn small" disabled={a.busy} onClick={() => have(i.type)}>{t({ en: 'I have it', hi: 'मेरे पास है' })}</button>}</li>)}</ul><Link className="btn small" to="/documents">{t({ en: 'Upload documents', hi: 'दस्तावेज़ अपलोड करें' })}</Link>
    {p.eligibility.manual_conditions.length > 0 && <><h2>3. {t({ en: 'Check these yourself', hi: 'ये ख़ुद जाँचें' })}</h2><ul>{p.eligibility.manual_conditions.map((m, i) => <li key={i}>{t(m)}</li>)}</ul></>}
    <h2>{t({ en: 'Review', hi: 'समीक्षा' })}</h2><ErrorBox error={a.error} />
    {done ? <p className="notice ok" role="status">{t({ en: 'Your preparation is complete. Nothing has been sent to the government. Submit it yourself on the official portal, then update the status.', hi: 'आपकी तैयारी पूरी है। सरकार को कुछ नहीं भेजा गया है। आधिकारिक पोर्टल पर ख़ुद जमा करें, फिर स्थिति बदलें।' })}</p> : d.step > 3 ? null : p.can_prepare ? <><label className="tick big"><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} />{t({ en: 'I have reviewed my details and documents, and they are correct.', hi: 'मैंने अपनी जानकारी और दस्तावेज़ देख लिए हैं और वे सही हैं।' })}</label><button className="btn primary big" disabled={!ok || a.busy} onClick={() => a.run(async () => { await api(`/applications/${id}/prepare`, { method: 'POST', body: { reviewed: true } }); await q.reload(); })}>{t({ en: 'Finish preparation', hi: 'तैयारी पूरी करें' })}</button></> : <div className="notice"><p><strong>{t({ en: 'Before you can finish:', hi: 'पूरा करने से पहले:' })}</strong></p><ul>{p.blockers.map(b => <li key={b.code}>{t(b)}</li>)}</ul></div>}
    <div className="bar"><button className="btn" disabled={a.busy} onClick={pdf}><Icon name="doc" />{t({ en: 'Download checklist (PDF)', hi: 'सूची डाउनलोड करें (PDF)' })}</button>{p.apply_url && <Ext className={done ? 'btn primary' : 'btn'} href={p.apply_url}>{t({ en: 'Go to official portal', hi: 'आधिकारिक पोर्टल पर जाएँ' })}</Ext>}{done && <Link className="btn" to={`/applications/${id}`}>{t({ en: 'Update status', hi: 'स्थिति बदलें' })}</Link>}</div>
    {p.how_to_apply.length > 0 && <><h3>{t({ en: 'Steps on the official side', hi: 'आधिकारिक प्रक्रिया' })}</h3><ol>{p.how_to_apply.map((h, i) => <li key={i}>{t(h)}</li>)}</ol></>}<p className="hint">{t(FINAL)}</p></>; }}</Async></Page>;
}
