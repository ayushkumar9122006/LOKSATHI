import { Link } from 'react-router-dom';
import { useApp, useLoad } from '../context.jsx';
import { Async, Badge, Empty, Icon, Page, SchemeRow } from '../components/ui.jsx';
import { DemoButton } from './Auth.jsx';

function Landing() {
  const { t, meta } = useApp();
  return <div className="page wide">
    <section className="hero"><h1>{t({ en: 'Find government help that fits you', hi: 'आपके लिए सही सरकारी योजना खोजें' })}</h1>
      <p className="lead">{t({ en: 'Making public services easier for everyone. Answer a few questions to see schemes for people living in Bihar, what documents you need and how to apply.', hi: 'सबके लिए आसान सरकारी सेवाएँ। कुछ सवालों के जवाब दें और देखें कि बिहार के लोगों के लिए कौन-सी योजनाएँ हैं, क्या दस्तावेज़ चाहिए और आवेदन कैसे करें।' })}</p>
      <div className="bar"><Link className="btn primary big" to="/eligibility">{t({ en: 'Check my eligibility', hi: 'मेरी पात्रता जाँचें' })}</Link><Link className="btn big" to="/schemes">{t({ en: 'Browse schemes', hi: 'योजनाएँ देखें' })}</Link>{meta.demo_enabled && <DemoButton />}</div>
      <p className="hint">{t({ en: 'Free. No account and no Aadhaar number needed to check.', hi: 'मुफ़्त। जाँच के लिए खाता या आधार नंबर नहीं चाहिए।' })}</p></section>
    <section><h2>{t({ en: 'Schemes for', hi: 'किसके लिए' })}</h2><ul className="pick">{Object.entries(meta.beneficiaries).map(([k, l]) => <li key={k}><Link to={`/schemes?beneficiary=${k}`}>{t(l)}<Icon name="arrow" size={18} /></Link></li>)}</ul></section>
    <section><h2>{t({ en: 'How LOKSATHI helps', hi: 'लोकसाथी कैसे मदद करता है' })}</h2><ol className="how">
      <li><strong>{t({ en: 'Check', hi: 'जाँचें' })}</strong>{t({ en: 'See each condition and whether you meet it, with the official source.', hi: 'हर शर्त देखें और जानें कि आप उसे पूरा करते हैं या नहीं, आधिकारिक स्रोत के साथ।' })}</li>
      <li><strong>{t({ en: 'Prepare', hi: 'तैयारी करें' })}</strong>{t({ en: 'Know which documents are missing or too old before you apply.', hi: 'आवेदन से पहले जानें कि कौन-सा दस्तावेज़ नहीं है या पुराना है।' })}</li>
      <li><strong>{t({ en: 'Follow up', hi: 'नज़र रखें' })}</strong>{t({ en: 'Record your status, get reminders, and get help if you are rejected.', hi: 'स्थिति दर्ज करें, याद दिलाई जाए, और अस्वीकृत होने पर मदद लें।' })}</li></ol></section>
  </div>;
}

const EVENTS = { profile_updated: { en: 'You updated your profile', hi: 'आपने प्रोफ़ाइल बदली' }, document_added: { en: 'You added a document', hi: 'आपने दस्तावेज़ जोड़ा' }, document_declared: { en: 'You marked a document as in hand', hi: 'आपने बताया कि दस्तावेज़ आपके पास है' }, document_confirmed: { en: 'You confirmed a document', hi: 'आपने दस्तावेज़ की पुष्टि की' }, created: { en: 'Application added', hi: 'आवेदन जोड़ा गया' }, rejection_analysed: { en: 'Rejection reviewed', hi: 'अस्वीकृति देखी गई' } };

function Dashboard() {
  const { t, user, date, meta } = useApp();
  const q = useLoad('/dashboard');
  const name = user.name ? (user.is_demo ? t({ en: 'Demo Citizen', hi: 'डेमो नागरिक' }) : user.name.split(' ')[0]) : '';
  return <Page wide title={{ en: name ? `Namaste, ${name}` : 'Namaste', hi: name ? `नमस्ते, ${name}` : 'नमस्ते' }}><Async q={q} rows={5}>{d => <div className="dash">
    <section className="next"><h2>{t({ en: 'What to do next', hi: 'अब क्या करें' })}</h2>
      {d.plan.length ? <ol className="plan">{d.plan.map((p, i) => <li key={p.key}><Link to={p.to}><span className="n">{i + 1}</span><span className="grow"><strong>{t(p.title)}</strong><small>{t(p.why)}</small></span><Icon name="arrow" /></Link></li>)}</ol> : <p>{t({ en: 'Nothing is pending. Look for more schemes when you are ready.', hi: 'अभी कुछ बाक़ी नहीं। जब चाहें और योजनाएँ देखें।' })}</p>}
      <Link to="/applications#plan">{t({ en: 'See the full plan', hi: 'पूरी योजना देखें' })}</Link></section>
    <aside>
      {d.completion.percent < 100 && <div className="panel"><h2>{t({ en: 'Your profile', hi: 'आपकी प्रोफ़ाइल' })}</h2><div className="meter" role="img" aria-label={`${d.completion.percent}%`}><span style={{ width: `${d.completion.percent}%` }} /></div><p>{t({ en: `${d.completion.done} of ${d.completion.total} answered`, hi: `${d.completion.total} में से ${d.completion.done} जवाब` })}</p><Link to="/profile">{t({ en: 'Complete profile', hi: 'प्रोफ़ाइल पूरी करें' })}</Link></div>}
      {d.notifications.length > 0 && <div className="panel"><h2>{t({ en: 'New notifications', hi: 'नई सूचनाएँ' })}</h2><ul className="plain">{d.notifications.map(n => <li key={n.id}><Link to={n.action?.to || '/notifications'}>{t(n.title)}</Link></li>)}</ul></div>}
      {d.deadlines.length > 0 && <div className="panel"><h2>{t({ en: 'Dates', hi: 'तारीख़ें' })}</h2><ul className="plain">{d.deadlines.map((x, i) => <li key={i}><strong>{date(x.date)}</strong> <Link to={x.to}>{t(x.name)}</Link><small>{t(x.official ? { en: 'Official last date', hi: 'आधिकारिक अंतिम तिथि' } : { en: 'Date you entered', hi: 'आपकी डाली तारीख़' })}</small></li>)}</ul></div>}
      {d.missing_documents.length > 0 && <div className="panel"><h2>{t({ en: 'Missing documents', hi: 'बाक़ी दस्तावेज़' })}</h2><p>{d.missing_documents.map(m => t(m.label)).join(', ')}</p><Link to="/documents">{t({ en: 'Add documents', hi: 'दस्तावेज़ जोड़ें' })}</Link></div>}
      {d.recent.length > 0 && <div className="panel"><h2>{t({ en: 'Recent activity', hi: 'हाल की गतिविधि' })}</h2><ul className="plain">{d.recent.slice(0, 4).map(e => <li key={e.id}>{e.kind === 'transition' ? `${t(e.scheme_name)}: ${t(meta.app_states[e.state]?.label)}` : t(EVENTS[e.kind]) || e.kind}<small>{date(e.created_at)}</small></li>)}</ul></div>}
    </aside>
    <section><h2>{t({ en: 'Schemes for you', hi: 'आपके लिए योजनाएँ' })}</h2>{d.potentially_eligible_count > 0 && <p>{t({ en: `You may be eligible for ${d.potentially_eligible_count} scheme(s).`, hi: `आप ${d.potentially_eligible_count} योजनाओं के लिए पात्र हो सकते हैं।` })}</p>}
      {d.recommended.length ? <ul className="rows">{d.recommended.map(r => <SchemeRow key={r.scheme.id} s={r.scheme} status={{ key: r.eligibility.status, label: r.eligibility.status_label }} extra={<span className="hint">{t({ en: `${r.eligibility.counts.passed} of ${r.eligibility.counts.total} conditions match`, hi: `${r.eligibility.counts.total} में से ${r.eligibility.counts.passed} शर्तें मेल` })}</span>} />)}</ul> : <Empty title={t({ en: 'No matches yet', hi: 'अभी कोई मेल नहीं' })} to="/profile" action={t({ en: 'Update profile', hi: 'प्रोफ़ाइल बदलें' })}>{t({ en: 'Add more details to your profile, or browse all schemes.', hi: 'प्रोफ़ाइल में और जानकारी जोड़ें या सभी योजनाएँ देखें।' })}</Empty>}
      <Link to="/schemes?view=foryou">{t({ en: 'See all matches', hi: 'सभी मेल देखें' })}</Link></section>
    <section><h2>{t({ en: 'Active applications', hi: 'चालू आवेदन' })}</h2>{d.active_applications.length ? <ul className="rows">{d.active_applications.map(a => <li className="row" key={a.id}><div className="grow"><h3><Link to={`/applications/${a.id}`}>{t(a.scheme_name)}</Link></h3><Badge>{t(a.state_label)}</Badge></div></li>)}</ul> : <p>{t({ en: 'None yet. Open a scheme and choose "Start application".', hi: 'अभी कोई नहीं। कोई योजना खोलकर "आवेदन शुरू करें" चुनें।' })}</p>}</section>
  </div>}</Async></Page>;
}
export default function Home() { const { user } = useApp(); return user ? <Dashboard /> : <Landing />; }
