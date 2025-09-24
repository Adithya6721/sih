export type Clause = { original_text: string; type: string; page_number: number };

export type EnrichedClause = {
  exact_original_text: string;
  plain_explanation_english: string;
  hindi_translation: string;
  tamil_translation: string;
  risk_level: 'low' | 'medium' | 'high';
  related_law: {
    act: string;
    section: string;
    case_law?: string;
    notes: string;
  };
  page_number: number;
  type: string;
};

const patterns: { type: string; regex: RegExp }[] = [
  { type: 'confidentiality', regex: /confidential|non[-\s]?disclosure|nda/i },
  { type: 'termination', regex: /terminate|termination|notice period/i },
  { type: 'payment_obligation', regex: /payment|consideration|fees|charges|remuneration/i },
  { type: 'liability', regex: /liability|indemnif(y|ication)|hold harmless/i },
  { type: 'jurisdiction', regex: /jurisdiction|venue|governing law|court/i },
  { type: 'parties_dates', regex: /between\s+.*\s+and\s+.*|dated\s+\d{1,2}\s+\w+\s+\d{4}/i },
];

export function extractClausesFromPages(pages: { page_number: number; text: string }[]): Clause[] {
  const results: Clause[] = [];
  for (const page of pages) {
    const lines = page.text.split(/\n+/);
    for (const line of lines) {
      for (const { type, regex } of patterns) {
        if (regex.test(line)) {
          // Capture the exact original text line as the clause snippet
          results.push({ original_text: line.trim(), type, page_number: page.page_number });
          break;
        }
      }
    }
  }
  return results;
}

// Deterministic enrichment for legal clauses with translations and Indian law references
export function extractEnrichedClausesFromPages(pages: { page_number: number; text: string }[]): EnrichedClause[] {
  const base = extractClausesFromPages(pages);

  const mapForType = (type: string, text: string): Omit<EnrichedClause, 'page_number' | 'type' | 'exact_original_text'> => {
    switch (type) {
      case 'confidentiality':
        return {
          plain_explanation_english: 'Obligates parties to keep specified information confidential and not disclose it.',
          hindi_translation: 'पक्षों को निर्दिष्ट जानकारी को गोपनीय रखने और उसका प्रकटीकरण न करने के लिए बाध्य करता है।',
          tamil_translation: 'குறிப்பிட்ட தகவலை ரகசியமாக வைத்திருக்கவும் வெளிப்படுத்த வேண்டாமென தரப்புகளைப் பிணைக்கிறது.',
          risk_level: 'medium',
          related_law: {
            act: 'Information Technology Act, 2000',
            section: 'Section 72 (Penalty for breach of confidentiality and privacy)',
            case_law: 'Niranjan Hemchandra Sashittal v. State of Maharashtra (2013) 4 SCC 642',
            notes: 'Confidentiality clauses are enforceable; remedies lie in contract and IT Act §72 for unauthorized disclosure.'
          }
        };
      case 'termination':
        return {
          plain_explanation_english: 'Allows ending the contract upon notice or specified events/ breaches.',
          hindi_translation: 'ध्यान अथवा निर्दिष्ट घटनाओं/उल्लंघनों पर अनुबंध समाप्त करने की अनुमति देता है।',
          tamil_translation: 'அறிவிப்பு அல்லது குறிப்பிட்ட நிகழ்வுகள்/முறைகேடுகள் நிகழ்ந்தால் ஒப்பந்தத்தை முடிக்க அனுமதிக்கிறது.',
          risk_level: 'medium',
          related_law: {
            act: 'Indian Contract Act, 1872',
            section: 'Sections 39 (anticipatory breach), 73-75 (consequences)',
            case_law: 'ONGC v. Saw Pipes Ltd. (2003) 5 SCC 705',
            notes: 'Termination must align with contractual terms; wrongful termination exposes to damages under §§73-75.'
          }
        };
      case 'payment_obligation':
        return {
          plain_explanation_english: 'Specifies consideration, fees, or charges payable and timelines.',
          hindi_translation: 'देय पारिश्रमिक, शुल्क या भुगतान की राशि और समय-सीमा निर्दिष्ट करता है।',
          tamil_translation: 'செலுத்த வேண்டிய பரிசாகம்/கட்டணங்கள் மற்றும் காலக்கெடு குறித்து குறிப்பிடுகிறது.',
          risk_level: /late|interest|penalty|default|compound/i.test(text) ? 'high' : /advance|upfront/i.test(text) ? 'medium' : 'low',
          related_law: {
            act: 'Indian Contract Act, 1872',
            section: 'Section 10 (lawful consideration), Section 73 (compensation for breach)',
            case_law: 'Kailash Nath Associates v. DDA (2015) 4 SCC 136',
            notes: 'Clear consideration terms reduce disputes; delay/interest terms implicate §73 on damages.'
          }
        };
      case 'liability':
        return {
          plain_explanation_english: 'Allocates responsibility for losses; may include indemnity or limitations.',
          hindi_translation: 'हानि के लिए जिम्मेदारी का निर्धारण; इसमें क्षतिपूर्ति या सीमाएं शामिल हो सकती हैं।',
          tamil_translation: 'நஷ்டங்களுக்கான பொறுப்பை ஒதுக்குகிறது; இழப்பீடு/கட்டுப்பாடுகள் உள்ளடங்கலாம்.',
          risk_level: /unlimited|consequential|indirect/i.test(text) ? 'high' : 'medium',
          related_law: {
            act: 'Indian Contract Act, 1872',
            section: 'Sections 124-125 (Indemnity)',
            case_law: 'Gajanan Moreshwar v. Moreshwar Madan AIR 1942 Bom 302',
            notes: 'Indemnity clauses enforceable; exclusion of consequential damages scrutinized under general contract principles.'
          }
        };
      case 'jurisdiction':
        return {
          plain_explanation_english: 'Decides governing law or court/forum for disputes.',
          hindi_translation: 'विवादों के लिए प्रासंगिक कानून या न्यायालय/फोरम निर्धारित करता है।',
          tamil_translation: 'சட்டம் அல்லது வழக்குத் தீர்ப்பிடம்/நீதிமன்றத்தை நிர்ணயிக்கிறது.',
          risk_level: 'medium',
          related_law: {
            act: 'Code of Civil Procedure, 1908',
            section: 'Sections 15-20 (jurisdiction); Contract Act general principles',
            case_law: 'Hakam Singh v. Gammon (India) Ltd. (1971) 1 SCC 286',
            notes: 'Exclusive jurisdiction clauses valid if one of the chosen courts otherwise has jurisdiction.'
          }
        };
      case 'parties_dates':
        return {
          plain_explanation_english: 'Identifies contracting parties and effective date.',
          hindi_translation: 'अनुबंधित पक्षों और प्रभावी तिथि की पहचान करता है।',
          tamil_translation: 'ஒப்பந்தக் கட்பார்ட்டிகள் மற்றும் அமல்படுத்தும் தேதியை அடையாளப்படுத்துகிறது.',
          risk_level: 'low',
          related_law: {
            act: 'Indian Contract Act, 1872',
            section: 'Section 10 (agreement by free consent, lawful object)',
            case_law: '',
            notes: 'Clear party names and dates support enforceability; check capacity and authority.'
          }
        };
      default:
        return {
          plain_explanation_english: 'Contract clause detected of general nature.',
          hindi_translation: 'सामान्य प्रकृति का अनुबंध खंड पाया गया।',
          tamil_translation: 'பொதுவான தன்மையுடைய ஒப்பந்தக் குறிப்பு கண்டறியப்பட்டது.',
          risk_level: 'medium',
          related_law: {
            act: 'No direct statutory provision found; general principles apply.',
            section: '-',
            notes: 'Assess on case-specific facts with Contract Act principles.'
          }
        };
    }
  };

  // Deterministic transformation: same input line yields same outputs
  return base.map(({ original_text, type, page_number }) => {
    const enriched = mapForType(type, original_text);
    return {
      exact_original_text: original_text,
      page_number,
      type,
      ...enriched
    };
  });
}


