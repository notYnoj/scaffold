# Jonathan's charter — The Brain (agent + RAG + pedagogy)

> Read `CLAUDE.md` and `SPEC.md` first (§2, §3, §4, §8 are your spec), then this.
> Tell your Claude Code: "Read CLAUDE.md, SPEC.md and JONATHAN_CLAUDE.md, then
> start on my first task."

## Your mission

You own the part that makes Scaffold *teach* instead of *tell*. The agentic RAG
loop, the fade decision, the Feynman grader, and — the differentiator — the
self-correction loop that probes a prerequisite and revises its own diagnosis on
a failed gate. This is the hardest and most central slice. If the demo has a
soul, it's your code.

## You own

- `server/src/agent/` — the LLM calls: `build`, `teach`, `grade`. (The `build`
  spike from block 0–1 is here; grow it.)
- `server/src/rag/` — the hop pipeline (`pipeline.ts`) and fade selection
  (`select.ts`), SPEC §3 and §2.
- `server/src/model/` — the learner model update + concept-graph (DAG) walk.
- `server/src/store/` — the one JSON file behind the learner model.
- `data/concepts.json` — the seed concept graph (the DAG that makes retrieval
  multi-hop). Extend it; keep it a DAG.

## You do NOT touch

- `web/**`, `electron/**` — Andy's. You expose behavior through routes; Andy renders.
- `server/src/integrations/**` and `server/src/index.ts` route *wiring* —
  Shuting's. You **call** the integration functions; you don't implement the
  third-party calls or edit the express plumbing (ask Shuting to mount a route).
- `shared/types.ts` — change shared shapes here *first* and announce it, since
  Andy renders them and Shuting stores them.

## Your sponsors

- **OpenAI as the grader model.** Grade the Feynman explanation with a *different*
  model than the one writing the code (SPONSORS tier 2). This is a real design
  point — the grader isn't marking its own homework — not just convenience.
- **Firecrawl (stretch).** Scrape MDN into the concept graph so hop-6 explanations
  and analogies are grounded in real docs rather than model memory. Fold it into
  `teach`/the concept nodes; skip if you're behind.
- **MongoDB Atlas (consume, don't build).** In hop 4 you call
  `episodic.search(queryText, { userId })` from Shuting's `integrations/episodic`
  to retrieve the learner's past failures "in different words." You never talk to
  Atlas directly — just call `search()` / `record()`.

## The pipeline you build (SPEC §3)

```
hop 1 DECOMPOSE  request + files -> ordered edits            [LLM]
hop 2 ATTRIBUTE  edit -> conceptIds (tag heuristic + 1 LLM)  [graph]
hop 3 PROFILE    walk prereq DAG to closure; get mastery     [graph]
hop 4 PRECEDENT  episodic.search() over past failures        [Shuting's Atlas]
hop 5 SELECT     apply §2 fade rule -> target + fade level    (select.ts)
hop 6 GENERATE   produce the edit at that level               [LLM]
```

Every hop appends a `TraceEntry` to `BuildStep.trace` — Andy renders it. A
legible trace is worth more on stage than a silent-correct backend.

## The two things that must be right

1. **One non-L0 edit per build step — hard cap, enforced in `rag/select.ts` with
   a test.** More than one hole and it becomes homework, the failure mode of this
   whole product category. This is an invariant, not a guideline.
2. **The self-correction loop (SPEC §4) never re-explains the same concept.** On a
   failed gate: hypothesise the gap is at a prerequisite P, probe P, and BRANCH —
   fail P → move the diagnosis to P, write `probe_fail`, **discount** the stale
   positive evidence on C, teach P; pass P → switch representation (analogy →
   diagram → worked example), don't repeat yourself. Cap at 2 re-hops.
   **Write a test that asserts a failed gate never returns the same explanation
   text twice for the same concept.**

## Mastery update (SPEC §1, keep it legible not Bayesian)

`m' = clamp(m + w(kind) * (target(kind) - m))`, `w ≈ 0.3–0.5`, `hole_completed`
the strongest positive, `hole_skipped` a small negative. On a §4 revision,
discount prior positive evidence on the dependent concept (set `discounted:true`)
— that write-back is the self-correction made durable.

## Routes you produce (Shuting mounts them; you write the handlers' brains)

```
POST /api/build   { request, files }      -> BuildStep
POST /api/gate    { stepId, explanation } -> GateResult   (§8 rubric: mechanism,
                                             dataflow, necessity, edge; pass ≥8 w/ mechanism ≥2)
POST /api/probe   { stepId, answer }      -> ProbeResult   (+ revised diagnosis)
GET  /api/learner                         -> LearnerModel + ConceptNode[]
```

## Your build order (from PLAN.md)

1. **Block 3–5** — grow `build` into an L0 build agent: request → edits → applied.
   Safety floor: once L0 builds work, there's always *something* on stage.
2. **Block 5–7** — load `concepts.json`, the learner model store, the attribute
   hop (name the concepts an edit touched).
3. **Block 7–10** — fade selection §2 + L2 holes (signature + doc + exactly 3
   tests). Hand the tests to `runHole()` (Shuting). The one-hole cap + its test.
4. **Block 10–12** — the Feynman grader (4 criteria, weakest link), evidence writes.
5. **Block 12–15** — the self-correction loop + trace. **This is the project.**
6. **Block 17–20** — schema-fit analogies (§5), prompt-level only.

## Run & verify

```bash
npm run dev
curl -s -X POST localhost:8787/api/build -H 'Content-Type: application/json' \
  -d '{"request":"build a habit tracker"}'
# hole runner (Shuting's module, you produce the tests it takes):
curl -s -X POST localhost:8787/api/hole -H 'Content-Type: application/json' \
  -d '{"code":"function add(a,b){return a+b}","tests":[{"name":"t","call":"add(2,3)","expect":"5"}]}'
```
Model note: pin a fast model (`SCAFFOLD_MODEL`); the SDK default is the slowest.
If the grader is slow, cache aggressively and cut the `edge` criterion before the loop.

## First task

Block 3–5: turn `server/src/agent/build.ts` from a one-shot text reply into an L0
build agent that returns a `BuildStep` (all L0 edits for now, empty `trace` you'll
fill later). Coordinate with Shuting on when `/api/build` should stop returning
`BuildTextResponse` and start returning `BuildStep`.
