# Welcome to Scaffold 👋

You're one of four people building **Scaffold** for HackMIT 2026 (education track).
This gets you from zero to a running app and your first task in ~10 minutes.

## What we're building (30 seconds)

Scaffold is **"Claude Code, except it teaches you instead of handing you the
answer."** It's a native desktop app that runs next to your real editor, watches
your project, and builds your idea *with* you — writing most of the code, then
leaving you exactly one meaningful piece to fill, checking your answer, and asking
you to explain it out loud. When you stumble, it doesn't repeat itself: it probes a
prerequisite concept and revises its own diagnosis. That self-correction moment is
the demo.

The one line that matters: *vibe coding gets you to a demo and then stops. Scaffold
gets you past it.*

## Who owns what

| Person | Slice | Charter |
|---|---|---|
| Jonathan | 🧠 The Brain — agent, RAG, pedagogy | `JONATHAN_CLAUDE.md` |
| Andy | 💻 The App — Electron shell + React UX | `ANDY_CLAUDE.md` |
| Shuting | 🔌 Infra & Integrations — sponsors, Modal, Atlas | `SHUTING_CLAUDE.md` |
| Cynthia | 🎨 Design & Brand — the look, the beaver logo | `CYNTHIA_CLAUDE.md` |

Full detail + the seams between slices are in `TEAM.md`.

## 1. Prerequisites

- **Node ≥ 20.12** (`node -v`)
- **git** and the **GitHub CLI** (`gh`), authorized to this private repo
- Ask Jonathan to add you as a collaborator, then `gh auth login`

## 2. Get it running

```bash
git clone https://github.com/notYnoj/scaffold.git
cd scaffold
cp .env.example .env      # Shuting shares the filled keys privately
npm install
npm run dev               # server :8787 + Vite :5173 + the Electron window
```

Three things start together: the API server, the web renderer, and the desktop
window (it opens on its own). **You only need `ANTHROPIC_API_KEY` to see a build**
— every other service degrades to an offline fallback, so nothing blocks you.

Check what's live any time:

```bash
curl -s localhost:8787/api/health | python3 -m json.tool
```

## 3. Learn the layout (2-minute tour)

```
electron/   native shell — window, folder picker, on-save file watcher   (Andy)
web/        React renderer — chat UI, preview, concept map                (Andy + Cynthia)
  src/theme.css, Logo.tsx   the MIT design system + beaver logo           (Cynthia)
server/
  src/agent/  build · teach · grade — the LLM calls                       (Jonathan)
  src/rag/    the hop pipeline + fade selection                           (Jonathan)
  src/model/, store/  learner model + JSON store                          (Jonathan)
  src/integrations/  Deepgram · ElevenLabs · Modal · Atlas + fallbacks    (Shuting)
  src/index.ts  the API routes                                            (Shuting)
shared/types.ts   the contract between all sides — coordinate changes here
data/concepts.json   the seed concept graph
```

Docs worth reading for your slice: `CLAUDE.md` (shared law), `SPEC.md`
(architecture + the hop structure), `PLAN.md` (hour-by-hour build order),
`INTEGRATIONS.md` (how the sponsors are wired), `SPONSORS.md` (why those four).

## 4. Work with Claude Code

Open the repo, start Claude Code, and say:

> "Read `CLAUDE.md` and my charter `<NAME>_CLAUDE.md`, then start on my first task."

`CLAUDE.md` is the shared law; your charter is your lane and your first task.

## 5. How we don't step on each other

- **`main` is always demo-safe.** Never push something that breaks `npm run dev`.
- Work on a branch: `you/feature` (e.g. `andy/concept-map`) → open a PR.
- **`shared/types.ts` is the one shared file.** Need a new shape? Change it there
  first and post in the group chat before building against it.
- Before you push: `npm run typecheck` **and** `npm test` must pass.

## 6. Verify your setup is healthy

```bash
npm run typecheck      # both workspaces compile
npm test               # the server test suite (should be all green)
```

If those pass and the Electron window opened, you're good. Say hi in the chat and
grab your first task from your charter.
