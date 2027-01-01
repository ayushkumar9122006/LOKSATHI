import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useApp, useLoad } from '../context.jsx';
import { api } from '../api.js';
import { Async, Badge, Checks, DOC_STATUS, Empty, ErrorBox, Ext, FINAL, Icon, Loading, Page, Readiness, SchemeRow, Verified, useAction } from '../components/ui.jsx';

const WINDOW = { seasonal: { en: 'Opens at certain times', hi: 'तय समय पर खुलती है' }, check_portal: { en: 'Check dates on portal', hi: 'तारीख़ें पोर्टल पर देखें' } };
const sel = () => { try { return JSON.parse(sessionStorage.getItem('ls_cmp') || '[]'); } catch { return []; } };

export function useCompare() {
  const [ids, set] = useState(sel);
  const toggle = id => set(p => { const n = p.includes(id) ? p.filter(x => x !== id) : p.length < 4 ? [...p, id] : p; sessionStorage.setItem('ls_cmp', JSON.stringify(n)); return n; });
  return [ids, toggle];
}

export function Schemes() {
  const { t, meta, user } = useApp();
  const [sp, setSp] = useSearchParams();
  const [cmp, toggle] = useCompare();
  const forYou = sp.get('view') === 'foryou' && user;
  const [text, setText] = useState(sp.get('q') || '');
  const params = new URLSearchParams(sp); params.delete('view');
  if (!params.has('state')) params.set('state', 'BR');
  if (params.get('state') === 'all') params.delete('state');
  const q = useLoad(forYou ? null : `/schemes?${params}`);
  const put = (k, v) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); setSp(n, { replace: true }); };
  useEffect(() => { const id = setTimeout(() => { if (text !== (sp.get('q') || '')) put('q', text); }, 300); return () => clearTimeout(id); }, [text]);
  const Sel = ({ k, label, options, all }) => <label className="mini"><span>{t(label)}</span><select value={sp.get(k) || (k === 'state' ? 'BR' : '')} onChange={e => put(k, e.target.value)}>{all !== false && <option value="">{t({ en: 'Any', hi: 'सभी' })}</option>}{options.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select></label>;
  const opts = key => meta.profile_fields.find(f => f.key === key).options.map(o => [o.value, o.label]);
  return <Page wide title={{ en: 'Discover schemes', hi: 'योजनाएँ खोजें' }}>
    {user && <div className="seg" role="group"><button aria-pressed={!forYou} onClick={() => put('view', '')}>{t({ en: 'All schemes', hi: 'सभी योजनाएँ' })}</button><button aria-pressed={!!forYou} onClick={() => put('view', 'foryou')}>{t({ en: 'For you', hi: 'आपके लिए' })}</button></div>}
    {forYou ? <ForYou cmp={cmp} toggle={toggle} /> : <>
      <div className="search"><label className="sr" htmlFor="q">{t({ en: 'Search schemes', hi: 'योजना खोजें' })}</label><Icon name="search" /><input id="q" type="search" value={text} maxLength={100} onChange={e => setText(e.target.value)} placeholder={t({ en: 'Search, e.g. scholarship, pension', hi: 'खोजें, जैसे छात्रवृत्ति, पेंशन' })} /></div>
      <details className="filters" open={innerWidth > 760 || undefined}><summary>{t({ en: 'Filters', hi: 'फ़िल्टर' })}</summary><div>
        <Sel k="state" all={false} label={{ en: 'State', hi: 'राज्य' }} options={[...meta.states.filter(s => s.value !== 'OTHER').map(s => [s.value, s.label]), ['all', { en: 'All states', hi: 'सभी राज्य' }]]} />
        <Sel k="category" label={{ en: 'Type of help', hi: 'मदद का प्रकार' }} options={Object.entries(meta.categories)} /><Sel k="beneficiary" label={{ en: 'For whom', hi: 'किसके लिए' }} options={Object.entries(meta.beneficiaries)} />
        <Sel k="education_level" label={{ en: 'Education', hi: 'शिक्षा' }} options={opts('education_level')} /><Sel k="occupation" label={{ en: 'Work', hi: 'काम' }} options={opts('occupation')} />
        <Sel k="annual_income" label={{ en: 'Family income', hi: 'पारिवारिक आय' }} options={[[60000, '₹60,000'], [250000, '₹2,50,000'], [300000, '₹3,00,000'], [450000, '₹4,50,000'], [800000, '₹8,00,000']]} />
        <Sel k="department" label={{ en: 'Department', hi: 'विभाग' }} options={meta.departments.map(d => [d.en, d])} /><Sel k="availability" label={{ en: 'Application time', hi: 'आवेदन का समय' }} options={Object.entries(WINDOW)} /></div></details>
      <Async q={q} rows={5}>{d => d.total === 0 ? <Empty title={t({ en: 'No schemes match', hi: 'कोई योजना नहीं मिली' })}>{t({ en: 'Try fewer filters or another word. Our list is limited, so also ask at your block office or CSC.', hi: 'फ़िल्टर कम करें या दूसरा शब्द लिखें। हमारी सूची सीमित है, इसलिए प्रखंड कार्यालय या CSC पर भी पूछें।' })}</Empty> : <>
        <p className="hint" role="status">{t({ en: `${d.total} schemes`, hi: `${d.total} योजनाएँ` })}</p>
        <ul className="rows">{d.items.map(s => <SchemeRow key={s.id} s={s} status={s.status}><label className="tick"><input type="checkbox" checked={cmp.includes(s.id)} disabled={!cmp.includes(s.id) && cmp.length >= 4} onChange={() => toggle(s.id)} />{t({ en: 'Compare', hi: 'तुलना' })}</label></SchemeRow>)}</ul>
        {d.total > d.page_size && <div className="bar"><button className="btn" disabled={d.page <= 1} onClick={() => put('page', String(d.page - 1))}>{t({ en: 'Previous', hi: 'पिछला' })}</button><span>{d.page} / {Math.ceil(d.total / d.page_size)}</span><button className="btn" disabled={d.page * d.page_size >= d.total} onClick={() => put('page', String(d.page + 1))}>{t({ en: 'Next', hi: 'अगला' })}</button></div>}</>}</Async></>}
    {cmp.length > 0 && <div className="float"><span>{t({ en: `${cmp.length} selected`, hi: `${cmp.length} चुनी गईं` })}</span>{cmp.length > 1 ? <Link className="btn primary small" to={`/compare?ids=${cmp.join(',')}`}>{t({ en: 'Compare', hi: 'तुलना करें' })}</Link> : <span>{t({ en: 'Pick one more', hi: 'एक और चुनें' })}</span>}</div>}
  </Page>;
}

function ForYou({ cmp, toggle }) {
  const { t } = useApp();
  const q = useLoad('/recommendations');
  const [all, setAll] = useState(false);
  const a = useAction();
  const mark = (id, body) => a.run(async () => { await api(`/schemes/${id}/mark`, { method: 'PUT', body }); await q.reload(); });
  return <Async q={q} rows={5}>{d => {
    const items = d.items.filter(r => !r.dismissed);
    const hidden = d.items.filter(r => r.dismissed);
    const shown = all ? items : items.filter(r => r.eligibility.status !== 'not_eligible');
    return <><p className="notice">{t({ en: 'The match score orders this list. 80 points are for conditions you already meet and 20 for documents you have. It does not mean you will be approved.', hi: 'मेल अंक से यह सूची क्रम में लगती है। 80 अंक पूरी की गई शर्तों के और 20 अंक मौजूद दस्तावेज़ों के हैं। इसका मतलब मंज़ूरी नहीं है।' })}</p>
      {d.completion.percent < 100 && <p><Link to="/profile">{t({ en: `Your profile is ${d.completion.percent}% complete. Add the rest for better matches.`, hi: `आपकी प्रोफ़ाइल ${d.completion.percent}% पूरी है। बेहतर मेल के लिए बाक़ी भरें।` })}</Link></p>}<ErrorBox error={a.error} />
      <ul className="rows">{shown.map(r => <SchemeRow key={r.scheme.id} s={r.scheme} status={{ key: r.eligibility.status, label: r.eligibility.status_label }} extra={<span className="badge mute">{t({ en: `Match ${r.match.score}/100`, hi: `मेल ${r.match.score}/100` })}</span>}>
        <button className="btn small" aria-pressed={r.saved} onClick={() => mark(r.scheme.id, { saved: !r.saved })}><Icon name="star" size={16} />{t(r.saved ? { en: 'Saved', hi: 'सहेजी' } : { en: 'Save', hi: 'सहेजें' })}</button>
        <label className="tick"><input type="checkbox" checked={cmp.includes(r.scheme.id)} onChange={() => toggle(r.scheme.id)} />{t({ en: 'Compare', hi: 'तुलना' })}</label>
        <button className="btn small text" onClick={() => mark(r.scheme.id, { dismissed: true })}>{t({ en: 'Hide', hi: 'छिपाएँ' })}</button>
        <details className="why"><summary>{t({ en: 'Why this?', hi: 'यह क्यों?' })}</summary><p>{t(r.eligibility.summary)}</p><Checks result={r.eligibility} /><p><strong>{t({ en: 'Missing documents: ', hi: 'बाक़ी दस्तावेज़: ' })}</strong>{r.readiness.items.filter(i => i.status === 'missing' && !i.optional).map(i => t(i.label)).join(', ') || t({ en: 'none', hi: 'कोई नहीं' })}</p><p className="hint">{t({ en: `Conditions ${r.match.parts.conditions}/80, documents ${r.match.parts.documents}/20`, hi: `शर्तें ${r.match.parts.conditions}/80, दस्तावेज़ ${r.match.parts.documents}/20` })}</p></details>
      </SchemeRow>)}</ul>
      <div className="bar"><button className="btn text" onClick={() => setAll(!all)}>{t(all ? { en: 'Hide schemes that do not match', hi: 'मेल न खाने वाली छिपाएँ' } : { en: 'Also show schemes that do not match', hi: 'मेल न खाने वाली भी दिखाएँ' })}</button>
        {hidden.length > 0 && <button className="btn text" onClick={() => a.run(async () => { for (const h of hidden) await api(`/schemes/${h.scheme.id}/mark`, { method: 'PUT', body: { dismissed: false } }); await q.reload(); })}>{t({ en: `Bring back ${hidden.length} hidden`, hi: `छिपाई ${hidden.length} वापस लाएँ` })}</button>}</div></>;
  }}</Async>;
}

const Sources = ({ s }) => { const { t, date } = useApp(); return s.sources.length ? <ul className="plain">{s.sources.map(x => <li key={x.url}><Ext href={x.url}>{x.title}</Ext><small>{x.supports}. {t({ en: 'Read', hi: 'देखा' })}: {date(x.retrieved_at)}</small></li>)}</ul> : <p>{t({ en: 'No official source is recorded.', hi: 'कोई आधिकारिक स्रोत दर्ज नहीं है।' })}</p>; };

export function SchemeDetail() {
  const { id } = useParams();
  const { t, user, date } = useApp();
  const nav = useNavigate();
  const q = useLoad(`/schemes/${id}`);
  const a = useAction();
  const [src, setSrc] = useState(null);
  if (!q.data) return <div className="page">{q.error ? <ErrorBox error={q.error} onRetry={q.reload} /> : <Loading rows={5} />}</div>;
  const s = q.data;
  const start = () => (user ? a.run(async () => { const app = await api('/applications', { method: 'POST', body: { scheme_id: s.id } }); nav(`/prepare/${app.id}`); }) : nav('/login', { state: { from: `/schemes/${s.id}` } }));
  const save = () => a.run(async () => { const m = await api(`/schemes/${s.id}/mark`, { method: 'PUT', body: { saved: !s.saved } }); q.setData({ ...s, ...m }); });
  const checked = src || s.source_checks;
  const CH = { matches: { en: 'details still found on the page', hi: 'जानकारी पन्ने पर मौजूद है' }, read: { en: 'page opened', hi: 'पन्ना खुला' }, needs_review: { en: 'some details not found, check the page', hi: 'कुछ जानकारी नहीं मिली, पन्ना देखें' }, unreachable: { en: 'page could not be opened', hi: 'पन्ना नहीं खुला' } };
  return <Page title={s.name} lead={s.description} back={{ to: '/schemes', label: { en: 'All schemes', hi: 'सभी योजनाएँ' } }}>
    <div className="tags"><Verified v={s.verification} />{s.eligibility_result && <Badge status={s.eligibility_result.status}>{t(s.eligibility_result.status_label)}</Badge>}</div>
    {s.verification.notes && <p className="notice ask">{t(s.verification.notes)}</p>}
    {s.application_window?.note && <p className="notice">{t(s.application_window.note)}</p>}
    <div className="bar"><button className="btn primary big" disabled={a.busy} onClick={s.application_id ? () => nav(`/prepare/${s.application_id}`) : start}>{t(s.application_id ? { en: 'Continue application', hi: 'आवेदन जारी रखें' } : { en: 'Start application', hi: 'आवेदन शुरू करें' })}</button>{user && <button className="btn big" aria-pressed={s.saved} disabled={a.busy} onClick={save}><Icon name="star" />{t(s.saved ? { en: 'Saved', hi: 'सहेजी' } : { en: 'Save', hi: 'सहेजें' })}</button>}{s.apply_url && <Ext className="btn big" href={s.apply_url}>{t({ en: 'Official portal', hi: 'आधिकारिक पोर्टल' })}</Ext>}</div>
    <p className="hint">{t({ en: '"Start application" prepares your papers here. You submit on the official portal yourself.', hi: '"आवेदन शुरू करें" यहाँ आपके काग़ज़ तैयार करता है। जमा आप ख़ुद आधिकारिक पोर्टल पर करते हैं।' })}</p><ErrorBox error={a.error} />
    <h2>{t({ en: 'Benefit', hi: 'लाभ' })}</h2><p className="benefit">{t(s.benefit?.text) || (s.benefit?.amount_inr ? `₹${s.benefit.amount_inr.toLocaleString('en-IN')}` : t({ en: 'See the official portal.', hi: 'आधिकारिक पोर्टल देखें।' }))}</p>
    {s.deadline && <p className="notice">{t({ en: 'Official last date', hi: 'आधिकारिक अंतिम तिथि' })}: <strong>{date(s.deadline.date)}</strong></p>}
    <h2>{t({ en: 'Who can apply', hi: 'कौन आवेदन कर सकता है' })}</h2>
    {s.eligibility_result ? <><p>{t(s.eligibility_result.summary)}</p><Checks result={s.eligibility_result} />{s.eligibility_result.ask_fields.length > 0 && <Link className="btn" to={`/profile?ask=${s.eligibility_result.ask_fields.join(',')}&back=/schemes/${s.id}`}>{t({ en: 'Answer the missing questions', hi: 'बाक़ी सवालों के जवाब दें' })}</Link>}</> : <><ul>{s.eligibility.map((r, i) => <li key={i}>{t(r.label)}{!r.confirmed && <em> ({t({ en: 'not confirmed', hi: 'पुष्टि नहीं' })})</em>}</li>)}{s.manual_conditions.map((m, i) => <li key={`m${i}`}>{t(m)}</li>)}</ul><Link className="btn" to="/eligibility">{t({ en: 'Check if this fits me', hi: 'देखें कि यह मेरे लिए है या नहीं' })}</Link></>}
    <p className="hint">{t(FINAL)}</p>
    <h2>{t({ en: 'Documents needed', hi: 'ज़रूरी दस्तावेज़' })}</h2>{s.readiness && <Readiness r={s.readiness} />}
    <ul className="docs">{(s.readiness?.items || s.required_docs).map(d => <li key={d.type}><div className="grow">{t(d.label)}{d.optional && <span className="opt"> ({t({ en: 'if applicable', hi: 'लागू हो तो' })})</span>}{d.note && <p className="hint">{t(d.note)}</p>}</div>{d.status && <Badge status={d.status}>{t(DOC_STATUS[d.status])}</Badge>}</li>)}</ul>{user && <Link to="/documents">{t({ en: 'Manage my documents', hi: 'मेरे दस्तावेज़ देखें' })}</Link>}
    {s.how_to_apply.length > 0 && <><h2>{t({ en: 'How to apply', hi: 'आवेदन कैसे करें' })}</h2><ol>{s.how_to_apply.map((h, i) => <li key={i}>{t(h)}</li>)}</ol></>}
    <h2>{t({ en: 'Sources', hi: 'स्रोत' })}</h2>{s.department && <p>{t(s.department)}</p>}{s.verification.status === 'official_extract' && <p className="hint">{t({ en: 'These details were read from search extracts of official pages, not checked line by line. Confirm on the portal before applying.', hi: 'यह जानकारी आधिकारिक पन्नों के खोज-अंशों से ली गई है, हर पंक्ति नहीं जाँची गई। आवेदन से पहले पोर्टल पर पुष्टि करें।' })}</p>}<Sources s={s} />
    {user && s.sources.length > 0 && <><button className="btn small" disabled={a.busy} onClick={() => a.run(async () => setSrc((await api(`/schemes/${s.id}/check-sources`, { method: 'POST', body: {} })).items))}>{t(a.busy ? { en: 'Please wait', hi: 'कृपया रुकें' } : { en: 'Check official pages now', hi: 'आधिकारिक पन्ने अभी जाँचें' })}</button>{checked.length > 0 && <ul className="plain" role="status">{checked.map(c => <li key={c.url}><small>{new URL(c.url).hostname}: {t(CH[c.status])}</small></li>)}</ul>}</>}
  </Page>;
}

export function Compare() {
  const { t, date } = useApp();
  const [sp] = useSearchParams();
  const q = useLoad(`/schemes/compare?ids=${encodeURIComponent(sp.get('ids') || '')}`);
  const list = xs => <ul>{xs.map((x, i) => <li key={i}>{x}</li>)}</ul>;
  return <Page wide title={{ en: 'Compare schemes', hi: 'योजनाओं की तुलना' }} back={{ to: '/schemes', label: { en: 'All schemes', hi: 'सभी योजनाएँ' } }}><Async q={q}>{d => {
    const rows = [
      [{ en: 'For whom', hi: 'किसके लिए' }, s => t(s.description)], [{ en: 'Benefit', hi: 'लाभ' }, s => t(s.benefit?.text) || t({ en: 'Not confirmed', hi: 'पुष्टि नहीं' })],
      [{ en: 'Conditions', hi: 'शर्तें' }, s => list(s.eligibility.map(e => `${t(e.label)}${e.confirmed ? '' : ` (${t({ en: 'not confirmed', hi: 'पुष्टि नहीं' })})`}`))],
      ...(d.items.some(s => s.eligibility_result) ? [[{ en: 'Your result', hi: 'आपका नतीजा' }, s => <Badge status={s.eligibility_result.status}>{t(s.eligibility_result.status_label)}</Badge>]] : []),
      [{ en: 'Documents', hi: 'दस्तावेज़' }, s => list(s.required_docs.filter(x => !x.optional).map(x => t(x.label)))], [{ en: 'How to apply', hi: 'आवेदन कैसे करें' }, s => list(s.how_to_apply.map(t))],
      [{ en: 'Last date', hi: 'अंतिम तिथि' }, s => (s.deadline ? date(s.deadline.date) : t({ en: 'No verified date. Check the portal.', hi: 'सत्यापित तारीख़ नहीं। पोर्टल देखें।' }))], [{ en: 'Information', hi: 'जानकारी' }, s => <Verified v={s.verification} />],
      [{ en: 'Official portal', hi: 'आधिकारिक पोर्टल' }, s => (s.apply_url ? <Ext href={s.apply_url}>{new URL(s.apply_url).hostname}</Ext> : '-')],
    ];
    return <><p className="notice">{t(d.comparable_amounts ? { en: 'These benefits are the same kind of payment, so the amounts can be compared.', hi: 'ये एक ही तरह के भुगतान हैं, इसलिए राशि की तुलना की जा सकती है।' } : { en: 'These benefits are of different kinds, or an amount is not confirmed. Do not compare the amounts directly.', hi: 'ये अलग-अलग तरह के लाभ हैं या किसी राशि की पुष्टि नहीं है। राशि की सीधी तुलना न करें।' })}</p>
      <div className="scroll" tabIndex={0} role="region" aria-label={t({ en: 'Comparison table', hi: 'तुलना तालिका' })}><table className="cmp"><thead><tr><td />{d.items.map(s => <th key={s.id} scope="col"><Link to={`/schemes/${s.id}`}>{t(s.name)}</Link></th>)}</tr></thead><tbody>{rows.map(([l, f]) => <tr key={l.en}><th scope="row">{t(l)}</th>{d.items.map(s => <td key={s.id}>{f(s)}</td>)}</tr>)}</tbody></table></div></>;
  }}</Async></Page>;
}
