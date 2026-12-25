import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useApp, useLoad } from '../context.jsx';
import { api } from '../api.js';
import { Async, Badge, Confirm, DOC_STATUS, ErrorBox, Ext, Field, Icon, Loading, Page, useAction } from '../components/ui.jsx';

function Ask() {
  const { t, lang, date } = useApp();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [f, set] = useState({ text: '', application_id: sp.get('application') || '', scheme_id: '' });
  const [warn, setWarn] = useState([]);
  const apps = useLoad('/applications');
  const schemes = useLoad('/schemes?page_size=50');
  const old = useLoad('/rejections');
  const a = useAction();
  const read = file => a.run(async () => { const form = new FormData(); form.append('file', file); const r = await api('/rejections/read-letter', { method: 'POST', form }); set(p => ({ ...p, text: r.text })); setWarn(r.warnings); });
  const submit = e => { e.preventDefault(); a.run(async () => { const r = await api('/rejections', { method: 'POST', body: { text: f.text, application_id: f.application_id || undefined, scheme_id: f.scheme_id || undefined, language: lang } }); nav(`/rejection/${r.id}`); }); };
  if (!apps.data && !apps.error) return <Loading />;
  return <><form className="form" onSubmit={submit}>
    {apps.data?.items.length > 0 && <Field def={{ type: 'select', label: { en: 'Which application?', hi: 'कौन-सा आवेदन?' }, optional: true, options: apps.data.items.map(x => ({ value: String(x.id), label: x.scheme_name })) }} value={f.application_id} onChange={v => set({ ...f, application_id: v })} />}
    {!f.application_id && schemes.data && <Field def={{ type: 'select', label: { en: 'Which scheme?', hi: 'कौन-सी योजना?' }, optional: true, options: schemes.data.items.map(x => ({ value: x.id, label: x.name })) }} value={f.scheme_id} onChange={v => set({ ...f, scheme_id: v })} />}
    <Field def={{ type: 'textarea', rows: 6, max: 4000, label: { en: 'What does the rejection message say?', hi: 'अस्वीकृति के संदेश में क्या लिखा है?' }, why: { en: 'Paste the SMS, email or portal message, or upload the letter below.', hi: 'SMS, ईमेल या पोर्टल का संदेश चिपकाएँ, या नीचे पत्र अपलोड करें।' } }} value={f.text} onChange={v => set({ ...f, text: v })} />
    <label className={`btn ${a.busy ? 'off' : ''}`}><Icon name="upload" />{t(a.busy ? { en: 'Please wait', hi: 'कृपया रुकें' } : { en: 'Upload letter (photo or PDF)', hi: 'पत्र अपलोड करें (फ़ोटो या PDF)' })}<input className="sr" type="file" accept=".pdf,.jpg,.jpeg,.png" disabled={a.busy} onChange={e => { if (e.target.files[0]) read(e.target.files[0]); e.target.value = ''; }} /></label><p className="hint">{t({ en: 'The letter is read into the box above for you to check. The file is not kept.', hi: 'पत्र की लिखावट ऊपर आ जाएगी, जाँच लें। फ़ाइल सहेजी नहीं जाती।' })}</p>
    {warn.map(w => <p className="notice ask" key={w.code}>{t(w)}</p>)}<ErrorBox error={a.error} /><button className="btn primary big" disabled={a.busy || !f.text.trim()}>{t({ en: 'Explain this rejection', hi: 'अस्वीकृति समझाएँ' })}</button></form>
    {old.data?.items.length > 0 && <section><h2>{t({ en: 'Earlier', hi: 'पहले के' })}</h2><ul className="plain">{old.data.items.map(r => <li key={r.id}><Link to={`/rejection/${r.id}`}>{r.scheme_name ? t(r.scheme_name) : t({ en: 'Rejection', hi: 'अस्वीकृति' })}</Link><small>{date(r.created_at)}</small></li>)}</ul></section>}</>;
}
function Case({ r, setData }) {
  const { t } = useApp();
  const nav = useNavigate();
  const [draft, setDraft] = useState(r.draft);
  const [msg, setMsg] = useState(null);
  const a = useAction();
  const n = r.analysis;
  const copy = async () => { try { await navigator.clipboard.writeText(draft); setMsg({ en: 'Copied.', hi: 'कॉपी हुआ।' }); } catch { setMsg({ en: 'Could not copy. Select the text and copy it yourself.', hi: 'कॉपी नहीं हुआ। लिखावट चुनकर ख़ुद कॉपी करें।' }); } };
  return <>{r.scheme_name && <p className="lead">{t(r.scheme_name)}</p>}<blockquote>{r.reason_text}</blockquote>
    <h2>{t({ en: 'What it means', hi: 'इसका मतलब' })}</h2>{n.reasons.length ? n.reasons.map(x => <div className="reason" key={x.code}><p><strong>{t(x.text)}</strong></p>{x.finding && <p className={`notice ${x.finding.stance === 'contradicts' ? 'ok' : 'ask'}`}>{t(x.finding)}</p>}</div>) : <p>{t({ en: 'The message does not give a clear reason.', hi: 'संदेश में साफ़ कारण नहीं है।' })}</p>}
    {n.evidence.length > 0 && <><h2>{t({ en: 'Papers that can help', hi: 'काम आने वाले काग़ज़' })}</h2><ul className="docs">{n.evidence.map(e => <li key={e.type}><div className="grow">{t(e.label)}</div><Badge status={e.status}>{t(DOC_STATUS[e.status])}</Badge></li>)}</ul></>}
    <h2>{t({ en: 'What to do', hi: 'क्या करें' })}</h2><ol>{n.next_steps.map((s, i) => <li key={i}>{t(s)}</li>)}</ol>
    <h2>{t({ en: 'Where to complain', hi: 'शिकायत कहाँ करें' })}</h2><ul className="plain">{n.channels.map(c => <li key={c.key}><Ext href={c.url}>{t(c.name)}</Ext><p>{t(c.how)}</p></li>)}</ul><p className="notice">{t(n.disclaimer)}</p>
    {n.eligibility?.sources?.length > 0 && <p className="hint">{t({ en: 'Scheme rules from: ', hi: 'योजना के नियम: ' })}{n.eligibility.sources.map(s => <span key={s.url}><Ext href={s.url}>{s.title}</Ext> </span>)}</p>}
    <h2>{t({ en: 'Draft letter', hi: 'पत्र का मसौदा' })}</h2><Field def={{ type: 'textarea', rows: 18, max: 8000, label: { en: 'Edit before you use it. Fill the parts in [brackets].', hi: 'उपयोग से पहले बदलें। [कोष्ठक] वाले हिस्से भरें।' } }} value={draft} onChange={v => { setMsg(null); setDraft(v); }} /><ErrorBox error={a.error} />{msg && <p role="status" className="notice ok">{t(msg)}</p>}
    <div className="bar"><button className="btn primary" onClick={copy}>{t({ en: 'Copy letter', hi: 'पत्र कॉपी करें' })}</button><button className="btn" disabled={a.busy} onClick={() => a.run(async () => { setData(await api(`/rejections/${r.id}`, { method: 'PATCH', body: { draft } })); setMsg({ en: 'Saved.', hi: 'सहेजा गया।' }); })}>{t({ en: 'Save changes', hi: 'बदलाव सहेजें' })}</button><Confirm className="btn danger" label={t({ en: 'Delete', hi: 'हटाएँ' })} question={t({ en: 'Delete this review and letter?', hi: 'यह समीक्षा और पत्र हटाएँ?' })} yes={t({ en: 'Delete', hi: 'हटाएँ' })} onYes={() => a.run(async () => { await api(`/rejections/${r.id}`, { method: 'DELETE' }); nav('/rejection'); })} /></div><p className="hint">{t({ en: 'LOKSATHI never sends this for you.', hi: 'लोकसाथी इसे आपकी ओर से कभी नहीं भेजता।' })}</p></>;
}
export default function Rejection() {
  const { id } = useParams();
  const q = useLoad(id ? `/rejections/${id}` : null);
  return <Page key={id || 'new'} title={{ en: 'Rejection assistance', hi: 'अस्वीकृति में मदद' }} lead={id ? null : { en: 'Understand why you were rejected, what to correct and where to write.', hi: 'समझें कि आवेदन क्यों अस्वीकृत हुआ, क्या ठीक करें और कहाँ लिखें।' }} back={id ? { to: '/rejection', label: { en: 'Rejection assistance', hi: 'अस्वीकृति में मदद' } } : null}>{id ? <Async q={q}>{r => <Case key={r.id} r={r} setData={q.setData} />}</Async> : <Ask />}</Page>;
}
