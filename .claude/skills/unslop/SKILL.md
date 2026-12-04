---
name: "unslop"
description: "Use when asked to unslop, polish or redesign a screen so it stops looking AI-made: audit it, set a direction, then fix the craft in order. By @heydamir, CC BY 4.0."
---

# Unslop

Condensed one-file adaptation of unslop by Damir Sokolovsky (@heydamir), CC BY 4.0. Original: https://github.com/heydamir/unslop. Changed here: shortened and rewritten; the story-video maker, snapshot script, right-to-left guide, image references and effects files are left out.

Slop spreads colour and effects over chrome, backgrounds, borders and labels. Craft keeps the chrome quiet and puts richness into one or two memorable moments of real content. Fix the craft and keep the product: features, content and section order stay unless the user asks.

## Run it

1. Look at the screen. Render and screenshot it if you can.
2. Audit against the signs below, one line per finding with where it lives.
3. Decide how much to change.
   - Heavy slop: full process.
   - Light slop: fix only what the audit found, keep palette, type, layout and visual. Bigger ideas are suggestions only.
   - No slop: say so, suggest two or three refinements with exact values, apply only if agreed.
4. Write the direction (five lines), show it with the audit and wait, unless the user already said to just do it.
5. Fix pass by pass: spacing, colour, icons, copy, type, layout, details, visuals, motion.
6. Check, render again, report what changed.

## Direction

Derive from what the product does and for whom, never from trends.
- Product: one plain sentence.
- Character: two or three concrete words (not clean, modern, sleek, minimal or premium).
- World: the place or material the product belongs to. It tints neutrals, accent and visual.
- Moments: one or two places that get rich colour and detail.
- Signature: one small detail only this product would have, used consistently.

Keep a real brand colour, logo or typeface.

## Passes

**Spacing.** 4px grid. Same thing, same size. Smaller gaps inside groups than between them. Align edges and icon columns.

**Colour.** One tinted neutral ramp, three text roles, one accent used rarely with 4.5:1 contrast. No hue gradients, gradient text, glows, colour washes or neon borders. Hairlines at 6 to 10% of text colour. Rich colour only inside the chosen moments, where each colour means something.

**Icons.** One line set, one size and stroke, text-role colour. Remove icons that add nothing. No emoji.

**Copy.** Say what it does for whom in plain words that could not fit another product. Use only facts already given; never invent claims or numbers. Short labels. No hype words, exclamation marks, greeting headlines or trailing periods on short strings. Unverifiable claims: ask, or remove.

**Type.** A family chosen for the character plus at most one partner (mono for figures or a display face for large headlines). Few sizes, weights 400 to 600, sentence case, tabular numbers, no italic emphasis, no negative tracking on small text.

**Layout.** Keep sections and order. Prefer an asymmetric split or text over a large product view to everything centred. One primary and at most one secondary action in the hero. The first screen is composed as a whole. On phones stack in reading order, simplify dense previews instead of shrinking them, no text under 11px.

**Details.** Inner radius = outer minus padding. Counts and meta are quiet text, not glowing pills. Vary card sizes. Visible hover and keyboard focus states.

**Visuals.** Remove filler (blobs, orbs, glowing brains, robots). Show something true: the product, its output or one concrete metaphor, with plausible data.

**Motion.** No purposeless loops, parallax, bounce, hover scale or `transition-all`. One ease, `cubic-bezier(0.22, 1, 0.36, 1)`. Press 120 to 180ms, entrances 300 to 500ms with 40 to 60ms stagger. At most one load entrance. Animate transform, opacity and colour only.

## Signs of slop

- Purple or pink gradients, gradient text, coloured glows or shadows, blurred blobs, glass cards with coloured shadow, everything highlighted.
- Headings at 800 to 900, uppercase tracked labels, many sizes and weights, mixed number formats, italic emphasis.
- Emoji as icons, mixed icon sizes, sparkles for AI.
- Arbitrary spacing, uneven padding, cramped or empty gaps.
- Greeting headlines, hype words, vague claims, fake-looking data.
- Glowing count pills, NEW or PRO badges, everything pill shaped, rainbow charts, decorative sparklines, identical cards, gradient logo tiles.
- Badge above the headline that is not real news, headline that fits any product, three or more hero buttons, unsourced social proof, three vague feature cards.
- Stock 3D blobs, text baked into images, a visual on every section.
- Pulsing things that are not live, floating loops, everything flying in.
- Template fallback after cleanup: grey page, Inter, one button colour, empty visual box.

## Values

- Spacing: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128.
- Dark ink ramp: page #0b0d14, card #11141c, raised #1a1e28, text #eef0f5, secondary #a3a9b8, muted #7a8296. Light ink: page #f5f7fa, card #fff, text #111827, secondary #4b5565.
- Type scale: meta 12/16, secondary 13 to 14/20, body 14 to 15/22, hero subhead 18 to 20, hero headline 56 to 72 desktop and 36 to 44 mobile at 1.02 to 1.08 leading. Tracking 0 under 16px, -0.02em from 40px, -0.03em from 56px.
- Radius: tags 4 to 6, controls 8 to 10, cards 12 to 16, panels 14 to 20.
- Hero buttons 44 to 48 tall, nav buttons 32 to 36.

## Checklist

Direction written and followed; 4px spacing; aligned columns; one neutral ramp and one accent; no glows or gradients; one icon set; type chosen on purpose; no hype or invented claims; nested radii add up; hero shows something true; no looping or bouncy motion. Last test: swap in another product's name. If the screen still fits, push the direction harder.