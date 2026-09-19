import './env';
import express from 'express';
import type {
  ApiError,
  BuildRequest,
  BuildStep,
  GateResult,
  HoleTestSpec,
} from '../../shared/types';
import { buildStep } from './agent/build';
import { gradeExplanation } from './agent/grade';
import { health } from './integrations/health';
import { speak } from './integrations/tts';
import { transcribe, sttLive } from './integrations/stt';
import { runHole } from './integrations/sandbox';

const app = express();
app.use(express.json({ limit: '1mb' }));

// Which sponsor integrations are live vs. running their offline fallback.
app.get('/api/health', (_req, res: express.Response<ReturnType<typeof health>>) => {
  res.json(health());
});

// ElevenLabs: speak a probe/teaching line. Returns audio, or a JSON fallback
// marker so the caller renders the text instead when no key is set.
app.post('/api/tts', async (req, res) => {
  const text = (req.body as { text?: string } | undefined)?.text;
  if (typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'text must be a non-empty string' } satisfies ApiError);
    return;
  }
  try {
    const spoken = await speak(text);
    if (!spoken) {
      res.json({ fallback: 'text', text });
      return;
    }
    res.setHeader('content-type', spoken.contentType);
    res.send(spoken.audio);
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'tts failed' } satisfies ApiError);
  }
});

// Deepgram: transcribe a recorded explanation (raw audio body). Falls back to a
// marker telling the UI to use the textarea when no key is set.
app.post('/api/stt', express.raw({ type: '*/*', limit: '25mb' }), async (req, res) => {
  if (!sttLive()) {
    res.json({ fallback: 'textarea' });
    return;
  }
  try {
    res.json(await transcribe(req.body as Buffer, req.header('content-type') || 'audio/webm'));
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'stt failed' } satisfies ApiError);
  }
});

// Modal: run the user's hole code against exactly three tests (local fallback).
app.post('/api/hole', async (req, res) => {
  const body = req.body as { code?: string; tests?: HoleTestSpec[] } | undefined;
  if (typeof body?.code !== 'string' || !Array.isArray(body?.tests) || body.tests.length === 0) {
    res.status(400).json({ error: 'code (string) and tests[] are required' } satisfies ApiError);
    return;
  }
  try {
    res.json(await runHole(body.code, body.tests));
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'runner failed' } satisfies ApiError);
  }
});

// The L0 build agent (block 3–5): request (+ files) -> a BuildStep of L0 edits.
// Auth: if ANTHROPIC_API_KEY is set we use it; otherwise the Agent SDK falls back
// to this machine's Claude login (run `claude` + /login), so each teammate can
// use their own Pro/Max subscription with no key. No key AND no login -> the
// agent call fails with a clear message (handled below).
app.post('/api/build', async (req, res: express.Response<BuildStep | ApiError>) => {
  const body = req.body as Partial<BuildRequest> | undefined;
  if (typeof body?.request !== 'string' || !body.request.trim()) {
    res.status(400).json({ error: 'request must be a non-empty string' });
    return;
  }
  try {
    res.json(await buildStep({ request: body.request, files: body.files }));
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: err instanceof Error ? err.message : 'agent call failed' });
  }
});

// The Feynman gate: score a learner's explanation of some code (SPEC §8).
// Auth works the same as /api/build (API key or this machine's Claude login).
app.post('/api/gate', async (req, res: express.Response<GateResult | ApiError>) => {
  const body = req.body as { code?: string; explanation?: string } | undefined;
  if (typeof body?.explanation !== 'string' || !body.explanation.trim()) {
    res.status(400).json({ error: 'explanation must be a non-empty string' });
    return;
  }
  try {
    res.json(await gradeExplanation(typeof body.code === 'string' ? body.code : '', body.explanation));
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: err instanceof Error ? err.message : 'grader failed' });
  }
});

const port = Number(process.env.PORT) || 8787;
app.listen(port, () => console.log(`server listening on :${port}`));
