# Kickoff prompt

Open a terminal in this repo, run `claude`, and paste the block below.

---

Read `CLAUDE.md`, `SPEC.md`, and `PLAN.md` in full before writing any code, then
read `shared/types.ts` and `data/concepts.json`. They are the contract and the
seed data — treat them as fixed unless you find a real contradiction, in which
case tell me before changing them.

We are building Scaffold for a one-day hackathon. I want you to work in the
block order in `PLAN.md`, and **stop at the end of each block** so I can run it
and see the checkpoint before you continue. Do not run ahead.

Start with block 0–1:

1. Set up the workspace — root `package.json` with npm workspaces for `web` and
   `server`, and a `dev` script that runs both concurrently (web on 5173,
   server on 8787, with the web dev server proxying `/api` to the server).
2. `web`: Vite + React + TypeScript, one page, one input box, one output area.
3. `server`: Express + TypeScript, `POST /api/build` that calls Claude through
   `@anthropic-ai/claude-agent-sdk` and returns text. Key from `.env`, never
   exposed to the client.
4. Make `npm install && npm run dev` work from a clean checkout, and tell me the
   exact commands to verify it.

Constraints I care about, from `CLAUDE.md`:

- The user's project stays vanilla HTML/CSS/JS rendered in an iframe via
  `srcdoc`. No bundler for user code, no WebContainer, no shell.
- Persistence is one JSON file. No database.
- All LLM calls live in `server/src/agent/`.
- `shared/types.ts` is the single source of truth for shared shapes.

When you finish the block, print a short summary of what runs, what does not
yet, and the one thing you would do first in the next block. Then wait.

---

## Re-entry prompt (use after a compaction or a new session)

Read `CLAUDE.md`, `SPEC.md`, `PLAN.md`, and `shared/types.ts`. Then run
`git log --oneline -15` and look at the working tree to work out which block of
`PLAN.md` we are in. Tell me where you think we are and what is next, and wait
for me to confirm before writing code.

## Prompt for the hard part (block 12–15)

Implement the self-correction loop in `SPEC.md` §4. The important part is that a
failed gate must **not** produce a re-explanation of the same concept. It must:
form a hypothesis about which prerequisite is actually missing, probe it, and
then either move the diagnosis to that prerequisite (writing `probe_fail` and
discounting the stale positive evidence on the original concept) or, if the
probe passes, switch representation rather than repeat itself.

Surface every hop as a `TraceEntry` the UI renders. The visible trace is the
demo — a silent correct implementation is worth less here than a legible one.
Write a test that asserts a failed gate never returns the same explanation text
twice for the same concept.
