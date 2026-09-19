import './env';
import express from 'express';
import type { ApiError, BuildRequest, BuildTextResponse } from '../../shared/types';
import { buildText } from './agent/build';

const app = express();
app.use(express.json({ limit: '1mb' }));

app.post('/api/build', async (req, res: express.Response<BuildTextResponse | ApiError>) => {
  const body = req.body as Partial<BuildRequest> | undefined;
  if (typeof body?.request !== 'string' || !body.request.trim()) {
    res.status(400).json({ error: 'request must be a non-empty string' });
    return;
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    res.status(500).json({ error: 'ANTHROPIC_API_KEY is not set — copy .env.example to .env and add it' });
    return;
  }
  try {
    res.json({ text: await buildText({ request: body.request, files: body.files }) });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: err instanceof Error ? err.message : 'agent call failed' });
  }
});

const port = Number(process.env.PORT) || 8787;
app.listen(port, () => console.log(`server listening on :${port}`));
