# Arka's Neural Portfolio

A personal portfolio told as a scroll journey through a neural network. Each section is a layer of the network: scroll forward to go deeper, scroll past the last layer and the camera zooms back out to the start.

Built with React, TypeScript, Three.js and Vite. Ships as a single self-contained HTML file.

<table>
  <tr>
    <td align="center">
      <img src="readme-images/Screenshot%202026-12-04%20232935.png" alt="Home" /><br />
      <sub><b>Home</b> — the full neural network. All eight sections are visible as layers connected by signal paths. Click anywhere to fire a neuron.</sub>
    </td>
    <td align="center">
      <img src="readme-images/Screenshot%202026-12-04%20233009.png" alt="About" /><br />
      <sub><b>About</b> — a single neuron diagram showing the three input disciplines: Full-stack, Applied ML, and Vision.</sub>
    </td>
    <td align="center">
      <img src="readme-images/Screenshot%202026-12-04%20233103.png" alt="Research" /><br />
      <sub><b>Research</b> — EdgeNetV4's shared backbone branches into three prediction heads: defect detection, type classification, and depth.</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="readme-images/Screenshot%202026-12-04%20233141.png" alt="Projects" /><br />
      <sub><b>Projects</b> — EasyApply, a browser extension that saves job applications to your browser with no server involved.</sub>
    </td>
    <td align="center">
      <img src="readme-images/Screenshot%202026-12-04%20233230.png" alt="Experience" /><br />
      <sub><b>Experience</b> — the career timeline rendered as a loss-surface landscape. Scroll to move through each milestone.</sub>
    </td>
    <td align="center">
      <img src="readme-images/Screenshot%202026-12-04%20233255.png" alt="Skills" /><br />
      <sub><b>Skills</b> — an interactive 3D sphere of tools and technologies. Tap a group label to highlight it.</sub>
    </td>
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
