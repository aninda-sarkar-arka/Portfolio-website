# Design aesthetics

The rules behind how the site looks, moves and reads. When something new is added, it should pass these.

## The idea

The whole portfolio is one feed-forward neural network. Each column of the network is a section.
Scrolling is the forward pass: you travel from layer to layer, and the end zooms out and loops back to the start.

**Character:** calm, precise, alive.

**Two things get the richness:** the 3D network, and the name on the first screen.
Everything else (header, cards, buttons) stays quiet so those two can carry the page.

## Principles

1. **One scroll, one story.** Position on the page is the progress indicator. No numbered steps (1, 2, 3).
2. **Show, then say.** Every section has a drawing that explains its idea, beside a short card of words.
3. **Words never cover the drawing.** The drawing is fitted into whatever space the card leaves free.
4. **One accent.** Amber means "signal" or "you can click this". Nothing else competes with it.
5. **Honest content.** Real work, real numbers. Illustrations are labelled as illustrations.
6. **Subtle over loud.** Small, purposeful changes. No extra colour for decoration.

## Colour

Night is the default. The visitor's choice is remembered.

### Page (`src/styles/base/tokens.css`)

| Token      | Role                              | Night                    | Day                      |
| ---------- | --------------------------------- | ------------------------ | ------------------------ |
| `--ink`    | Page background                   | `#090b11`                | `#f1f2f5`                |
| `--solid`  | Opaque surfaces                   | `#111620`                | `#fcfcfd`                |
| `--panel`  | Frosted cards and header          | `rgba(18, 23, 34, 0.6)`  | `rgba(255,255,255,0.72)` |
| `--bone`   | Main text                         | `#e9ecf2`                | `#151b27`                |
| `--soft`   | Body text                         | `#c3cad6`                | `#354054`                |
| `--mute`   | Labels and notes                  | `#98a3b5`                | `#556074`                |
| `--line`   | Hairlines                         | `rgba(160,184,220,0.17)` | `rgba(28,40,66,0.13)`    |
| `--signal` | Filled accent (primary button)    | `#ecad61`                | `#e8a247`                |
| `--action` | Accent as text, links, focus ring | `#ecad61`                | `#894b11`                |
| `--name`   | The accented word of the name     | `#ecad61`                | `#b36416`                |

Day mode uses a darker amber for text (`--action`) so it stays readable on a light page.

### 3D scene (`src/engine/core/theme.ts`)

| Name      | Role                       | Night     | Day       |
| --------- | -------------------------- | --------- | --------- |
| `node`    | Neurons                    | `#7f9cc4` | `#4f6a99` |
| `fiber`   | Connections between layers | `#3d5579` | `#9fafca` |
| `pale`    | Quiet highlights           | `#d3d8e2` | `#2c3649` |
| `signal`  | A firing neuron            | `#ffae4d` | `#d56a00` |
| `synapse` | Second voice, 3D only      | `#67c4bb` | `#11796f` |
| `back`    | Signals running backwards  | `#55d6c6` | `#0b8c7e` |
| `hot`     | The core of a spike        | `#fff7e6` | `#9c3b00` |

Night adds light on a dark ground (additive blending, soft glow). Day draws ink over a light page.
Teal appears only inside the drawings, never on buttons or text. No pure black anywhere.

## Type

| Use      | Family          | Notes                                     |
| -------- | --------------- | ----------------------------------------- |
| Headings | Sora            | 600 to 700, tight tracking on large sizes |
| Text     | Instrument Sans | 400, 500, 600                             |
| Numbers  | IBM Plex Mono   | Tabular figures for results and counters  |

- Name: 650 weight, line height 0.96, tracking -0.045em, sized from the window (about 3rem to 6.5rem).
- Section titles: 600 weight, about 1.6rem to 2.25rem, balanced line breaks.
- Body: 1rem with 1.6 line height.
- Nothing below 12px.
- Text grows a little on large monitors (root size goes from 100% up to 125%).

## Shape and material

- Cards: 26px corners (22px on phones), frosted glass with a 1px hairline and a soft top highlight.
- Buttons, header, chips and switches: fully rounded.
- One primary button and at most one secondary action on the first screen.
- Icons: `@phosphor-icons/react`, one weight (bold), 16px by default. No emoji.

## Layout

| Window                   | What happens                                                        |
| ------------------------ | ------------------------------------------------------------------- |
| Wide                     | Card on one side, drawing fills the rest. Four facts along the foot |
| Half screen              | Same, with a narrower card and a two-row header when needed         |
| Tall or under 600px wide | Drawing on top, card underneath                                     |
| Phone turned sideways    | One slim header row, words beside the network                       |

The switch between "beside" and "underneath" is the media query
`(max-width: 599px), (max-aspect-ratio: 11/10)`. It lives in three places that must match:
`STACKED` in `src/engine/config.ts`, `src/styles/responsive/stacked.css`, and the "four numbers" rule in
`src/styles/responsive/short-windows.css`.

## Motion

- One easing curve for the interface: `cubic-bezier(0.16, 1, 0.3, 1)`.
- Press: shrink to 96% at once (60ms), ease back on release (300ms).
- Cards and slides: about 350ms. Items leave upwards and arrive from below, matching the scroll.
- First screen: lines arrive one after another, once.
- Name: letters start as dots, fire amber, then fill in. Tap to replay.
- The camera is scroll driven, so the visitor controls the pace.

## Accessibility

- Reduced motion: animations off, fades instead of travel.
- Reduced transparency: glass becomes solid.
- More contrast: stronger text and borders.
- No WebGL: the page still reads as a normal portfolio.
- Visible focus ring on every control, and generous hit areas on small ones.

## Voice

- Short, plain sentences in the first person.
- Say what was built and what the part in it was.
- No hype words, no exclamation marks, no em dashes.

## Do and don't

| Do                                      | Don't                                     |
| --------------------------------------- | ----------------------------------------- |
| Explain an idea with the network itself | Add stock photos or decorative blobs      |
| Keep amber for actions and signals      | Introduce a second accent on the page     |
| Label illustrations honestly            | Make drawings look like real model output |
| Check night, day, half screen and phone | Judge a change at one window size         |
