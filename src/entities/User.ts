export type UserType = {
  id: string;
  full_name: string;
  aadhaar_hash?: string;
  aadhaar_masked_display?: string;
};

const STORAGE_KEY = 'entities.User';

function readAll(): UserType[] { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
function writeAll(items: UserType[]) { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }

function ensureSeed() {
  let all = readAll();
  if (all.length === 0) {
    const sampleAadhaar = '123456789012';
    const encoder = new TextEncoder();
    // naive hash for demo
    crypto.subtle.digest('SHA-256', encoder.encode(sampleAadhaar)).then(buf => {
      const hash = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('');
      all = [{ id: 'user_demo', full_name: 'Demo User', aadhaar_hash: hash, aadhaar_masked_display: 'XXXX-XXXX-9012' }];
      writeAll(all);
    });
  }
}

export const User = {
  async me(): Promise<UserType> {
    ensureSeed();
    const all = readAll();
    return all[0] || { id: 'user_demo', full_name: 'Demo User' };
  }
};


