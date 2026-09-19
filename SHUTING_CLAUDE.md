# Shuting's charter — Infra & Integrations

> Read `CLAUDE.md` and `INTEGRATIONS.md` first, then this. Tell your Claude Code:
> "Read CLAUDE.md, INTEGRATIONS.md and SHUTING_CLAUDE.md, then start on my first task."

## Your mission

You own every third-party call, every API key, the execution sandbox, the data
layer, and the glue that holds the three slices together. You're the reason the
demo survives hackathon wifi: every sponsor you wire ships with a fallback in the
same commit. You also carry the most sponsors — spread them, keep them live, make
them *load-bearing*, not decorative. The integration layer is **already scaffolded**
(clients + fallbacks + `/api/health` exist and are verified) — you own it now:
deploy it for real, get every key live, and keep it solid.

## You own

- `server/src/integrations/` — the sponsor clients + fallbacks (`stt`, `tts`,
  `sandbox`, `episodic`, `embeddings`, `health`). Already built and verified.
- `modal/` — the deployable Modal runner (`modal_runner.py`).
- `server/src/index.ts` — the express app + **all route wiring**. Jonathan writes
  handler *brains*; you mount the routes and own the plumbing/validation.
- `.env` / `.env.example` — you hold the real keys and share them privately.
- Seed data + `/api/reset` — the "six sessions in" demo state.

## You do NOT touch (implementation-wise)

- `web/**`, `electron/**` — Andy's UI. You expose endpoints Andy calls.
- `server/src/agent|rag|model|store/**` — Jonathan's pedagogy brain. You provide
  `runHole()` and `episodic.search()/record()` for that code to call; you don't
  write the grader or the RAG hops.
- `shared/types.ts` — coordinate before changing shared shapes.

## Your sponsors (own these end-to-end)

- **Modal** — deploy `modal/modal_runner.py` (`modal deploy`), put the URL in
  `.env` as `MODAL_RUNNER_URL`. `POST /api/hole` then runs user code in the
  sandbox instead of the local `node:vm` fallback. Verify `"runner":"modal"`.
- **MongoDB Atlas** — create the free cluster, allowlist your IP **at hour 0**,
  create the `episodic_vector` Atlas Vector Search index (field `embedding`, 1536
  dims, cosine). This powers Jonathan's hop 4. Fallback: substring over
  `data/episodic.json`.
- **Deepgram** + **ElevenLabs** — you own the *server* side (`/api/stt`, `/api/tts`
  and the clients); Andy owns the browser capture/playback. Get the keys in,
  confirm `/api/health` shows them live.
- **OpenAI** — embeddings for the episodic store (`embeddings.ts`). Optional but
  it's what turns Atlas from text-match into real vector search.

Aim: `curl /api/health` shows **all four live** before the demo. That single
screen is your sponsor story.

## What you produce for the others

```
runHole(code, tests) -> HoleRunResult             (Jonathan's hop-runner calls this)
episodic.record(entry) / episodic.search(q, opts)  (Jonathan's hop 4)
GET  /api/health                                   (Andy shows live/fallback)
POST /api/stt, /api/tts, /api/hole                 (Andy's gate + runner)
POST /api/reset { preset } -> seeded LearnerModel  (the demo's starting state)
```

## Your build order

1. **Hour 0 — keys & connectivity.** Fill `.env`, run `curl /api/health`, and get
   every integration off `fallback`. Deploy the Modal runner. Create the Atlas
   cluster + vector index + IP allowlist. Doing this now avoids an hour-11 detour.
2. **Support block 7–10** — keep `runHole()` solid; add any test-shape tweaks
   Jonathan needs. Confirm the Modal path matches the local fallback exactly.
3. **Support block 12–15** — make sure `episodic.record()` is called on every
   `gate_fail`/`probe_fail` (coordinate with Jonathan) so hop 4 has precedent to
   retrieve. Verify vector search returns sensible neighbors.
4. **Block 15–17 — `/api/reset`.** Seed a "six sessions in" `LearnerModel` (fake
   mastery + evidence history) so the concept map has something real to show at
   the table. **Hand-write this the moment the model exists — a map with history
   takes ten seconds to fake and makes the demo look real. Don't do it at 4am.**
5. **Ongoing — the glue.** Own `/api/build` returning `BuildStep` vs the block 0–1
   `BuildTextResponse` cutover, request validation, and error messages that never
   crash the app.

## Route wiring pattern (already in `index.ts`)

Validate input → call the owning module → return the typed shape → on error,
`5xx` with a clear message, never a throw that takes down the process. STT uses
`express.raw` for the audio body; everything else is `express.json`.

## Run & verify

```bash
npm run dev
curl -s localhost:8787/api/health | python3 -m json.tool     # the sponsor board
curl -s -X POST localhost:8787/api/hole -H 'Content-Type: application/json' \
  -d '{"code":"function add(a,b){return a+b}","tests":[{"name":"t","call":"add(2,3)","expect":"5"}]}'
```

## First task

Hour 0 checklist: fill `.env` with all keys, deploy the Modal runner, stand up the
Atlas cluster + `episodic_vector` index + IP allowlist, then confirm
`curl /api/health` shows all four integrations `live`. Share the filled `.env`
with Andy and Jonathan privately (never commit it).
