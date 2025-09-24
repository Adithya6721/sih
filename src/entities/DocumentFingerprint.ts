export type DocumentFingerprintType = {
  id: string;
  document_hash: string;
  ocr_text_hash: string;
  upload_count: number;
  authenticity_result?: string; // JSON
  clause_analysis?: string; // JSON
};

const STORAGE_KEY = 'entities.DocumentFingerprint';
function readAll(): DocumentFingerprintType[] { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
function writeAll(items: DocumentFingerprintType[]) { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }
function genId() { return 'fp_' + Date.now() + '_' + Math.random().toString(36).slice(2); }

export const DocumentFingerprint = {
  async create(data: Omit<DocumentFingerprintType, 'id'>): Promise<DocumentFingerprintType> {
    const record: DocumentFingerprintType = { id: genId(), ...data };
    const all = readAll(); all.push(record); writeAll(all); return record;
  },
  async update(id: string, data: Partial<DocumentFingerprintType>) {
    const all = readAll();
    const idx = all.findIndex(i => i.id === id);
    if (idx === -1) throw new Error('Fingerprint not found');
    all[idx] = { ...all[idx], ...data };
    writeAll(all);
  },
  async filter(query: Partial<DocumentFingerprintType>): Promise<DocumentFingerprintType[]> {
    const all = readAll();
    return all.filter(i => Object.entries(query).every(([k,v]) => (i as any)[k] === v));
  }
};


