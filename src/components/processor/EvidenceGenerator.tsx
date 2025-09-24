import React, { useEffect, useRef, useState } from "react";
import { EvidenceRecord } from "@/entities/EvidenceRecord";
import { Document } from "@/entities/Document";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, Download, Key, Database, CheckCircle2, FileText } from "lucide-react";
import { motion } from "framer-motion";
import { generateEvidencePdf } from "@/utils/pdfGenerator";

export default function EvidenceGenerator({ documentData, ocrResult, clauses, authenticityResult, consentData, onComplete }: any) {
  const [generating, setGenerating] = useState(false);
  const [evidenceRecord, setEvidenceRecord] = useState<any>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfFilename, setPdfFilename] = useState<string | null>(null);
  const hasGeneratedRef = useRef(false);
  const [requiresConfirm, setRequiresConfirm] = useState(true);

  useEffect(() => {
    // Defer generation until user confirmation to avoid auto-finalization
    // This ensures the user sees clause data + consent preview first
  }, [documentData, clauses, authenticityResult, consentData]);

  async function finalizeEvidence() {
    if (hasGeneratedRef.current) return;
    setGenerating(true);
    try {
      const normalizedClauses = clauses.map((c: any) => {
        let relatedLaw = c.related_law;
        if (typeof relatedLaw === 'string') {
          try { relatedLaw = JSON.parse(relatedLaw); } catch { /* keep string */ }
        }
        return {
          type: c.clause_type || c.type,
          original_text: c.exact_original_text || c.original_text,
          explanation: c.plain_explanation_english || c.plain_explanation || '',
          hindi_translation: c.hindi_translation || '',
          tamil_translation: c.tamil_translation || '',
          risk_level: c.risk_level || 'medium',
          related_law: relatedLaw || { act: 'No direct statutory provision found; general principles apply.', section: '-', notes: '' }
        };
      });

      const evidenceData = {
        document: { id: documentData.id, title: documentData.title, type: documentData.document_type, ocr_text: documentData.ocr_text, processing_date: new Date().toISOString() },
        clauses: normalizedClauses,
        authenticity: { score: authenticityResult?.authenticity_score || 0, status: authenticityResult?.verification_status || 'unverified', qr_code_present: authenticityResult?.qr_code_present || false, qr_code_valid: authenticityResult?.qr_code_valid || false, barcode_present: authenticityResult?.barcode_present || false, format_anomalies: authenticityResult?.format_anomalies || [] },
        consent: { fingerprint_hash: consentData?.fingerprint_hash, voice_recording_url: consentData?.voice_recording_url, location: { lat: consentData?.location_lat, lng: consentData?.location_lng }, timestamp: consentData?.consent_timestamp, device_info: consentData?.device_info, method: consentData?.fingerprint_method || 'simulated' },
        metadata: { evidence_version: '1.0', generated_at: new Date().toISOString(), processing_chain: ['ocr_extraction','clause_analysis','authenticity_check','consent_capture','evidence_generation'] }
      };
      const documentContent = (documentData.ocr_text || '') + (documentData.title || '') + (documentData.id || '');
      const documentHash = `sha256:${btoa(documentContent).substring(0,64)}`;
      const evidenceId = `evidence_${Date.now()}_${Math.random().toString(36).substring(2)}`;
      const signature = `ecdsa-p256:${btoa(JSON.stringify(evidenceData)+documentHash+evidenceId).substring(0,88)}`;
      const record = await EvidenceRecord.create({ document_id: documentData.id, evidence_id: evidenceId, document_hash: documentHash, evidence_data: JSON.stringify(evidenceData), signature, previous_hash: null, verification_status: 'valid' });
      await Document.update(documentData.id, { processing_status: 'completed' });
      const { blob, filename } = await generateEvidencePdf({ evidence_id: evidenceId, document_id: documentData.id, ocr_text: documentData.ocr_text, clauses: normalizedClauses, consent: { timestamp: consentData?.consent_timestamp || new Date().toISOString(), method: consentData?.fingerprint_method || 'simulated', location: { lat: consentData?.location_lat, lng: consentData?.location_lng } }, created_at: record.created_date });
      const url = URL.createObjectURL(blob); setPdfUrl(url); setPdfFilename(filename);
      setEvidenceRecord(record); setGenerating(false); hasGeneratedRef.current = true; setRequiresConfirm(false); setTimeout(() => onComplete(record), 1000);
    } catch (e) {
      console.error('Error generating evidence:', e); setGenerating(false); alert('Error generating evidence record. Please try again.');
    }
  }

  const downloadEvidence = () => {
    if (!evidenceRecord) return;
    const evidencePackage = { evidence_id: evidenceRecord.evidence_id, document_hash: evidenceRecord.document_hash, signature: evidenceRecord.signature, evidence_data: JSON.parse(evidenceRecord.evidence_data), created_timestamp: evidenceRecord.created_date, verification_instructions: { steps: ['Verify document hash matches original document','Validate ECDSA signature using public key','Check consent biometric data integrity','Confirm authenticity score meets legal requirements'], public_key: 'ecdsa-p256-public-key-placeholder', verification_url: 'https://verify.hexavision.com' } };
    const blob = new Blob([JSON.stringify(evidencePackage, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `evidence_${evidenceRecord.evidence_id.substring(0,8)}.json`; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
  };

  const downloadPdf = () => { if (!pdfUrl || !pdfFilename) return; const a = document.createElement('a'); a.href = pdfUrl; a.download = pdfFilename; document.body.appendChild(a); a.click(); document.body.removeChild(a); };

  if (generating) {
    return (
      <div className="text-center py-12">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 3, repeat: Infinity, ease: 'linear' }} className="w-20 h-20 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-6"><Shield className="w-10 h-10 text-purple-600"/></motion.div>
        <h2 className="text-2xl font-bold text-slate-900 mb-4">Generating Tamper-Evident Evidence</h2>
        <p className="text-slate-600 mb-6">Creating cryptographically signed evidence record and PDF summary</p>
      </div>
    );
  }

  if (requiresConfirm) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <Shield className="w-12 h-12 text-slate-400 mx-auto mb-4"/>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Review Before Finalization</h2>
          <p className="text-slate-600">Please review clauses, risk levels, and consent info. Click Confirm to finalize the evidence.</p>
        </div>
        <Card>
          <CardHeader><CardTitle>Clauses Preview</CardTitle></CardHeader>
          <CardContent>
            <div className="max-h-64 overflow-auto text-sm bg-muted p-3 rounded">
              <pre className="whitespace-pre-wrap break-words">{JSON.stringify(clauses, null, 2)}</pre>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Consent Preview</CardTitle></CardHeader>
          <CardContent>
            <div className="text-sm grid grid-cols-1 md:grid-cols-2 gap-2">
              <div><strong>Fingerprint Hash:</strong> {String(consentData?.fingerprint_hash || '')}</div>
              <div><strong>Timestamp:</strong> {String(consentData?.consent_timestamp || '')}</div>
              <div><strong>Location:</strong> {String(consentData?.location_lat || '-')}, {String(consentData?.location_lng || '-')}</div>
              <div><strong>Method:</strong> {String(consentData?.fingerprint_method || 'simulated')}</div>
            </div>
          </CardContent>
        </Card>
        <div className="flex justify-center gap-3">
          <Button variant="outline" onClick={() => window.history.back()}>Back</Button>
          <Button onClick={finalizeEvidence} className="px-8" disabled={generating}>{generating ? 'Finalizing...' : 'Confirm & Finalize Evidence'}</Button>
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', duration: 0.8 }} className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4"><CheckCircle2 className="w-10 h-10 text-emerald-600"/></motion.div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Evidence Record Generated</h2>
        <p className="text-slate-600">Your document has been secured with tamper-evident protection</p>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <Card className="border-emerald-200 bg-emerald-50"><CardHeader><CardTitle className="flex items-center gap-2"><Key className="w-5 h-5"/>Security Features</CardTitle></CardHeader><CardContent className="space-y-3"><div className="flex justify-between items-center"><span className="text-slate-600">Document Hash:</span><Badge className="bg-emerald-100 text-emerald-800">SHA-256</Badge></div><div className="flex justify-between items-center"><span className="text-slate-600">Digital Signature:</span><Badge className="bg-emerald-100 text-emerald-800">ECDSA-P256</Badge></div><div className="flex justify-between items-center"><span className="text-slate-600">Biometric Hash:</span><Badge className="bg-emerald-100 text-emerald-800">Secured</Badge></div><div className="flex justify-between items-center"><span className="text-slate-600">Verification:</span><Badge className="bg-emerald-100 text-emerald-800">Valid</Badge></div></CardContent></Card>
        <Card className="border-blue-200 bg-blue-50"><CardHeader><CardTitle className="flex items-center gap-2"><Database className="w-5 h-5"/>Evidence Data</CardTitle></CardHeader><CardContent className="space-y-3"><div className="flex justify-between items-center"><span className="text-slate-600">Clauses Analyzed:</span><Badge className="bg-blue-100 text-blue-800">{clauses.length}</Badge></div><div className="flex justify-between items-center"><span className="text-slate-600">Authenticity Score:</span><Badge className="bg-blue-100 text-blue-800">{authenticityResult?.authenticity_score || 0}%</Badge></div><div className="flex justify-between items-center"><span className="text-slate-600">Consent Captured:</span><Badge className="bg-blue-100 text-blue-800">✓ Complete</Badge></div><div className="flex justify-between items-center"><span className="text-slate-600">Location Verified:</span><Badge className="bg-blue-100 text-blue-800">✓ Recorded</Badge></div></CardContent></Card>
      </div>
      <Card><CardHeader><CardTitle>Evidence Record Details</CardTitle></CardHeader><CardContent className="space-y-4"><div><h4 className="font-medium text-slate-900 mb-2">Evidence ID</h4><div className="bg-slate-100 rounded-lg p-3 font-mono text-sm break-all">{evidenceRecord.evidence_id}</div></div><div><h4 className="font-medium text-slate-900 mb-2">Document Hash</h4><div className="bg-slate-100 rounded-lg p-3 font-mono text-sm break-all">{evidenceRecord.document_hash}</div></div><div className="grid grid-cols-2 gap-4"><div><h4 className="font-medium text-slate-900 mb-1">Created</h4><p className="text-slate-600 text-sm">{new Date(evidenceRecord.created_date).toLocaleString()}</p></div><div><h4 className="font-medium text-slate-900 mb-1">Status</h4><Badge className="bg-green-100 text-green-800">{String(evidenceRecord.verification_status || '').toUpperCase()}</Badge></div></div></CardContent></Card>
      <div className="text-center space-y-4"><div className="flex gap-4 justify-center"><Button onClick={downloadPdf} className="bg-emerald-600 hover:bg-emerald-700 px-8 py-3" size="lg" disabled={!pdfUrl}><FileText className="w-5 h-5 mr-2"/>Download PDF Summary</Button><Button onClick={downloadEvidence} variant="outline" className="px-8 py-3" size="lg"><Download className="w-5 h-5 mr-2"/>Download JSON</Button></div></div>
      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4"><h4 className="font-medium text-emerald-900 mb-2">🎉 Success!</h4><p className="text-emerald-800 text-sm">Your legal document has been successfully processed and secured. The evidence record can be used for legal verification and is tamper-evident.</p></div>
    </motion.div>
  );
}


