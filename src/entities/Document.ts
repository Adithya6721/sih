export type DocumentRecord = {
  id: string;
  title: string;
  file_url?: string;
  document_type?: string;
  ocr_text?: string;
  processing_status?: string;
  language?: string;
  created_date: string;
  updated_date: string;
};

const STORAGE_KEY = 'entities.Document';

function readAll(): DocumentRecord[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

function writeAll(items: DocumentRecord[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function genId() {
  return 'doc_' + Date.now() + '_' + Math.random().toString(36).slice(2);
}

export const Document = {
  async create(data: Partial<DocumentRecord>): Promise<DocumentRecord> {
    const now = new Date().toISOString();
    const record: DocumentRecord = {
      id: genId(),
      title: data.title || 'Untitled',
      file_url: data.file_url,
      document_type: data.document_type || 'other',
      ocr_text: data.ocr_text || '',
      processing_status: data.processing_status || 'processing',
      language: data.language || 'english',
      created_date: now,
      updated_date: now
    };
    const all = readAll();
    all.push(record);
    writeAll(all);
    return record;
  },

  async update(id: string, data: Partial<DocumentRecord>): Promise<DocumentRecord> {
    const all = readAll();
    const idx = all.findIndex(i => i.id === id);
    if (idx === -1) throw new Error('Document not found');
    const updated = { ...all[idx], ...data, updated_date: new Date().toISOString() } as DocumentRecord;
    all[idx] = updated;
    writeAll(all);
    return updated;
  },

  async get(id: string): Promise<DocumentRecord | null> {
    const all = readAll();
    return all.find(i => i.id === id) || null;
  }
};


