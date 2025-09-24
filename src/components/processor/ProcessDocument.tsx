import React, { useState } from 'react';
import OCRProcessor from './OCRProcessor';
import ClauseExtractor from './ClauseExtractor';
import AuthenticityChecker from './AuthenticityChecker';
import ConsentCapture from './ConsentCapture';
import EvidenceGenerator from './EvidenceGenerator';
import { Card, CardContent } from '@/components/ui/card';
import { Upload, FileText, Brain, Shield, Fingerprint, CheckCircle2 } from 'lucide-react';

const steps = [
  { key: 'upload', label: 'Upload Document', icon: Upload },
  { key: 'ocr', label: 'OCR Processing', icon: FileText },
  { key: 'clauses', label: 'Clause Analysis', icon: Brain },
  { key: 'auth', label: 'Authenticity Check', icon: Shield },
  { key: 'consent', label: 'Consent Capture', icon: Fingerprint },
  { key: 'evidence', label: 'Evidence Generation', icon: CheckCircle2 },
];

export default function ProcessDocument() {
  const [documentData, setDocumentData] = useState<any>(null);
  const [ocrResult, setOcrResult] = useState<any>(null);
  const [clauses, setClauses] = useState<any[]>([]);
  const [authResult, setAuthResult] = useState<any>(null);
  const [consentData, setConsentData] = useState<any>(null);

  let activeIndex = 0;
  if (documentData && !clauses.length) activeIndex = 2; // after ocr
  if (clauses.length && !authResult) activeIndex = 3;
  if (authResult && !consentData) activeIndex = 4;
  if (consentData) activeIndex = 5;

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="text-center mb-2">
        <h1 className="text-3xl font-bold text-foreground">Legal Document Processor</h1>
        <p className="text-muted-foreground">AI-powered document verification with biometric consent capture</p>
      </div>
      <Card className="mb-6"><CardContent className="pt-6"><div className="flex items-center justify-between gap-6">{steps.map((s, i) => { const Icon = s.icon; const isActive = i===activeIndex; const isCompleted = i<activeIndex; return (<div key={s.key} className="flex-1"><div className="flex items-center justify-center"><div className={`w-12 h-12 rounded-full flex items-center justify-center ${isActive?'bg-blue-100':isCompleted?'bg-blue-200':'bg-slate-100'}`}><Icon className={`w-6 h-6 ${isActive?'text-blue-600':isCompleted?'text-blue-700':'text-slate-400'}`}/></div></div><div className="mt-3 text-center text-sm font-medium"><span className={`${isActive?'text-blue-700':'text-slate-600'}`}>{s.label}</span></div></div>); })}</div><div className="mt-4 h-2 w-full bg-slate-200 rounded-full overflow-hidden"><div className="h-2 bg-blue-500 transition-all" style={{ width: `${(activeIndex/(steps.length-1))*100}%` }} /></div></CardContent></Card>

      {!documentData && (
        <OCRProcessor onComplete={(data: any) => { setDocumentData(data); setOcrResult(data.ocr_result); }} />
      )}
      {documentData && !clauses.length && (
        <ClauseExtractor documentData={documentData} onComplete={(list: any[]) => setClauses(list)} />
      )}
      {documentData && clauses.length > 0 && !authResult && (
        <AuthenticityChecker documentData={documentData} ocrResult={ocrResult} onComplete={(r: any) => setAuthResult(r)} />
      )}
      {documentData && authResult && !consentData && (
        <ConsentCapture documentData={documentData} ocrResult={ocrResult} clauses={clauses} authenticityResult={authResult} onComplete={(c: any) => setConsentData(c)} />
      )}
      {documentData && consentData && (
        <EvidenceGenerator documentData={documentData} ocrResult={ocrResult} clauses={clauses} authenticityResult={authResult} consentData={consentData} onComplete={() => {}} />
      )}
    </div>
  );
}


