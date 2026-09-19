# Team split — Scaffold (HackMIT 2026)

Four people: three engineering slices that move in parallel, plus design/brand.
Each person owns a directory tree (so merges rarely collide) and a set of sponsors
(so everyone has something live to demo). Read your own charter first, then this.

| Person | Slice | Owns | Your charter |
|---|---|---|---|
| **Jonathan** | The Brain (agent + RAG) | `server/src/agent/`, `server/src/rag/`, `server/src/model/`, `server/src/store/`, `data/concepts.json` | [`JONATHAN_CLAUDE.md`](JONATHAN_CLAUDE.md) |
| **Andy** | The App (desktop + UX logic) | `electron/`, `web/` (state, data, wiring) | [`ANDY_CLAUDE.md`](ANDY_CLAUDE.md) |
| **Shuting** | Infra & Integrations | `server/src/integrations/`, `modal/`, `server/src/index.ts`, `.env`, data/seed | [`SHUTING_CLAUDE.md`](SHUTING_CLAUDE.md) |
| **Cynthia** | Mentor Integration + Design & Brand | the mentor side (login, linking, dashboard, diagnostics — see `MENTOR.md`) + `web/src/theme.css`, `Logo.tsx`, brand | [`CYNTHIA_CLAUDE.md`](CYNTHIA_CLAUDE.md) |

**Andy ⇄ Cynthia:** they share `web/`. Andy owns the **student** side + app wiring
(state, data, API calls); Cynthia owns the **mentor** side (its screens) and the
visual layer (CSS tokens, brand assets). Agree on the role-based view switch;
CSS-only changes are Cynthia's and safe; new shared markup is coordinated.

Each `*_CLAUDE.md` is a Claude Code brief. When you open the repo, tell your
Claude Code session: **"Read `CLAUDE.md` and my charter `<NAME>_CLAUDE.md`, then
start on my first task."** `CLAUDE.md` is the shared law; your charter is your lane.

## The one hard coordination rule

**`shared/types.ts` is the contract between all three slices.** If you need to
change a shared shape (`BuildStep`, `GateResult`, `Hole`, `Evidence`, …), change
it *there first* and post in the group chat before you build against it. Never
redeclare a shared type on one side. 90% of our merge pain will come from this
file — treat it as a shared resource, not your own.

## How the slices connect (the seams)

```
Andy (web/ renderer)  --HTTP-->  Jonathan (server agent routes)  --calls-->  Shuting (integrations)
      |                                  |                                        |
   /api/build,gate,probe,hole      BuildStep/GateResult/ProbeResult        runHole(), episodic.search(),
   /api/stt,tts,learner            (the pedagogy brain)                    speak(), transcribe()
      |                                                                          |
   electron/ preload  <--file events / read / write-->  the user's real repo on disk
```

- **Andy consumes** the API and the `electron` preload bridge — no server logic.
  If a route is missing, Andy asks Jonathan/Shuting for it.
- **Jonathan produces** the API routes' *behavior* (the agents/RAG), and consumes
  `episodic.search()` and `runHole()` from Shuting's integration layer — never
  calling Deepgram/Modal/Atlas directly.
- **Shuting produces** the integration layer + endpoint wiring + data/seed, and
  owns every third-party call and every API key.

## Sponsor ownership (use as many as possible — spread across all three)

| Sponsor | Primary owner | Also touches |
|---|---|---|
| **Deepgram** (gate STT) | Shuting (server `/api/stt`) | Andy (mic capture UI) |
| **ElevenLabs** (spoken probes) | Shuting (server `/api/tts`) | Andy (audio playback UI) |
| **Modal** (hole sandbox) | Shuting (`modal/`, runner) | Jonathan (defines the 3 tests) |
| **MongoDB Atlas** (hop 4) | Shuting (cluster, vector index, `episodic.ts`) | Jonathan (consumes `search()` in hop 4) |
| **OpenAI** (grader / embeddings) | Jonathan (grader model ≠ writer model) | Shuting (embeddings) |
| **Firecrawl** (MDN → concept graph) | Jonathan (stretch: ground explanations) | — |

Everyone demos at least one sponsor. See [`INTEGRATIONS.md`](INTEGRATIONS.md) for
the how, and [`SPONSORS.md`](SPONSORS.md) for the why.

## Git workflow

- `main` is always demo-safe. Never push something that breaks `npm run dev`.
- Work on a branch named `you/feature`, e.g. `andy/concept-map`, then open a PR.
- Keep PRs inside your slice where possible. A PR that edits another slice's
  directory needs that owner's review.
- Before you push: `npm run typecheck` must pass.

## Getting started (everyone, once)

```bash
git clone <repo-url> && cd scaffold
cp .env.example .env          # Shuting shares the filled keys privately
npm install
npm run dev                   # server :8787 + Vite :5173 + Electron window
curl -s localhost:8787/api/health | python3 -m json.tool   # see what's live
```

The app boots and the core loop runs with only `ANTHROPIC_API_KEY` set —
everything else degrades to a fallback. Don't block on keys you don't have.

## Where we are

Done: repo/deps/env (block 0–1), the Electron desktop shell + on-save file
watcher (block 0.5), and the full sponsor integration layer with offline
fallbacks. Next up per slice is in each charter. See `PLAN.md` for the hour map.
