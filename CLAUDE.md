# Scaffold — project context

HackMIT 2026, **education track**. One-day build. Author: Jonathan Alvarado.

## What this is

A **native desktop app** (Electron) that runs alongside the user's real editor —
VSCode, Cursor, JetBrains, Vim, anything — and teaches them to code as they
build, instead of vibe-coding it for them. Think **"Claude Code, except it
teaches you instead of handing you the answer."** The user chats with Scaffold
about their real project; every answer is delivered through the fade/hole/gate
mechanic (below), never as a raw solution dump.

It is **IDE-agnostic on purpose**: it observes the project by watching the folder
on disk (on-save granularity), not through any editor extension or plugin. This
is the constraint that keeps it general — do not replace it with an
editor-specific integration.

**Thesis (say it this way, it matters):** vibe coding is not bad because
learning is virtuous. It is bad because it has a **ceiling** — it gets you to a
working demo and then stops dead, and you can't tell when the model is wrong.
Scaffold serves the user's ambition; it does not scold them.

## The one-sentence mechanism

An **agentic RAG loop** over a concept prerequisite graph and a per-user
knowledge model decides, for each edit the build agent wants to make, *how much
of it to hand over* — and when the user stumbles, it **re-enters retrieval to
revise its own diagnosis** rather than re-explaining the thing it already said.

## Architecture invariants — do not violate

- `electron/` is the desktop shell (main + preload). It is the **only** place
  with filesystem access and the on-save file watcher. It runs the local server
  and hosts the renderer window. Keep native/OS concerns here and nowhere else.
- `web/` is Vite + React + TS — the **renderer** (tutor UI: chat, preview,
  concept map, gate). It has no disk access; it talks to `electron/` over the
  preload `contextBridge` and to `server/` over localhost HTTP.
- `server/` is Node + Express + TS running the **Claude Agent SDK**
  (`@anthropic-ai/claude-agent-sdk`). The only place LLM calls happen.
- **The user's project is their real repo on disk, in any language.** Scaffold
  observes it through an on-save file watcher and writes the agent's edits and
  its one hole back as **real files** the user's editor picks up. Running the
  user's code is real execution (Modal sandbox; local fallback) — the old
  "vanilla HTML/CSS/JS in an iframe, no shell" rule is retired as of the desktop
  pivot. HTML/CSS/JS projects still get a live **preview** by reading the files
  from disk and rendering an iframe `srcdoc`; that is a view, not the editor.
- **Persistence is split, deliberately:**
  - Learner model + concept graph -> one JSON file behind `server/src/store/`.
    Must work with no network so the app always boots.
  - Episodic store (past gate/probe failures) -> **MongoDB Atlas with vector
    search**, because SPEC §3 hop 4 needs similarity retrieval and a JSON file
    cannot do it. Degrade gracefully to a substring match over the JSON file
    when `MONGODB_URI` is unset — the demo must never hard-fail on a network.
  - Still forbidden: Postgres, Prisma, Docker, any ORM, any migration tool.
- `shared/types.ts` is the contract between web and server. Change it there
  first, never redeclare types on one side.
- Every LLM call and every third-party API call lives under `server/src/`.
  No API keys in `web/` or `electron/`, ever — keys live only in the `server/`
  process; the renderer talks only to our own server.

## External services (see SPONSORS.md for why these four)

| Service | Role | Fallback if it fails |
|---|---|---|
| **Deepgram** | Speech-to-text for the Feynman gate | Textarea input |
| **ElevenLabs** | Spoken teaching turns and probes | Render as text |
| **MongoDB Atlas** | Episodic store, vector search (hop 4) | JSON substring match |
| **Modal** | Sandboxed execution of user hole code + tests | In-iframe eval, 2s timeout |

**Every one of these needs a fallback path that works offline.** Hackathon wifi
fails at demo tables. A missing key must degrade the feature, never crash the
app. Write the fallback at the same time as the integration, not after.

## Product invariants — these are the project

- **At most ONE hole per build step.** More than one and it stops being a build
  tool and becomes homework, which is the failure mode of every product in this
  space. Enforce this in code, not vibes.
- **Never block the user from shipping.** There is always an "I'll take it"
  escape on any hole. Taking it is logged as evidence, not punished.
- **Fade level is chosen per edit, not per user.** Mastered concepts get handed
  over at full speed; only the growth-edge concept gets held back.
- **On a failed gate, never re-explain the same concept the same way.** Re-enter
  retrieval, probe a prerequisite, and revise the diagnosis. This loop is the
  demo. If you shortcut it, there is no project.
- **The gate is voice-first.** Explaining out loud is the actual Feynman
  technique; typing it is the degraded version. Text input is the fallback, not
  the default.

## Anti-drift

Scaffold is conversational — you can ask it about your project — but it is NOT
*just* a chatbot tutor: it edits your real repo and leaves you exactly one hole
to fill. It is also NOT a quiz app, a code explainer sidebar, or a flashcard
system. If a change makes it look like any of those — chat that only talks and
never edits, or edits that never leave a hole — it is wrong.

Read `SPEC.md` for data shapes and the hop structure, `PLAN.md` for build order,
`SPONSORS.md` for the integration rationale.
