// Shared vocabulary: profile questions, document types and application states.
const L = (en, hi) => ({ en, hi });
const opt = (value, en, hi) => ({ value, label: L(en, hi) });
const YESNO = [opt('yes', 'Yes', 'हाँ'), opt('no', 'No', 'नहीं')];

export const DISTRICTS_BR = ['Araria', 'Arwal', 'Aurangabad', 'Banka', 'Begusarai', 'Bhagalpur', 'Bhojpur', 'Buxar', 'Darbhanga', 'East Champaran', 'Gaya', 'Gopalganj', 'Jamui', 'Jehanabad', 'Kaimur', 'Katihar', 'Khagaria', 'Kishanganj', 'Lakhisarai', 'Madhepura', 'Madhubani', 'Munger', 'Muzaffarpur', 'Nalanda', 'Nawada', 'Patna', 'Purnia', 'Rohtas', 'Saharsa', 'Samastipur', 'Saran', 'Sheikhpura', 'Sheohar', 'Sitamarhi', 'Siwan', 'Supaul', 'Vaishali', 'West Champaran'];

export const STATES = [opt('BR', 'Bihar', 'बिहार'), opt('RJ', 'Rajasthan', 'राजस्थान'), opt('OTHER', 'Another state', 'दूसरा राज्य')];

// group: basic = counts towards profile completion; extra = asked only when a scheme needs it.
export const PROFILE_FIELDS = [
  { key: 'name', group: 'basic', type: 'text', max: 100, label: L('Full name', 'पूरा नाम'), why: L('Printed on your application checklist.', 'आपकी आवेदन सूची पर छपता है।') },
  { key: 'dob', group: 'basic', type: 'date', label: L('Date of birth', 'जन्म तिथि'), why: L('Many schemes have an age limit.', 'कई योजनाओं में उम्र की सीमा होती है।') },
  { key: 'gender', group: 'basic', type: 'select', label: L('Gender', 'लिंग'), options: [opt('female', 'Female', 'महिला'), opt('male', 'Male', 'पुरुष'), opt('other', 'Other', 'अन्य')], why: L('Some schemes are only for women.', 'कुछ योजनाएँ केवल महिलाओं के लिए हैं।') },
  { key: 'state', group: 'basic', type: 'select', label: L('State where you live', 'आप किस राज्य में रहते हैं'), options: STATES, why: L('State schemes are for residents of that state.', 'राज्य की योजनाएँ उसी राज्य के निवासियों के लिए होती हैं।') },
  { key: 'district', group: 'basic', type: 'text', max: 60, suggestions: DISTRICTS_BR, label: L('District', 'ज़िला'), why: L('Tells you which office to visit.', 'इससे पता चलता है कि किस कार्यालय जाना है।') },
  { key: 'education_level', group: 'basic', type: 'select', label: L('Highest class you have passed', 'सबसे ऊँची कक्षा जो आपने पास की'), options: [opt('below_10', 'Below Class 10', 'कक्षा 10 से कम'), opt('class_10', 'Class 10', 'कक्षा 10'), opt('class_12', 'Class 12', 'कक्षा 12'), opt('diploma', 'Diploma / ITI', 'डिप्लोमा / ITI'), opt('graduate', 'Graduate', 'स्नातक'), opt('postgraduate', 'Postgraduate', 'स्नातकोत्तर')], why: L('Needed for scholarships and allowances.', 'छात्रवृत्ति और भत्तों के लिए ज़रूरी।') },
  { key: 'currently_studying', group: 'basic', type: 'select', label: L('Are you studying now?', 'क्या आप अभी पढ़ रहे हैं?'), options: YESNO, why: L('Scholarships are for current students.', 'छात्रवृत्ति अभी पढ़ रहे छात्रों के लिए है।') },
  { key: 'occupation', group: 'basic', type: 'select', label: L('Work', 'काम'), options: [opt('student', 'Student', 'छात्र'), opt('farmer', 'Farmer', 'किसान'), opt('labourer', 'Labourer / daily wage', 'मज़दूर / दिहाड़ी'), opt('self_employed', 'Own work or shop', 'अपना काम या दुकान'), opt('salaried', 'Job', 'नौकरी'), opt('homemaker', 'Homemaker', 'गृहिणी'), opt('unemployed', 'Unemployed, looking for work', 'बेरोज़गार, काम की तलाश'), opt('retired', 'Retired / not working', 'सेवानिवृत्त / काम नहीं')], why: L('Some schemes are for one kind of work.', 'कुछ योजनाएँ ख़ास काम वालों के लिए हैं।') },
  { key: 'annual_income', group: 'basic', type: 'number', min: 0, max: 100000000, label: L('Family income in a year (₹)', 'परिवार की सालाना आय (₹)'), why: L('Many schemes have an income limit. Use the figure on your income certificate.', 'कई योजनाओं में आय सीमा होती है। आय प्रमाण पत्र वाली राशि लिखें।') },
  { key: 'category', group: 'basic', type: 'select', label: L('Social category', 'सामाजिक वर्ग'), options: [opt('GEN', 'General', 'सामान्य'), opt('EWS', 'EWS', 'EWS'), opt('BC', 'BC (Backward Class)', 'पिछड़ा वर्ग (BC)'), opt('EBC', 'EBC (Extremely Backward Class)', 'अति पिछड़ा वर्ग (EBC)'), opt('OBC', 'OBC (central list)', 'OBC (केंद्रीय सूची)'), opt('SC', 'SC', 'अनुसूचित जाति (SC)'), opt('ST', 'ST', 'अनुसूचित जनजाति (ST)')], why: L('Only used for schemes reserved for a category. You may leave it blank.', 'केवल वर्ग-विशेष योजनाओं के लिए। चाहें तो ख़ाली छोड़ दें।') },
  { key: 'marital_status', group: 'extra', type: 'select', label: L('Marital status', 'वैवाहिक स्थिति'), options: [opt('single', 'Unmarried', 'अविवाहित'), opt('married', 'Married', 'विवाहित'), opt('widowed', 'Widowed', 'विधवा / विधुर'), opt('divorced', 'Divorced', 'तलाक़शुदा')], why: L('Needed for widow pension.', 'विधवा पेंशन के लिए ज़रूरी।') },
  { key: 'owns_farmland', group: 'extra', type: 'select', label: L('Does your family own farm land?', 'क्या परिवार के नाम खेती की ज़मीन है?'), options: YESNO, why: L('Needed for PM-KISAN.', 'PM-KISAN के लिए ज़रूरी।') },
  { key: 'income_tax_payer', group: 'extra', type: 'select', label: L('Did anyone in the family pay income tax last year?', 'क्या परिवार में किसी ने पिछले साल आयकर दिया?'), options: YESNO, why: L('Some schemes exclude tax-paying families.', 'कुछ योजनाएँ आयकर देने वाले परिवारों के लिए नहीं हैं।') },
  { key: 'govt_employee', group: 'extra', type: 'select', label: L('Is anyone in the family in a government job?', 'क्या परिवार में कोई सरकारी नौकरी में है?'), options: [opt('no', 'No', 'नहीं'), opt('group_d', 'Yes, Group D / Class IV / MTS', 'हाँ, ग्रुप D / चतुर्थ श्रेणी / MTS'), opt('yes', 'Yes, other post', 'हाँ, दूसरे पद पर')], why: L('Some schemes exclude government employees.', 'कुछ योजनाओं में सरकारी कर्मचारी शामिल नहीं हैं।') },
  { key: 'has_lpg_connection', group: 'extra', type: 'select', label: L('Does your home have an LPG gas connection?', 'क्या घर में LPG गैस कनेक्शन है?'), options: YESNO, why: L('Needed for Ujjwala.', 'उज्ज्वला योजना के लिए ज़रूरी।') },
  { key: 'pregnant_or_new_mother', group: 'extra', type: 'select', label: L('Are you pregnant or a new mother?', 'क्या आप गर्भवती हैं या हाल में माँ बनी हैं?'), options: YESNO, why: L('Needed only for maternity support.', 'केवल मातृत्व सहायता के लिए ज़रूरी।') },
  { key: 'disability', group: 'extra', type: 'select', label: L('Do you have a disability?', 'क्या आप दिव्यांग हैं?'), options: YESNO, why: L('Needed only for disability schemes.', 'केवल दिव्यांग योजनाओं के लिए ज़रूरी।') },
  { key: 'disability_percent', group: 'extra', type: 'number', min: 0, max: 100, label: L('Disability % on certificate (0 if none)', 'प्रमाण पत्र पर दिव्यांगता % (नहीं हो तो 0)'), why: L('Disability pension needs 40% or more.', 'दिव्यांगता पेंशन के लिए 40% या अधिक चाहिए।') },
  { key: 'daughter_marriage', group: 'extra', type: 'select', label: L("Is there a daughter's marriage in the family?", 'क्या परिवार में बेटी का विवाह है?'), options: YESNO, why: L('Needed only for marriage assistance.', 'केवल विवाह सहायता के लिए ज़रूरी।') },
  { key: 'breadwinner_died', group: 'extra', type: 'select', label: L('Has the main earner of the family died?', 'क्या मुख्य कमाने वाले का निधन हो गया है?'), options: YESNO, why: L('Needed only for family benefit schemes.', 'केवल परिवार लाभ योजनाओं के लिए ज़रूरी।') },
  { key: 'caring_for_orphan', group: 'extra', type: 'select', label: L('Are you caring for an orphaned child?', 'क्या आप किसी अनाथ बच्चे की देखभाल कर रहे हैं?'), options: YESNO, why: L('Needed only for child-care schemes.', 'केवल बाल देखभाल योजनाओं के लिए ज़रूरी।') },
];
export const FIELD = Object.fromEntries(PROFILE_FIELDS.map(f => [f.key, f]));
FIELD.age = { key: 'age', type: 'number', min: 0, max: 120, label: L('Age', 'उम्र'), why: FIELD.dob.why, ask: 'dob' };

const D = (en, hi, keywords = [], extra = {}) => ({ label: L(en, hi), keywords, ...extra });
export const DOC_TYPES = {
  income_certificate: D('Income certificate', 'आय प्रमाण पत्र', ['income certificate', 'आय प्रमाण', 'annual income', 'वार्षिक आय'], { staleAfterMonths: 12 }),
  residence_certificate: D('Residence / domicile certificate', 'निवास प्रमाण पत्र', ['residence certificate', 'residential certificate', 'domicile', 'निवास प्रमाण', 'आवासीय प्रमाण', 'permanent resident']),
  caste_certificate: D('Caste certificate', 'जाति प्रमाण पत्र', ['caste certificate', 'जाति प्रमाण', 'scheduled caste', 'backward class', 'अनुसूचित जाति']),
  class10_certificate: D('Class 10 certificate', 'कक्षा 10 प्रमाण पत्र', ['secondary school examination', 'matriculation', 'class x ', 'माध्यमिक परीक्षा']),
  class12_certificate: D('Class 12 certificate', 'कक्षा 12 प्रमाण पत्र', ['intermediate examination', 'senior secondary', 'class xii', 'इंटरमीडिएट']),
  marksheet: D('Latest mark sheet', 'नवीनतम अंक पत्र', ['mark sheet', 'marksheet', 'statement of marks', 'marks obtained', 'अंक पत्र']),
  graduation_marksheet: D('Graduation mark sheet', 'स्नातक अंक पत्र', ['bachelor of', 'degree examination']),
  bonafide_certificate: D('Bonafide certificate from institute', 'संस्थान का बोनाफाइड प्रमाण पत्र', ['bonafide', 'bona fide']),
  admission_proof: D('Admission proof', 'दाख़िले का प्रमाण', ['admission letter', 'offer of admission', 'provisional admission']),
  fee_receipt: D('Fee receipt', 'फ़ीस की रसीद', ['fee receipt', 'tuition fee']),
  bank_passbook: D('Bank passbook (first page)', 'बैंक पासबुक (पहला पन्ना)', ['passbook', 'ifsc', 'account number', 'पासबुक']),
  aadhaar_masked: D('Aadhaar', 'आधार', ['unique identification authority', 'aadhaar', 'आधार'], { sensitive: true }),
  voter_id: D('Voter ID (EPIC)', 'मतदाता पहचान पत्र (EPIC)', ['election commission', 'elector photo', 'निर्वाचन आयोग'], { sensitive: true }),
  ration_card: D('Ration card', 'राशन कार्ड', ['ration card', 'राशन कार्ड']),
  disability_certificate: D('Disability certificate / UDID', 'दिव्यांगता प्रमाण पत्र / UDID', ['disability certificate', 'udid', 'दिव्यांगता']),
  death_certificate: D('Death certificate', 'मृत्यु प्रमाण पत्र', ['death certificate', 'मृत्यु प्रमाण']),
  birth_certificate: D('Birth certificate', 'जन्म प्रमाण पत्र', ['birth certificate', 'जन्म प्रमाण']),
  land_record: D('Land record (LPC / Jamabandi)', 'ज़मीन का काग़ज़ (LPC / जमाबंदी)', ['land possession', 'jamabandi', 'जमाबंदी', 'khata', 'khesra']),
  land_proof: D('Land ownership proof', 'ज़मीन के मालिकाना हक़ का प्रमाण'),
  mcp_card: D('Mother and Child Protection (MCP) card', 'जच्चा-बच्चा (MCP) कार्ड', ['mother and child protection', 'mcp card']),
  category_proof: D('Proof of eligible category', 'पात्र श्रेणी का प्रमाण'),
  marriage_proof: D('Marriage certificate or proof', 'विवाह प्रमाण पत्र', ['marriage certificate', 'विवाह प्रमाण']),
  self_declaration: D('Signed self-declaration', 'हस्ताक्षरित स्व-घोषणा', ['self declaration', 'self-declaration', 'स्व-घोषणा']),
  photo: D('Passport-size photo', 'पासपोर्ट साइज़ फ़ोटो'),
  jan_aadhaar: D('Jan Aadhaar card', 'जन आधार कार्ड'),
  school_id: D('School ID card', 'स्कूल पहचान पत्र'),
  child_certificate: D("Child's certificate", 'बच्चे का प्रमाण पत्र'),
  other: D('Other document', 'अन्य दस्तावेज़'),
};
export const docLabel = t => DOC_TYPES[t]?.label || L(t, t);

export const SCHEME_CATEGORIES = {
  scholarship: L('Scholarships', 'छात्रवृत्ति'), education_loan: L('Education loan', 'शिक्षा ऋण'), pension: L('Pension', 'पेंशन'),
  health: L('Health', 'स्वास्थ्य'), agriculture: L('Farming', 'खेती'), employment: L('Employment', 'रोज़गार'),
  maternity: L('Mother and child', 'माँ और बच्चा'), marriage_assistance: L('Marriage help', 'विवाह सहायता'), household: L('Household', 'घर-गृहस्थी'),
};
export const BENEFICIARIES = {
  students: L('Students', 'छात्र'), farmers: L('Farmers', 'किसान'), senior_citizens: L('Senior citizens', 'बुज़ुर्ग'), women: L('Women', 'महिलाएँ'),
  low_income: L('Low-income families', 'कम आय वाले परिवार'), disabled: L('Persons with disability', 'दिव्यांगजन'), youth: L('Youth', 'युवा'), unemployed: L('Unemployed', 'बेरोज़गार'),
};

// Existing n8n states are kept; citizen-facing labels sit on top. step drives the progress bar.
const S = (step, en, hi, next = []) => ({ step, label: L(en, hi), next });
export const STATES_APP = {
  discovered: S(1, 'Researching', 'जानकारी जुटा रहे हैं', ['checking_eligibility', 'docs_pending', 'ready', 'closed']),
  checking_eligibility: S(1, 'Checking eligibility', 'पात्रता जाँच रहे हैं', ['docs_pending', 'ready', 'closed']),
  eligible: S(1, 'Checking eligibility', 'पात्रता जाँच रहे हैं', ['docs_pending', 'ready', 'closed']),
  docs_pending: S(2, 'Documents incomplete', 'दस्तावेज़ अधूरे', ['ready', 'closed']),
  ready: S(2, 'Ready for review', 'समीक्षा के लिए तैयार', ['docs_pending', 'closed']),
  prepared: S(3, 'Prepared', 'आवेदन तैयार', ['submitted', 'docs_pending', 'closed']),
  pdf_sent: S(3, 'Prepared', 'आवेदन तैयार', ['submitted', 'docs_pending', 'closed']),
  submitting: S(3, 'Prepared', 'आवेदन तैयार', ['submitted', 'docs_pending', 'closed']),
  awaiting_otp: S(3, 'Prepared', 'आवेदन तैयार', ['submitted', 'docs_pending', 'closed']),
  submitted: S(4, 'Submitted', 'जमा किया', ['under_review', 'info_required', 'approved', 'rejected', 'closed']),
  acknowledged: S(4, 'Submitted', 'जमा किया', ['under_review', 'info_required', 'approved', 'rejected', 'closed']),
  under_review: S(5, 'Under review', 'जाँच में', ['info_required', 'approved', 'rejected', 'closed']),
  info_required: S(5, 'More information required', 'और जानकारी माँगी गई', ['under_review', 'approved', 'rejected', 'closed']),
  grievance_drafted: S(5, 'Under review — grievance drafted', 'जाँच में — शिकायत का मसौदा तैयार', ['under_review', 'approved', 'rejected', 'closed']),
  approved: S(6, 'Approved', 'मंज़ूर', ['disbursed', 'closed']),
  disbursed: S(6, 'Benefit received', 'लाभ मिल गया', ['closed']),
  rejected: S(6, 'Rejected', 'अस्वीकृत', ['under_review', 'docs_pending', 'closed']),
  closed: S(6, 'Closed', 'बंद', ['discovered']),
};
export const DONE_STATES = ['approved', 'disbursed', 'rejected', 'closed'];
export const PRE_SUBMIT_STATES = ['discovered', 'checking_eligibility', 'eligible', 'docs_pending', 'ready'];

export const GRIEVANCE_CHANNELS = {
  bihar_lok_shikayat: {
    name: L('Bihar Lok Shikayat Nivaran', 'बिहार लोक शिकायत निवारण'), url: 'https://lokshikayat.bihar.gov.in/',
    how: L('File free of charge on the portal, at a grievance counter in your subdivision or district, or by calling the toll-free line 1800-345-6284.', 'पोर्टल पर, अनुमंडल या ज़िले के शिकायत काउंटर पर, या टोल-फ़्री 1800-345-6284 पर मुफ़्त शिकायत करें।'),
    source: 'https://lokshikayat.bihar.gov.in/DefaultEn.aspx',
  },
  cpgrams: {
    name: L('CPGRAMS (Government of India)', 'CPGRAMS (भारत सरकार)'), url: 'https://pgportal.gov.in/',
    how: L('Register on the portal, choose the ministry or state, and paste your grievance. Court cases and RTI matters are not accepted.', 'पोर्टल पर पंजीकरण करें, मंत्रालय या राज्य चुनें और शिकायत लिखें। अदालती मामले और RTI स्वीकार नहीं होते।'),
    source: 'https://pgportal.gov.in/Home/Faq',
  },
};
