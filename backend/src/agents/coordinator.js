import { runAgent, newRun, PermissionDenied } from './runtime.js';
import { understand } from './understand.js';
import { recommend, filterSchemes, card, detail } from '../services/schemes.js';
import { readiness } from '../services/readiness.js';
import { preparation } from '../services/applications.js';
import { loadCitizen, recommendations, buildPlan, doneActions } from '../services/citizen.js';
import { allSchemes } from '../services/schemes.js';
import { consentState } from '../services/auth.js';
import { FIELD, SCHEME_CATEGORIES } from '../catalog.js';
import { normalizeProfile, isMissing } from '../engine/eligibility.js';

const L = (en, hi) => ({ en, hi });
const link = (to, en, hi) => ({ to, label: L(en, hi) });

// Turns one message into a structured answer. The LLM never decides eligibility and never
// writes facts: every scheme, status, document and link below comes from the database.
export async function handleMessage({ user, message, contextScheme = null }) {
  const consent = consentState(user.consent_log);
  const run = newRun({ userId: user.id, grants: consent.assistant_data ? ['profile', 'documents', 'applications'] : [] });
  const schemes = await runAgent(run, 'scheme_research', () => allSchemes());
  const ids = schemes.map(s => s.id);
  const u = await runAgent(run, 'coordinator', usage => understand(message, { schemeIds: ids, fallbackLanguage: user.language, allowExternal: consent.external_ai, usage }), { timeoutMs: 45000 });
  const scheme = schemes.find(s => s.id === (u.scheme_id || (u.intent !== 'find_schemes' && ids.includes(contextScheme) ? contextScheme : null))) || null;

  const out = { language: u.language, intent: u.intent, text: null, schemes: [], documents: null, applications: null, checklist: null, plan: null, ask: [], proposed_profile: null, sources: [], next_steps: [], used_profile: false, needs_permission: false, context_scheme: scheme?.id || null };
  const finish = () => ({ ...out, trace: run.trace, run_id: run.id });

  let citizen = null;
  try {
    citizen = await runAgent(run, 'citizen_profile', () => loadCitizen(user.id));
    out.used_profile = true;
  } catch (err) { if (!(err instanceof PermissionDenied)) throw err; }

  const saved = citizen?.profile || {};
  const known = normalizeProfile(saved);
  const stated = { ...u.facts };
  if (stated.age && !isMissing(known.dob)) delete stated.age; // a saved date of birth is more exact
  const fresh = Object.fromEntries(Object.entries(stated).filter(([k, v]) => String(known[k] ?? '') !== String(v)));
  const profile = { ...saved, ...stated };
  const toSave = Object.fromEntries(Object.entries(fresh).filter(([k]) => k !== 'age'));
  if (Object.keys(toSave).length) out.proposed_profile = Object.entries(toSave).map(([k, v]) => ({ key: k, value: v, label: FIELD[k].label, value_label: FIELD[k].options?.find(o => o.value === v)?.label || L(k === 'annual_income' ? `₹${v.toLocaleString('en-IN')}` : String(v), k === 'annual_income' ? `₹${v.toLocaleString('en-IN')}` : String(v)) }));
  const needData = () => { out.needs_permission = true; out.text = L('To answer this I need to read your saved profile, documents and applications. You can allow this below and withdraw it any time in Settings.', 'इसका जवाब देने के लिए मुझे आपकी सहेजी प्रोफ़ाइल, दस्तावेज़ और आवेदन देखने होंगे। नीचे अनुमति दें; सेटिंग्स में कभी भी वापस ले सकते हैं।'); return finish(); };

  if (u.intent === 'applications') {
    if (!citizen) return needData();
    const apps = await runAgent(run, 'application_tracking', () => citizen.apps.filter(a => a.active));
    out.applications = apps;
    out.text = apps.length ? L(`You have ${apps.length} active application(s). The status shown is what you last recorded, not live data from the department.`, `आपके ${apps.length} आवेदन चल रहे हैं। दिखाई गई स्थिति वही है जो आपने दर्ज की है, विभाग की सीधी जानकारी नहीं।`) : L('You have no active applications here yet.', 'अभी आपका कोई चालू आवेदन नहीं है।');
    out.next_steps = [apps.length ? link('/applications', 'Open my applications', 'मेरे आवेदन खोलें') : link('/schemes', 'Find a scheme', 'योजना खोजें')];
    return finish();
  }
  if (u.intent === 'plan') {
    if (!citizen) return needData();
    const plan = await runAgent(run, 'application_preparation', async () => buildPlan(citizen, recommendations(citizen), await doneActions(user.id)));
    out.plan = plan.filter(p => !p.done).slice(0, 4);
    out.text = out.plan.length ? L('Here is what I suggest doing next, most important first.', 'आगे ये काम करें, सबसे ज़रूरी पहले।') : L('You are up to date. Nothing is pending.', 'सब पूरा है। अभी कुछ बाक़ी नहीं।');
    return finish();
  }
  if (u.intent === 'rejection') {
    const rejected = citizen?.apps.find(a => a.state === 'rejected' && (!scheme || a.scheme_id === scheme.id));
    out.text = L('I am sorry your application was rejected. Paste the rejection message or upload the letter, and I will explain the reason, check it against the scheme rules and draft a reply you can edit.', 'आपका आवेदन अस्वीकृत हुआ, इसका खेद है। अस्वीकृति का संदेश चिपकाएँ या पत्र अपलोड करें। मैं कारण समझाऊँगा, नियमों से मिलाऊँगा और जवाब का मसौदा बनाऊँगा।');
    out.next_steps = [link(rejected ? `/rejection?application=${rejected.id}` : '/rejection', 'Get help with a rejection', 'अस्वीकृति में मदद लें')];
    return finish();
  }
  if (['documents_needed', 'my_documents', 'prepare'].includes(u.intent)) {
    const target = scheme || (citizen?.apps.filter(a => a.active).length === 1 ? schemes.find(s => s.id === citizen.apps.find(a => a.active).scheme_id) : null);
    if (!target) {
      if (u.intent === 'my_documents' && !citizen) return needData();
      out.text = L('Which scheme is this for? The documents are different for each one. Pick a scheme or type its name.', 'यह किस योजना के लिए है? हर योजना के दस्तावेज़ अलग होते हैं। योजना चुनें या नाम लिखें।');
      const pool = u.topic ? filterSchemes(schemes, { state: known.state || stated.state || 'BR', category: u.topic }) : citizen ? recommendations(citizen).filter(r => !r.dismissed && r.eligibility.status !== 'not_eligible').map(r => schemes.find(s => s.id === r.scheme.id)) : [];
      out.schemes = pool.slice(0, 4).map(s => ({ scheme: card(s) }));
      out.next_steps = [link('/schemes', 'See all schemes', 'सभी योजनाएँ देखें')];
      return finish();
    }
    out.context_scheme = target.id;
    out.sources = target.sources || [];
    if (u.intent !== 'documents_needed' && !citizen) return needData();
    if (citizen) out.documents = { scheme: card(target), ...(await runAgent(run, 'document', () => readiness(target, citizen.docs))) };
    else out.documents = { scheme: card(target), items: detail(target).required_docs.map(d => ({ ...d, status: 'not_checked' })) };
    const n = target.name;
    if (u.intent === 'prepare') {
      const prep = await runAgent(run, 'application_preparation', () => preparation(target, profile, citizen.docs));
      const app = citizen.apps.find(a => a.scheme_id === target.id && a.active);
      out.text = prep.can_prepare ? L(`You have what you need to prepare ${n.en}. Review it and download your checklist.`, `${n.hi} की तैयारी के लिए सब मौजूद है। देखकर सूची डाउनलोड करें।`) : L(`Before preparing ${n.en}: ${prep.blockers.map(b => b.en).join(' ')}`, `${n.hi} से पहले: ${prep.blockers.map(b => b.hi).join(' ')}`);
      out.next_steps = [app ? link(`/prepare/${app.id}`, 'Open preparation', 'तैयारी खोलें') : link(`/schemes/${target.id}`, 'Start this application', 'यह आवेदन शुरू करें')];
      return finish();
    }
    const r = out.documents;
    out.text = citizen ? L(`${n.en} needs ${r.required} documents. You have ${r.ready} ready, ${r.missing + r.expired} missing or expired, and ${r.needs_verification} to check.`, `${n.hi} के लिए ${r.required} दस्तावेज़ चाहिए। ${r.ready} तैयार हैं, ${r.missing + r.expired} नहीं हैं या पुराने हैं, और ${r.needs_verification} जाँचने हैं।`) : L(`These documents are needed for ${n.en}.`, `${n.hi} के लिए ये दस्तावेज़ चाहिए।`);
    out.next_steps = [link('/documents', 'Add documents', 'दस्तावेज़ जोड़ें'), link(`/schemes/${target.id}`, 'View scheme', 'योजना देखें')];
    return finish();
  }
  if (u.intent === 'find_schemes') {
    const state = profile.state || 'BR';
    const pool = scheme ? [scheme] : u.topic ? filterSchemes(schemes, { state, category: u.topic }) : schemes;
    const recs = await runAgent(run, 'eligibility', () => recommend(pool, { ...profile, state: profile.state }, citizen?.docs || [], citizen?.marks || {}), { detail: { schemes: pool.length } });
    const shown = scheme ? recs : recs.filter(r => r.eligibility.status !== 'not_eligible' && !r.dismissed);
    const hidden = recs.length - shown.length;
    if (citizen && u.wants_documents) await runAgent(run, 'document', () => shown.forEach(r => { r.show_documents = true; }));
    out.schemes = shown.slice(0, 5).map(r => ({ scheme: r.scheme, eligibility: { status: r.eligibility.status, status_label: r.eligibility.status_label, summary: r.eligibility.summary, counts: r.eligibility.counts }, readiness: citizen ? r.readiness : null }));
    out.sources = shown.slice(0, 5).flatMap(r => r.eligibility.sources.slice(0, 1));
    const asks = {};
    shown.filter(r => r.eligibility.status === 'more_info').forEach(r => r.eligibility.ask_fields.forEach(f => { asks[f] = (asks[f] || 0) + 1; }));
    out.ask = Object.entries(asks).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([key]) => ({ key, label: FIELD[key]?.label || L(key, key) }));
    const count = s => shown.filter(r => r.eligibility.status === s).length;
    const topic = u.topic ? SCHEME_CATEGORIES[u.topic] : null;
    const may = count('potentially_eligible');
    const more = count('more_info');
    const unsure = count('cannot_verify');
    if (scheme && recs[0]) out.text = L(`${scheme.name.en}: ${recs[0].eligibility.summary.en}`, `${scheme.name.hi}: ${recs[0].eligibility.summary.hi}`);
    else if (!shown.length) out.text = L(`No ${topic ? topic.en.toLowerCase() : 'scheme'} in our list matches what you told me. Our list is limited, so also ask at your block office or CSC.`, `हमारी सूची में आपकी जानकारी से मेल खाती कोई ${topic ? topic.hi : 'योजना'} नहीं मिली। सूची सीमित है, इसलिए प्रखंड कार्यालय या CSC पर भी पूछें।`);
    else {
      const en = [may && `${may} you may be eligible for`, more && `${more} where I need more information`, unsure && `${unsure} whose rules I cannot confirm`].filter(Boolean).join(', ');
      const hi = [may && `${may} के लिए आप पात्र हो सकते हैं`, more && `${more} के लिए और जानकारी चाहिए`, unsure && `${unsure} के नियमों की पुष्टि नहीं है`].filter(Boolean).join(', ');
      out.text = L(`I found ${shown.length} option(s)${topic ? ` for ${topic.en.toLowerCase()}` : ''}: ${en}.${hidden ? ` I left out ${hidden} that do not match.` : ''}${out.ask.length ? ' Tell me the details below for a better answer.' : ''}`, `${topic ? `${topic.hi} के ` : ''}${shown.length} विकल्प मिले: ${hi}।${hidden ? ` ${hidden} मेल नहीं खाते, इसलिए नहीं दिखाए।` : ''}${out.ask.length ? ' सही जवाब के लिए नीचे की जानकारी बताएँ।' : ''}`);
    }
    out.next_steps = [out.ask.length ? link('/profile', 'Complete my profile', 'प्रोफ़ाइल पूरी करें') : null, shown.length > 1 ? link(`/compare?ids=${shown.slice(0, 3).map(r => r.scheme.id).join(',')}`, 'Compare these', 'इनकी तुलना करें') : link(scheme ? `/schemes/${scheme.id}` : '/schemes', scheme ? 'View scheme' : 'See all schemes', scheme ? 'योजना देखें' : 'सभी योजनाएँ देखें')].filter(Boolean);
    return finish();
  }
  out.text = L('I can help you find schemes, check documents, prepare an application, see your applications, or understand a rejection. For example: "Find scholarships for students from Bihar."', 'मैं योजनाएँ खोजने, दस्तावेज़ जाँचने, आवेदन तैयार करने, आवेदन देखने या अस्वीकृति समझने में मदद कर सकता हूँ। जैसे: "बिहार के छात्रों के लिए छात्रवृत्ति खोजें।"');
  return finish();
}
