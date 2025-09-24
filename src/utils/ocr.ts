import Tesseract from 'tesseract.js';
import * as pdfjsLib from 'pdfjs-dist';
// Use module worker (recommended for pdfjs v4+ with Vite)
try {
  // eslint-disable-next-line no-new
  (pdfjsLib as any).GlobalWorkerOptions.workerPort = new Worker(
    // @ts-ignore - URL constructor with import.meta.url is supported by Vite
    new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url),
    { type: 'module' }
  );
} catch (e) {
  // Fallback to workerSrc string if module workers are restricted
  // @ts-ignore
  (pdfjsLib as any).GlobalWorkerOptions.workerSrc = 'pdfjs-dist/build/pdf.worker.min.js';
}

export type OcrPage = { page_number: number; text: string };
export type OcrResult = {
  document_name: string;
  pages: OcrPage[];
  ocr_confidence: number;
};

async function ocrImage(bitmap: ImageBitmap | HTMLCanvasElement): Promise<{ text: string; confidence: number }> {
  const { data } = await Tesseract.recognize(bitmap as any, 'eng', { logger: () => {} });
  const text = (data.text || '').replace(/\r/g, '');
  const confidence = (data.confidence || 0) / 100; // tesseract returns 0-100
  return { text, confidence };
}

export async function performOCR(file: File): Promise<OcrResult> {
  const name = file.name;
  const pages: OcrPage[] = [];
  const confidences: number[] = [];

  if (/\.pdf$/i.test(name)) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await (pdfjsLib as any).getDocument({ data: arrayBuffer }).promise;
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d')!;
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: context, viewport }).promise;
      const { text, confidence } = await ocrImage(canvas);
      pages.push({ page_number: pageNum, text: text || '' });
      confidences.push(confidence);
    }
  } else {
    const bitmap = await createImageBitmap(file);
    const { text, confidence } = await ocrImage(bitmap);
    pages.push({ page_number: 1, text });
    confidences.push(confidence);
  }

  const ocr_confidence = confidences.length ? Number((confidences.reduce((a, b) => a + b, 0) / confidences.length).toFixed(2)) : 0;
  return { document_name: name, pages, ocr_confidence };
}


