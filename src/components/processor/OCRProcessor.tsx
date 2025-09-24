import React, { useState, useCallback } from "react";
import { Document } from "@/entities/Document";
import { UploadFile } from "@/integrations/Core";
import { performOCR } from "@/utils/ocr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Upload, FileText } from "lucide-react";
import { motion } from "framer-motion";

function inferDocumentType(text: string): string {
  const t = text.toLowerCase();
  if (t.includes('deed')) return 'property_deed';
  if (t.includes('loan')) return 'loan_agreement';
  if (t.includes('employment')) return 'employment_contract';
  return 'other';
}

export default function OCRProcessor({ onComplete }: { onComplete: (doc: any) => void }) {
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentTitle, setDocumentTitle] = useState("");
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const files = (e.dataTransfer && e.dataTransfer.files) as FileList;
    if (files && files[0]) {
      setSelectedFile(files[0]);
      if (!documentTitle) setDocumentTitle(files[0].name.split('.')[0]);
    }
  }, [documentTitle]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file) {
      setSelectedFile(file);
      if (!documentTitle) setDocumentTitle(file.name.split('.')[0]);
    }
  };

  const processDocument = async () => {
    if (!selectedFile || !documentTitle.trim()) {
      alert("Please select a file and provide a document title");
      return;
    }
    setUploading(true);
    let file_url: string | undefined;
    try {
      const uploadResult = await UploadFile({ file: selectedFile });
      file_url = uploadResult.file_url;
      setProcessing(true);
      setUploading(false);

      // Real OCR
      const ocrResult = await performOCR(selectedFile);
      const extractedText = ocrResult.pages.map(p => p.text).join('\n\n');
      let documentType = inferDocumentType(extractedText);

      const documentData = await Document.create({
        title: documentTitle,
        file_url,
        document_type: documentType || 'other',
        ocr_text: extractedText,
        processing_status: 'processing',
        language: 'english'
      });

      setProcessing(false);
      onComplete({ ...documentData, ocr_result: ocrResult });
    } catch (error: any) {
      console.error('Error processing document:', error);
      setUploading(false);
      setProcessing(false);
      alert(`Error processing document: ${error.message || error}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Upload Legal Document</h2>
        <p className="text-slate-600">Upload a scanned document or PDF for AI-powered text extraction</p>
      </div>
      <Card className={`border-2 border-dashed transition-all duration-300 ${dragActive ? 'border-blue-500 bg-blue-50' : 'border-slate-300 hover:border-blue-400'}`}>
        <CardContent 
          className="p-8 text-center cursor-pointer"
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => document.getElementById('file-upload')?.click()}
        >
          <input id="file-upload" type="file" className="hidden" accept="image/*,.pdf" onChange={handleFileChange} />
          {selectedFile ? (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                <FileText className="w-8 h-8 text-blue-600" />
              </div>
              <div>
                <h3 className="font-medium text-slate-900">{selectedFile.name}</h3>
                <p className="text-sm text-slate-500">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
            </motion.div>
          ) : (
            <div className="space-y-4">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto">
                <Upload className="w-8 h-8 text-slate-400" />
              </div>
              <div>
                <h3 className="font-medium text-slate-900 mb-2">Drop your document here or click to browse</h3>
                <p className="text-sm text-slate-500">Supports: PDF, JPG, PNG (Max 10MB)</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      <div>
        <label className="block text-sm font-medium text-slate-900 mb-2">Document Title</label>
        <Input placeholder="Enter document title" value={documentTitle} onChange={(e) => setDocumentTitle(e.target.value)} className="w-full" />
      </div>
      {(uploading || processing) && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <div className="animate-spin w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full" />
            <span className="text-blue-800 font-medium">{uploading ? 'Uploading document...' : 'Extracting text with AI OCR...'}</span>
          </div>
          <p className="text-blue-700 text-sm mt-2">{uploading ? 'Securely uploading your document' : 'Processing document content and structure'}</p>
        </motion.div>
      )}
      <div className="flex justify-center">
        <Button onClick={processDocument} disabled={!selectedFile || !documentTitle.trim() || uploading || processing} className="bg-blue-600 hover:bg-blue-700 px-8 py-3" size="lg">
          {uploading || processing ? (<>
            <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />Processing...
          </>) : (<>
            <FileText className="w-5 h-5 mr-2" />Process Document
          </>)}
        </Button>
      </div>
    </div>
  );
}


