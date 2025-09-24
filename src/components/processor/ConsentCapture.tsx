// Ported from user's ConsentCapture.jsx with TS/paths adjusted
import React, { useState, useRef, useEffect } from 'react';
import { uploadConsent } from "@/components/api/consent";
import { toHex } from "@/components/utils/hash";
import { debug, error as logError } from "@/components/utils/logger";
import { Button } from "@/components/ui/button";

export default function ConsentCapture({ documentData = {}, ocrResult = null, clauses = [], authenticityResult = null, onComplete = () => {} }: any) {
  const [status, setStatus] = useState<'idle'|'recording'|'processing'|'success'|'error'>('idle');
  const [mediaSupported, setMediaSupported] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setMediaSupported(!!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia));
    return () => { if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop()); };
  }, []);

  async function startRecording() {
    setErrorMsg(null);
    if (!mediaSupported) { setErrorMsg('Microphone not supported'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = (window as any).MediaRecorder?.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg';
      const mr = new MediaRecorder(stream, { mimeType: mime });
      recorderRef.current = mr; chunksRef.current = [];
      mr.ondataavailable = (e) => chunksRef.current.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mime });
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        (recorderRef.current as any)._lastBlob = blob;
        setStatus('idle');
      };
      mr.start();
      setStatus('recording');
    } catch (err: any) {
      logError('startRecording error', err);
      setErrorMsg('Unable to start recording: ' + (err.message || err));
      setStatus('error');
    }
  }

  function stopRecording() {
    try {
      const mr = recorderRef.current;
      if (mr && mr.state !== 'inactive') {
        mr.stop();
        if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
      }
    } catch (err) {
      logError('stopRecording error', err);
      setErrorMsg('Unable to stop recording');
      setStatus('error');
    }
  }

  async function generateFingerprintHash() {
    try {
      const template = crypto.getRandomValues(new Uint8Array(32));
      const digest = await crypto.subtle.digest('SHA-256', template);
      return toHex(new Uint8Array(digest));
    } catch (err) {
      logError('generateFingerprintHash fallback', err);
      const fallback = btoa(Math.random().toString()).slice(0, 44);
      return fallback;
    }
  }

  async function handleConfirm() {
    setStatus('processing'); setErrorMsg(null);
    try {
      const blob: Blob | null = (recorderRef.current as any)?._lastBlob || null;
      if (!blob) throw new Error('Please record voice consent first.');
      const fingerprintHash = await generateFingerprintHash();
      let lat: number | null = null, lon: number | null = null;
      try {
        const pos: any = await new Promise((resolve, reject) => {
          if (!navigator.geolocation) return reject(new Error('Geolocation unsupported'));
          const timeout = setTimeout(() => reject(new Error('Geolocation timeout')), 5000);
          navigator.geolocation.getCurrentPosition((p) => { clearTimeout(timeout); resolve(p); }, (e) => { clearTimeout(timeout); reject(e); });
        });
        lat = pos.coords.latitude; lon = pos.coords.longitude;
      } catch (e) { debug('Geolocation not available or denied', e); }

      const payload = await uploadConsent({
        documentId: (documentData as any)?.id || 'unknown',
        documentHash: (documentData as any)?.document_hash || (documentData as any)?.doc_hash || '',
        fingerprintHash,
        fingerprintMethod: 'simulated',
        timestamp: new Date().toISOString(),
        lat, lon, audioBlob: blob
      });
      setStatus('success');
      onComplete(payload);
    } catch (err: any) {
      logError('handleConfirm error', err);
      setErrorMsg(err.message || 'Failed to save consent');
      setStatus('error');
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Biometric Consent Capture</h2>
        <p className="text-slate-600">Secure your legal agreement with voice verification</p>
      </div>
      {errorMsg && <div className="text-red-600 mb-2 p-4 bg-red-50 border border-red-200 rounded-lg">Error: {errorMsg}</div>}
      <div className="flex justify-center my-4">
        {status === 'recording' ? (
          <Button onClick={stopRecording} variant="destructive" size="lg">Stop Recording</Button>
        ) : (
          <Button onClick={startRecording} disabled={!mediaSupported} size="lg">Start Recording</Button>
        )}
      </div>
      {audioUrl && (
        <div className="playback my-4 text-center">
          <p className="text-sm text-slate-600 mb-2">Voice consent recorded. Please review before confirming.</p>
          <audio controls src={audioUrl} className="mx-auto" />
        </div>
      )}
      <div className="flex justify-center mt-6">
        <Button onClick={handleConfirm} disabled={status === 'processing' || !audioUrl} size="lg">{status === 'processing' ? 'Saving...' : 'Confirm Consent'}</Button>
      </div>
      {status === 'success' && <div className="mt-4 text-center text-green-700 font-medium">Consent saved successfully. Continuing to next step...</div>}
    </div>
  );
}


