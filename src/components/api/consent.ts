type UploadConsentParams = {
  documentId: string;
  documentHash?: string;
  fingerprintHash: string;
  fingerprintMethod: string;
  timestamp: string;
  lat: number | null;
  lon: number | null;
  audioBlob: Blob;
};

export async function uploadConsent(params: UploadConsentParams) {
  // Simulate upload; return payload you can persist if needed
  const audioUrl = URL.createObjectURL(params.audioBlob);
  return {
    document_id: params.documentId,
    fingerprint_hash: params.fingerprintHash,
    fingerprint_method: params.fingerprintMethod,
    consent_timestamp: params.timestamp,
    location_lat: params.lat,
    location_lng: params.lon,
    voice_recording_url: audioUrl,
    device_info: navigator.userAgent
  };
}


