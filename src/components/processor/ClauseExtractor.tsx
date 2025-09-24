import React, { useEffect, useState } from "react";
import { ClauseAnalysis } from "@/entities/ClauseAnalysis";
import { extractEnrichedClausesFromPages } from "@/utils/clauses";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Brain, AlertTriangle, Volume2, CheckCircle2, Shield } from "lucide-react";
import { motion } from "framer-motion";

export default function ClauseExtractor({ documentData, onComplete }: { documentData: any; onComplete: (clauses: any[]) => void; }) {
  const [extracting, setExtracting] = useState(false);
  const [clauses, setClauses] = useState<any[]>([]);
  const [currentSpeaking, setCurrentSpeaking] = useState<any>(null);
  const [activeLanguage, setActiveLanguage] = useState<'english' | 'hindi' | 'tamil'>('english');

  useEffect(() => {
    const extract = async () => {
      setExtracting(true);
      try {
        const detected = extractEnrichedClausesFromPages(documentData.ocr_result?.pages || []);
        const saved: any[] = [];
        for (const clause of detected) {
          const rec = await ClauseAnalysis.create({
            document_id: documentData.id,
            clause_type: clause.type,
            original_text: clause.exact_original_text,
            plain_explanation: clause.plain_explanation_english,
            hindi_translation: clause.hindi_translation,
            tamil_translation: clause.tamil_translation,
            risk_level: clause.risk_level,
            risk_reasoning: clause.related_law?.notes || '',
            related_law: JSON.stringify(clause.related_law)
          });
          saved.push({ ...rec, ...clause });
        }
        setClauses(saved);
      } catch (e) {
        console.error(e);
        alert('Error analyzing document clauses. Please try again.');
      } finally {
        setExtracting(false);
      }
    };
    if (documentData?.ocr_text) extract();
  }, [documentData]);

  const speakText = (text: string, lang: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const map: any = { english: 'en-IN', hindi: 'hi-IN', tamil: 'ta-IN' };
      utterance.lang = map[lang] || 'en-IN';
      utterance.rate = 0.9;
      utterance.onstart = () => setCurrentSpeaking({ text, lang });
      utterance.onend = () => setCurrentSpeaking(null);
      utterance.onerror = () => setCurrentSpeaking(null);
      window.speechSynthesis.speak(utterance);
    }
  };

  const getRiskColor = (risk?: string) => risk === 'high' ? 'bg-red-100 text-red-800 border-red-200' : risk === 'medium' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' : 'bg-green-100 text-green-800 border-green-200';
  const getRiskIcon = (risk?: string) => risk === 'high' ? <AlertTriangle className="w-5 h-5 text-red-600"/> : risk === 'medium' ? <AlertTriangle className="w-5 h-5 text-yellow-500"/> : <CheckCircle2 className="w-5 h-5 text-green-600"/>;

  if (extracting) {
    return (
      <div className="text-center py-12">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }} className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6"><Brain className="w-8 h-8 text-blue-600"/></motion.div>
        <h2 className="text-2xl font-bold text-slate-900 mb-4">Analyzing Legal Clauses</h2>
        <p className="text-slate-600 mb-4">AI is extracting and explaining key legal terms from your document</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-4 flex justify-center items-center gap-2">
          <span className="text-sm font-medium text-slate-700">View Explanations in:</span>
          <div className="flex gap-1 bg-slate-100 p-1 rounded-lg shadow-sm">
            {(['english','hindi','tamil'] as const).map(l => (
              <Button key={l} size="sm" variant={activeLanguage === l ? 'secondary' : 'ghost'} onClick={() => setActiveLanguage(l)} className={activeLanguage === l ? 'bg-blue-500 text-white' : ''}>{l==='english'?'English':l==='hindi'?'हिन्दी':'தமிழ்'}</Button>
            ))}
          </div>
        </CardContent>
      </Card>
      <div className="space-y-4">
        {clauses.map((clause: any, index: number) => {
          let relatedLaw: any = clause.related_law;
          if (typeof relatedLaw === 'string') {
            try { relatedLaw = relatedLaw ? JSON.parse(relatedLaw) : undefined; } catch { relatedLaw = undefined; }
          }
          return (
            <motion.div key={clause.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
              <Card className="border-l-4 border-l-blue-500 shadow-md">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-lg font-semibold text-slate-900 capitalize">{getRiskIcon(clause.risk_level)}{String(clause.clause_type).replace(/_/g,' ')}</span>
                    <Badge className={getRiskColor(clause.risk_level)}>{String(clause.risk_level || '').toUpperCase()} RISK</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h4 className="font-medium text-slate-900 mb-2">Original Clause:</h4>
                    <div className="bg-slate-50 rounded-lg p-3 text-sm text-slate-700 border-l-2 border-slate-300">"{clause.exact_original_text || clause.original_text}"</div>
                  </div>
                  <div>
                    <h4 className="font-medium text-slate-900 mb-2 flex items-center gap-2">Simple Explanation ({activeLanguage[0].toUpperCase()+activeLanguage.slice(1)}):</h4>
                    <p className={`text-slate-700 bg-blue-50 rounded-lg p-3`}>{clause[`${activeLanguage}_translation`] || clause.plain_explanation_english || clause.plain_explanation || ''}</p>
                    <Button variant="ghost" size="sm" onClick={() => speakText(clause[`${activeLanguage}_translation`] || clause.plain_explanation_english || clause.plain_explanation || '', activeLanguage)} className="p-1 h-auto mt-2 flex items-center gap-1 text-blue-600 hover:bg-blue-100" disabled={currentSpeaking?.text === (clause[`${activeLanguage}_translation`] || clause.plain_explanation_english || clause.plain_explanation || '')}>
                      <Volume2 className={`w-4 h-4 ${currentSpeaking?.text === (clause[`${activeLanguage}_translation`] || clause.plain_explanation_english) ? 'animate-pulse text-blue-600' : ''}`} /> Speak
                    </Button>
                  </div>
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <h4 className="font-medium text-yellow-900 text-sm mb-1">Risk Analysis:</h4>
                    <p className="text-yellow-800 text-sm">{clause.risk_reasoning}</p>
                  </div>
                  <div className="bg-slate-100 rounded-lg p-3">
                    <h4 className="font-medium text-slate-900 text-sm mb-1">Related Law:</h4>
                    {relatedLaw?.notes ? (<p className="text-slate-600 text-sm">{relatedLaw.notes}</p>) : (
                      <>
                        <p className="text-slate-600 text-sm"><span className="font-semibold">{relatedLaw?.act}</span> - {relatedLaw?.section}</p>
                        {relatedLaw?.case_law && <p className="text-xs text-slate-500 mt-1">Case Law: <i>{relatedLaw.case_law}</i></p>}
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
      <div className="flex justify-center pt-6">
        <Button onClick={() => onComplete(clauses)} className="bg-blue-600 hover:bg-blue-700 px-8 py-3" size="lg">Continue to Authenticity Check</Button>
      </div>
    </div>
  );
}


