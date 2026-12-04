import * as THREE from 'three'
import type { NeuralLayer } from '../core/layer'
import { isDay, theme } from '../core/theme'

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt))

/** World-space centre of each scroll stop: one column of the big network each. */
export const CENTERS = [
  V(0, 0, 0),
  V(14, -4, -160),
  V(-10, 6, -320),
  V(12, 2, -480),
  V(0, 0, -640),
  V(0, -4, -810),
  V(8, 4, -975),
  V(0, 0, -1135),
]

/** Pictures and screens live on this render layer, drawn after the glow so they stay sharp. */
export const CRISP = 1

export function crisp(...objects: THREE.Object3D[]) {
  objects.forEach((o) => o.layers.set(CRISP))
}

export interface Label {
  el: HTMLElement
  owner: THREE.Object3D
  pos: () => THREE.Vector3
  alpha: () => number
  /** measured width, and how far it has stepped back to avoid a clash */
  w?: number
  shade?: number
}

export type MakeLabel = (
  owner: THREE.Object3D,
  pos: THREE.Vector3 | (() => THREE.Vector3),
  html: string,
  cls: string,
  alpha: () => number,
  tag?: string,
) => HTMLElement

export interface Frame {
  t: number
  dt: number
  /** scroll progress inside this layer, 0..1 */
  sub: number
  /** how close the camera is to this layer, 0..1 */
  near: number
  portrait: boolean
  spin: number
  /** canvas size in CSS pixels */
  width: number
  height: number
}

export interface Stage {
  group: THREE.Group
  /** the graph that reacts to taps and hover */
  net?: () => NeuralLayer
  /** every graph whose spikes should be counted and heard, if more than one */
  nets?: NeuralLayer[]
  /** keep the full drawing whenever a card sits beside it, so none of it slides under the card */
  wholeBesideCard?: boolean
  /** size of what must stay on screen, in world units */
  box(portrait: boolean): [number, number]
  /** camera offset from the layer centre, and viewing direction */
  aim?(portrait: boolean): { target?: THREE.Vector3; dir?: THREE.Vector3 }
  update(f: Frame): void
  fade(opacity: number): void
  /** fire something now and again; returns seconds until the next one */
  heartbeat(t: number): number
  /** a tap that should jump somewhere returns the progress to scroll to */
  tap?(ray: THREE.Raycaster): number | null
}

export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const tex = new THREE.CanvasTexture(c)
  tex.anisotropy = 4
  return tex
}

export function glowTexture() {
  const stops = isDay()
    ? ['rgba(178,74,0,1)', 'rgba(222,110,0,0.9)', 'rgba(255,150,50,0.2)', 'rgba(255,150,50,0)']
    : ['rgba(255,250,235,1)', 'rgba(255,196,120,0.95)', 'rgba(255,150,60,0.22)', 'rgba(255,150,60,0)']
  return canvasTexture(128, 128, (ctx) => {
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    ;[0, 0.12, 0.4, 1].forEach((at, i) => grad.addColorStop(at, stops[i]))
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 128)
  })
}

export function glowSprite(size: number) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture(),
      transparent: true,
      depthTest: false,
      blending: theme.blending,
    }),
  )
  s.scale.setScalar(size)
  return s
}
