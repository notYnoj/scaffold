# Andy's charter — The App (desktop + UX)

> Read `CLAUDE.md` first (shared law), then this. Tell your Claude Code:
> "Read CLAUDE.md and ANDY_CLAUDE.md, then start on my first task."

## Your mission

You own everything the user sees and touches. Scaffold is a native desktop app
(Electron) that runs beside the user's real editor. You make it feel like a
product: the chat, the live preview, the **voice-first Feynman gate**, the
one-hole UX, the self-correction trace panel, and the concept map. If it renders,
it's yours.

## You own

- `electron/` — the desktop shell: window, folder picker, on-save file watcher,
  the `preload.cjs` bridge. (The shell + watcher already work — build on them.)
- `web/` — the React renderer's **behavior**: state, data flow, API calls,
  component structure. (Cynthia owns the *visual layer* — `theme.css`, `Logo.tsx`,
  `assets/`. You wire it up; she styles it. Coordinate on new markup.)
- `web/src/scaffold.d.ts` — the typed shape of the `window.scaffold` bridge.

## You do NOT touch

- `server/**` — if you need data or an endpoint, ask Jonathan (agent routes) or
  Shuting (integration routes). Never call a third-party API from `web/`.
- `shared/types.ts` — you *import* from it. If a shape is wrong, post in chat and
  let the producer change it there first.

## Your sponsors (the voice loop is yours to make real on the client)

- **Deepgram** — the gate records the mic with `MediaRecorder`, POSTs the audio
  blob to `POST /api/stt`, and shows the returned transcript. If the response is
  `{ "fallback": "textarea" }`, render a textarea instead. Explaining *out loud*
  is the actual Feynman technique — the textarea is the fallback, not the default.
- **ElevenLabs** — when the server returns audio from `POST /api/tts`, play it so
  the probe is spoken while the user's eyes stay on their code. If it returns
  `{ "fallback": "text", ... }`, render the text.

Make the whole gate one spoken loop. That is a far better demo than two textareas
and it is half of why the pedagogy is real.

## The endpoints you consume (produced by Shuting/Jonathan)

```
POST /api/build   { request, files }        -> BuildStep      (Jonathan)
POST /api/gate    { stepId, explanation }   -> GateResult     (Jonathan)
POST /api/probe   { stepId, answer }        -> ProbeResult    (Jonathan)
POST /api/hole    { code, tests }           -> HoleRunResult  (Shuting)
POST /api/stt     (audio blob)              -> { transcript } | { fallback }  (Shuting)
POST /api/tts     { text }                  -> audio | { fallback }           (Shuting)
GET  /api/learner                           -> LearnerModel + ConceptNode[]   (Jonathan)
GET  /api/health                            -> which integrations are live    (Shuting)
```

All shapes live in `shared/types.ts`. The Vite dev server proxies `/api` to the
server, so `fetch('/api/...')` just works.

## Your build order (from PLAN.md)

1. **Block 1–3 — read the project + preview.** Use `window.scaffold.openProject()`
   and `onFileEvent()` (already wired) to show the file tree and a live preview:
   read the HTML/CSS/JS files via `window.scaffold.readFile()` and render them in
   an `<iframe srcdoc>`. Add the chat panel (the current "Build" box grows into a
   conversation with the agent). **Checkpoint:** you edit in VSCode, Scaffold
   shows it and can talk about it.
2. **Gate UI (supports block 10–12).** Mic-record → `/api/stt` → transcript →
   `/api/gate`; play `/api/tts` audio for the probe. The "I'll take it" button on
   any hole (never block shipping).
3. **Trace panel (supports block 12–15).** Render the self-correction `trace:
   TraceEntry[]` from a `BuildStep`/gate response as a visible list: hypothesis →
   probe → revision. **This panel is the demo** — a legible trace beats a silent
   correct backend. Make the revision moment pop.
4. **Concept map (block 15–17).** Force-directed DAG of `ConceptNode[]`: node fill
   = mastery, ring = touched this session, edges = prereqs. Reactflow + d3-force,
   or plain d3-force on a canvas. Click a node → show its evidence log. Animate a
   node lighting up when mastery moves.

## Product invariants you enforce in the UI

- **One hole per step.** The UI shows exactly one editable hole; everything else
  is applied code. If the server ever sends more, that's a bug — flag it.
- **Always an "I'll take it" escape** on a hole. Taking it is logged, not punished.
- The gate is **voice-first**; text is the fallback.

## Run & verify

```bash
npm install && npm run dev        # Electron window opens automatically
curl -s localhost:8787/api/health # confirm STT/TTS mode before wiring the gate
```
Design at ~480px wide — the window sits next to an editor. Keep it clean.

## First task

Block 1–3: turn the current single "Build" box into (a) a file tree + live
`srcdoc` preview of the watched project, and (b) a chat panel. The plumbing
(`openProject`, `onFileEvent`, `readFile`) is already exposed on `window.scaffold`.
