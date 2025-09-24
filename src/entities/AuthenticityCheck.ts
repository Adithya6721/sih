export type AuthenticityRecord = {
  id: string;
  document_id: string;
  qr_code_present?: boolean;
  qr_code_valid?: boolean;
  barcode_present?: boolean;
  format_anomalies?: string[];
  authenticity_score: number;
  verification_status: 'verified' | 'suspicious' | 'failed' | string;
  created_date: string;
};

const STORAGE_KEY = 'entities.AuthenticityCheck';
function readAll(): AuthenticityRecord[] { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
function writeAll(items: AuthenticityRecord[]) { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }
function genId() { return 'auth_' + Date.now() + '_' + Math.random().toString(36).slice(2); }

export const AuthenticityCheck = {
  async create(data: Omit<AuthenticityRecord, 'id' | 'created_date'>): Promise<AuthenticityRecord> {
    const record: AuthenticityRecord = { id: genId(), created_date: new Date().toISOString(), ...data };
    const all = readAll(); all.push(record); writeAll(all); return record;
  }
};


