import { query } from '@anthropic-ai/claude-agent-sdk';
import type { BuildRequest } from '../../../shared/types';

const SYSTEM = 'You are the build agent for Scaffold, a tool that builds a beginner\'s idea with them. ' +
  'For now, answer the request briefly in plain text.';

// Override with SCAFFOLD_MODEL in .env. Pinned because the SDK default is the
// slowest, most expensive model — wrong for a live demo.
const MODEL = process.env.SCAFFOLD_MODEL || 'claude-sonnet-5';

// The SDK retries API errors up to 10 times with exponential backoff (minutes
// for a 401). Auth/permission failures will never succeed on retry, so bail out.
const FATAL_STATUSES = new Set([401, 403]);

// Block 0–1: one model call, text in, text out. Every LLM call in the project
// lives under server/src/agent/ — routes never talk to the SDK directly.
export async function buildText({ request }: BuildRequest): Promise<string> {
  const abortController = new AbortController();
  const stream = query({
    prompt: request,
    options: {
      model: MODEL,
      systemPrompt: SYSTEM,
      tools: [],              // no Bash/Read/Write — the agent has no shell (CLAUDE.md)
      maxTurns: 1,
      settingSources: [],     // ignore this repo's CLAUDE.md and .claude/ settings
      persistSession: false,
      abortController,
    },
  });

  for await (const msg of stream) {
    if (msg.type === 'system' && msg.subtype === 'api_retry' && msg.error_status !== null && FATAL_STATUSES.has(msg.error_status)) {
      abortController.abort();
      throw new Error(`Anthropic API rejected the key (HTTP ${msg.error_status}) — check ANTHROPIC_API_KEY in .env`);
    }
    if (msg.type !== 'result') continue;
    if (msg.subtype === 'success' && !msg.is_error) return msg.result;
    throw new Error(msg.subtype === 'success' ? msg.result : `agent stopped: ${msg.subtype}`);
  }
  throw new Error('agent ended without a result');
}
