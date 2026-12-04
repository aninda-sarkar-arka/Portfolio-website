# Instructions for Claude Code

Portfolio of Aninda Sarkar Arka: one scroll journey through a neural network.
React, TypeScript, Three.js, Vite. Plain CSS. Builds to one file.

Read `docs/DESIGN.md` before changing how anything looks, and `docs/ARCHITECTURE.md` before moving code.

## Rules

- Never use em dashes in site text, docs or replies.
- Keep design changes subtle. One accent colour. Do not add colour or effects for decoration.
- Never invent facts, numbers, titles or claims. If something is unknown, ask.
- Where a skill in `.claude/skills/` disagrees with `docs/DESIGN.md`, the design doc wins.
- The `STACKED` query in `src/engine/config.ts` must match the stylesheets (see "Layout" in the design doc).
- `src/content/projects.ts` and `PROJECTS` in `src/engine/stages/builds.ts` match by position.
- Do not add dependencies without saying why.

## Before saying a change is done

1. `npm run check`
2. `npm run build`
3. Look at it wide, at half-screen width and at phone width, in night and day mode.
