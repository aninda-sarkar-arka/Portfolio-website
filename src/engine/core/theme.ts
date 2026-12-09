import * as THREE from 'three'

/** Night glows on a dark ground; day draws ink on a light page. */
export type Mode = 'night' | 'day'

const HEX = {
  night: {
    ink: '#080810',
    node: '#7f9cc4',
    pale: '#d3d8e2',
    signal: '#ffae4d',
    synapse: '#67c4bb',
    fiber: '#6080b0',
    back: '#55d6c6',
    hot: '#fff7e6',
  },
  day: {
    ink: '#f2ede4',
    node: '#4f6a99',
    pale: '#2c3649',
    signal: '#d56a00',
    synapse: '#11796f',
    fiber: '#9fafca',
    back: '#0b8c7e',
    hot: '#9c3b00',
  },
}

type Palette = Record<keyof typeof HEX.night, THREE.Color>

const raw = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace)

/** Colours are written straight to the screen. Night keeps the deeper, linearised values,
 *  except the ground, which stays an off-black rather than sinking to pure black. */
function build(mode: Mode): Palette {
  const out = {} as Palette
  for (const [key, hex] of Object.entries(HEX[mode]) as [keyof Palette, string][]) {
    out[key] = mode === 'night' && key !== 'hot' && key !== 'ink' ? raw(hex).convertSRGBToLinear() : raw(hex)
  }
  return out
}

const SETS = { night: build('night'), day: build('day') }

/** Live colours. Objects are updated in place, so holders of a reference stay correct. */
export const COLORS: Palette = build('night')

export const theme: { mode: Mode; blending: THREE.Blending } = {
  mode: 'night',
  blending: THREE.AdditiveBlending,
}

export const isDay = () => theme.mode === 'day'

/** Call before building a world. */
export function setMode(mode: Mode) {
  theme.mode = mode
  // Light added to light vanishes, so day draws over the page instead
  theme.blending = mode === 'day' ? THREE.NormalBlending : THREE.AdditiveBlending
  for (const key of Object.keys(COLORS) as (keyof Palette)[]) COLORS[key].copy(SETS[mode][key])
}
