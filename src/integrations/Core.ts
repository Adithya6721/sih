// Minimal adapters to support provided processors

export async function UploadFile({ file }: { file: File }): Promise<{ file_url: string }> {
  // Simulate uploading by creating an object URL
  const url = URL.createObjectURL(file);
  return { file_url: url };
}

type InvokeParams = {
  prompt: string;
  file_urls?: string[];
  response_json_schema?: any;
};

// This mock uses very basic heuristics to return data shaped per schemas
export async function InvokeLLM(params: InvokeParams): Promise<any> {
  // For the OCR step
  if (params.prompt?.includes('advanced OCR system')) {
    return {
      extracted_text: 'Sample extracted legal text including termination and confidentiality clauses.',
      document_type: 'employment_contract',
      confidence_score: 92,
      language_detected: 'english'
    };
  }

  // Clause extraction output
  if (params.prompt?.includes('senior Indian legal expert')) {
    return {
      clauses: [
        {
          clause_type: 'termination',
          exact_original_text: 'Either party may terminate this agreement with 30 days notice.',
          plain_explanation_english: 'Either side can end the agreement after giving 30 days notice.',
          hindi_translation: 'किसी भी पक्ष द्वारा 30 दिनों की सूचना देकर अनुबंध समाप्त किया जा सकता है।',
          tamil_translation: 'இரு தரப்பும் 30 நாட்கள் நோட்டீஸ் அளித்து ஒப்பந்தத்தை முடிக்கலாம்.',
          risk_level: 'medium',
          risk_reasoning: 'Notice period is short and may impact obligations.',
          related_law: { act: 'Indian Contract Act, 1872', section: 'Section 39', case_law: '' }
        },
        {
          clause_type: 'confidentiality',
          exact_original_text: 'All confidential information must not be disclosed.',
          plain_explanation_english: 'Confidential information cannot be shared with others.',
          hindi_translation: 'गोपनीय जानकारी साझा नहीं की जा सकती।',
          tamil_translation: 'ரகசியத் தகவல் பகிரக்கூடாது.',
          risk_level: 'low',
          risk_reasoning: 'Standard confidentiality clause.',
          related_law: { act: 'Information Technology Act, 2000', section: 'Section 72', case_law: '' }
        }
      ]
    };
  }

  // Authenticity check output
  if (params.prompt?.includes('document authenticity verification system')) {
    return {
      qr_code_present: false,
      qr_code_valid: false,
      barcode_present: false,
      format_anomalies: ['Mixed fonts detected', 'Irregular spacing in header'],
      authenticity_score: 76,
      verification_status: 'suspicious',
      findings: [
        { category: 'positive', description: 'Contains standard legal sections.' },
        { category: 'negative', description: 'Formatting anomalies may indicate editing.' }
      ]
    };
  }

  return {};
}


