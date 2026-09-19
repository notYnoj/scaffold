# Scaffold — build spec

## 0. System shape

```
electron/ main + preload — native window, folder picker, on-save file watcher.
          The only place with filesystem access. Runs the server, hosts web/.
web/    Vite + React + TS  (the renderer)
        chat | iframe srcdoc preview | gate | concept map
server/ Node + Express + TS + @anthropic-ai/claude-agent-sdk
        agent/  build, teach, grade  (the only place LLM calls happen)
        rag/    the hop pipeline
        model/  learner model + concept graph walk
        store/  one JSON file
shared/ types.ts — the contract
data/   concepts.json (seed graph), learner-*.json (runtime, gitignored)
```

Scaffold runs as a desktop app **beside the user's real editor** and observes
their project by watching the folder on disk (on-save). The agent writes its
edits and its one hole back as real files the editor picks up. This is the
desktop pivot: the earlier "vanilla HTML/CSS/JS concatenated into an iframe,
no build step" model is retired — the project is now the user's real repo, in
any language. For HTML/CSS/JS projects a live preview is still produced by
reading the files from disk and rendering an iframe `srcdoc`; it is a view, not
the editing surface. The editing surface is the user's own IDE.

## 0.1 External services

Four third-party services, each with a **mandatory offline fallback** (the table
is in `CLAUDE.md`): Deepgram (gate speech-to-text), ElevenLabs (spoken teaching
turns), MongoDB Atlas (episodic store + vector search, hop 4), Modal (sandboxed
execution of user hole code).

Rule: write the fallback in the same commit as the integration. A missing key
degrades one feature; it never crashes the app. This runs on hackathon wifi.

## 1. Data model

See `shared/types.ts` for the authoritative version. Summary:

**ConceptNode** — `id`, `name`, `blurb`, `prereqs: id[]`, `analogies: id[]`,
`probe: { question, rubric }`, `tags: string[]`.
The prereq edges form a DAG. This DAG is the thing that makes retrieval
multi-hop — everything else is a lookup.

**LearnerModel** — `mastery: Record<conceptId, number>` in `[0,1]`,
`evidence: Evidence[]`, `touchedThisSession: conceptId[]`.

**Evidence** — `{ conceptId, kind, value, at, note }` where `kind` is one of
`gate_pass | gate_fail | probe_pass | probe_fail | hole_completed | hole_skipped
| hint_taken`.

**Mastery update** — keep it simple and legible, not Bayesian-fancy:
`m' = clamp(m + w(kind) * (target(kind) - m))`, with `w` around 0.3–0.5 and
`hole_completed` the strongest positive signal, `hole_skipped` a small negative.
When a probe reveals a prerequisite gap, also **discount** prior positive
evidence on the dependent concept (see §4) — that write-back is the
self-correction made durable.

## 2. Scaffolding fade

```
L0 NARRATE  agent writes everything, annotates why. For mastered concepts.
L1 PREDICT  agent writes it, user must say what it will do before it applies.
L2 HOLE     agent writes the surroundings, leaves one typed hole:
            signature + doc comment + 3 test cases. User fills it.
L3 SPEC     agent writes only the tests and the interface. User implements.
```

**Selection rule (per edit, not per user):**

1. Attribute the edit to concepts (§3 hop 2).
2. Candidates = concepts whose full prerequisite closure has mastery ≥ 0.6.
3. Target = the candidate with mastery in the **zone band [0.3, 0.7]**; if
   several, the one with the most evidence. This is the ZPD, operationalised —
   name it in the demo.
4. Fade level: mastery < 0.3 → L1. In band → L2. > 0.7 → L0.
   If no candidate has a satisfied prereq closure, target the deepest
   unsatisfied prerequisite instead, at L1.
5. **Hard cap: one non-L0 edit per build step.** Every other edit in the same
   step ships at L0. Enforce in `rag/select.ts`, with a test.

Every hole renders an "I'll take it" button. Pressing it logs `hole_skipped`
and applies the agent's code. Never gate shipping.

## 3. The agentic RAG pipeline

`server/src/rag/pipeline.ts`. Input: build request + current project files +
learner model. Output: a `BuildStep`.

```
hop 1  DECOMPOSE   request + files -> ordered list of edits          [LLM]
hop 2  ATTRIBUTE   each edit -> conceptIds. Heuristic tag match on
                   the diff, then one LLM call to confirm/extend.
                   Retrieve those ConceptNodes.                      [graph]
hop 3  PROFILE     walk prereq DAG upward from each concept to its
                   closure; retrieve mastery for the whole closure.
                   <- this walk is why it is multi-hop, not a lookup [graph]
hop 4  PRECEDENT   retrieve this learner's past gate_fail / probe_fail
                   evidence on the target concept and its prereqs.
                   Atlas vector search over stored explanation text,
                   so it finds the same mistake in different words.  [episodic]
hop 5  SELECT      apply §2 to pick target concept + fade level
hop 6  GENERATE    produce the edit at that level, framed as a delta
                   from the analogy concept chosen in §5             [LLM]
```

## 4. The self-correction loop — this is the project

Triggered on a failed Feynman gate or a failed hole. **Do not re-explain the
concept.** Instead:

```
1. HYPOTHESISE  the gap is not at C but at some P in prereqs(C).
                Rank prereqs(C) by (low mastery, high evidence-weight in
                the failed explanation). Pick P.                     [LLM+graph]
2. PROBE        ask P.probe.question. Short, one idea, answerable in a sentence.
3. BRANCH
   fails P -> diagnosis moves to P.
              write evidence: probe_fail on P,
              AND discount prior positive evidence on C (it was not real
              mastery, it was pattern-matching).
              Re-enter hop 5 targeting P. Teach P. Then return to C.
   passes P -> the gap really is at C. Do NOT repeat the first explanation.
              Switch representation, in this order:
              analogy (§5) -> diagram (§6) -> worked example with the
              user's own variable names.
4. CAP          at most 2 re-hops per gate, then hand the code over and log it.
```

The demo line this produces: *"it thought I didn't understand `useState`, it
probed, and it corrected itself to closures."* Make that visible in the UI —
render the hypothesis, the probe, and the revision as a visible trace, not as
silent state. A trace panel showing `C -> probe P -> revised to P` is worth more
on stage than any amount of backend elegance.

## 5. Schema fit (analogies)

When explaining concept C, pick analogy A = the highest-mastery concept in
`C.analogies` (fall back: highest-mastery concept sharing a tag; then a generic
non-programming analogy). Frame as a delta: *"you already know A; this is A
except Y."* Prompt-level only — no new infrastructure. Cheap, so build it last.

## 6. Visual mapping

One component, two views.

**Concept map** — force-directed DAG. Node fill = mastery (grey 0 -> solid 1),
ring = touched this session, edge = prerequisite. Reactflow with a d3-force
layout, or plain d3-force in a canvas. Clicking a node shows its evidence log.

**Code map** — the user's own project as nodes (files -> functions -> data
flow), each annotated with the concepts it exercises, generated by the teach
agent and cached per build step. This is the "draw the process" item.

Ship the concept map first; the code map is the stretch.

## 7. API

```
POST /api/build    { request, files }        -> BuildStep
POST /api/gate     { stepId, explanation }   -> GateResult (scores, missingLink,
                                                nextAction: apply|probe|reframe)
POST /api/probe    { stepId, answer }        -> ProbeResult (+ revised diagnosis)
POST /api/hole     { stepId, code }          -> { pass, failing[], evidence }
                                                (executes in a Modal sandbox)
POST /api/stt      audio blob                -> { transcript }   (Deepgram)
POST /api/tts      { text }                  -> audio stream     (ElevenLabs)
GET  /api/learner                            -> LearnerModel + ConceptNode[]
POST /api/reset    { preset }                -> load a seeded demo state
```

`/api/reset` matters: seed a "six sessions in" learner model so the concept map
has something to show at the demo table. Build it early, not at 4am.

## 8. Feynman gate rubric

Grader agent scores four criteria 0–3 and returns the single weakest link:

- **mechanism** — what it does, step by step
- **dataflow** — what goes in, what comes out, what changes
- **necessity** — why it is needed here / what breaks without it
- **edge** — when it fails

Pass at total ≥ 8 with mechanism ≥ 2. Below that, run §4.
**Voice-first.** The user *speaks* the explanation, Deepgram transcribes it, and
the grader scores the transcript. ElevenLabs speaks the probe back so the user's
eyes stay on their code. Explaining out loud is the actual Feynman technique —
the textarea is the fallback, not the default.

## 9. Scope discipline

Cut in this order if time runs short: code map, schema-fit analogies,
ElevenLabs TTS, L3 spec level, Modal (fall back to in-iframe eval).

Never cut: the fade, the gate, the self-correction trace, the concept map, and
Deepgram voice input on the gate — the explanation being *spoken* is half of why
the pedagogy is real, and it is twenty lines once the key is set. Those five are
the submission.
