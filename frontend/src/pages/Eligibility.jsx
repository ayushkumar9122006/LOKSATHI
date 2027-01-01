import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context.jsx';
import { api } from '../api.js';
import { Badge, Checks, Empty, ErrorBox, FINAL, Field, Page, useAction } from '../components/ui.jsx';

const STEPS = [['state', 'district', 'dob', 'gender'], ['education_level', 'currently_studying', 'occupation'], ['annual_income', 'category', 'marital_status']];
const TITLES = [{ en: 'About you', hi: 'आपके बारे में' }, { en: 'Study and work', hi: 'पढ़ाई और काम' }, { en: 'Family', hi: 'परिवार' }];

export default function Eligibility() {
  const { t, meta, user } = useApp();
  const [step, setStep] = useState(0);
  const [p, set] = useState({ state: 'BR' });
  const [res, setRes] = useState(null);
  const a = useAction();
  const def = k => meta.profile_fields.find(f => f.key === k);
  const check = async profile => { const r = await a.run(() => api('/eligibility/check', { method: 'POST', body: { profile } })); if (r) { setRes(r.items); scrollTo(0, 0); } };
  const next = e => { e.preventDefault(); if (step < 2) { setStep(step + 1); scrollTo(0, 0); } else check(p); };
  const [saved, setSaved] = useState(false);
  if (res) {
    const by = k => res.filter(r => r.eligibility.status === k);
    const asks = [...new Set(by('more_info').flatMap(r => r.eligibility.ask_fields))].slice(0, 4);
    const groups = [['potentially_eligible', { en: 'You may be eligible', hi: 'आप पात्र हो सकते हैं' }], ['more_info', { en: 'We need more information', hi: 'और जानकारी चाहिए' }], ['cannot_verify', { en: 'We cannot confirm the rules', hi: 'नियमों की पुष्टि नहीं हो सकी' }], ['not_eligible', { en: 'Does not match', hi: 'मेल नहीं खातीं' }]];
    const fieldErr = a.error?.fields || {};
    return <Page title={{ en: 'Your results', hi: 'आपके नतीजे' }} lead={FINAL}>
      <div className="bar"><button className="btn" onClick={() => { setRes(null); setStep(0); }}>{t({ en: 'Change answers', hi: 'जवाब बदलें' })}</button>
        {user ? <button className="btn" disabled={a.busy || saved} onClick={() => a.run(async () => { await api('/profile', { method: 'PUT', body: { profile: Object.fromEntries(Object.entries(p).filter(([, v]) => v !== '')) } }); setSaved(true); })}>{t(saved ? { en: 'Saved to profile', hi: 'प्रोफ़ाइल में सहेजा' } : { en: 'Save answers to my profile', hi: 'जवाब प्रोफ़ाइल में सहेजें' })}</button> : <Link className="btn" to="/register">{t({ en: 'Create account to save', hi: 'सहेजने के लिए खाता बनाएँ' })}</Link>}</div><ErrorBox error={a.error} />
      {asks.length > 0 && <form className="panel" onSubmit={e => { e.preventDefault(); check(p); }}><h2>{t({ en: 'A few more questions', hi: 'कुछ और सवाल' })}</h2>{asks.map(k => <Field key={k} def={def(k)} value={p[k]} error={fieldErr[k]} onChange={v => set({ ...p, [k]: v })} />)}<button className="btn primary" disabled={a.busy}>{t({ en: 'Update results', hi: 'नतीजे अपडेट करें' })}</button></form>}
      {groups.map(([k, title]) => by(k).length > 0 && <section key={k}><h2>{t(title)} ({by(k).length})</h2><ul className="rows">{by(k).map(r => <li className="row" key={r.scheme.id}><div className="grow"><h3><Link to={`/schemes/${r.scheme.id}`}>{t(r.scheme.name)}</Link></h3><Badge status={k}>{t(r.eligibility.status_label)}</Badge><p>{t(r.eligibility.summary)}</p><details className="why"><summary>{t({ en: 'See each condition', hi: 'हर शर्त देखें' })}</summary><Checks result={r.eligibility} /></details></div></li>)}</ul></section>)}
      {!by('potentially_eligible').length && !by('more_info').length && <Empty title={t({ en: 'No clear match in our list', hi: 'हमारी सूची में साफ़ मेल नहीं' })}>{t({ en: 'Our list is limited. Please also ask at your block office or CSC.', hi: 'हमारी सूची सीमित है। प्रखंड कार्यालय या CSC पर भी पूछें।' })}</Empty>}
    </Page>;
  }
  return <Page title={{ en: 'Eligibility checker', hi: 'पात्रता जाँच' }} lead={{ en: 'Answer what you know and leave the rest blank. Nothing is saved unless you choose to.', hi: 'जो पता हो उसका जवाब दें, बाक़ी छोड़ दें। आपके कहे बिना कुछ सहेजा नहीं जाता।' }}>
    <form className="form" onSubmit={next}><h2>{step + 1}/3 · {t(TITLES[step])}</h2>
      {STEPS[step].map(k => <Field key={k} def={def(k)} value={p[k]} error={a.error?.fields?.[k]} onChange={v => set({ ...p, [k]: v })} />)}<ErrorBox error={a.error} />
      <div className="bar">{step > 0 && <button type="button" className="btn big" onClick={() => setStep(step - 1)}>{t({ en: 'Back', hi: 'पीछे' })}</button>}<button className="btn primary big" disabled={a.busy}>{t(step < 2 ? { en: 'Continue', hi: 'आगे बढ़ें' } : { en: 'Show results', hi: 'नतीजे देखें' })}</button></div></form>
  </Page>;
}
