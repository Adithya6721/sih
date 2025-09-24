export async function generateEvidencePdf(data: any): Promise<{ blob: Blob; filename: string }> {
  const content = `Evidence Summary\n\nID: ${data.evidence_id}\nDocument: ${data.document_id}\nCreated: ${data.created_at}`;
  const blob = new Blob([content], { type: 'application/pdf' });
  const filename = `evidence_${data.evidence_id}.pdf`;
  return { blob, filename };
}


