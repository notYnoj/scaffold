// Modal — sandboxed execution of the user's hole code against the 3 tests
// (SPEC §2 L2, §7 /api/hole, SPONSORS tier 1). Running arbitrary user code is
// the soft spot in the design; Modal makes it safe and lets holes be non-trivial.
// Fallback when no runner URL: execute locally in a node:vm with a 2s timeout.
import vm from 'node:vm';
import type {
  HoleRunResult,
  HoleTestResult,
  HoleTestSpec,
  IntegrationStatus,
} from '../../../shared/types';

export function modalLive(): boolean {
  return Boolean(process.env.MODAL_RUNNER_URL);
}

export function sandboxStatus(): IntegrationStatus {
  return {
    key: 'modal',
    label: 'Modal — sandboxed hole test runner',
    mode: modalLive() ? 'live' : 'fallback',
    detail: modalLive()
      ? `Running user code in Modal (${process.env.MODAL_RUNNER_URL})`
      : 'No runner URL — running locally in a node:vm, 2s timeout (fallback)',
  };
}

// Run the user's code against exactly three tests. Same result shape whichever
// executor runs, so callers never branch on it.
export async function runHole(code: string, tests: HoleTestSpec[]): Promise<HoleRunResult> {
  const started = Date.now();
  if (modalLive()) {
    const res = await fetch(process.env.MODAL_RUNNER_URL!, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(process.env.MODAL_RUNNER_SECRET
          ? { 'x-scaffold-secret': process.env.MODAL_RUNNER_SECRET }
          : {}),
      },
      body: JSON.stringify({ code, tests }),
    });
    if (!res.ok) throw new Error(`Modal runner ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const json = (await res.json()) as { results: HoleTestResult[] };
    return {
      pass: json.results.every((r) => r.pass),
      results: json.results,
      runner: 'modal',
      ms: Date.now() - started,
    };
  }
  const results = tests.map((t) => runLocal(code, t));
  return { pass: results.every((r) => r.pass), results, runner: 'local', ms: Date.now() - started };
}

// Each test runs in a fresh context with a hard timeout. This is the fallback,
// not the real sandbox — the vm module is not a security boundary, which is
// exactly why Modal exists. Fine offline for the demo's own trusted code.
function runLocal(code: string, t: HoleTestSpec): HoleTestResult {
  const expected = normalize(t.expect);
  try {
    const context: Record<string, unknown> = {};
    vm.createContext(context);
    vm.runInContext(code, context, { timeout: 2000 });
    const actualVal = vm.runInContext(`(${t.call})`, context, { timeout: 2000 });
    const actual = JSON.stringify(actualVal) ?? 'undefined';
    return { name: t.name, pass: actual === expected, expected, actual };
  } catch (err) {
    return {
      name: t.name,
      pass: false,
      expected,
      actual: '',
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

// Accept an expected value written either as a JSON literal ("5", "[1,2]",
// "\"hi\"") or as a bare token ("hi"), and compare canonically.
function normalize(expect: string): string {
  try {
    return JSON.stringify(JSON.parse(expect));
  } catch {
    return JSON.stringify(expect);
  }
}
