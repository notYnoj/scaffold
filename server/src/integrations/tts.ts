// ElevenLabs — spoken teaching turns and probes (SPEC §8, SPONSORS tier 1).
// The probe is asked out loud so the user's eyes stay on their code.
// Fallback when no key: speak() returns null and the caller renders text.
import type { IntegrationStatus } from '../../../shared/types';

const API = 'https://api.elevenlabs.io/v1/text-to-speech';
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_turbo_v2_5';

export function ttsLive(): boolean {
  return Boolean(process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_VOICE_ID);
}

export function ttsStatus(): IntegrationStatus {
  return {
    key: 'elevenlabs',
    label: 'ElevenLabs — spoken probes & teaching',
    mode: ttsLive() ? 'live' : 'fallback',
    detail: ttsLive()
      ? `Speaking probes with ${MODEL}`
      : 'No key — probes and teaching render as text (fallback)',
  };
}

export interface SpokenAudio {
  audio: Buffer;
  contentType: string;
}

// Returns null when TTS is unavailable — the caller then shows the text instead.
export async function speak(text: string): Promise<SpokenAudio | null> {
  if (!ttsLive()) return null;
  const voice = process.env.ELEVENLABS_VOICE_ID!;
  const res = await fetch(`${API}/${voice}`, {
    method: 'POST',
    headers: {
      'xi-api-key': process.env.ELEVENLABS_API_KEY!,
      'content-type': 'application/json',
      accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text,
      model_id: MODEL,
      voice_settings: { stability: 0.5, similarity_boost: 0.75 },
    }),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return { audio: Buffer.from(await res.arrayBuffer()), contentType: 'audio/mpeg' };
}
