// Deepgram — speech-to-text for the Feynman gate (SPEC §8, SPONSORS tier 1).
// The Feynman technique is "explain it out loud"; typing is the degraded form.
// Fallback when no key: the gate UI shows a textarea instead of the mic.
import type { IntegrationStatus, Transcript } from '../../../shared/types';

const MODEL = process.env.DEEPGRAM_MODEL || 'nova-2';
const API = `https://api.deepgram.com/v1/listen?model=${MODEL}&smart_format=true&punctuate=true`;

export function sttLive(): boolean {
  return Boolean(process.env.DEEPGRAM_API_KEY);
}

export function sttStatus(): IntegrationStatus {
  return {
    key: 'deepgram',
    label: 'Deepgram — Feynman gate speech-to-text',
    mode: sttLive() ? 'live' : 'fallback',
    detail: sttLive()
      ? `Transcribing spoken explanations with ${MODEL}`
      : 'No key — the gate falls back to a textarea (fallback)',
  };
}

// Transcribe a recorded explanation. Deepgram's prerecorded REST endpoint takes
// the raw audio bytes with the recording's content-type.
export async function transcribe(audio: Buffer, contentType: string): Promise<Transcript> {
  if (!sttLive()) throw new Error('Deepgram key not set — use the textarea fallback');
  const res = await fetch(API, {
    method: 'POST',
    headers: {
      Authorization: `Token ${process.env.DEEPGRAM_API_KEY!}`,
      'content-type': contentType || 'audio/webm',
    },
    body: new Uint8Array(audio),
  });
  if (!res.ok) throw new Error(`Deepgram ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const json = (await res.json()) as {
    results?: { channels?: { alternatives?: { transcript?: string; confidence?: number }[] }[] };
  };
  const alt = json.results?.channels?.[0]?.alternatives?.[0];
  return { transcript: alt?.transcript ?? '', confidence: alt?.confidence ?? 0 };
}
