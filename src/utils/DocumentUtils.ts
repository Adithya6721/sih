export function inferDocumentType(text: string): string {
  const t = (text || '').toLowerCase();
  if (t.includes('deed')) return 'property_deed';
  if (t.includes('loan')) return 'loan_agreement';
  if (t.includes('employment')) return 'employment_contract';
  if (t.includes('rental')) return 'rental_agreement';
  if (t.includes('insurance')) return 'insurance_policy';
  return 'other';
}


