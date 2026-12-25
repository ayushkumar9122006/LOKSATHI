import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp, useLoad } from '../context.jsx';
import { api } from '../api.js';
import { Async, Badge, Confirm, DOC_STATUS, Empty, ErrorBox, Field, Icon, Page, useAction } from '../components/ui.jsx';

function Add({ onChange }) {
  const { t, meta, user, setUser } = useApp();
  const nav = useNavigate();
  const file = useRef(null);
  const [type, setType] = useState('');
  const a = useAction();
  const types = Object.entries(meta.doc_types);
  const upload = f => a.run(async () => { const form = new FormData(); if (type) form.append('doc_type', type); form.append('file', f); const d = await api('/documents', { method: 'POST', form }); nav(`/documents/${d.id}`); }).finally(() => { if (file.current) file.current.value = ''; });
  const allow = () => a.run(async () => { const r = await api('/consents', { method: 'PUT', body: { key: 'store_documents', granted: true } }); setUser({ ...user, consents: r.consents }); });
  return <section className="panel"><h2>{t({ en: 'Add a document', hi: 'दस्तावेज़ जोड़ें' })}</h2>
    <Field def={{ type: 'select', empty: { en: 'Choose', hi: 'चुनें' }, label: { en: 'Which document?', hi: 'कौन-सा दस्तावेज़?' }, options: types.map(([value, d]) => ({ value, label: d.label })) }} value={type} onChange={v => { setType(v); a.setError(null); }} />
    {type && meta.doc_types[type].sensitive && <p className="notice">{t({ en: 'This is an identity document. You do not need to upload it here; "I have this at home" is enough.', hi: 'यह पहचान दस्तावेज़ है। इसे यहाँ अपलोड करना ज़रूरी नहीं; "यह मेरे पास है" काफ़ी है।' })}</p>}
    <div className="bar"><button className="btn" disabled={!type || a.busy} onClick={() => a.run(async () => { await api('/documents/declare', { method: 'POST', body: { doc_type: type } }); setType(''); onChange(); })}><Icon name="check" />{t({ en: 'I have this at home', hi: 'यह मेरे पास है' })}</button>
      {user.consents.store_documents ? <label className={`btn primary ${a.busy ? 'off' : ''}`}><Icon name="upload" />{t(a.busy ? { en: 'Reading your document', hi: 'दस्तावेज़ पढ़ा जा रहा है' } : { en: 'Upload a copy', hi: 'प्रति अपलोड करें' })}<input ref={file} className="sr" type="file" accept=".pdf,.jpg,.jpeg,.png" disabled={a.busy} onChange={e => e.target.files[0] && upload(e.target.files[0])} /></label> : <button className="btn" disabled={a.busy} onClick={allow}>{t({ en: 'Allow storing my documents', hi: 'दस्तावेज़ सहेजने की अनुमति दें' })}</button>}</div>
    <p className="hint" role="status">{t(a.busy ? { en: 'This can take up to a minute for photos.', hi: 'फ़ोटो पढ़ने में एक मिनट तक लग सकता है।' } : user.consents.store_documents ? { en: 'PDF, JPG or PNG, up to 8 MB. We read the details for you to check.', hi: 'PDF, JPG या PNG, 8 MB तक। हम जानकारी पढ़ेंगे, आप जाँचेंगे।' } : { en: 'To upload copies, allow us to store them privately in your account. You can delete them any time.', hi: 'प्रति अपलोड करने के लिए उन्हें आपके खाते में निजी रूप से सहेजने की अनुमति दें। कभी भी हटा सकते हैं।' })}</p>
    <ErrorBox error={a.error} />{a.error?.document_id && <Link to={`/documents/${a.error.document_id}`}>{t({ en: 'Open that document', hi: 'वह दस्तावेज़ खोलें' })}</Link>}</section>;
}
export function Documents() {
  const { t, date } = useApp();
  const q = useLoad('/documents');
  return <Page title={{ en: 'My documents', hi: 'मेरे दस्तावेज़' }} lead={{ en: 'Keep track of what you have. Only you can see these files.', hi: 'आपके पास क्या है, इसका हिसाब रखें। ये फ़ाइलें केवल आप देख सकते हैं।' }}><Add onChange={q.reload} />
    <Async q={q}>{d => d.items.length ? <ul className="rows">{d.items.map(x => <li className="row" key={x.id}><div className="grow"><h3><Link to={`/documents/${x.id}`}>{t(x.label)}</Link></h3><div className="tags"><Badge status={x.state}>{t(DOC_STATUS[x.state])}</Badge>{x.expires_on && <span className="hint">{t({ en: 'Valid until', hi: 'मान्य' })} {date(x.expires_on)}</span>}</div></div></li>)}</ul> : <Empty title={t({ en: 'No documents yet', hi: 'अभी कोई दस्तावेज़ नहीं' })}>{t({ en: 'Start with your income or residence certificate. Most schemes ask for them.', hi: 'आय या निवास प्रमाण पत्र से शुरू करें। ज़्यादातर योजनाओं में ये माँगे जाते हैं।' })}</Empty>}</Async></Page>;
}

const FIELDS = [['name', { en: 'Name on document', hi: 'दस्तावेज़ पर नाम' }], ['father_name', { en: "Father's name", hi: 'पिता का नाम' }], ['annual_income', { en: 'Annual income (₹)', hi: 'वार्षिक आय (₹)' }], ['certificate_number', { en: 'Certificate number', hi: 'प्रमाण पत्र संख्या' }], ['dob', { en: 'Date of birth', hi: 'जन्म तिथि' }], ['district', { en: 'District', hi: 'ज़िला' }], ['category', { en: 'Category', hi: 'वर्ग' }], ['ifsc', { en: 'IFSC code', hi: 'IFSC कोड' }], ['disability_percent', { en: 'Disability %', hi: 'दिव्यांगता %' }], ['aadhaar_last4', { en: 'Aadhaar, last 4 digits only', hi: 'आधार, केवल आख़िरी 4 अंक' }]];
const SHOW = { income_certificate: ['name', 'father_name', 'annual_income', 'certificate_number', 'district'], bank_passbook: ['name', 'ifsc'], caste_certificate: ['name', 'father_name', 'category', 'certificate_number', 'district'], residence_certificate: ['name', 'father_name', 'certificate_number', 'district'], disability_certificate: ['name', 'disability_percent', 'certificate_number'], aadhaar_masked: ['name', 'dob', 'aadhaar_last4'] };

function Edit({ d, setData }) {
  const { t, meta } = useApp();
  const nav = useNavigate();
  const [f, set] = useState(d.fields || {});
  const [x, setX] = useState({ doc_type: d.doc_type, issued_on: d.issued_on || '', expires_on: d.expires_on || '' });
  const [offer, setOffer] = useState(false);
  const a = useAction();
  const declared = d.status === 'declared';
  const shown = FIELDS.filter(([k]) => k in (d.fields || {}) || (SHOW[x.doc_type] || ['name', 'certificate_number']).includes(k));
  const src = k => { const m = d.field_meta?.[k]; if (!m) return null; if (m.source === 'citizen') return { en: 'Entered by you', hi: 'आपने लिखा' }; const p = Math.round(m.confidence * 100); return p < 70 ? { en: `Read from document, ${p}% sure. Please check.`, hi: `दस्तावेज़ से पढ़ा, ${p}% भरोसा। कृपया जाँचें।` } : { en: `Read from document, ${p}% sure`, hi: `दस्तावेज़ से पढ़ा, ${p}% भरोसा` }; };
  const save = e => { e.preventDefault(); a.run(async () => { const r = await api(`/documents/${d.id}`, { method: 'PATCH', body: { fields: Object.fromEntries(shown.map(([k]) => [k, f[k] ?? ''])), ...x, ...(declared ? {} : { confirm: true }) } }); setData(r); set(r.fields); setOffer(r.doc_type === 'income_certificate' && r.fields.annual_income); }); };
  return <><div className="tags"><Badge status={d.state}>{t(DOC_STATUS[d.state])}</Badge></div>{d.warnings.map(w => <p className="notice ask" key={w.code}>{t(w)}</p>)}
    <form className="form" onSubmit={save}>{!declared && d.status !== 'confirmed' && <p className="notice">{t({ en: 'A computer read these details and can make mistakes. Compare each one with your paper, correct it, then confirm.', hi: 'यह जानकारी कंप्यूटर ने पढ़ी है, ग़लती हो सकती है। हर एक को काग़ज़ से मिलाएँ, ठीक करें, फिर पुष्टि करें।' })}</p>}
      <Field def={{ type: 'select', label: { en: 'Type of document', hi: 'दस्तावेज़ का प्रकार' }, options: Object.entries(meta.doc_types).map(([value, y]) => ({ value, label: y.label })) }} value={x.doc_type} onChange={v => v && setX({ ...x, doc_type: v })} />
      {!declared && shown.map(([k, label]) => <Field key={k} def={{ label, type: k === 'dob' ? 'date' : k === 'annual_income' || k === 'disability_percent' ? 'number' : 'text', max: k === 'aadhaar_last4' ? 4 : 80, why: src(k) }} value={f[k]} onChange={v => set({ ...f, [k]: v })} />)}
      <Field def={{ type: 'date', label: { en: 'Date of issue', hi: 'जारी होने की तारीख़' }, optional: true }} value={x.issued_on} onChange={v => setX({ ...x, issued_on: v })} /><Field def={{ type: 'date', label: { en: 'Valid until', hi: 'कब तक मान्य' }, optional: true }} value={x.expires_on} onChange={v => setX({ ...x, expires_on: v })} />
      <ErrorBox error={a.error} />{offer && <p className="notice ok" role="status">{t({ en: `Confirmed. Use ₹${Number(offer).toLocaleString('en-IN')} as the income in your profile too?`, hi: `पुष्टि हुई। क्या ₹${Number(offer).toLocaleString('en-IN')} को प्रोफ़ाइल की आय भी बनाएँ?` })} <button type="button" className="btn small" onClick={() => a.run(async () => { await api('/profile', { method: 'PUT', body: { profile: { annual_income: offer } } }); setOffer(false); })}>{t({ en: 'Yes, update profile', hi: 'हाँ, प्रोफ़ाइल बदलें' })}</button></p>}
      <button className="btn primary big" disabled={a.busy}>{t(declared ? { en: 'Save', hi: 'सहेजें' } : { en: 'I checked, details are correct', hi: 'मैंने जाँच लिया, जानकारी सही है' })}</button></form>
    <div className="bar">{d.has_file && <a className="btn" href={`/api/documents/${d.id}/file`} target="_blank" rel="noopener noreferrer"><Icon name="doc" />{t({ en: 'Open my file', hi: 'मेरी फ़ाइल खोलें' })}</a>}<Confirm className="btn danger" label={t({ en: 'Delete', hi: 'हटाएँ' })} question={t({ en: 'Delete this document for good?', hi: 'यह दस्तावेज़ हमेशा के लिए हटाएँ?' })} yes={t({ en: 'Delete', hi: 'हटाएँ' })} onYes={() => a.run(async () => { await api(`/documents/${d.id}`, { method: 'DELETE' }); nav('/documents'); })} /></div></>;
}
export function DocumentDetail() {
  const { id } = useParams();
  const q = useLoad(`/documents/${id}`);
  return <Page title={q.data?.label || { en: 'Document', hi: 'दस्तावेज़' }} back={{ to: '/documents', label: { en: 'My documents', hi: 'मेरे दस्तावेज़' } }}><Async q={q}>{d => <Edit key={d.id} d={d} setData={q.setData} />}</Async></Page>;
}
