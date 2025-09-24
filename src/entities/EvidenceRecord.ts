export type EvidenceRecordType = {
  id: string;
  document_id: string;
  evidence_id: string;
  document_hash: string;
  evidence_data: string; // JSON string
  signature: string;
  previous_hash: string | null;
  verification_status: string;
  created_date: string;
};

const STORAGE_KEY = 'entities.EvidenceRecord';
function readAll(): EvidenceRecordType[] { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
function writeAll(items: EvidenceRecordType[]) { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }
function genId() { return 'evid_' + Date.now() + '_' + Math.random().toString(36).slice(2); }

export const EvidenceRecord = {
  async create(data: Omit<EvidenceRecordType, 'id' | 'created_date'>): Promise<EvidenceRecordType> {
    const record: EvidenceRecordType = { id: genId(), created_date: new Date().toISOString(), ...data };
    const all = readAll(); all.push(record); writeAll(all); return record;
  }
};


