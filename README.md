# Arka's neural portfolio

A portfolio told as a journey through a neural network. The page opens on the whole network,
each scroll goes into one layer, and the end zooms back out and loops to the start.

Built with React, TypeScript, Three.js and Vite.

## Open it in VS Code

**You need:** [Node.js](https://nodejs.org) 22 LTS (22.12 or newer) and [VS Code](https://code.visualstudio.com).

1. Unzip, then in VS Code choose **File > Open Folder** and pick `arka-neural-portfolio`.
2. Install the recommended extensions when VS Code asks.
3. Open the terminal (**Terminal > New Terminal**) and run:

```bash
npm install
npm run dev
```

4. Open the address it prints (usually http://localhost:5173). Edits show up as you save.

## Commands

| Command           | What it does                               |
| ----------------- | ------------------------------------------ |
| `npm run dev`     | Live preview while editing                 |
| `npm run build`   | One self-contained file, `dist/index.html` |
| `npm run preview` | Look at the built version                  |
| `npm run check`   | Types, lint and formatting                 |
| `npm run format`  | Tidy all files                             |

## What to edit

| To change                     | Edit                                         |
| ----------------------------- | -------------------------------------------- |
| Name, email, links, CV button | `src/content/profile.ts`                     |
| Projects                      | `src/content/projects.ts`                    |
| Experience timeline           | `src/content/experience.ts`                  |
| Skills                        | `src/content/skills.ts`                      |
| Research numbers and story    | `src/content/research.ts`                    |
| Menu and the facts row        | `src/content/navigation.ts`                  |
| Section paragraphs            | `src/sections/`                              |
| First screen                  | `src/components/hero/`                       |
| Colours, fonts, spacing       | `src/styles/` and `src/engine/core/theme.ts` |
| 3D drawings                   | `src/engine/stages/`                         |

**Add a CV button:** set `profile.cv` in `src/content/profile.ts` to a link.

**Summary page:** opens from "See my work", the Summary button, or a link ending in `#summary`.

## Put it online

Run `npm run build` and upload `dist/index.html` to any static host.
For hosts that build from a repository, use build command `npm run build` and output folder `dist`.

## Documentation

- [Design aesthetics](docs/DESIGN.md)
- [How the code is organised](docs/ARCHITECTURE.md)
- [Skills and how to install them](docs/SKILLS.md)
- [Instructions for Claude Code](CLAUDE.md)

## Credits

- [Three.js](https://threejs.org), [React](https://react.dev) and [Phosphor Icons](https://phosphoricons.com): MIT licence.
- Sora, Instrument Sans and IBM Plex Mono: SIL Open Font License 1.1, texts in `src/assets/fonts/`.
- Design skills: see [docs/SKILLS.md](docs/SKILLS.md).
