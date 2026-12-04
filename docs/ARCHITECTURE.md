# How the code is organised

One page, two layers: a fixed Three.js canvas behind, and ordinary React sections that scroll over it.

## Folders

```
src/
├── main.tsx                 Entry point: fonts, styles, app
├── App.tsx                  Puts the page together
├── content/                 Words and data (edit these most)
├── sections/                One file per scroll stop
├── components/
│   ├── layout/              Header, Layer (one scroll stop)
│   ├── hero/                First screen: name, buttons, facts
│   ├── summary/             One-page summary dialog
│   └── ui/                  Small shared pieces
├── hooks/                   useMode (night/day), useWorld (3D engine bridge)
├── engine/                  The 3D world, no React
│   ├── world.ts             Camera, scroll, input, window fitting
│   ├── config.ts            Numbers you may want to tune
│   ├── types.ts             Shared shapes
│   ├── core/                Network graph, shaders, colours, sound
│   └── stages/              One drawing per section
├── styles/                  CSS in cascade order, imported by styles/index.css
└── assets/fonts/            Font files and their licences
```

## Which drawing belongs to which section

| Section    | Words                            | Drawing                     |
| ---------- | -------------------------------- | --------------------------- |
| Home       | `sections/HomeSection.tsx`       | `engine/stages/overview.ts` |
| About      | `sections/AboutSection.tsx`      | `engine/stages/origin.ts`   |
| Research   | `sections/ResearchSection.tsx`   | `engine/stages/vision.ts`   |
| Clustering | `sections/ClusteringSection.tsx` | `engine/stages/latent.ts`   |
| Projects   | `sections/ProjectsSection.tsx`   | `engine/stages/builds.ts`   |
| Experience | `sections/ExperienceSection.tsx` | `engine/stages/training.ts` |
| Skills     | `sections/SkillsSection.tsx`     | `engine/stages/features.ts` |
| Contact    | `sections/ContactSection.tsx`    | `engine/stages/overview.ts` |

`engine/stages/transit.ts` draws the connections and dust between layers.

## How the page and the 3D world talk

```
content/ ──► sections/ ──► DOM
                            │  scroll position, card sizes
                            ▼
            useWorld ──► engine/World ──► canvas
                ▲               │
                └── callbacks ──┘  (current section, project, step, ...)
```

- The engine reads the scroll position and the size of each card straight from the page.
- It reports back through the `Hooks` in `engine/types.ts`, and `useWorld` turns those into React state.
- React calls the engine for actions: `goTo`, `setAutopilot`, `setCluster`, `setSkillGroup`, `forwardPass`.

## Things that are easy to break

- **Section order.** `layers` in `content/navigation.ts`, the sections in `App.tsx` and `LAYER` must agree.
- **Project order.** `content/projects.ts` and `PROJECTS` in `engine/stages/builds.ts` match by position.
- **Stacked layout query.** See "Layout" in `DESIGN.md`.
- **CSS order.** Later imports in `styles/index.css` override earlier ones.
- **Class names.** The engine looks for `[data-layer]`, `[data-loop]`, `.fader`, `.top` and `.facts`.
- **Night and day.** Changing mode rebuilds the 3D world on a fresh canvas, so colours are read once per build.

## Build

`npm run build` type-checks, then writes **one self-contained file**, `dist/index.html`, with scripts, styles and
fonts inside. It can be hosted anywhere or opened directly.

## A sensible next refactor

`engine/world.ts` is still one large class. If it grows, split camera framing and pointer input into their own files.
