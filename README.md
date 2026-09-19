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

Only `ANTHROPIC_API_KEY` is required. Every other service degrades gracefully —
the app boots and the core loop works with nothing else configured.

## Services

| Key | Service | What breaks without it |
|---|---|---|
| `ANTHROPIC_API_KEY` | Claude Agent SDK | Everything. Required. |
| `DEEPGRAM_API_KEY` | Speech-to-text | Gate falls back to a textarea |
| `ELEVENLABS_API_KEY` | Text-to-speech | Teaching turns render as text |
| `MONGODB_URI` | Episodic store + vector search | Falls back to substring match on the local JSON store |
| `MODAL_*` | Sandboxed test execution | Falls back to in-iframe eval with a 2s timeout |
| `OPENAI_API_KEY` | Embeddings for the episodic store | Optional; Atlas-side embedding used instead |

Where to get them: console.anthropic.com, console.deepgram.com,
elevenlabs.io, cloud.mongodb.com (free M0 tier is enough), modal.com.

## Docs

- `CLAUDE.md` — project context and invariants (Claude Code reads this)
- `SPEC.md` — architecture, data shapes, the agentic RAG hop structure
- `PLAN.md` — hour-by-hour build order with demo-safe checkpoints
- `SPONSORS.md` — which HackMIT sponsor tools are in the stack and why
- `KICKOFF.md` — the prompt to paste into Claude Code to start building
