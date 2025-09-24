export type ClauseRecord = {
  id: string;
  document_id: string;
  clause_type: string;
  original_text: string;
  plain_explanation: string;
  hindi_translation?: string;
  tamil_translation?: string;
  risk_level?: 'low' | 'medium' | 'high';
  risk_reasoning?: string;
  related_law?: string; // JSON string
  created_date: string;
};

const STORAGE_KEY = 'entities.ClauseAnalysis';

function readAll(): ClauseRecord[] { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
function writeAll(items: ClauseRecord[]) { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }
function genId() { return 'clause_' + Date.now() + '_' + Math.random().toString(36).slice(2); }

export const ClauseAnalysis = {
  async create(data: Omit<ClauseRecord, 'id' | 'created_date'>): Promise<ClauseRecord> {
    const record: ClauseRecord = { id: genId(), created_date: new Date().toISOString(), ...data };
    const all = readAll(); all.push(record); writeAll(all); return record;
  },
  async filter(query: Partial<ClauseRecord>): Promise<ClauseRecord[]> {
    const all = readAll();
    return all.filter(i => Object.entries(query).every(([k,v]) => (i as any)[k] === v));
  }
};


