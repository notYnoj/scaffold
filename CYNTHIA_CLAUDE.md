# Cynthia's charter — Mentor Integration (+ Design & Brand)

> Read `CLAUDE.md` and `MENTOR.md` first, then this. Tell your Claude Code:
> "Read CLAUDE.md, MENTOR.md and CYNTHIA_CLAUDE.md, then start on my first task."

## Your mission

You own the **mentor side** — the second half of Scaffold and the thing that turns
it from a personal tutor into a **training platform**. Everything so far is
student-side (one learner building with the AI). You build the other person: the
**mentor** (a manager or senior engineer at scale) who watches a roster of
students, sees each one's strengths and gaps, and assigns or approves diagnostics
to test them. `MENTOR.md` is your spec — read it in full; it has the flows, the
data model, and the API sketch.

You are also **Design & Brand** (the MIT look, the beaver logo). That stays yours,
but the mentor integration is your headline feature now.

## The idea in one line

Mentor = manager/trainer, student = new hire. Give the mentor an honest, live
window into what a new hire actually knows — and a way to prove it on demand — so
companies can train juniors cheaply and confidently. That's the whole thesis of
shipping this to industry.

## You own

- **The mentor experience** in `web/` — a login/role screen, the student↔mentor
  linking flow, the mentor dashboard (strengths / gaps / growth edge / activity
  timeline), and the diagnostics flow (assign, or approve an AI-generated one).
- `web/src/theme.css`, `web/src/Logo.tsx`, `web/src/assets/` — the design system
  and brand (the beaver is still yours).

## What you consume vs. build

- **Consume** (don't rebuild): the `LearnerModel` (mastery + evidence) and the
  concept graph — the dashboard is a scoped *read* over data the student side
  already produces. Reuse the concept-map component Andy/you build once.
- **Build**: the mentor-facing screens and the linking/diagnostics UX.

## The seams (who you coordinate with)

- **Jonathan (the Brain)** — owns the `LearnerModel` shape and the grader you'll
  reuse for diagnostic questions. Ask him for the read helpers that turn a model
  into strengths/gaps/growth-edge.
- **Shuting (Infra)** — owns `server/src/index.ts` and persistence. The new
  endpoints in `MENTOR.md` (`/api/mentor/*`, `/api/diagnostic/*`) and the JSON
  store for users/links/diagnostics are mounted by her; you call them.
- **Andy (the App)** — you share `web/`. He owns app wiring/state; you own the
  mentor views and their styling. Agree on where mentor routes live (a simple
  role-based view switch in the renderer is enough for the MVP).
- **`shared/types.ts`** — the `User`/`MentorLink`/`Diagnostic`/`StudentSummary`
  types in `MENTOR.md` go here first. Add them there and announce it before building.

## Product invariants for the mentor side

- **Mutual consent.** A mentor only ever sees a student who linked them and whom
  they accepted. Every mentor endpoint checks the `accepted` link first.
- **Mentor stays in control of what counts.** AI-generated diagnostics are
  *proposed*; the mentor checks off each item before it's assigned. Never
  auto-assign an AI diagnostic.
- **The dashboard is honest.** Show real gaps and `*_fail` evidence, not a
  flattering summary — its value is that a manager can trust it.

## Your build order (from MENTOR.md)

1. **Roles + login screen** (a faked credential check is fine for the MVP) and a
   role-based view: students see the build UI, mentors see the dashboard.
2. **Linking** — student sends a request by mentor code; mentor accepts from a
   pending list. (Needs Shuting's users/links store.)
3. **Mentor dashboard** — the read view over a seeded learner model: strengths,
   gaps, growth edge, activity timeline, and the concept map.
4. **Diagnostics** — mentor-authored first; then AI-generated + mentor check-off.

Ship 1→3 for the demo ("here's what my new hire knows by Thursday"); diagnostics
are the follow-on differentiator.

## Run & see your changes

```bash
npm install && npm run dev     # the Electron window opens; Vite hot-reloads
```
Ask Shuting for a seeded mentor+student pair (via `/api/reset`) so the dashboard
has real-looking history to show — don't build against an empty model.

## Guardrails

- `main` stays demo-safe. Work on a `cynthia/…` branch and open a PR.
- CSS-only changes are safe; if you edit `.tsx`, run `npm run typecheck` first.
- Design/brand polish (the beaver, theme tuning) is still yours whenever the
  mentor work gives you a breather.
