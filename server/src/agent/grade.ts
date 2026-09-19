import { query } from '@anthropic-ai/claude-agent-sdk';
import type { GateResult } from '../../../shared/types';

// A different model to grade than to write is the eventual design (SPONSORS tier
// 2 / SPEC §8). Override with SCAFFOLD_GRADER_MODEL; falls back to the build model.
const MODEL = process.env.SCAFFOLD_GRADER_MODEL || process.env.SCAFFOLD_MODEL || 'claude-sonnet-5';
const FATAL_STATUSES = new Set([401, 403]);

const SYSTEM = `You are the Feynman gate grader for Scaffold. A learner has just explained, in their own words, a piece of code they are working with. Grade the explanation the way the Feynman technique intends: does it show real understanding, or pattern-matching a restatement of the code?

Score four criteria from 0 to 3 each:
- mechanism: what the code does, step by step
- dataflow: what goes in, what comes out, what changes
- necessity: why it is needed here / what breaks without it
- edge: when it fails or breaks down

Return ONLY JSON — no prose, no markdown fences:
{
  "scores": { "mechanism": 0-3, "dataflow": 0-3, "necessity": 0-3, "edge": 0-3 },
  "missingLink": "<the single weakest thing, named concretely and kindly, one sentence>"
}
Be generous where the learner clearly understands, strict where they hand-wave. A vague restatement of the code is not understanding.`;

// Score a spoken (or typed) explanation of some code. SPEC §8: pass at total ≥ 8
// with mechanism ≥ 2; below that the self-correction loop (Stage 6) will run.
export async function gradeExplanation(code: string, explanation: string): Promise<GateResult> {
  const abortController = new AbortController();
  const prompt = `CODE:\n\n${code || '(no code provided)'}\n\n---\n\nLEARNER'S EXPLANATION:\n\n${explanation}`;
  const stream = query({
    prompt,
    options: {
      model: MODEL, systemPrompt: SYSTEM, tools: [], maxTurns: 1,
      settingSources: [], persistSession: false, abortController,
    },
  });

  for await (const msg of stream) {
    if (
      msg.type === 'system' && msg.subtype === 'api_retry' &&
      msg.error_status !== null && FATAL_STATUSES.has(msg.error_status)
    ) {
      abortController.abort();
      throw new Error(`Claude auth failed (HTTP ${msg.error_status}) — run \`claude\` then /login, or set ANTHROPIC_API_KEY`);
    }
    if (msg.type !== 'result') continue;
    if (msg.subtype === 'success' && !msg.is_error) return parseGateResult(msg.result);
    throw new Error(msg.subtype === 'success' ? msg.result : `grader stopped: ${msg.subtype}`);
  }
  throw new Error('grader ended without a result');
}

// Pure and exported: turns the grader's JSON into a scored GateResult, applying
// the SPEC §8 pass rule. Testable without the API.
export function parseGateResult(raw: string): GateResult {
  let parsed: { scores?: Record<string, unknown>; missingLink?: unknown };
  try {
    parsed = JSON.parse(extractJson(raw));
  } catch {
    throw new Error('grader returned unparseable JSON');
  }
  const clamp = (n: unknown) => Math.max(0, Math.min(3, Math.round(Number(n) || 0)));
  const s = parsed.scores ?? {};
  const scores = {
    mechanism: clamp(s.mechanism),
    dataflow: clamp(s.dataflow),
    necessity: clamp(s.necessity),
    edge: clamp(s.edge),
  };
  const total = scores.mechanism + scores.dataflow + scores.necessity + scores.edge;
  const passed = total >= 8 && scores.mechanism >= 2;
  const missingLink =
    typeof parsed.missingLink === 'string' && parsed.missingLink.trim()
      ? parsed.missingLink.trim()
      : 'The explanation is too vague to tell what you understand.';
  // 'probe' (re-enter retrieval, ask a prerequisite) arrives with the
  // self-correction loop in Stage 6; until then a failed gate asks for a reframe.
  const nextAction: GateResult['nextAction'] = passed ? 'apply' : 'reframe';
  return { scores, total, passed, missingLink, nextAction };
}

function extractJson(raw: string): string {
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fence ? fence[1] : raw;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  return start >= 0 && end > start ? body.slice(start, end + 1) : body;
}
