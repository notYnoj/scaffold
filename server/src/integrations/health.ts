// One place to ask "which sponsor integrations are live right now?" — surfaced
// at GET /api/health and rendered in the UI. Set your keys at hour 0 and hit
// this: discovering Atlas needs IP allowlisting at hour 11 is a detour you don't
// have (PLAN.md). Order matches the four Feynman-gate → hole loop touchpoints.
import type { HealthResponse } from '../../../shared/types';
import { sttStatus } from './stt';
import { ttsStatus } from './tts';
import { episodicStatus } from './episodic';
import { sandboxStatus } from './sandbox';

export function health(): HealthResponse {
  return {
    integrations: [sttStatus(), ttsStatus(), episodicStatus(), sandboxStatus()],
  };
}
