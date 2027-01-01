import { GRIEVANCE_CHANNELS, docLabel } from '../catalog.js';
import { explain } from '../services/schemes.js';
import { readiness } from '../services/readiness.js';
import { normalizeProfile } from '../engine/eligibility.js';

const L = (en, hi) => ({ en, hi });
// Ordered from specific to general; each reason knows which facts can support or contradict it.
export const REASONS = [
  { code: 'income', re: /income (?:limit|exceed|is (?:more|above|higher))|exceed\w* .{0,30}income|income .{0,30}(?:exceed|above|more than|over)|आय .{0,30}(?:अधिक|ज़्यादा|ज्यादा|सीमा)/i, field: 'annual_income', docs: ['income_certificate'], text: L('The department says your family income is above the limit.', 'विभाग के अनुसार आपके परिवार की आय सीमा से अधिक है।'), next: [L('Compare the income on your certificate with the scheme limit.', 'प्रमाण पत्र की आय और योजना की सीमा मिलाएँ।'), L('If the certificate is old or wrong, apply for a corrected one at the RTPS counter.', 'प्रमाण पत्र पुराना या ग़लत हो तो RTPS काउंटर पर सही करवाएँ।')] },
  { code: 'expired_document', re: /expired|not valid|validity|out ?dated|old certificate|वैधता|पुराना प्रमाण|मान्य नहीं/i, docs: [], text: L('A document was expired or not dated within the allowed period.', 'कोई दस्तावेज़ पुराना था या तय अवधि का नहीं था।'), next: [L('Get a fresh certificate and check its issue date against the notice.', 'नया प्रमाण पत्र बनवाएँ और उसकी तारीख़ सूचना से मिलाएँ।')] },
  { code: 'name_mismatch', re: /name .{0,40}(?:mismatch|not match|differ)|mismatch .{0,30}name|नाम .{0,30}(?:मेल|अलग|भिन्न|मिलान)/i, docs: ['aadhaar_masked', 'bank_passbook'], text: L('Your name is not the same on all documents.', 'आपका नाम सभी दस्तावेज़ों में एक जैसा नहीं है।'), next: [L('Find which document has the different spelling and get that one corrected.', 'देखें किस दस्तावेज़ में नाम अलग है और उसे सुधरवाएँ।')] },
  { code: 'bank_aadhaar', re: /aadhaar .{0,30}(?:seed|link)|npci|bank account|ifsc|dbt|बैंक खाता|आधार .{0,20}(?:सीड|लिंक|जुड़)/i, docs: ['bank_passbook'], text: L('There is a problem with your bank account or its link with Aadhaar.', 'बैंक खाते या उसके आधार से जुड़ने में समस्या है।'), next: [L('Ask your bank to link (seed) Aadhaar for direct benefit transfer and take a receipt.', 'बैंक से खाते को DBT के लिए आधार से जुड़वाएँ और रसीद लें।')] },
  { code: 'duplicate', re: /duplicate|already (?:applied|receiv|avail)|another scheme|दोहरा|पहले से (?:लाभ|आवेदन)/i, docs: [], text: L('The department says you already applied or already receive a benefit.', 'विभाग के अनुसार आप पहले आवेदन कर चुके हैं या लाभ ले रहे हैं।'), next: [L('Check whether an earlier application exists on the portal. If not, ask for its number in writing.', 'पोर्टल पर देखें कि पुराना आवेदन है या नहीं। न हो तो उसका नंबर लिखित में माँगें।')] },
  { code: 'age', re: /\bage\b|over ?age|under ?age|date of birth|उम्र|आयु|जन्म तिथि/i, field: 'age', docs: ['class10_certificate', 'aadhaar_masked'], text: L('The problem is about your age or date of birth.', 'समस्या आपकी उम्र या जन्म तिथि से जुड़ी है।'), next: [L('Check that your date of birth is the same on every document.', 'सभी दस्तावेज़ों में जन्म तिथि एक जैसी है या नहीं, देखें।')] },
  { code: 'residence', re: /domicile|residen|not .{0,20}bihar|निवास|आवासीय/i, field: 'state', docs: ['residence_certificate'], text: L('The department is not satisfied with your proof of residence.', 'विभाग आपके निवास प्रमाण से संतुष्ट नहीं है।'), next: [L('Attach a valid residence certificate from the RTPS counter.', 'RTPS काउंटर से बना मान्य निवास प्रमाण पत्र लगाएँ।')] },
  { code: 'category', re: /caste|category|जाति|वर्ग/i, field: 'category', docs: ['caste_certificate'], text: L('The problem is about your caste or category certificate.', 'समस्या जाति या वर्ग प्रमाण पत्र से जुड़ी है।'), next: [L('Check that the certificate is from the right office and matches the category in the form.', 'देखें कि प्रमाण पत्र सही कार्यालय का है और फ़ॉर्म के वर्ग से मेल खाता है।')] },
  { code: 'marks', re: /marks|percentage|percentile|attendance|अंक|उपस्थिति/i, docs: ['marksheet'], text: L('The problem is about marks or attendance.', 'समस्या अंकों या उपस्थिति से जुड़ी है।'), next: [L('Compare your mark sheet with the marks rule in the scheme guidelines.', 'अंक पत्र को योजना के अंक नियम से मिलाएँ।')] },
  { code: 'deadline', re: /last date|after .{0,20}(?:deadline|date)|late submission|अंतिम तिथि|देर से/i, docs: [], text: L('The application reached the department after the last date.', 'आवेदन अंतिम तिथि के बाद पहुँचा।'), next: [L('Check the portal for a reopened window or the next session.', 'पोर्टल पर दोबारा खुलने या अगले सत्र की जानकारी देखें।')] },
  { code: 'missing_document', re: /not (?:attached|uploaded|submitted|enclosed|provided|found)|missing|incomplete|unclear|illegible|blur|not (?:readable|legible)|संलग्न नहीं|अपलोड नहीं|अधूरा|अस्पष्ट|नहीं मिला/i, docs: [], text: L('A document or detail was missing or not readable.', 'कोई दस्तावेज़ या जानकारी नहीं थी या साफ़ नहीं थी।'), next: [L('Upload a clear copy of the missing document and check every field again.', 'छूटे दस्तावेज़ की साफ़ प्रति लगाएँ और हर जानकारी दोबारा जाँचें।')] },
];

const DOC_WORDS = { income_certificate: /income cert|आय प्रमाण/i, caste_certificate: /caste cert|जाति प्रमाण/i, residence_certificate: /(?:residen\w*|domicile) cert|निवास प्रमाण/i, bank_passbook: /passbook|पासबुक/i, marksheet: /mark ?sheet|अंक पत्र/i, bonafide_certificate: /bona ?fide|बोनाफाइड/i, fee_receipt: /fee receipt|फ़ीस|फीस/i, disability_certificate: /disability cert|दिव्यांगता प्रमाण/i };

export function analyseRejection({ text, scheme, profile, docs, application }) {
  const found = REASONS.filter(r => r.re.test(text)).slice(0, 3);
  const named = Object.keys(DOC_WORDS).filter(t => DOC_WORDS[t].test(text));
  const p = normalizeProfile(profile || {});
  const ev = scheme ? explain(scheme, profile) : null;
  const ready = scheme ? readiness(scheme, docs) : null;

  const reasons = found.map(r => {
    let finding = null;
    const check = r.field && ev?.checks.find(c => c.field === r.field);
    if (check?.outcome === 'passed') finding = { stance: 'contradicts', ...L(`Your profile meets this condition (${check.label.en}). The department may have used a different figure or document.`, `आपकी प्रोफ़ाइल यह शर्त पूरी करती है (${check.label.hi})। विभाग ने शायद दूसरा आँकड़ा या दस्तावेज़ देखा।`) };
    else if (check?.outcome === 'failed') finding = { stance: 'supports', ...L(`Your profile also does not meet this condition (${check.label.en}). An appeal may not help unless your details are wrong here.`, `आपकी प्रोफ़ाइल भी यह शर्त पूरी नहीं करती (${check.label.hi})। यहाँ जानकारी ग़लत न हो तो अपील से शायद लाभ न हो।`) };
    else if (r.field) finding = { stance: 'unknown', ...L('We do not have enough confirmed information to compare.', 'तुलना के लिए पुष्ट जानकारी कम है।') };
    return { code: r.code, text: r.text, finding, next: r.next };
  });

  const evidence = [...new Set([...found.flatMap(r => r.docs), ...named])].map(type => {
    const item = ready?.items.find(i => i.type === type);
    const own = docs.find(d => d.doc_type === type);
    const status = item?.status || (own ? own.status : 'missing');
    return { type, label: docLabel(type), status };
  });

  const nextSteps = reasons.length ? reasons.flatMap(r => r.next) : [L('The reason is not clear from this text. Ask the office for the exact reason in writing.', 'इस लिखावट से कारण साफ़ नहीं है। कार्यालय से सही कारण लिखित में माँगें।')];
  const main = scheme?.state === 'BR' ? ['bihar_lok_shikayat', 'cpgrams'] : ['cpgrams'];
  const known = !scheme || scheme.state === 'BR' || scheme.state === 'IN';
  return {
    understood: reasons.length > 0, reasons, evidence, next_steps: nextSteps,
    eligibility: ev ? { status: ev.status, status_label: ev.status_label, summary: ev.summary, sources: ev.sources } : null,
    channels: (known ? main : ['cpgrams']).map(k => ({ key: k, ...GRIEVANCE_CHANNELS[k] })),
    disclaimer: L('This is general information, not legal advice. Time limits for appeal differ: check your rejection letter or ask the office.', 'यह सामान्य जानकारी है, क़ानूनी सलाह नहीं। अपील की समय सीमा अलग-अलग होती है: पत्र में देखें या कार्यालय से पूछें।'),
    context: { applicant: p.name || null, district: p.district || null, app_number: application?.app_number || null, applied_on: application?.applied_on || null },
  };
}

const EN_DOC = e => e.label.en.toLowerCase();
export function draftLetter({ analysis, scheme, text, language = 'en' }) {
  const c = analysis.context;
  const hi = language === 'hi';
  const blank = hi ? '[यहाँ भरें]' : '[fill in]';
  const name = scheme ? scheme.name[hi ? 'hi' : 'en'] : blank;
  const have = analysis.evidence.filter(e => ['confirmed', 'declared'].includes(e.status));
  const contradicts = analysis.reasons.filter(r => r.finding?.stance === 'contradicts');
  const quote = text.replace(/\s+/g, ' ').slice(0, 400);
  if (hi) return [
    `सेवा में,\n${scheme?.department?.hi || 'संबंधित विभाग'}`, `विषय: ${name} के आवेदन की अस्वीकृति पर पुनर्विचार का अनुरोध`,
    `महोदय / महोदया,`, `मेरा नाम ${c.applicant || blank} है। मैं ${c.district || blank} ज़िले का/की निवासी हूँ। मैंने ${name} के लिए आवेदन किया था।`,
    `आवेदन संख्या: ${c.app_number || blank}\nआवेदन की तारीख़: ${c.applied_on || blank}`, `अस्वीकृति का बताया गया कारण:\n"${quote}"`,
    contradicts.length ? 'मेरी जानकारी के अनुसार मैं यह शर्त पूरी करता/करती हूँ। कृपया बताएँ कि किस दस्तावेज़ या आँकड़े के आधार पर निर्णय लिया गया।' : 'कृपया अस्वीकृति का सटीक कारण और उसे ठीक करने का तरीक़ा लिखित में बताएँ।',
    have.length ? `मैं ये दस्तावेज़ दे सकता/सकती हूँ: ${have.map(e => e.label.hi).join(', ')}।` : `संलग्न दस्तावेज़: ${blank}`,
    'अनुरोध है कि मेरे आवेदन की दोबारा जाँच की जाए।', `भवदीय,\n${c.applicant || blank}\nमोबाइल: ${blank}\nतारीख़: ${blank}`,
  ].join('\n\n');
  return [
    `To,\n${scheme?.department?.en || 'The concerned department'}`, `Subject: Request to review the rejection of my application under ${name}`,
    'Sir / Madam,', `My name is ${c.applicant || blank} and I live in ${c.district || blank} district. I applied under ${name}.`,
    `Application number: ${c.app_number || blank}\nDate of application: ${c.applied_on || blank}`, `The reason given for rejection was:\n"${quote}"`,
    contradicts.length ? 'To the best of my knowledge I meet this condition. Please tell me which document or figure the decision was based on.' : 'Please tell me in writing the exact reason for rejection and how I can correct it.',
    have.length ? `I can provide these documents: ${have.map(EN_DOC).join(', ')}.` : `Documents attached: ${blank}`,
    'I request you to review my application again.', `Yours faithfully,\n${c.applicant || blank}\nMobile: ${blank}\nDate: ${blank}`,
  ].join('\n\n');
}
