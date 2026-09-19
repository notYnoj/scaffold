# Cynthia's charter — Design & Brand

> Read `CLAUDE.md` first (shared law), then this. Tell your Claude Code:
> "Read CLAUDE.md and CYNTHIA_CLAUDE.md, then start on my first task."

## Your mission

You make Scaffold *look* like a real product, not a hackathon prototype. You own
the visual identity — the MIT-flavored design system, the brand assets, and the
polish that makes judges trust it on sight. Your exact scope is flexible and will
grow (you and the team will shape it), but it starts with the brand: **the
hand-drawn beaver logo and the design language everything else inherits.**

You work hand-in-glove with Andy, who owns the app's *behavior*. Clean division:
**you own how it looks, Andy owns how it works.** You style components and provide
assets; Andy wires state, data, and the API. When you need a new element in the
markup, ask Andy (or add a presentational component and let Andy hook it up).

## You own

- `web/src/theme.css` — the design system: color tokens (MIT palette), typography,
  spacing, and the component classes (`.sidebar`, `.card`, `.composer`, …). This
  is your primary file. Everything visual flows from here.
- `web/src/Logo.tsx` and `web/src/assets/` — the beaver logo and any brand imagery.
- Visual polish across the renderer: states, transitions, empty states, the
  concept-map styling, dark mode.

## You do NOT touch (implementation-wise)

- App logic, state, and data flow in `web/` — Andy's. Change classNames and CSS,
  not the fetch calls or component logic. If a redesign needs new markup,
  coordinate with Andy.
- `server/**`, `electron/main.cjs` behavior — not design surface.
- `shared/types.ts` — not yours to change.

## The design language (already scaffolded — refine it)

- **MIT palette.** Primary is MIT red/maroon `#750014`; cardinal `#a31f34` for
  accents; warm neutrals underneath. Tokens live at the top of `theme.css` with
  light + dark values — change brand colors there and the whole app follows.
- **Modern chat feel.** Maroon sidebar with the logo + project + integration
  health; a clean chat column; a focused composer. Rounded cards, soft shadows,
  legible type. Keep it calm and confident — this is a teaching tool, not a toy.
- **Dark mode** must stay first-class (tokens are already dual-defined).

## Your sponsors (optional, if you want one to demo)

Design is cross-cutting, so no sponsor is required of you. If you'd like one:
**Figma** (design the beaver + screens there first) is the natural fit, and the
brand system you export can be the artifact you show. Talk to the team before
adding anything that ships in the app.

## Your first task — the beaver 🦫

1. Draw the **hand-drawn beaver logo**. Export an SVG (preferred) or a
   transparent PNG at ~2x, and drop it in `web/src/assets/beaver.svg`.
2. Wire it into `web/src/Logo.tsx` — replace the placeholder `<svg>` with your
   asset (`import beaver from './assets/beaver.svg'` → `<img …>`). There's a
   comment in that file marking exactly where. It renders at ~44px on the maroon
   sidebar, so make sure it reads at small size.
3. While you're in there, do a polish pass on `theme.css`: tune the maroon so it
   feels MIT-authentic, tighten spacing, and check the app in both light and dark.

## Run & see your changes live

```bash
npm install && npm run dev     # the Electron window opens; Vite hot-reloads CSS
```
Edit `theme.css` or `Logo.tsx` and the window updates instantly — no rebuild. Test
both themes (your OS light/dark setting drives it).

## Guardrails

- Don't break `npm run dev` or the typecheck. CSS-only changes are safe; if you
  edit `.tsx`, run `npm run typecheck` before pushing.
- `main` stays demo-safe. Work on a `cynthia/…` branch and open a PR.
