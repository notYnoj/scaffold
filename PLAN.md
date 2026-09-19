# Build order — one day

Every block ends at a **checkpoint you could demo**. If time dies, you stop at
the last green checkpoint and you still have a submission. Never leave the
build in a state where nothing runs.

| Hrs | Block | Checkpoint |
|---|---|---|
| 0–1 | Repo, deps, env, one end-to-end call: web -> server -> Agent SDK -> web | Text in, text out |
| 0.5 | Electron shell: native window, folder picker, on-save file watcher | A real app opens beside VSCode and lists files as you save them |
| 1–3 | Read watched project into state, iframe `srcdoc` preview of HTML/CSS/JS, chat panel that answers about the project | You edit in VSCode, Scaffold sees it and can talk about it |
| 3–5 | Build agent at **L0 only** — request -> edits -> applied | A working (unremarkable) vibe-coding tool |
| 5–7 | Load `concepts.json`, learner model store, **attribute hop** | After a build it names the concepts that code touched |
| 7–10 | Fade selection (§2), **L2 holes**, the 3-test runner | It leaves you exactly one hole and checks your answer — **thesis is real** |
| 10–12 | Feynman gate + grader agent, evidence writes | Your explanation gets scored and moves the model |
| 12–15 | **Self-correction loop** (§4) + visible trace panel | The probe-and-revise moment works — **this is the differentiator** |
| 15–17 | Concept map viz + `/api/reset` seeded state | It looks like a product, not a prototype |
| 17–18 | Schema-fit analogies, code map, voice input — in that order | Nice-to-haves, cut freely |
| 18–20 | **Freeze.** Rehearse the demo 3×, record a backup video, write the submission | Done |

## Rules for the day

- **Hour 3–5 gives you a safety floor.** Once L0 builds work you always have
  *something* on stage. Protect that; don't refactor it after hour 10.
- **Hand-write the seed learner state at hour 7**, the moment the model exists.
  A concept map with six sessions of history takes ten seconds to fake and
  makes the demo look real. Doing this at 4am is how people lose.
- **Record the backup video before you are tired.** Wifi fails at demo tables.
- One hole per step is an invariant with a test, not a guideline.
- If the grader agent is slow, cache aggressively and cut the `edge` criterion
  before you cut the loop.

## If you are behind at hour 12

Cut in this order: code map, analogies, ElevenLabs TTS, L3, Modal (fall back
to in-iframe eval), concept map animation.
Do **not** cut: L2 holes, the gate, the self-correction trace. Those three are
the project. A submission with those and an ugly UI beats a pretty one without.

## Demo script (90 seconds)

1. "Build me a habit tracker." Agent plans, builds most of it, narrates.
2. It stops: *"I'll leave you the save function — here's the signature and three
   tests."* One hole, highlighted.
3. You write it slightly wrong. Tests fail.
4. Gate: *"explain what this does."* Your explanation is vague on data flow.
5. **The moment:** it hypothesises the gap is not `localStorage`, probes
   `json-serialization`, you miss the probe, it revises its diagnosis on screen
   and teaches *that* instead. Trace panel shows the revision.
6. Concept map updates live — a node lights up, a prerequisite dims.
7. Cut to the seeded six-session map: "this is what it knows about you by
   Thursday."

Land on the ceiling line: *vibe coding gets you to a demo and then stops. This
gets you past it.*

## Where the integrations land

Fold each one into the block that already needed it. Do not add an integration
block — that is how they end up bolted on.

| Block | Add | Fallback to write in the same commit |
|---|---|---|
| 7–10 (holes + test runner) | **Modal** sandbox for running user code against the 3 tests | in-iframe `eval` with a 2s timeout |
| 10–12 (gate) | **Deepgram** STT — record, transcribe, grade the transcript | textarea |
| 12–15 (self-correction) | **Atlas vector search** for hop 4 precedent retrieval | substring match over the JSON store |
| 15–17 (polish) | **ElevenLabs** TTS on probes and teaching turns | render as text |

Set all four `.env` keys at hour 0 even though you won't use them until later.
Discovering at hour 11 that your Atlas cluster needs IP allowlisting is a
twenty-minute detour you do not have.
