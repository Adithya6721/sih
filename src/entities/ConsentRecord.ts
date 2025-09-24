export type ConsentRecordType = {
  id: string;
  document_id: string;
  fingerprint_hash: string;
  consent_text: string;
  voice_recording_url: string;
  location_lat: number | null;
  location_lng: number | null;
  device_info?: string;
  consent_timestamp: string;
  method: string;
  transcript?: string;
  match_score?: number;
};

const STORAGE_KEY = 'entities.ConsentRecord';
function readAll(): ConsentRecordType[] { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
function writeAll(items: ConsentRecordType[]) { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }
function genId() { return 'consent_' + Date.now() + '_' + Math.random().toString(36).slice(2); }

export const ConsentRecord = {
  async create(data: Omit<ConsentRecordType, 'id'>): Promise<ConsentRecordType> {
    const record: ConsentRecordType = { id: genId(), ...data };
    const all = readAll(); all.push(record); writeAll(all); return record;
  }
};


