import React, { useEffect, useState } from "react";
import { AuthenticityCheck } from "@/entities/AuthenticityCheck";
import { InvokeLLM } from "@/integrations/Core";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Shield, AlertTriangle, CheckCircle2, QrCode, Barcode } from "lucide-react";
import { motion } from "framer-motion";

export default function AuthenticityChecker({ documentData, ocrResult, onComplete }: { documentData: any; ocrResult: any; onComplete: (r: any) => void; }) {
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    if (documentData && ocrResult) {
      const run = async () => {
        setChecking(true);
        try {
          const checkResult = await InvokeLLM({ prompt: 'You are a document authenticity verification system.' });
          const rec = await AuthenticityCheck.create({
            document_id: documentData.id,
            qr_code_present: checkResult.qr_code_present,
            qr_code_valid: checkResult.qr_code_valid,
            barcode_present: checkResult.barcode_present,
            format_anomalies: checkResult.format_anomalies || [],
            authenticity_score: checkResult.authenticity_score,
            verification_status: checkResult.verification_status
          });
          setResult({ ...rec, findings: checkResult.findings });
        } catch (e) {
          console.error(e);
          alert('Error checking document authenticity. Please try again.');
        } finally {
          setChecking(false);
        }
      };
      run();
    }
  }, [documentData, ocrResult]);

  const getStatusColor = (status?: string) => status === 'verified' ? 'bg-green-100 text-green-800 border-green-200' : status === 'suspicious' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' : 'bg-red-100 text-red-800 border-red-200';
  const getScoreColor = (score: number) => score >= 80 ? 'text-green-600' : score >= 60 ? 'text-yellow-600' : 'text-red-600';

  if (checking) {
    return (
      <div className="text-center py-12">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }} className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6"><Shield className="w-8 h-8 text-emerald-600"/></motion.div>
        <h2 className="text-2xl font-bold text-slate-900 mb-4">Verifying Document Authenticity</h2>
        <p className="text-slate-600 mb-4">Checking for QR codes, formatting anomalies, and fraud indicators</p>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="text-center py-12">
        <Shield className="w-12 h-12 text-slate-400 mx-auto mb-4" />
        <p className="text-slate-500">Initializing authenticity check...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Document Authenticity Analysis</h2>
        <p className="text-slate-600">AI-powered fraud detection and verification results</p>
      </div>
      <Card className="border-2 border-emerald-200 bg-gradient-to-r from-emerald-50 to-green-50">
        <CardContent className="p-6 text-center">
          <div className={`text-4xl font-bold mb-2 ${getScoreColor(result.authenticity_score)}`}>{result.authenticity_score}%</div>
          <p className="text-slate-600 mb-4">Authenticity Score</p>
          <Badge className={getStatusColor(result.verification_status)}>{String(result.verification_status || '').toUpperCase()}</Badge>
          <Progress value={result.authenticity_score} className="mt-4" />
        </CardContent>
      </Card>
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><QrCode className="w-5 h-5"/>QR Code Analysis</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between items-center"><span className="text-sm text-slate-600">QR Code Present:</span><div className="flex items-center gap-1">{result.qr_code_present ? <CheckCircle2 className="w-4 h-4 text-green-600"/> : <AlertTriangle className="w-4 h-4 text-red-600"/>}<span className="text-sm font-medium">{result.qr_code_present ? 'Yes' : 'No'}</span></div></div>
              <div className="flex justify-between items-center"><span className="text-sm text-slate-600">QR Code Valid:</span><div className="flex items-center gap-1">{result.qr_code_valid ? <CheckCircle2 className="w-4 h-4 text-green-600"/> : <AlertTriangle className="w-4 h-4 text-yellow-600"/>}<span className="text-sm font-medium">{result.qr_code_valid ? 'Valid' : 'N/A'}</span></div></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Barcode className="w-5 h-5"/>Barcode Analysis</CardTitle></CardHeader>
          <CardContent>
            <div className="flex justify-between items-center"><span className="text-sm text-slate-600">Barcode Present:</span><div className="flex items-center gap-1">{result.barcode_present ? <CheckCircle2 className="w-4 h-4 text-green-600"/> : <AlertTriangle className="w-4 h-4 text-yellow-600"/>}<span className="text-sm font-medium">{result.barcode_present ? 'Yes' : 'No'}</span></div></div>
          </CardContent>
        </Card>
      </div>
      {result.format_anomalies?.length > 0 && (
        <Card className="border-amber-200 bg-amber-50">
          <CardHeader><CardTitle className="flex items-center gap-2 text-amber-800"><AlertTriangle className="w-5 h-5"/>Format Anomalies Detected</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-2">{result.format_anomalies.map((a: string, i: number) => (<li key={i} className="flex items-start gap-2 text-amber-700"><AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0"/><span className="text-sm">{a}</span></li>))}</ul>
          </CardContent>
        </Card>
      )}
      <div className="flex justify-center pt-6"><Button onClick={() => onComplete(result)} className="bg-blue-600 hover:bg-blue-700 px-8 py-3" size="lg">Continue to Consent Capture</Button></div>
    </div>
  );
}


