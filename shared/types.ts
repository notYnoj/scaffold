// The contract between web/ and server/. Change it HERE first.

export type ConceptId = string;

export interface ConceptNode {
  id: ConceptId;
  name: string;
  blurb: string;              // one plain sentence, no jargon
  prereqs: ConceptId[];       // edges of the DAG — the multi-hop substrate
  analogies: ConceptId[];     // for schema-fit framing (SPEC §5)
  tags: string[];             // coarse grouping, fallback for analogy search
  probe: { question: string; rubric: string };
}

export type EvidenceKind =
  | 'gate_pass' | 'gate_fail'
  | 'probe_pass' | 'probe_fail'
  | 'hole_completed' | 'hole_skipped'
  | 'hint_taken';

export interface Evidence {
  conceptId: ConceptId;
  kind: EvidenceKind;
  value: number;              // 0..1, strength of the signal
  at: string;                 // ISO
  note?: string;              // e.g. the missing link the grader named
  discounted?: boolean;       // set true when §4 revises a prior false positive
}

export interface LearnerModel {
  userId: string;
  mastery: Record<ConceptId, number>;   // 0..1
  evidence: Evidence[];
  touchedThisSession: ConceptId[];
}

export type FadeLevel = 'L0_NARRATE' | 'L1_PREDICT' | 'L2_HOLE' | 'L3_SPEC';

export interface Edit {
  path: string;
  kind: 'create' | 'replace' | 'patch';
  code: string;                 // full code at L0/L1; surroundings at L2/L3
  narration?: string;           // L0: why, line-group by line-group
  concepts: ConceptId[];
}

export interface Hole {
  path: string;
  signature: string;            // the function the user must write
  doc: string;                  // what it must do, in plain language
  tests: { name: string; call: string; expect: string }[];  // exactly 3
  targetConcept: ConceptId;
  analogyConcept?: ConceptId;
}

export interface BuildStep {
  id: string;
  request: string;
  edits: Edit[];                // all L0 except at most one (invariant)
  fadeLevel: FadeLevel;
  targetConcept?: ConceptId;
  hole?: Hole;                  // present iff fadeLevel is L2 or L3
  trace: TraceEntry[];          // rendered in the UI — see SPEC §4
}

export interface TraceEntry {
  hop: string;                  // 'decompose' | 'attribute' | ... | 'revise'
  summary: string;              // one line, user-legible
  detail?: unknown;
}

export interface GateResult {
  scores: { mechanism: number; dataflow: number; necessity: number; edge: number };
  total: number;
  passed: boolean;
  missingLink: string;          // the single weakest thing, named concretely
  nextAction: 'apply' | 'probe' | 'reframe';
  probe?: { conceptId: ConceptId; question: string };
}

export interface ProbeResult {
  passed: boolean;
  revisedDiagnosis?: { from: ConceptId; to: ConceptId; why: string };
  teach: { conceptId: ConceptId; body: string; analogyConcept?: ConceptId };
}

// --- Block 0–1 spike only (PLAN hours 0–1). POST /api/build returns plain text
// until the L0 build agent lands in block 3–5, at which point BuildTextResponse
// is deleted and the route returns BuildStep (SPEC §7).
export interface BuildRequest {
  request: string;
  files?: Record<string, string>;   // path -> source; unused until block 3–5
}

export interface BuildTextResponse {
  text: string;
}

export interface ApiError {
  error: string;
}

// --- Integrations (sponsor services, each with a mandatory offline fallback) ---
// SPEC §0.1 and SPONSORS.md. Every integration reports whether it is running
// live or in its fallback, so the demo can never silently break on wifi.

export type IntegrationMode = 'live' | 'fallback';

export interface IntegrationStatus {
  key: 'deepgram' | 'elevenlabs' | 'mongodb' | 'modal';
  label: string;
  mode: IntegrationMode;
  detail: string;               // what is active, and what the fallback is
}

export interface HealthResponse {
  integrations: IntegrationStatus[];
}

// Deepgram — POST /api/stt (raw audio) -> Transcript, or { fallback: 'textarea' }.
export interface Transcript {
  transcript: string;
  confidence: number;
}

// Modal — POST /api/hole { code, tests } -> HoleRunResult. Runs the user's hole
// code against exactly three tests, in a Modal sandbox or the local fallback.
export interface HoleTestSpec {
  name: string;
  call: string;                 // e.g. "add(2,3)"
  expect: string;               // JSON literal or bare token, e.g. "5"
}

export interface HoleTestResult {
  name: string;
  pass: boolean;
  expected: string;
  actual: string;
  error?: string;
}

export interface HoleRunResult {
  pass: boolean;
  results: HoleTestResult[];
  runner: 'modal' | 'local';    // which executor actually ran it
  ms: number;
}

// MongoDB Atlas — episodic store for SPEC §3 hop 4. Vector search over the
// learner's past gate/probe failures; substring match over a JSON file offline.
export interface EpisodicEntry {
  userId: string;
  conceptId: ConceptId;
  kind: EvidenceKind;
  text: string;                 // the explanation / the missing link the grader named
  at: string;                   // ISO
}

export interface EpisodicHit extends EpisodicEntry {
  score: number;                // similarity 0..1 (1 for a substring match)
}
