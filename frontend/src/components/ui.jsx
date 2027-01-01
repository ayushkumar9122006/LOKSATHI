import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context.jsx';

const P = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', search: 'M11 4a7 7 0 105 12l4.5 4.5M11 4a7 7 0 015 12', check: 'M5 12.5l4.5 4.5L19 7.5', user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5',
  doc: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01', edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', shield: 'M12 3l8 3v6c0 5-3.500 7.500-8 9-4.500-1.500-8-4-8-9V6zM12 8v4.500M12 16h.01',
  chat: 'M4 5h16v11H10l-5 4v-4H4z', bell: 'M6 16V11a6 6 0 0112 0v5l1.500 2h-15zM10 21h4', gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4', x: 'M6 6l12 12M18 6L6 18', q: 'M9 9a3 3 0 115 2.200c-1 .8-2 1.300-2 2.800M12 17.500h.01', clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3.500 2', star: 'M12 3.500l2.700 5.600 6.100.8-4.500 4.200 1.100 6.100L12 17.200l-5.400 3 1.100-6.100L3.200 9.900l6.100-.8z', out: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', more: 'M5 12h.01M12 12h.01M19 12h.01', upload: 'M12 16V5M7 9.500L12 4.500l5 5M5 19.500h14', arrow: 'M5 12h14M13 6l6 6-6 6', compare: 'M7 4v16M17 4v16M3 8h8M13 8h8M3 14h8M13 14h8', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
};
export const Icon = ({ name, size = 20 }) => <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[name]} /></svg>;

const TONE = {
  potentially_eligible: ['ok', 'check'], more_info: ['ask', 'q'], not_eligible: ['no', 'x'], cannot_verify: ['mute', 'shield'],
  passed: ['ok', 'check'], failed: ['no', 'x'], unknown: ['ask', 'q'],
  confirmed: ['ok', 'check'], declared: ['ok', 'check'], needs_verification: ['ask', 'q'], low_confidence: ['ask', 'q'], maybe_outdated: ['ask', 'clock'], expired: ['no', 'clock'], missing: ['no', 'x'], not_checked: ['mute', 'doc'],
};
export const DOC_STATUS = {
  confirmed: { en: 'Ready, checked by you', hi: 'तैयार, आपने जाँचा' }, declared: { en: 'You have it at home', hi: 'आपके पास है' }, needs_verification: { en: 'Please check details', hi: 'जानकारी जाँचें' }, low_confidence: { en: 'Hard to read, check details', hi: 'साफ़ नहीं, जानकारी जाँचें' },
  maybe_outdated: { en: 'May be too old', hi: 'शायद पुराना है' }, expired: { en: 'Expired', hi: 'वैधता ख़त्म' }, missing: { en: 'Not added yet', hi: 'अभी नहीं है' }, not_checked: { en: 'Needed', hi: 'ज़रूरी' },
};
export const Badge = ({ status, children, tone }) => { const [c, i] = TONE[status] || [tone || 'mute', null]; return <span className={`badge ${c}`}>{i && <Icon name={i} size={15} />}{children}</span>; };

export function ErrorBox({ error, onRetry }) {
  const { t } = useApp();
  if (!error) return null;
  return <div className="notice no" role="alert"><p>{t(error.message) || t({ en: 'Something went wrong. Please try again.', hi: 'कुछ गड़बड़ हुई। फिर कोशिश करें।' })}</p>{onRetry && <button className="btn small" onClick={onRetry}>{t({ en: 'Try again', hi: 'फिर कोशिश करें' })}</button>}</div>;
}
export const Loading = ({ rows = 3 }) => { const { t } = useApp(); return <div className="skeleton" role="status"><span className="sr">{t({ en: 'Loading', hi: 'खुल रहा है' })}</span>{Array.from({ length: rows }, (_, i) => <div key={i} />)}</div>; };
export const Async = ({ q, rows, children }) => (q.error ? <ErrorBox error={q.error} onRetry={q.reload} /> : q.data ? children(q.data) : <Loading rows={rows} />);
export const Empty = ({ title, children, to, action }) => <div className="empty"><h3>{title}</h3>{children && <p>{children}</p>}{to && <Link className="btn primary" to={to}>{action}</Link>}</div>;

export function Page({ title, lead, back, children, wide }) {
  const { t } = useApp();
  const ref = useRef(null);
  const text = t(title);
  useEffect(() => { document.title = text ? `${text} · LOKSATHI` : 'LOKSATHI'; }, [text]);
  useEffect(() => { window.scrollTo(0, 0); ref.current?.focus({ preventScroll: true }); }, []);
  return <div className={wide ? 'page wide' : 'page'}>{back && <Link className="back" to={back.to}>← {t(back.label)}</Link>}<h1 ref={ref} tabIndex={-1}>{text}</h1>{lead && <p className="lead">{t(lead)}</p>}{children}</div>;
}
export const Ext = ({ href, children, className }) => { const { t } = useApp(); return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}<Icon name="out" size={16} /><span className="sr"> ({t({ en: 'opens in a new tab', hi: 'नए टैब में खुलेगा' })})</span></a>; };

export function Field({ def, value, onChange, error, hideWhy }) {
  const { t } = useApp();
  const id = useId();
  const props = { id, value: value ?? '', onChange: e => onChange(e.target.value), 'aria-invalid': !!error || undefined, 'aria-describedby': `${id}-d` };
  return <div className={error ? 'field bad' : 'field'}>
    <label htmlFor={id}>{t(def.label)}{def.optional && <span className="opt"> ({t({ en: 'optional', hi: 'वैकल्पिक' })})</span>}</label>
    {def.why && !hideWhy && <p className="hint">{t(def.why)}</p>}
    {def.type === 'select' ? <select {...props}><option value="">{t(def.empty || { en: 'Not answered', hi: 'जवाब नहीं दिया' })}</option>{def.options.map(o => <option key={o.value} value={o.value}>{t(o.label)}</option>)}</select>
      : def.type === 'textarea' ? <textarea rows={def.rows || 4} maxLength={def.max} {...props} />
        : <><input type={def.type === 'number' ? 'text' : def.type || 'text'} inputMode={def.type === 'number' ? 'numeric' : undefined} maxLength={def.type === 'number' ? 12 : def.max} autoComplete={def.autoComplete} list={def.suggestions ? `${id}-l` : undefined} max={def.maxDate} {...props} />{def.suggestions && <datalist id={`${id}-l`}>{def.suggestions.map(s => <option key={s} value={s} />)}</datalist>}</>}
    <p id={`${id}-d`} className="err">{error ? t(error) : ''}</p>
  </div>;
}

export function Checks({ result }) {
  const { t } = useApp();
  const text = { passed: { en: 'Matches', hi: 'मेल खाता है' }, failed: { en: 'Does not match', hi: 'मेल नहीं खाता' }, unknown: { en: 'Not known', hi: 'पता नहीं' } };
  return <><ul className="checks">{result.checks.map((c, i) => <li key={i}><Badge status={c.outcome}>{t(text[c.outcome])}</Badge><div>{t(c.label)}{c.reason && <p className="hint">{t(c.reason)}</p>}</div></li>)}</ul>
    {result.manual_conditions.length > 0 && <div className="manual"><h4>{t({ en: 'Check these yourself', hi: 'ये ख़ुद जाँचें' })}</h4><ul>{result.manual_conditions.map((m, i) => <li key={i}>{t(m)}</li>)}</ul></div>}</>;
}
export const FINAL = { en: 'This is guidance, not a decision. Only the department can approve an application.', hi: 'यह मार्गदर्शन है, फ़ैसला नहीं। आवेदन केवल विभाग मंज़ूर कर सकता है।' };

export function Verified({ v }) {
  const { t, date } = useApp();
  if (v.status === 'verified') return <Badge tone="ok"><Icon name="check" size={15} />{t({ en: 'Verified', hi: 'सत्यापित' })} {date(v.last_verified)}</Badge>;
  if (v.status === 'official_extract') return <Badge tone="mute">{t({ en: `From official sources, ${date(v.last_verified)}`, hi: `आधिकारिक स्रोतों से, ${date(v.last_verified)}` })}</Badge>;
  return <Badge tone="ask"><Icon name="shield" size={15} />{t({ en: 'Not verified', hi: 'सत्यापित नहीं' })}</Badge>;
}
export function Readiness({ r }) {
  const { t } = useApp();
  return <div className="ready"><div className="meter" role="img" aria-label={`${r.ready} / ${r.required}`}><span style={{ width: `${r.percent}%` }} /></div>
    <p><strong>{t({ en: `${r.ready} of ${r.required} required documents ready`, hi: `${r.required} में से ${r.ready} ज़रूरी दस्तावेज़ तैयार` })}</strong></p>
    <p className="hint">{t({ en: `Missing: ${r.missing}. Expired: ${r.expired}. To check: ${r.needs_verification}. A document counts as ready once you confirm its details or say you have it.`, hi: `बाक़ी: ${r.missing}। वैधता ख़त्म: ${r.expired}। जाँचने हैं: ${r.needs_verification}। जानकारी की पुष्टि करने या "मेरे पास है" बताने पर दस्तावेज़ तैयार माना जाता है।` })}</p></div>;
}
export const SchemeRow = ({ s, status, extra, children }) => { const { t, meta } = useApp(); return <li className="row"><div className="grow"><p className="over">{t(s.state === 'IN' ? { en: 'Central', hi: 'केंद्र' } : meta.states.find(x => x.value === s.state)?.label)}{s.category && ` · ${t(meta.categories[s.category])}`}</p><h3><Link to={`/schemes/${s.id}`}>{t(s.name)}</Link></h3><p>{t(s.benefit?.text) || t(s.description)}</p><div className="tags">{status && <Badge status={status.key}>{t(status.label)}</Badge>}{s.verification.status === 'unverified' && <Verified v={s.verification} />}{extra}</div></div>{children && <div className="acts">{children}</div>}</li>; };

export function Confirm({ label, question, yes, onYes, className = 'btn small danger' }) {
  const { t } = useApp();
  const [open, set] = useState(false);
  if (!open) return <button className={className} onClick={() => set(true)}>{label}</button>;
  return <div className="confirm" role="group" aria-label={question}><p>{question}</p><button className="btn small danger" autoFocus onClick={() => { set(false); onYes(); }}>{yes}</button><button className="btn small" onClick={() => set(false)}>{t({ en: 'Cancel', hi: 'रद्द करें' })}</button></div>;
}
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const run = async fn => { setBusy(true); setError(null); try { return await fn(); } catch (e) { setError(e?.message ? e : { message: null }); return undefined; } finally { setBusy(false); } };
  return { busy, error, run, setError };
}
