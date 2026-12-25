-- LOKSATHI scheme pack — Bihar + Central schemes available to Bihar residents.
-- Same table and format as scheme_seed_pack.sql; run after it. Safe to re-run.
-- pm_kisan and pm_ujjwala replace the version-1 rows with better-sourced rules.
--
-- PROVENANCE: official sites could not be opened directly when this was compiled.
-- 'official_extract' = facts taken from web-search extracts of official government pages.
-- 'unverified'       = key facts not confirmed. Rules marked "confirmed": false never decide a result.
-- Open each source URL and set verification.status to 'verified' after a human check.

INSERT INTO schemes (id, version, config, active) VALUES ('br_pms_bcebc', 1, $j${
 "id": "br_pms_bcebc",
 "version": 1,
 "name": {
  "en": "Bihar Post Matric Scholarship (BC / EBC)",
  "hi": "बिहार पोस्ट मैट्रिक छात्रवृत्ति (पिछड़ा / अति पिछड़ा वर्ग)"
 },
 "description": {
  "en": "Scholarship for Backward Class and Extremely Backward Class students of Bihar who are studying after Class 10.",
  "hi": "बिहार के पिछड़ा और अति पिछड़ा वर्ग के उन छात्रों के लिए छात्रवृत्ति जो कक्षा 10 के बाद पढ़ रहे हैं।"
 },
 "state": "BR",
 "department": {
  "en": "Education Department, Government of Bihar",
  "hi": "शिक्षा विभाग, बिहार सरकार"
 },
 "category": "scholarship",
 "beneficiaries": [
  "students"
 ],
 "benefit": {
  "type": "scholarship",
  "amount_inr": null,
  "text": {
   "en": "Scholarship towards course costs. The amount depends on your course; check the portal.",
   "hi": "पढ़ाई के ख़र्च के लिए छात्रवृत्ति। राशि कोर्स पर निर्भर है; पोर्टल पर देखें।"
  }
 },
 "effort_score": 3,
 "eligibility": {
  "all": [
   {
    "field": "state",
    "op": "eq",
    "value": "BR",
    "label": {
     "en": "You live in Bihar",
     "hi": "आप बिहार में रहते हैं"
    }
   },
   {
    "field": "category",
    "op": "in",
    "value": [
     "BC",
     "EBC",
     "OBC"
    ],
    "label": {
     "en": "You belong to BC or EBC",
     "hi": "आप पिछड़ा (BC) या अति पिछड़ा (EBC) वर्ग से हैं"
    }
   },
   {
    "field": "annual_income",
    "op": "lte",
    "value": 300000,
    "label": {
     "en": "Family income is up to ₹3,00,000 a year",
     "hi": "परिवार की सालाना आय ₹3,00,000 तक है"
    }
   },
   {
    "field": "education_level",
    "op": "in",
    "value": [
     "class_10",
     "class_12",
     "diploma",
     "graduate",
     "postgraduate"
    ],
    "label": {
     "en": "You have passed Class 10 or higher",
     "hi": "आप कक्षा 10 या उससे ऊपर पास हैं"
    }
   },
   {
    "field": "currently_studying",
    "op": "eq",
    "value": "yes",
    "label": {
     "en": "You are studying now (after Class 10)",
     "hi": "आप अभी पढ़ रहे हैं (कक्षा 10 के बाद)"
    }
   }
  ]
 },
 "manual_conditions": [
  {
   "en": "Your institute and course must be listed on the portal.",
   "hi": "आपका संस्थान और कोर्स पोर्टल पर दर्ज होना चाहिए।"
  }
 ],
 "required_docs": [
  {
   "type": "aadhaar_masked"
  },
  {
   "type": "income_certificate",
   "note": {
    "en": "For 2026-27 the portal asks for one dated 1 April 2026 or later.",
    "hi": "2026-27 के लिए पोर्टल 1 अप्रैल 2026 या उसके बाद की तारीख़ वाला माँगता है।"
   }
  },
  {
   "type": "caste_certificate"
  },
  {
   "type": "residence_certificate"
  },
  {
   "type": "class10_certificate"
  },
  {
   "type": "marksheet"
  },
  {
   "type": "bonafide_certificate"
  },
  {
   "type": "fee_receipt"
  },
  {
   "type": "bank_passbook",
   "note": {
    "en": "Your account must be linked (seeded) with Aadhaar.",
    "hi": "खाता आधार से जुड़ा (सीडेड) होना चाहिए।"
   }
  },
  {
   "type": "photo"
  }
 ],
 "how_to_apply": [
  {
   "en": "Register on the Bihar Post Matric Scholarship portal and complete your student profile.",
   "hi": "बिहार पोस्ट मैट्रिक छात्रवृत्ति पोर्टल पर पंजीकरण करें और अपनी जानकारी भरें।"
  },
  {
   "en": "Upload your income, caste and academic documents.",
   "hi": "आय, जाति और पढ़ाई के दस्तावेज़ अपलोड करें।"
  },
  {
   "en": "Finalize the form, then follow verification by your institute and the department.",
   "hi": "फ़ॉर्म फ़ाइनल करें, फिर संस्थान और विभाग के सत्यापन पर नज़र रखें।"
  }
 ],
 "apply_url": "https://pmsonline.bihar.gov.in/",
 "application_window": {
  "status": "seasonal",
  "note": {
   "en": "The 2026-27 window opened on 15 July 2026. Official pages gave different closing dates (15 and 30 September 2026); both have passed. Check the portal for any reopening or the next session.",
   "hi": "2026-27 के आवेदन 15 जुलाई 2026 से खुले थे। आधिकारिक पन्नों पर अंतिम तिथि अलग-अलग थी (15 और 30 सितंबर 2026); दोनों बीत चुकी हैं। दोबारा खुलने या अगले सत्र की जानकारी पोर्टल पर देखें।"
  }
 },
 "sources": [
  {
   "url": "https://pmsonline.bihar.gov.in/pmsbcebc2425dlog/pms/pms_online/",
   "title": "Bihar Post Matric Scholarship · Official Portal",
   "supports": "2026-27 notice: documents and window; 2023-24 notice: income ceiling",
   "retrieved_at": "2026-12-25"
  }
 ],
 "verification": {
  "status": "official_extract",
  "last_verified": "2026-12-25",
  "method": "search_extract",
  "notes": {
   "en": "The ₹3 lakh income limit comes from the 2023-24 notice. Confirm it in the current notice.",
   "hi": "₹3 लाख की आय सीमा 2023-24 की सूचना से है। वर्तमान सूचना में पुष्टि करें।"
  }
 },
 "execution": {
  "tier2_recipe": null,
  "tier3_template": "templates/br_pms_bcebc.pdf"
 },
 "appeal": {
  "route": "bihar_lok_shikayat",
  "grievance_dept": "Education Department, Government of Bihar"
 },
 "source_expectations": [
  "scholarship"
 ]
}$j$::jsonb, true)
ON CONFLICT (id) DO UPDATE SET config = EXCLUDED.config, version = EXCLUDED.version, active = EXCLUDED.active;

INSERT INTO schemes (id, version, config, active) VALUES ('br_pms_scst', 1, $j${
 "id": "br_pms_scst",
 "version": 1,
 "name": {
  "en": "Bihar Post Matric Scholarship (SC / ST)",
  "hi": "बिहार पोस्ट मैट्रिक छात्रवृत्ति (अनुसूचित जाति / जनजाति)"
 },
 "description": {
  "en": "Scholarship for Scheduled Caste and Scheduled Tribe students of Bihar who are studying after Class 10.",
  "hi": "बिहार के अनुसूचित जाति और जनजाति के उन छात्रों के लिए छात्रवृत्ति जो कक्षा 10 के बाद पढ़ रहे हैं।"
 },
 "state": "BR",
 "department": {
  "en": "Education Department, Government of Bihar",
  "hi": "शिक्षा विभाग, बिहार सरकार"
 },
 "category": "scholarship",
 "beneficiaries": [
  "students"
 ],
 "benefit": {
  "type": "scholarship",
  "amount_inr": null,
  "text": {
   "en": "Scholarship towards course costs. The amount depends on your course; check the portal.",
   "hi": "पढ़ाई के ख़र्च के लिए छात्रवृत्ति। राशि कोर्स पर निर्भर है; पोर्टल पर देखें।"
  }
 },
 "effort_score": 3,
 "eligibility": {
  "all": [
   {
    "field": "state",
    "op": "eq",
    "value": "BR",
    "label": {
     "en": "You live in Bihar",
     "hi": "आप बिहार में रहते हैं"
    }
   },
   {
    "field": "category",
    "op": "in",
    "value": [
     "SC",
     "ST"
    ],
    "label": {
     "en": "You belong to SC or ST",
     "hi": "आप अनुसूचित जाति या जनजाति से हैं"
    }
   },
   {
    "field": "annual_income",
    "op": "lte",
    "value": 250000,
    "label": {
     "en": "Family income limit (₹2,50,000 in central guidelines; Bihar's own figure not confirmed)",
     "hi": "पारिवारिक आय सीमा (केंद्रीय दिशानिर्देश में ₹2,50,000; बिहार की सीमा की पुष्टि नहीं)"
    },
    "confirmed": false
   },
   {
    "field": "education_level",
    "op": "in",
    "value": [
     "class_10",
     "class_12",
     "diploma",
     "graduate",
     "postgraduate"
    ],
    "label": {
     "en": "You have passed Class 10 or higher",
     "hi": "आप कक्षा 10 या उससे ऊपर पास हैं"
    }
   },
   {
    "field": "currently_studying",
    "op": "eq",
    "value": "yes",
    "label": {
     "en": "You are studying now (after Class 10)",
     "hi": "आप अभी पढ़ रहे हैं (कक्षा 10 के बाद)"
    }
   }
  ]
 },
 "manual_conditions": [
  {
   "en": "Your institute and course must be listed on the portal.",
   "hi": "आपका संस्थान और कोर्स पोर्टल पर दर्ज होना चाहिए।"
  }
 ],
 "required_docs": [
  {
   "type": "aadhaar_masked"
  },
  {
   "type": "income_certificate",
   "note": {
    "en": "For 2026-27 the portal asks for one dated 1 April 2026 or later.",
    "hi": "2026-27 के लिए पोर्टल 1 अप्रैल 2026 या उसके बाद की तारीख़ वाला माँगता है।"
   }
  },
  {
   "type": "caste_certificate"
  },
  {
   "type": "residence_certificate"
  },
  {
   "type": "class10_certificate"
  },
  {
   "type": "marksheet"
  },
  {
   "type": "bonafide_certificate"
  },
  {
   "type": "fee_receipt"
  },
  {
   "type": "bank_passbook",
   "note": {
    "en": "Your account must be linked (seeded) with Aadhaar.",
    "hi": "खाता आधार से जुड़ा (सीडेड) होना चाहिए।"
   }
  },
  {
   "type": "photo"
  }
 ],
 "how_to_apply": [
  {
   "en": "Register on the Bihar Post Matric Scholarship portal and complete your student profile.",
   "hi": "बिहार पोस्ट मैट्रिक छात्रवृत्ति पोर्टल पर पंजीकरण करें और अपनी जानकारी भरें।"
  },
  {
   "en": "Upload your income, caste and academic documents.",
   "hi": "आय, जाति और पढ़ाई के दस्तावेज़ अपलोड करें।"
  },
  {
   "en": "Finalize the form, then follow verification by your institute and the department.",
   "hi": "फ़ॉर्म फ़ाइनल करें, फिर संस्थान और विभाग के सत्यापन पर नज़र रखें।"
  }
 ],
 "apply_url": "https://scstpmsonline.bihar.gov.in/",
 "application_window": {
  "status": "seasonal",
  "note": {
   "en": "The 2026-27 window opened on 15 July 2026. Official pages gave different closing dates (15 and 30 September 2026); both have passed. Check the portal for any reopening or the next session.",
   "hi": "2026-27 के आवेदन 15 जुलाई 2026 से खुले थे। आधिकारिक पन्नों पर अंतिम तिथि अलग-अलग थी (15 और 30 सितंबर 2026); दोनों बीत चुकी हैं। दोबारा खुलने या अगले सत्र की जानकारी पोर्टल पर देखें।"
  }
 },
 "sources": [
  {
   "url": "https://scstpmsonline.bihar.gov.in/",
   "title": "Bihar Post Matric Scholarship · Official Portal",
   "supports": "2026-27 notice, documents, residence rule",
   "retrieved_at": "2026-12-25"
  },
  {
   "url": "https://scholarships.gov.in/public/schemeGuidelines/EDUPostMatricScholarshipPMSforSTstudents.pdf",
   "title": "Post Matric Scholarship (PMS) for ST students",
   "supports": "Central income ceiling of ₹2.50 lakh",
   "retrieved_at": "2026-12-25"
  }
 ],
 "verification": {
  "status": "official_extract",
  "last_verified": "2026-12-25",
  "method": "search_extract",
  "notes": {
   "en": "No Bihar page confirming the SC/ST income limit was found, so we do not judge you on income.",
   "hi": "SC/ST आय सीमा की पुष्टि करने वाला बिहार का कोई पन्ना नहीं मिला, इसलिए हम आय के आधार पर फ़ैसला नहीं देते।"
  }
 },
 "execution": {
  "tier2_recipe": null,
  "tier3_template": "templates/br_pms_scst.pdf"
 },
 "appeal": {
  "route": "bihar_lok_shikayat",
  "grievance_dept": "Education Department, Government of Bihar"
 },
 "source_expectations": [
  "scholarship"
 ]
}$j$::jsonb, true)
ON CONFLICT (id) DO UPDATE SET config = EXCLUDED.config, version = EXCLUDED.version, active = EXCLUDED.active;

INSERT INTO schemes (id, version, config, active) VALUES ('br_student_credit_card', 1, $j${
 "id": "br_student_credit_card",
 "version": 1,
 "name": {
  "en": "Bihar Student Credit Card",
  "hi": "बिहार स्टूडेंट क्रेडिट कार्ड योजना"
 },
 "description": {
  "en": "Education loan for Bihar students who want to study after Class 12 (or after Class 10 for polytechnic).",
  "hi": "कक्षा 12 के बाद (पॉलिटेक्निक के लिए कक्षा 10 के बाद) पढ़ाई के लिए बिहार के छात्रों को शिक्षा ऋण।"
 },
 "state": "BR",
 "department": {
  "en": "Education Department, Government of Bihar",
  "hi": "शिक्षा विभाग, बिहार सरकार"
 },
 "category": "education_loan",
 "beneficiaries": [
  "students"
 ],
 "benefit": {
  "type": "loan",
  "amount_inr": null,
  "loan_limit_inr": 400000,
  "text": {
   "en": "Education loan of up to ₹4,00,000. This is a loan, not a grant: it must be repaid. Interest rules differ between official pages, so confirm before signing.",
   "hi": "₹4,00,000 तक का शिक्षा ऋण। यह अनुदान नहीं, ऋण है: इसे चुकाना होगा। ब्याज के नियम अलग-अलग आधिकारिक पन्नों पर अलग हैं, साइन करने से पहले पुष्टि करें।"
  }
 },
 "effort_score": 3,
 "eligibility": {
  "all": [
   {
    "field": "state",
    "op": "eq",
    "value": "BR",
    "label": {
     "en": "You live in Bihar",
     "hi": "आप बिहार में रहते हैं"
    }
   },
   {
    "field": "education_level",
    "op": "in",
    "value": [
     "class_10",
     "class_12",
     "diploma",
     "graduate",
     "postgraduate"
    ],
    "label": {
     "en": "You have passed Class 12 (Class 10 is enough only for polytechnic)",
     "hi": "आप कक्षा 12 पास हैं (कक्षा 10 केवल पॉलिटेक्निक के लिए)"
    }
   },
   {
    "any": [
     {
      "field": "age",
      "op": "lte",
      "value": 25
     },
     {
      "all": [
       {
        "field": "education_level",
        "op": "in",
        "value": [
         "graduate",
         "postgraduate"
        ]
       },
       {
        "field": "age",
        "op": "lte",
        "value": 30
       }
      ]
     }
    ],
    "label": {
     "en": "You are 25 or younger (30 or younger for a postgraduate course)",
     "hi": "आपकी उम्र 25 या कम है (स्नातकोत्तर कोर्स के लिए 30 या कम)"
    }
   }
  ]
 },
 "manual_conditions": [
  {
   "en": "You must have admission, or be selected for admission, in an approved course and institute (not management quota).",
   "hi": "मान्य संस्थान और कोर्स में दाख़िला या चयन होना चाहिए (मैनेजमेंट कोटा नहीं)।"
  },
  {
   "en": "You must not already receive another government allowance, scholarship or education loan, or hold a job.",
   "hi": "आप कोई दूसरा सरकारी भत्ता, छात्रवृत्ति या शिक्षा ऋण न ले रहे हों और नौकरी में न हों।"
  }
 ],
 "required_docs": [
  {
   "type": "aadhaar_masked"
  },
  {
   "type": "class10_certificate"
  },
  {
   "type": "class12_certificate"
  },
  {
   "type": "marksheet"
  },
  {
   "type": "admission_proof"
  },
  {
   "type": "residence_certificate"
  },
  {
   "type": "bank_passbook"
  },
  {
   "type": "photo"
  }
 ],
 "how_to_apply": [
  {
   "en": "Register on the 7 Nishchay Yuva Upmission portal and choose BSCC.",
   "hi": "7 निश्चय युवा उपमिशन पोर्टल पर पंजीकरण करें और BSCC चुनें।"
  },
  {
   "en": "Fill in the online form and keep the acknowledgement.",
   "hi": "ऑनलाइन फ़ॉर्म भरें और पावती रखें।"
  },
  {
   "en": "Visit your District Registration and Counselling Centre (DRCC) with originals for verification.",
   "hi": "सत्यापन के लिए मूल दस्तावेज़ लेकर ज़िला निबंधन एवं परामर्श केंद्र (DRCC) जाएँ।"
  }
 ],
 "apply_url": "https://www.7nishchay-yuvaupmission.bihar.gov.in/",
 "application_window": {
  "status": "check_portal"
 },
 "sources": [
  {
   "url": "https://www.7nishchay-yuvaupmission.bihar.gov.in/faq",
   "title": "7 Nishchay Yuva Upmission — FAQ",
   "supports": "Eligibility and exclusions",
   "retrieved_at": "2026-12-25"
  },
  {
   "url": "https://bvm.bihar.gov.in/submission/nc/nishchay-1-aarthik-hal-yuvao-ko-bal/",
   "title": "Bihar Vikas Mission — Aarthik Hal, Yuvaon Ko Bal",
   "supports": "Loan limit, age, interest",
   "retrieved_at": "2026-12-25"
  }
 ],
 "verification": {
  "status": "official_extract",
  "last_verified": "2026-12-25",
  "method": "search_extract"
 },
 "execution": {
  "tier2_recipe": null,
  "tier3_template": "templates/br_student_credit_card.pdf"
 },
 "appeal": {
  "route": "bihar_lok_shikayat",
  "grievance_dept": "Education Department, Government of Bihar"
 },
 "source_expectations": [
  "credit card"
 ]
}$j$::jsonb, true)
ON CONFLICT (id) DO UPDATE SET config = EXCLUDED.config, version = EXCLUDED.version, active = EXCLUDED.active;

INSERT INTO schemes (id, version, config, active) VALUES ('br_self_help_allowance', 1, $j${
 "id": "br_self_help_allowance",
 "version": 1,
 "name": {
  "en": "Mukhyamantri Nishchay Self-Help Allowance",
  "hi": "मुख्यमंत्री निश्चय स्वयं सहायता भत्ता योजना"
 },
 "description": {
  "en": "Monthly allowance for unemployed Class 12 pass youth of Bihar who are looking for work.",
  "hi": "काम खोज रहे बिहार के कक्षा 12 पास बेरोज़गार युवाओं के लिए मासिक भत्ता।"
 },
 "state": "BR",
 "department": {
  "en": "Planning and Development Department, Government of Bihar",
  "hi": "योजना एवं विकास विभाग, बिहार सरकार"
 },
 "category": "employment",
 "beneficiaries": [
  "youth",
  "unemployed"
 ],
 "benefit": {
  "type": "monthly_cash",
  "amount_inr": 1000,
  "max_months": 24,
  "text": {
   "en": "₹1,000 a month for up to 2 years.",
   "hi": "₹1,000 प्रति माह, अधिकतम 2 साल तक।"
  }
 },
 "effort_score": 2,
 "eligibility": {
  "all": [
   {
    "field": "state",
    "op": "eq",
    "value": "BR",
    "label": {
     "en": "You live in Bihar",
     "hi": "आप बिहार में रहते हैं"
    }
   },
   {
    "field": "age",
    "op": "gte",
    "value": 20,
    "label": {
     "en": "You are at least 20",
     "hi": "आपकी उम्र कम से कम 20 है"
    }
   },
   {
    "field": "age",
    "op": "lte",
    "value": 25,
    "label": {
     "en": "You are 25 or younger",
     "hi": "आपकी उम्र 25 या कम है"
    }
   },
   {
    "field": "education_level",
    "op": "eq",
    "value": "class_12",
    "label": {
     "en": "Class 12 is your highest qualification",
     "hi": "कक्षा 12 आपकी सबसे ऊँची पढ़ाई है"
    }
   },
   {
    "field": "currently_studying",
    "op": "eq",
    "value": "no",
    "label": {
     "en": "You are not studying now",
     "hi": "आप अभी पढ़ाई नहीं कर रहे"
    }
   },
   {
    "field": "occupation",
    "op": "eq",
    "value": "unemployed",
    "label": {
     "en": "You are unemployed and looking for work",
     "hi": "आप बेरोज़गार हैं और काम खोज रहे हैं"
    }
   }
  ]
 },
 "manual_conditions": [
  {
   "en": "You must not receive another government allowance, scholarship, student credit card or loan.",
   "hi": "आप कोई दूसरा सरकारी भत्ता, छात्रवृत्ति, स्टूडेंट क्रेडिट कार्ड या ऋण न ले रहे हों।"
  },
  {
   "en": "You must complete the 240-hour Kushal Yuva Programme training.",
   "hi": "240 घंटे का कुशल युवा कार्यक्रम प्रशिक्षण पूरा करना होगा।"
  }
 ],
 "required_docs": [
  {
   "type": "aadhaar_masked"
  },
  {
   "type": "class10_certificate"
  },
  {
   "type": "class12_certificate"
  },
  {
   "type": "residence_certificate"
  },
  {
   "type": "bank_passbook"
  },
  {
   "type": "photo",
   "optional": true
  }
 ],
 "how_to_apply": [
  {
   "en": "Register on the 7 Nishchay Yuva Upmission portal and choose the Self-Help Allowance (SHA).",
   "hi": "7 निश्चय युवा उपमिशन पोर्टल पर पंजीकरण करें और स्वयं सहायता भत्ता (SHA) चुनें।"
  },
  {
   "en": "Visit the DRCC with your originals for verification.",
   "hi": "सत्यापन के लिए मूल दस्तावेज़ लेकर DRCC जाएँ।"
  }
 ],
 "apply_url": "https://www.7nishchay-yuvaupmission.bihar.gov.in/",
 "application_window": {
  "status": "check_portal"
 },
 "sources": [
  {
   "url": "https://bvm.bihar.gov.in/submission/nc/nishchay-1-aarthik-hal-yuvao-ko-bal/",
   "title": "Bihar Vikas Mission — Aarthik Hal, Yuvaon Ko Bal",
   "supports": "Amount, duration, age and conditions",
   "retrieved_at": "2026-12-25"
  },
  {
   "url": "https://sarandivision.bih.nic.in/scheme/chief-minister-nishchay-self-help-allowance-scheme/",
   "title": "Saran Division — Self-Help Allowance scheme",
   "supports": "Conditions",
   "retrieved_at": "2026-12-25"
  }
 ],
 "verification": {
  "status": "official_extract",
  "last_verified": "2026-12-25",
  "method": "search_extract"
 },
 "execution": {
  "tier2_recipe": null,
  "tier3_template": "templates/br_self_help_allowance.pdf"
 },
 "appeal": {
  "route": "bihar_lok_shikayat",
  "grievance_dept": "Planning and Development Department, Government of Bihar"
 },
 "source_expectations": [
  "1000",
  "20-25"
 ]
}$j$::jsonb, true)
ON CONFLICT (id) DO UPDATE SET config = EXCLUDED.config, version = EXCLUDED.version, active = EXCLUDED.active;

INSERT INTO schemes (id, version, config, active) VALUES ('br_mvpy', 1, $j${
 "id": "br_mvpy",
 "version": 1,
 "name": {
  "en": "Mukhyamantri Vridhjan Pension",
  "hi": "मुख्यमंत्री वृद्धजन पेंशन योजना"
 },
 "description": {
  "en": "Monthly pension for older people living in Bihar.",
  "hi": "बिहार में रहने वाले बुज़ुर्गों के लिए मासिक पेंशन।"
 },
 "state": "BR",
 "department": {
  "en": "Social Welfare Department, Government of Bihar",
  "hi": "समाज कल्याण विभाग, बिहार सरकार"
 },
 "category": "pension",
 "beneficiaries": [
  "senior_citizens"
 ],
 "benefit": {
  "type": "monthly_cash",
  "amount_inr": 1100,
  "text": {
   "en": "₹1,100 a month, paid to your bank account.",
   "hi": "₹1,100 प्रति माह, सीधे बैंक खाते में।"
  }
 },
 "effort_score": 2,
 "eligibility": {
  "all": [
   {
    "field": "state",
    "op": "eq",
    "value": "BR",
    "label": {
     "en": "You live in Bihar",
     "hi": "आप बिहार में रहते हैं"
    }
   },
   {
    "field": "age",
    "op": "gte",
    "value": 60,
    "label": {
     "en": "You are 60 or older",
     "hi": "आपकी उम्र 60 या अधिक है"
    }
   }
  ]
 },
 "manual_conditions": [
  {
   "en": "People already receiving another pension may not qualify. This rule could not be confirmed; ask your block office.",
   "hi": "पहले से दूसरी पेंशन पाने वाले शायद पात्र न हों। इस नियम की पुष्टि नहीं हो सकी; प्रखंड कार्यालय से पूछें।"
  }
 ],
 "required_docs": [
  {
   "type": "aadhaar_masked"
  },
  {
   "type": "voter_id"
  },
  {
   "type": "bank_passbook"
  },
  {
   "type": "photo"
  }
 ],
 "how_to_apply": [
  {
   "en": "Apply on the SSPMIS portal, or at the RTPS counter in your block office.",
   "hi": "SSPMIS पोर्टल पर या अपने प्रखंड के RTPS काउंटर पर आवेदन करें।"
  },
  {
   "en": "Your panchayat verifies the application.",
   "hi": "पंचायत आवेदन का सत्यापन करती है।"
  }
 ],
 "apply_url": "https://www.sspmis.bihar.gov.in/",
 "application_window": {
  "status": "check_portal"
 },
 "sources": [
  {
   "url": "https://www.sspmis.bihar.gov.in/aboutUs",
   "title": "SSPMIS, Social Welfare Department, Bihar",
   "supports": "Amount, minimum age, mandatory documents",
   "retrieved_at": "2026-12-25"
  },
  {
   "url": "https://www.newsonair.gov.in/bihar-govt-hikes-social-security-pensions-by-%E2%82%B9700/",
   "title": "AIR News — Bihar govt hikes Social Security Pensions by ₹700",
   "supports": "Increase to ₹1,100",
   "retrieved_at": "2026-12-25"
  }
 ],
 "verification": {
  "status": "official_extract",
  "last_verified": "2026-12-25",
  "method": "search_extract"
 },
 "execution": {
  "tier2_recipe": null,
  "tier3_template": "templates/br_mvpy.pdf"
 },
 "appeal": {
  "route": "bihar_lok_shikayat",
  "grievance_dept": "Social Welfare Department, Government of Bihar"
 },
 "source_expectations": [
  "1100",
  "60 years"
 ]
}$j$::jsonb, true)
ON CONFLICT (id) DO UPDATE SET config = EXCLUDED.config, version = EXCLUDED.version, active = EXCLUDED.active;

INSERT INTO schemes (id, version, config, active) VALUES ('br_laxmibai_pension', 1, $j${
 "id": "br_laxmibai_pension",
 "version": 1,
 "name": {
  "en": "Lakshmibai Social Security Pension (Widow)",
  "hi": "लक्ष्मीबाई सामाजिक सुरक्षा पेंशन (विधवा)"
 },
 "description": {
  "en": "Monthly pension for widows in Bihar with low family income.",
  "hi": "कम आय वाले परिवार की बिहार की विधवा महिलाओं के लिए मासिक पेंशन।"
 },
 "state": "BR",
 "department": {
  "en": "Social Welfare Department, Government of Bihar",
  "hi": "समाज कल्याण विभाग, बिहार सरकार"
 },
 "category": "pension",
 "beneficiaries": [
  "women"
 ],
 "benefit": {
  "type": "monthly_cash",
  "amount_inr": 1100,
  "text": {
   "en": "₹1,100 a month, the rate announced for widow pensions in Bihar.",
   "hi": "₹1,100 प्रति माह, जो बिहार में विधवा पेंशन के लिए घोषित दर है।"
  }
 },
 "effort_score": 2,
 "eligibility": {
  "all": [
   {
    "field": "state",
    "op": "eq",
    "value": "BR",
    "label": {
     "en": "You live in Bihar",
     "hi": "आप बिहार में रहते हैं"
    }
   },
   {
    "field": "gender",
    "op": "eq",
    "value": "female",
    "label": {
     "en": "You are a woman",
     "hi": "आप महिला हैं"
    }
   },
   {
    "field": "marital_status",
    "op": "eq",
    "value": "widowed",
    "label": {
     "en": "You are widowed",
     "hi": "आप विधवा हैं"
    }
   },
   {
    "field": "age",
    "op": "gte",
    "value": 18,
    "label": {
     "en": "You are 18 or older",
     "hi": "आपकी उम्र 18 या अधिक है"
    }
   },
   {
    "field": "annual_income",
    "op": "lte",
    "value": 60000,
    "label": {
     "en": "Family income is up to ₹60,000 a year",
     "hi": "परिवार की सालाना आय ₹60,000 तक है"
    }
   }
  ]
 },
 "manual_conditions": [
  {
   "en": "You should be a resident of Bihar or have lived there for at least 10 years.",
   "hi": "आप बिहार के निवासी हों या कम से कम 10 साल से रह रहे हों।"
  }
 ],
 "required_docs": [
  {
   "type": "aadhaar_masked"
  },
  {
   "type": "voter_id"
  },
  {
   "type": "income_certificate"
  },
  {
   "type": "death_certificate",
   "note": {
    "en": "Your husband's death certificate.",
    "hi": "पति का मृत्यु प्रमाण पत्र।"
   }
  },
  {
   "type": "residence_certificate"
  },
  {
   "type": "bank_passbook"
  },
  {
   "type": "photo"
  }
 ],
 "how_to_apply": [
  {
   "en": "Apply on the SSPMIS portal, or at the RTPS counter in your block office.",
   "hi": "SSPMIS पोर्टल पर या अपने प्रखंड के RTPS काउंटर पर आवेदन करें।"
  },
  {
   "en": "Keep the receipt and use its number to check status.",
   "hi": "रसीद रखें और उसके नंबर से स्थिति देखें।"
  }
 ],
 "apply_url": "https://www.sspmis.bihar.gov.in/",
 "application_window": {
  "status": "check_portal"
 },
 "sources": [
  {
   "url": "https://www.sspmis.bihar.gov.in/aboutUs",
   "title": "SSPMIS, Social Welfare Department, Bihar",
   "supports": "Eligibility",
   "retrieved_at": "2026-12-25"
  },
  {
   "url": "https://siwan.nic.in/scheme/laxmi-bai-social-security-pension/",
   "title": "Siwan district — Laxmi Bai Social Security Pension",
   "supports": "Age and income limit",
   "retrieved_at": "2026-12-25"
  },
  {
   "url": "https://www.newsonair.gov.in/bihar-govt-hikes-social-security-pensions-by-%E2%82%B9700/",
   "title": "AIR News — Bihar govt hikes Social Security Pensions by ₹700",
   "supports": "Increase to ₹1,100",
   "retrieved_at": "2026-12-25"
  }
 ],
 "verification": {
  "status": "official_extract",
  "last_verified": "2026-12-25",
  "method": "search_extract",
  "notes": {
   "en": "The death certificate is listed as a common requirement; confirm the exact document list at the counter.",
   "hi": "मृत्यु प्रमाण पत्र आम तौर पर माँगा जाता है; सही सूची काउंटर पर पूछें।"
  }
 },
 "execution": {
  "tier2_recipe": null,
  "tier3_template": "templates/br_laxmibai_pension.pdf"
 },
 "appeal": {
  "route": "bihar_lok_shikayat",
  "grievance_dept": "Social Welfare Department, Government of Bihar"
 },
 "source_expectations": [
  "60,?000"
 ]
}$j$::jsonb, true)
ON CONFLICT (id) DO UPDATE SET config = EXCLUDED.config, version = EXCLUDED.version, active = EXCLUDED.active;

INSERT INTO schemes (id, version, config, active) VALUES ('br_disability_pension', 1, $j${
 "id": "br_disability_pension",
 "version": 1,
 "name": {
  "en": "Bihar State Disability Pension",
  "hi": "बिहार निःशक्तता पेंशन योजना"
 },
 "description": {
  "en": "Monthly pension for people in Bihar with a disability of 40% or more.",
  "hi": "बिहार के 40% या अधिक दिव्यांगता वाले लोगों के लिए मासिक पेंशन।"
 },
 "state": "BR",
 "department": {
  "en": "Social Welfare Department, Government of Bihar",
  "hi": "समाज कल्याण विभाग, बिहार सरकार"
 },
 "category": "pension",
 "beneficiaries": [
  "disabled"
 ],
 "benefit": {
  "type": "monthly_cash",
  "amount_inr": 1100,
  "text": {
   "en": "₹1,100 a month, the rate announced for disability pensions in Bihar.",
   "hi": "₹1,100 प्रति माह, जो बिहार में दिव्यांगता पेंशन के लिए घोषित दर है।"
  }
 },
 "effort_score": 3,
 "eligibility": {
  "all": [
   {
    "field": "state",
    "op": "eq",
    "value": "BR",
    "label": {
     "en": "You live in Bihar",
     "hi": "आप बिहार में रहते हैं"
    }
   },
   {
    "field": "disability_percent",
    "op": "gte",
    "value": 40,
    "label": {
     "en": "Your certified disability is 40% or more",
     "hi": "आपकी प्रमाणित दिव्यांगता 40% या अधिक है"
    }
   }
  ]
 },
 "manual_conditions": [
  {
   "en": "You must not already receive the central Indira Gandhi disability pension.",
   "hi": "आप पहले से केंद्र की इंदिरा गांधी निःशक्तता पेंशन न पा रहे हों।"
  },
  {
   "en": "You should be a resident of Bihar or have lived there for at least 10 years.",
   "hi": "आप बिहार के निवासी हों या कम से कम 10 साल से रह रहे हों।"
  }
 ],
 "required_docs": [
  {
   "type": "aadhaar_masked"
  },
  {
   "type": "disability_certificate"
  },
  {
   "type": "voter_id",
   "optional": true
  },
  {
   "type": "residence_certificate"
  },
  {
   "type": "bank_passbook"
  },
  {
   "type": "photo"
  }
 ],
 "how_to_apply": [
  {
   "en": "Apply on the SSPMIS portal, or at the RTPS counter in your block office.",
   "hi": "SSPMIS पोर्टल पर या अपने प्रखंड के RTPS काउंटर पर आवेदन करें।"
  }
 ],
 "apply_url": "https://www.sspmis.bihar.gov.in/",
 "application_window": {
  "status": "check_portal"
 },
 "sources": [
  {
   "url": "https://www.sspmis.bihar.gov.in/aboutUs",
   "title": "SSPMIS, Social Welfare Department, Bihar",
   "supports": "40% rule, residence, no age or income limit",
   "retrieved_at": "2026-12-25"
  },
  {
   "url": "https://siwan.nic.in/scheme/bihar-state-disability-pension/",
   "title": "Siwan district — Bihar State Disability Pension",
   "supports": "Scheme description",
   "retrieved_at": "2026-12-25"
  }
 ],
 "verification": {
  "status": "official_extract",
  "last_verified": "2026-12-25",
  "method": "search_extract"
 },
 "execution": {
  "tier2_recipe": null,
  "tier3_template": "templates/br_disability_pension.pdf"
 },
 "appeal": {
  "route": "bihar_lok_shikayat",
  "grievance_dept": "Social Welfare Department, Government of Bihar"
 },
 "source_expectations": [
  "40"
 ]
}$j$::jsonb, true)
ON CONFLICT (id) DO UPDATE SET config = EXCLUDED.config, version = EXCLUDED.version, active = EXCLUDED.active;

INSERT INTO schemes (id, version, config, active) VALUES ('br_kanya_vivah', 1, $j${
 "id": "br_kanya_vivah",
 "version": 1,
 "name": {
  "en": "Mukhyamantri Kanya Vivah Yojana",
  "hi": "मुख्यमंत्री कन्या विवाह योजना"
 },
 "description": {
  "en": "One-time help for the marriage of a daughter from a poor family in Bihar.",
  "hi": "बिहार के ग़रीब परिवार की बेटी के विवाह के लिए एकमुश्त सहायता।"
 },
 "state": "BR",
 "department": {
  "en": "Social Welfare Department, Government of Bihar",
  "hi": "समाज कल्याण विभाग, बिहार सरकार"
 },
 "category": "marriage_assistance",
 "beneficiaries": [
  "women",
  "low_income"
 ],
 "benefit": {
  "type": "one_time",
  "amount_inr": 5000,
  "text": {
   "en": "₹5,000 paid to the bride's bank account.",
   "hi": "₹5,000 दुल्हन के बैंक खाते में।"
  }
 },
 "effort_score": 3,
 "eligibility": {
  "all": [
   {
    "field": "state",
    "op": "eq",
    "value": "BR",
    "label": {
     "en": "You live in Bihar",
     "hi": "आप बिहार में रहते हैं"
    }
   },
   {
    "field": "daughter_marriage",
    "op": "eq",
    "value": "yes",
    "label": {
     "en": "There is a daughter's marriage in the family",
     "hi": "परिवार में बेटी का विवाह है"
    }
   },
   {
    "field": "annual_income",
    "op": "lte",
    "value": 60000,
    "label": {
     "en": "Family income limit (often quoted as ₹60,000; not confirmed on an official page)",
     "hi": "पारिवारिक आय सीमा (अक्सर ₹60,000 बताई जाती है; आधिकारिक पन्ने पर पुष्टि नहीं हुई)"
    },
    "confirmed": false
   }
  ]
 },
 "manual_conditions": [
  {
   "en": "No dowry may be given; a self-declaration is required.",
   "hi": "दहेज नहीं दिया गया हो; स्व-घोषणा देनी होगी।"
  }
 ],
 "required_docs": [
  {
   "type": "income_certificate"
  },
  {
   "type": "residence_certificate"
  },
  {
   "type": "marriage_proof"
  },
  {
   "type": "self_declaration",
   "note": {
    "en": "Declaration that no dowry was given.",
    "hi": "दहेज न देने की घोषणा।"
   }
  },
  {
   "type": "bank_passbook",
   "note": {
    "en": "The bride's account.",
    "hi": "दुल्हन का खाता।"
   }
  }
 ],
 "how_to_apply": [
  {
   "en": "Apply on the Bihar RTPS / ServicePlus portal or at your block's RTPS counter.",
   "hi": "बिहार RTPS / ServicePlus पोर्टल या प्रखंड के RTPS काउंटर पर आवेदन करें।"
  }
 ],
 "apply_url": "https://serviceonline.bihar.gov.in/",
 "application_window": {
  "status": "check_portal"
 },
 "sources": [
  {
   "url": "https://serviceonline.bihar.gov.in/getServiceDesc.html?serviceId=8930002",
   "title": "ServicePlus Bihar — service description",
   "supports": "Required documents",
   "retrieved_at": "2026-12-25"
  },
  {
   "url": "https://state.bihar.gov.in/cache/39/Chhatra%20Yojna/Mukhyamantri%20Mahila%20Shashaktikaran%20Chatra%20Yojna/Mukhayamantri%20Kanya%20Vivah%20Yojna.pdf",
   "title": "Bihar government scheme note",
   "supports": "Amount",
   "retrieved_at": "2026-12-25"
  }
 ],
 "verification": {
  "status": "official_extract",
  "last_verified": "2026-12-25",
  "method": "search_extract",
  "notes": {
   "en": "The income limit could not be confirmed.",
   "hi": "आय सीमा की पुष्टि नहीं हो सकी।"
  }
 },
 "execution": {
  "tier2_recipe": null,
  "tier3_template": "templates/br_kanya_vivah.pdf"
 },
 "appeal": {
  "route": "bihar_lok_shikayat",
  "grievance_dept": "Social Welfare Department, Government of Bihar"
 },
 "source_expectations": [
  "income"
 ]
}$j$::jsonb, true)
ON CONFLICT (id) DO UPDATE SET config = EXCLUDED.config, version = EXCLUDED.version, active = EXCLUDED.active;

INSERT INTO schemes (id, version, config, active) VALUES ('br_kanya_utthan_graduate', 1, $j${
 "id": "br_kanya_utthan_graduate",
 "version": 1,
 "name": {
  "en": "Mukhyamantri Kanya Utthan (Graduate girls)",
  "hi": "मुख्यमंत्री कन्या उत्थान योजना (स्नातक)"
 },
 "description": {
  "en": "One-time incentive for girls of Bihar who complete graduation.",
  "hi": "स्नातक पूरा करने वाली बिहार की लड़कियों के लिए एकमुश्त प्रोत्साहन राशि।"
 },
 "state": "BR",
 "department": {
  "en": "Education Department, Government of Bihar",
  "hi": "शिक्षा विभाग, बिहार सरकार"
 },
 "category": "scholarship",
 "beneficiaries": [
  "students",
  "women"
 ],
 "benefit": {
  "type": "one_time",
  "amount_inr": null,
  "text": {
   "en": "One-time incentive. Official pages found give an older amount of ₹25,000; confirm the current amount on the portal.",
   "hi": "एकमुश्त प्रोत्साहन राशि। मिले आधिकारिक पन्नों पर पुरानी राशि ₹25,000 है; वर्तमान राशि पोर्टल पर देखें।"
  }
 },
 "effort_score": 2,
 "eligibility": {
  "all": [
   {
    "field": "state",
    "op": "eq",
    "value": "BR",
    "label": {
     "en": "You live in Bihar",
     "hi": "आप बिहार में रहते हैं"
    }
   },
   {
    "field": "gender",
    "op": "eq",
    "value": "female",
    "label": {
     "en": "You are a girl or woman",
     "hi": "आप लड़की या महिला हैं"
    }
   },
   {
    "field": "education_level",
    "op": "in",
    "value": [
     "graduate",
     "postgraduate"
    ],
    "label": {
     "en": "You have completed graduation",
     "hi": "आपने स्नातक पूरा किया है"
    }
   }
  ]
 },
 "manual_conditions": [
  {
   "en": "Your university must have uploaded your result to the Medhasoft portal.",
   "hi": "विश्वविद्यालय ने आपका परिणाम मेधासॉफ्ट पोर्टल पर डाला हो।"
  }
 ],
 "required_docs": [
  {
   "type": "aadhaar_masked"
  },
  {
   "type": "graduation_marksheet"
  },
  {
   "type": "residence_certificate"
  },
  {
   "type": "bank_passbook"
  },
  {
   "type": "photo",
   "optional": true
  }
 ],
 "how_to_apply": [
  {
   "en": "Check that your name is on the Medhasoft portal, then register and submit.",
   "hi": "मेधासॉफ्ट पोर्टल पर अपना नाम जाँचें, फिर पंजीकरण कर जमा करें।"
  }
 ],
 "apply_url": "https://medhasoft.bihar.gov.in/",
 "application_window": {
  "status": "check_portal"
 },
 "sources": [
  {
   "url": "https://medhasoft.bihar.gov.in/",
   "title": "Medhasoft, Education Department, Bihar",
   "supports": "Graduate incentive scheme exists",
   "retrieved_at": "2026-12-25"
  }
 ],
 "verification": {
  "status": "unverified",
  "last_verified": "2026-12-25",
  "method": "search_extract",
  "notes": {
   "en": "Current amount, conditions and documents were not confirmed on an official page.",
   "hi": "वर्तमान राशि, शर्तों और दस्तावेज़ों की आधिकारिक पन्ने पर पुष्टि नहीं हुई।"
  }
 },
 "execution": {
  "tier2_recipe": null,
  "tier3_template": "templates/br_kanya_utthan_graduate.pdf"
 },
 "appeal": {
  "route": "bihar_lok_shikayat",
  "grievance_dept": "Education Department, Government of Bihar"
 }
}$j$::jsonb, true)
ON CONFLICT (id) DO UPDATE SET config = EXCLUDED.config, version = EXCLUDED.version, active = EXCLUDED.active;

INSERT INTO schemes (id, version, config, active) VALUES ('pmjay_70plus', 1, $j${
 "id": "pmjay_70plus",
 "version": 1,
 "name": {
  "en": "Ayushman Bharat PM-JAY for age 70+ (Vay Vandana)",
  "hi": "आयुष्मान भारत PM-JAY 70+ (वय वंदना कार्ड)"
 },
 "description": {
  "en": "Free hospital treatment cover for every senior citizen aged 70 or above, whatever the income.",
  "hi": "70 साल या अधिक उम्र के हर बुज़ुर्ग के लिए मुफ़्त अस्पताल इलाज, आय चाहे जो हो।"
 },
 "state": "IN",
 "department": {
  "en": "National Health Authority, Government of India",
  "hi": "राष्ट्रीय स्वास्थ्य प्राधिकरण, भारत सरकार"
 },
 "category": "health",
 "beneficiaries": [
  "senior_citizens"
 ],
 "benefit": {
  "type": "insurance_cover",
  "amount_inr": 500000,
  "text": {
   "en": "Hospital treatment cover of up to ₹5,00,000 a year, shared by the 70+ members of a family.",
   "hi": "साल में ₹5,00,000 तक का अस्पताल इलाज, परिवार के 70+ सदस्यों के लिए साझा।"
  }
 },
 "effort_score": 1,
 "eligibility": {
  "all": [
   {
    "field": "age",
    "op": "gte",
    "value": 70,
    "label": {
     "en": "You are 70 or older (as on Aadhaar)",
     "hi": "आपकी उम्र 70 या अधिक है (आधार के अनुसार)"
    }
   }
  ]
 },
 "manual_conditions": [
  {
   "en": "If you use CGHS or a similar government health scheme, you must choose one of the two.",
   "hi": "अगर आप CGHS जैसी सरकारी स्वास्थ्य योजना में हैं तो दोनों में से एक चुननी होगी।"
  }
 ],
 "required_docs": [
  {
   "type": "aadhaar_masked"
  }
 ],
 "how_to_apply": [
  {
   "en": "Enrol on the NHA beneficiary portal, the Ayushman app, or at an empanelled hospital.",
   "hi": "NHA लाभार्थी पोर्टल, आयुष्मान ऐप या सूचीबद्ध अस्पताल में नामांकन करें।"
  },
  {
   "en": "Complete Aadhaar e-KYC to receive the Ayushman Vay Vandana card.",
   "hi": "आधार e-KYC पूरा करके आयुष्मान वय वंदना कार्ड पाएँ।"
  }
 ],
 "apply_url": "https://beneficiary.nha.gov.in/",
 "application_window": {
  "status": "check_portal"
 },
 "sources": [
  {
   "url": "https://cgrms.nha.gov.in/FAQVayVandana.pdf",
   "title": "NHA — FAQs AB-PMJAY Vay Vandana Card",
   "supports": "Age, income, cover, Aadhaar",
   "retrieved_at": "2026-12-25"
  },
  {
   "url": "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2079021&reg=3&lang=2",
   "title": "PIB — Update on Health Insurance for Senior Citizens",
   "supports": "Eligibility",
   "retrieved_at": "2026-12-25"
  }
 ],
 "verification": {
  "status": "official_extract",
  "last_verified": "2026-12-25",
  "method": "search_extract"
 },
 "execution": {
  "tier2_recipe": null,
  "tier3_template": "templates/pmjay_70plus.pdf"
 },
 "appeal": {
  "route": "cpgrams",
  "grievance_dept": "National Health Authority, Government of India"
 },
 "source_expectations": [
  "70"
 ]
}$j$::jsonb, true)
ON CONFLICT (id) DO UPDATE SET config = EXCLUDED.config, version = EXCLUDED.version, active = EXCLUDED.active;

INSERT INTO schemes (id, version, config, active) VALUES ('pmusp_csss', 1, $j${
 "id": "pmusp_csss",
 "version": 1,
 "name": {
  "en": "PM-USP Central Sector Scholarship (College students)",
  "hi": "PM-USP केंद्रीय क्षेत्र छात्रवृत्ति (कॉलेज छात्र)"
 },
 "description": {
  "en": "Merit scholarship for college students who scored in the top 20% of their Class 12 board.",
  "hi": "कक्षा 12 बोर्ड में शीर्ष 20% में आने वाले कॉलेज छात्रों के लिए मेधा छात्रवृत्ति।"
 },
 "state": "IN",
 "department": {
  "en": "Department of Higher Education, Government of India",
  "hi": "उच्च शिक्षा विभाग, भारत सरकार"
 },
 "category": "scholarship",
 "beneficiaries": [
  "students"
 ],
 "benefit": {
  "type": "yearly_cash",
  "amount_inr": 12000,
  "text": {
   "en": "₹12,000 a year for the first three years of graduation, ₹20,000 a year at postgraduate level.",
   "hi": "स्नातक के पहले तीन साल ₹12,000 प्रति वर्ष, स्नातकोत्तर में ₹20,000 प्रति वर्ष।"
  }
 },
 "effort_score": 2,
 "eligibility": {
  "all": [
   {
    "field": "education_level",
    "op": "in",
    "value": [
     "class_12",
     "graduate"
    ],
    "label": {
     "en": "You have passed Class 12",
     "hi": "आप कक्षा 12 पास हैं"
    }
   },
   {
    "field": "currently_studying",
    "op": "eq",
    "value": "yes",
    "label": {
     "en": "You are studying a regular degree course",
     "hi": "आप नियमित डिग्री कोर्स कर रहे हैं"
    }
   },
   {
    "field": "annual_income",
    "op": "lte",
    "value": 450000,
    "label": {
     "en": "Family income is up to ₹4,50,000 a year",
     "hi": "परिवार की सालाना आय ₹4,50,000 तक है"
    }
   }
  ]
 },
 "manual_conditions": [
  {
   "en": "You must be above the 80th percentile in your stream of your Class 12 board.",
   "hi": "अपनी स्ट्रीम में कक्षा 12 बोर्ड के 80 पर्सेंटाइल से ऊपर होना चाहिए।"
  },
  {
   "en": "Diploma, distance and correspondence courses do not count.",
   "hi": "डिप्लोमा, दूरस्थ और पत्राचार कोर्स मान्य नहीं हैं।"
  },
  {
   "en": "You must not take another scholarship or fee waiver.",
   "hi": "आप दूसरी छात्रवृत्ति या फ़ीस माफ़ी न ले रहे हों।"
  }
 ],
 "required_docs": [
  {
   "type": "aadhaar_masked"
  },
  {
   "type": "income_certificate"
  },
  {
   "type": "class12_certificate"
  },
  {
   "type": "marksheet"
  },
  {
   "type": "admission_proof"
  },
  {
   "type": "bank_passbook"
  }
 ],
 "how_to_apply": [
  {
   "en": "Register on the National Scholarship Portal and choose the scheme.",
   "hi": "राष्ट्रीय छात्रवृत्ति पोर्टल पर पंजीकरण करें और योजना चुनें।"
  },
  {
   "en": "Ask your institute to verify the application.",
   "hi": "अपने संस्थान से आवेदन सत्यापित कराएँ।"
  }
 ],
 "apply_url": "https://scholarships.gov.in/",
 "application_window": {
  "status": "seasonal",
  "note": {
   "en": "Opens once a year on the National Scholarship Portal. Check the portal for this year's dates.",
   "hi": "साल में एक बार राष्ट्रीय छात्रवृत्ति पोर्टल पर खुलती है। इस साल की तारीख़ें पोर्टल पर देखें।"
  }
 },
 "sources": [
  {
   "url": "https://scholarships.gov.in/public/schemeGuidelines/Guidelines_DOHE_CSSS.pdf",
   "title": "PM-USP CSSS Guidelines",
   "supports": "Percentile, income, amount, duration",
   "retrieved_at": "2026-12-25"
  },
  {
   "url": "https://scholarships.gov.in/public/schemeGuidelines/FAQ_DOHE_CSSS.pdf",
   "title": "CSSS FAQ",
   "supports": "Exclusions and income certificate",
   "retrieved_at": "2026-12-25"
  }
 ],
 "verification": {
  "status": "official_extract",
  "last_verified": "2026-12-25",
  "method": "search_extract",
  "notes": {
   "en": "The exact document list was not quoted in the sources read; confirm on the portal.",
   "hi": "पढ़े गए स्रोतों में दस्तावेज़ों की पूरी सूची नहीं थी; पोर्टल पर पुष्टि करें।"
  }
 },
 "execution": {
  "tier2_recipe": null,
  "tier3_template": "templates/pmusp_csss.pdf"
 },
 "appeal": {
  "route": "cpgrams",
  "grievance_dept": "Department of Higher Education, Government of India"
 }
}$j$::jsonb, true)
ON CONFLICT (id) DO UPDATE SET config = EXCLUDED.config, version = EXCLUDED.version, active = EXCLUDED.active;

INSERT INTO schemes (id, version, config, active) VALUES ('pmmvy', 1, $j${
 "id": "pmmvy",
 "version": 1,
 "name": {
  "en": "PM Matru Vandana Yojana (Maternity support)",
  "hi": "प्रधानमंत्री मातृ वंदना योजना"
 },
 "description": {
  "en": "Cash support for mothers for the first child, and for a second child if she is a girl.",
  "hi": "पहले बच्चे पर, और दूसरा बच्चा बेटी होने पर, माताओं को नक़द सहायता।"
 },
 "state": "IN",
 "department": {
  "en": "Ministry of Women and Child Development, Government of India",
  "hi": "महिला एवं बाल विकास मंत्रालय, भारत सरकार"
 },
 "category": "maternity",
 "beneficiaries": [
  "women"
 ],
 "benefit": {
  "type": "one_time",
  "amount_inr": 5000,
  "text": {
   "en": "₹5,000 in two instalments for the first child; ₹6,000 in one instalment if the second child is a girl.",
   "hi": "पहले बच्चे पर दो किस्तों में ₹5,000; दूसरा बच्चा बेटी हो तो एक किस्त में ₹6,000।"
  }
 },
 "effort_score": 2,
 "eligibility": {
  "all": [
   {
    "field": "gender",
    "op": "eq",
    "value": "female",
    "label": {
     "en": "You are a woman",
     "hi": "आप महिला हैं"
    }
   },
   {
    "field": "age",
    "op": "gte",
    "value": 19,
    "label": {
     "en": "You are 19 or older",
     "hi": "आपकी उम्र 19 या अधिक है"
    }
   },
   {
    "field": "pregnant_or_new_mother",
    "op": "eq",
    "value": "yes",
    "label": {
     "en": "You are pregnant or a new mother",
     "hi": "आप गर्भवती हैं या हाल में माँ बनी हैं"
    }
   },
   {
    "field": "govt_employee",
    "op": "eq",
    "value": "no",
    "label": {
     "en": "You are not in a regular government job",
     "hi": "आप नियमित सरकारी नौकरी में नहीं हैं"
    }
   }
  ]
 },
 "manual_conditions": [
  {
   "en": "It is for the first living child, or a second child who is a girl.",
   "hi": "यह पहले जीवित बच्चे या दूसरी बेटी के लिए है।"
  },
  {
   "en": "You may need proof of an eligible category (for example ration card or job card). Ask your Anganwadi worker.",
   "hi": "पात्र श्रेणी का प्रमाण (जैसे राशन कार्ड या जॉब कार्ड) लग सकता है। आँगनवाड़ी सेविका से पूछें।"
  }
 ],
 "required_docs": [
  {
   "type": "aadhaar_masked"
  },
  {
   "type": "mcp_card"
  },
  {
   "type": "bank_passbook",
   "note": {
    "en": "Account linked with Aadhaar.",
    "hi": "आधार से जुड़ा खाता।"
   }
  },
  {
   "type": "birth_certificate",
   "optional": true,
   "note": {
    "en": "Needed for the instalment after birth.",
    "hi": "जन्म के बाद की किस्त के लिए।"
   }
  },
  {
   "type": "category_proof",
   "optional": true
  }
 ],
 "how_to_apply": [
  {
   "en": "Register at your Anganwadi centre or health centre, or on the PMMVY portal.",
   "hi": "आँगनवाड़ी या स्वास्थ्य केंद्र में, या PMMVY पोर्टल पर पंजीकरण करें।"
  }
 ],
 "apply_url": "https://pmmvy.wcd.gov.in/",
 "application_window": {
  "status": "check_portal"
 },
 "sources": [
  {
   "url": "https://www.pib.gov.in/PressNoteDetails.aspx?NoteId=155085&ModuleId=3&reg=48&lang=2",
   "title": "PIB — PMMVY press note",
   "supports": "Amounts and instalments",
   "retrieved_at": "2026-12-25"
  },
  {
   "url": "https://www.spniwcd.wcd.gov.in/uploads/pdf/1710098119_HDEXdpWMb1.pdf",
   "title": "PMMVY FAQs",
   "supports": "Age, documents",
   "retrieved_at": "2026-12-25"
  }
 ],
 "verification": {
  "status": "official_extract",
  "last_verified": "2026-12-25",
  "method": "search_extract",
  "notes": {
   "en": "Beneficiary-category and income conditions differ between pages.",
   "hi": "लाभार्थी श्रेणी और आय की शर्तें अलग-अलग पन्नों पर अलग हैं।"
  }
 },
 "execution": {
  "tier2_recipe": null,
  "tier3_template": "templates/pmmvy.pdf"
 },
 "appeal": {
  "route": "cpgrams",
  "grievance_dept": "Ministry of Women and Child Development, Government of India"
 },
 "source_expectations": [
  "5,?000",
  "6,?000"
 ]
}$j$::jsonb, true)
ON CONFLICT (id) DO UPDATE SET config = EXCLUDED.config, version = EXCLUDED.version, active = EXCLUDED.active;

INSERT INTO schemes (id, version, config, active) VALUES ('pm_kisan', 2, $j${
 "id": "pm_kisan",
 "version": 2,
 "name": {
  "en": "PM-KISAN (Farmer Income Support)",
  "hi": "पीएम-किसान सम्मान निधि"
 },
 "description": {
  "en": "Income support for farmer families who own cultivable land.",
  "hi": "खेती की ज़मीन वाले किसान परिवारों को आय सहायता।"
 },
 "state": "IN",
 "department": {
  "en": "Ministry of Agriculture and Farmers Welfare, Government of India",
  "hi": "कृषि एवं किसान कल्याण मंत्रालय, भारत सरकार"
 },
 "category": "agriculture",
 "beneficiaries": [
  "farmers"
 ],
 "benefit": {
  "type": "yearly_cash",
  "amount_inr": 6000,
  "text": {
   "en": "₹6,000 a year per family, in three instalments of ₹2,000.",
   "hi": "प्रति परिवार ₹6,000 प्रति वर्ष, ₹2,000 की तीन किस्तों में।"
  }
 },
 "effort_score": 2,
 "eligibility": {
  "all": [
   {
    "field": "occupation",
    "op": "in",
    "value": [
     "farmer"
    ],
    "label": {
     "en": "You are a farmer",
     "hi": "आप किसान हैं"
    }
   },
   {
    "field": "owns_farmland",
    "op": "eq",
    "value": "yes",
    "label": {
     "en": "Your family owns cultivable land",
     "hi": "परिवार के नाम खेती की ज़मीन है"
    }
   },
   {
    "field": "income_tax_payer",
    "op": "eq",
    "value": "no",
    "label": {
     "en": "Nobody in the family paid income tax last year",
     "hi": "परिवार में किसी ने पिछले साल आयकर नहीं दिया"
    }
   },
   {
    "field": "govt_employee",
    "op": "neq",
    "value": "yes",
    "label": {
     "en": "No family member is a government employee (Group D / MTS allowed)",
     "hi": "परिवार में कोई सरकारी कर्मचारी नहीं (ग्रुप D / MTS मान्य)"
    }
   }
  ]
 },
 "manual_conditions": [
  {
   "en": "Land must have been in the family's name on 1 February 2019. Land got later is held for checking.",
   "hi": "ज़मीन 1 फ़रवरी 2019 को परिवार के नाम होनी चाहिए। बाद में मिली ज़मीन की जाँच होती है।"
  },
  {
   "en": "Pensioners receiving ₹10,000 or more a month, constitutional post holders and registered professionals are excluded.",
   "hi": "₹10,000 या अधिक मासिक पेंशन पाने वाले, संवैधानिक पद वाले और पंजीकृत पेशेवर बाहर हैं।"
  }
 ],
 "required_docs": [
  {
   "type": "aadhaar_masked"
  },
  {
   "type": "land_record"
  },
  {
   "type": "bank_passbook"
  }
 ],
 "how_to_apply": [
  {
   "en": "Register as a new farmer on the PM-KISAN portal or at a CSC centre.",
   "hi": "PM-KISAN पोर्टल या CSC केंद्र पर नए किसान के रूप में पंजीकरण करें।"
  },
  {
   "en": "Complete e-KYC and check status on the portal.",
   "hi": "e-KYC पूरा करें और पोर्टल पर स्थिति देखें।"
  }
 ],
 "apply_url": "https://pmkisan.gov.in/",
 "application_window": {
  "status": "check_portal"
 },
 "sources": [
  {
   "url": "https://pmkisan.gov.in/",
   "title": "PM-Kisan Samman Nidhi",
   "supports": "Exclusion list",
   "retrieved_at": "2026-12-25"
  },
  {
   "url": "https://pmkisan.gov.in/Documents/RevisedFAQ.pdf",
   "title": "PM-KISAN Revised FAQ",
   "supports": "Amount, tax rule, cut-off date, Aadhaar and bank details",
   "retrieved_at": "2026-12-25"
  }
 ],
 "verification": {
  "status": "official_extract",
  "last_verified": "2026-12-25",
  "method": "search_extract"
 },
 "execution": {
  "tier2_recipe": null,
  "tier3_template": "templates/pm_kisan.pdf"
 },
 "appeal": {
  "route": "cpgrams",
  "grievance_dept": "Ministry of Agriculture and Farmers Welfare, Government of India"
 },
 "source_expectations": [
  "income tax"
 ]
}$j$::jsonb, true)
ON CONFLICT (id) DO UPDATE SET config = EXCLUDED.config, version = EXCLUDED.version, active = EXCLUDED.active;

INSERT INTO schemes (id, version, config, active) VALUES ('pm_ujjwala', 2, $j${
 "id": "pm_ujjwala",
 "version": 2,
 "name": {
  "en": "PM Ujjwala Yojana (LPG Connection)",
  "hi": "पीएम उज्ज्वला योजना"
 },
 "description": {
  "en": "Deposit-free LPG gas connection for women from poor households.",
  "hi": "ग़रीब परिवारों की महिलाओं के लिए बिना जमा राशि का LPG गैस कनेक्शन।"
 },
 "state": "IN",
 "department": {
  "en": "Ministry of Petroleum and Natural Gas, Government of India",
  "hi": "पेट्रोलियम एवं प्राकृतिक गैस मंत्रालय, भारत सरकार"
 },
 "category": "household",
 "beneficiaries": [
  "women",
  "low_income"
 ],
 "benefit": {
  "type": "in_kind",
  "amount_inr": null,
  "text": {
   "en": "Deposit-free gas connection with the first refill and stove free.",
   "hi": "बिना जमा राशि गैस कनेक्शन, पहली रिफ़िल और चूल्हा मुफ़्त।"
  }
 },
 "effort_score": 1,
 "eligibility": {
  "all": [
   {
    "field": "gender",
    "op": "eq",
    "value": "female",
    "label": {
     "en": "You are a woman",
     "hi": "आप महिला हैं"
    }
   },
   {
    "field": "age",
    "op": "gte",
    "value": 18,
    "label": {
     "en": "You are 18 or older",
     "hi": "आपकी उम्र 18 या अधिक है"
    }
   },
   {
    "field": "has_lpg_connection",
    "op": "eq",
    "value": "no",
    "label": {
     "en": "Your home has no LPG connection",
     "hi": "घर में कोई LPG कनेक्शन नहीं है"
    }
   },
   {
    "field": "income_tax_payer",
    "op": "eq",
    "value": "no",
    "label": {
     "en": "Nobody in the family pays income tax",
     "hi": "परिवार में कोई आयकर नहीं देता"
    }
   },
   {
    "field": "govt_employee",
    "op": "eq",
    "value": "no",
    "label": {
     "en": "No family member has a government job",
     "hi": "परिवार में कोई सरकारी नौकरी में नहीं"
    }
   }
  ]
 },
 "manual_conditions": [
  {
   "en": "You sign a declaration that none of the listed exclusions apply (for example a family member earning over ₹10,000 a month, or a motor vehicle).",
   "hi": "आपको घोषणा करनी होगी कि सूची की कोई शर्त लागू नहीं (जैसे ₹10,000 से अधिक मासिक कमाई या मोटर वाहन)।"
  }
 ],
 "required_docs": [
  {
   "type": "aadhaar_masked",
   "note": {
    "en": "For you and all adult family members.",
    "hi": "आपका और परिवार के सभी वयस्कों का।"
   }
  },
  {
   "type": "ration_card"
  },
  {
   "type": "self_declaration",
   "note": {
    "en": "The deprivation declaration on pmuy.gov.in.",
    "hi": "pmuy.gov.in पर दिया गया वंचना घोषणा पत्र।"
   }
  },
  {
   "type": "bank_passbook"
  },
  {
   "type": "photo",
   "optional": true
  }
 ],
 "how_to_apply": [
  {
   "en": "Apply on pmuy.gov.in or at your nearest LPG distributor.",
   "hi": "pmuy.gov.in पर या नज़दीकी गैस वितरक के पास आवेदन करें।"
  },
  {
   "en": "The distributor checks your original documents.",
   "hi": "वितरक आपके मूल दस्तावेज़ जाँचता है।"
  }
 ],
 "apply_url": "https://www.pmuy.gov.in/",
 "application_window": {
  "status": "check_portal"
 },
 "sources": [
  {
   "url": "https://www.pmuy.gov.in/faq.html",
   "title": "PMUY FAQ",
   "supports": "Eligibility, documents, benefit",
   "retrieved_at": "2026-12-25"
  },
  {
   "url": "https://www.pmuy.gov.in/documents/Deprivation_Declaration_for_Poor_Households_English.pdf",
   "title": "PMUY deprivation declaration",
   "supports": "Exclusion list",
   "retrieved_at": "2026-12-25"
  }
 ],
 "verification": {
  "status": "official_extract",
  "last_verified": "2026-12-25",
  "method": "search_extract"
 },
 "execution": {
  "tier2_recipe": null,
  "tier3_template": "templates/pm_ujjwala.pdf"
 },
 "appeal": {
  "route": "cpgrams",
  "grievance_dept": "Ministry of Petroleum and Natural Gas, Government of India"
 },
 "source_expectations": [
  "18"
 ]
}$j$::jsonb, true)
ON CONFLICT (id) DO UPDATE SET config = EXCLUDED.config, version = EXCLUDED.version, active = EXCLUDED.active;

-- Original Rajasthan/central rows: preserved, but labelled honestly. They carry no source URLs.
UPDATE schemes SET config = config
  || jsonb_build_object('state', CASE WHEN id LIKE 'rj\_%' OR id = 'nfbs' THEN 'RJ' ELSE 'IN' END)
  || jsonb_build_object('verification', jsonb_build_object('status', 'unverified', 'notes', jsonb_build_object(
       'en', 'From the original seed data. No official source is recorded, so treat the details as unconfirmed.',
       'hi', 'यह पुरानी जानकारी है। कोई आधिकारिक स्रोत दर्ज नहीं है, इसलिए इसे अपुष्ट मानें।')))
WHERE NOT config ? 'verification';
