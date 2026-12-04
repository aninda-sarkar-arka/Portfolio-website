# Arka's Neural Portfolio

A personal portfolio told as a scroll journey through a neural network. Each section is a layer of the network: scroll forward to go deeper, scroll past the last layer and the camera zooms back out to the start.

Built with React, TypeScript, Three.js and Vite. Ships as a single self-contained HTML file.

<table>
  <tr>
    <td><img src="screenshots/1-home.jpg" alt="Home — neural network overview" /></td>
    <td><img src="screenshots/2-about.jpg" alt="About — single neuron diagram" /></td>
    <td><img src="screenshots/3-research.jpg" alt="Research — EdgeNetV4 feature planes" /></td>
  </tr>
  <tr>
    <td><img src="screenshots/4-projects.jpg" alt="Projects — EasyApply wireframe" /></td>
    <td><img src="screenshots/5-skills.jpg" alt="Skills — 3D sphere" /></td>
    <td><em>Toggle between night and day mode from the header.</em></td>
  </tr>
</table>

---

## Tech stack

| Layer | Technology                                                         |
| ----- | ------------------------------------------------------------------ |
| UI    | React 19, TypeScript                                               |
| 3D    | Three.js with custom WebGL shaders and UnrealBloom post-processing |
| Build | Vite 8, vite-plugin-singlefile (output: one HTML file)             |
| Icons | Phosphor Icons                                                     |
| Fonts | Sora, Instrument Sans, IBM Plex Mono (self-hosted, SIL OFL 1.1)    |

---

## Getting started

**Requirements:** Node.js 22.12 or newer.

```bash
git clone https://github.com/aninda-sarkar-arka/Portfolio-website.git
cd Portfolio-website
npm install
npm run dev
```

Open the address printed in the terminal (usually `http://localhost:5173`).

---

## Commands

| Command           | What it does                             |
| ----------------- | ---------------------------------------- |
| `npm run dev`     | Live preview with hot reload             |
| `npm run build`   | Type-check and produce `dist/index.html` |
| `npm run preview` | Preview the production build locally     |
| `npm run check`   | Types, lint and formatting in one pass   |
| `npm run format`  | Auto-format all source files             |

---

## Customising the content

All content lives in `src/content/`. No other files need to change for most edits.

| What to change                 | File                                         |
| ------------------------------ | -------------------------------------------- |
| Name, email, links, CV button  | `src/content/profile.ts`                     |
| Projects                       | `src/content/projects.ts`                    |
| Experience timeline            | `src/content/experience.ts`                  |
| Skills                         | `src/content/skills.ts`                      |
| Research numbers and step text | `src/content/research.ts`                    |
| Navigation and facts row       | `src/content/navigation.ts`                  |
| Section paragraphs             | `src/sections/`                              |
| Hero (first screen)            | `src/components/hero/`                       |
| Colours, fonts, spacing        | `src/styles/` and `src/engine/core/theme.ts` |
| 3D drawings                    | `src/engine/stages/`                         |

**CV button:** set `profile.cv` in `src/content/profile.ts` to any URL and the button appears automatically.

**Summary panel:** opens from the header "Summary" button, the "Explore my work" button, or by linking to `#summary`.

---

## Deploying

The build produces a single file: `dist/index.html`. It has no external dependencies and can be hosted anywhere.

**Vercel (recommended)**

1. Import the repository on [vercel.com](https://vercel.com).
2. Framework preset: Vite. Build command: `npm run build`. Output directory: `dist`.
3. Deploy. Every push to `main` redeploys automatically.

**Any static host**

Run `npm run build` and upload `dist/index.html` to any static host (Netlify, GitHub Pages, Cloudflare Pages, an S3 bucket, etc.).

---

## Project structure

```
src/
├── content/          Words and data (edit these most)
├── sections/         One file per scroll section
├── components/
│   ├── layout/       Header, Layer wrapper
│   ├── hero/         First screen: name, tagline, buttons, facts
│   ├── summary/      One-page summary dialog
│   └── ui/           Shared small components
├── hooks/            useMode (night/day), useWorld (3D bridge)
├── engine/           Three.js world, no React
│   ├── world.ts      Camera, scroll, input, window fitting
│   ├── config.ts     Tunable numbers
│   ├── core/         Graph, shaders, colours, sound
│   └── stages/       One 3D drawing per section
├── styles/           CSS, imported in cascade order
└── assets/fonts/     Font files and licences
```

Full code map: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
Design principles: [docs/DESIGN.md](docs/DESIGN.md)

---

## Credits

- [Three.js](https://threejs.org), [React](https://react.dev), [Phosphor Icons](https://phosphoricons.com): MIT licence
- Sora, Instrument Sans, IBM Plex Mono: SIL Open Font License 1.1 (licence texts in `src/assets/fonts/`)
- Design skills used during development: [docs/SKILLS.md](docs/SKILLS.md)
