import { query } from '@anthropic-ai/claude-agent-sdk';
import { randomUUID } from 'node:crypto';
import type { BuildRequest, BuildStep, Edit } from '../../../shared/types';

// Override with SCAFFOLD_MODEL in .env. Pinned because the SDK default is the
// slowest, most expensive model — wrong for a live demo.
const MODEL = process.env.SCAFFOLD_MODEL || 'claude-sonnet-5';

// The SDK retries API errors up to 10 times; auth failures never recover, so bail.
const FATAL_STATUSES = new Set([401, 403]);

const SYSTEM = `You are Scaffold's build agent. You build a beginner's idea as a small, working web app in VANILLA HTML/CSS/JS — no frameworks, no build step, no external CDNs. Prefer a single self-contained index.html with inline <style> and <script> so it runs in an iframe with no server.

You are at fade level L0 (NARRATE): write COMPLETE, working code and briefly annotate WHY each part exists. You are teaching, not just delivering.

Return ONLY a JSON object — no prose, no markdown fences:
{
  "summary": "<one sentence on what you built>",
  "edits": [
    { "path": "index.html", "kind": "create", "code": "<full file contents>", "narration": "<1-2 sentences: what this file does and why>" }
  ]
}
Keep it to 1-3 files. "kind" is "create" for a new file or "replace" to overwrite an existing one.`;

// Block 3–5: the L0 build agent. Request (+ current files) -> a BuildStep whose
// edits are all L0. Concept attribution and holes come in later blocks; here the
// job is just a working, narrated build — the safety floor.
export async function buildStep({ request, files }: BuildRequest): Promise<BuildStep> {
  const abortController = new AbortController();
  const stream = query({
    prompt: buildPrompt(request, files),
    options: {
      model: MODEL,
      systemPrompt: SYSTEM,
      tools: [], // no Bash/Read/Write — the agent has no shell (CLAUDE.md)
      maxTurns: 1,
      settingSources: [], // ignore this repo's CLAUDE.md and .claude/ settings
      persistSession: false,
      abortController,
    },
  });

  for await (const msg of stream) {
    if (
      msg.type === 'system' &&
      msg.subtype === 'api_retry' &&
      msg.error_status !== null &&
      FATAL_STATUSES.has(msg.error_status)
    ) {
      abortController.abort();
      throw new Error(`Claude auth failed (HTTP ${msg.error_status}) — run \`claude\` then /login on this machine (uses your Pro/Max plan), or set ANTHROPIC_API_KEY in .env`);
    }
    if (msg.type !== 'result') continue;
    if (msg.subtype === 'success' && !msg.is_error) return parseBuildStep(msg.result, request);
    throw new Error(msg.subtype === 'success' ? msg.result : `agent stopped: ${msg.subtype}`);
  }
  throw new Error('agent ended without a result');
}

function buildPrompt(request: string, files?: Record<string, string>): string {
  if (!files || Object.keys(files).length === 0) return request;
  const ctx = Object.entries(files)
    .map(([p, c]) => `--- ${p} ---\n${c}`)
    .join('\n\n');
  return `Current project files:\n\n${ctx}\n\n---\n\nRequest: ${request}`;
}

// Pure and exported so it can be unit-tested without hitting the API. Turns the
// model's JSON (possibly fenced) into a validated L0 BuildStep, or throws.
export function parseBuildStep(raw: string, request: string): BuildStep {
  let parsed: { summary?: unknown; edits?: unknown };
  try {
    parsed = JSON.parse(extractJson(raw));
  } catch {
    throw new Error('build agent returned unparseable JSON');
  }

  const editsRaw = Array.isArray(parsed.edits) ? parsed.edits : [];
  const edits: Edit[] = editsRaw
    .map((e): Edit => {
      const edit = e as Record<string, unknown>;
      const kind = edit.kind === 'replace' || edit.kind === 'patch' ? edit.kind : 'create';
      return {
        path: typeof edit.path === 'string' && edit.path.trim() ? edit.path : 'index.html',
        kind,
        code: typeof edit.code === 'string' ? edit.code : '',
        narration: typeof edit.narration === 'string' ? edit.narration : undefined,
        concepts: [], // attribution is block 5–7 — L0 edits carry none yet
      };
    })
    .filter((e) => e.code.trim().length > 0);

  if (edits.length === 0) throw new Error('build agent returned no edits');

  const summary = typeof parsed.summary === 'string' ? parsed.summary : `Built ${edits.length} file(s)`;
  return {
    id: randomUUID(),
    request,
    edits,
    fadeLevel: 'L0_NARRATE',
    trace: [{ hop: 'generate', summary: `L0: wrote ${edits.length} file(s) — ${summary}` }],
  };
}

// Pull the JSON object out of a raw model response: strip a ```json fence if
// present, then take the outermost {...}.
function extractJson(raw: string): string {
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fence ? fence[1] : raw;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  return start >= 0 && end > start ? body.slice(start, end + 1) : body;
}
