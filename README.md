# Scaffold

An environment that builds your idea with you and teaches you to code on the
way, instead of vibe-coding it for you.

HackMIT 2026 — education track.

## Setup

```bash
cp .env.example .env
npm install
npm run dev              # web on :5173, server on :8787
```

**Auth:** you need Claude access for the build agent — either set `ANTHROPIC_API_KEY`
in `.env`, **or** just be logged in with `claude` on your machine (Pro/Max), and
the Agent SDK uses your subscription with no key. Every other service degrades
gracefully — the app boots and the core loop works with nothing else configured.

## Services

| Key | Service | What breaks without it |
|---|---|---|
| `ANTHROPIC_API_KEY` | Claude Agent SDK | The build agent — **unless** you're logged in via `claude` (Pro/Max), which works with no key. |
| `DEEPGRAM_API_KEY` | Speech-to-text | Gate falls back to a textarea |
| `ELEVENLABS_API_KEY` | Text-to-speech | Teaching turns render as text |
| `MONGODB_URI` | Episodic store + vector search | Falls back to substring match on the local JSON store |
| `MODAL_*` | Sandboxed test execution | Falls back to a local `node:vm` with a 2s timeout |
| `OPENAI_API_KEY` | Embeddings for the episodic store | Optional; Atlas-side embedding used instead |

Where to get them: console.anthropic.com, console.deepgram.com,
elevenlabs.io, cloud.mongodb.com (free M0 tier is enough), modal.com.

## Team

New here? Start with **`ONBOARDING.md`** (zero to running in ~10 minutes).

Four people, three engineering slices + design. Start with your charter:

- `TEAM.md` — the split, the seams, the sponsor ownership map, the git workflow
- `JONATHAN_CLAUDE.md` — The Brain (agent, RAG pipeline, pedagogy, self-correction)
- `ANDY_CLAUDE.md` — The App (Electron desktop shell + React UX + voice loop)
- `SHUTING_CLAUDE.md` — Infra & Integrations (sponsors, execution, data, glue)
- `CYNTHIA_CLAUDE.md` — Design & Brand (the MIT look, the beaver logo, UI polish)

## Docs

- `CLAUDE.md` — project context and invariants (Claude Code reads this)
- `SPEC.md` — architecture, data shapes, the agentic RAG hop structure
- `PLAN.md` — hour-by-hour build order with demo-safe checkpoints
- `SPONSORS.md` — which HackMIT sponsor tools are in the stack and why
- `INTEGRATIONS.md` — how each sponsor is wired, with fallbacks and verify steps
- `MENTOR.md` — the mentor side: roles, linking, dashboard, diagnostics (the training-platform play)
- `KICKOFF.md` — the prompt to paste into Claude Code to start building
