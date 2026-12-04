import * as THREE from 'three'
import { COLORS, Graph, rng } from '../core/layer'
import { CENTERS, V } from './common'

/* ───────────────────────── Links between layers ──────────────────────── */

export function transit(perGap: number) {
  const r = rng(123)
  const SEG = 28
  const pos: number[] = []
  const t: number[] = []
  const seed: number[] = []
  const p = V()
  const q = V()
  for (let i = 0; i < CENTERS.length - 1; i++) {
    const a = CENTERS[i]
    const b = CENTERS[i + 1]
    for (let f = 0; f < perGap; f++) {
      const ang = r() * Math.PI * 2
      const rad = 14 + r() * 26
      const off = V(Math.cos(ang) * rad, Math.sin(ang) * rad * 0.8, 0)
      const twist = (r() - 0.5) * 1.8
      const wide = off.clone().applyAxisAngle(V(0, 0, 1), twist)
      const curve = new THREE.CubicBezierCurve3(
        a
          .clone()
          .add(off.clone().multiplyScalar(0.85))
          .add(V(0, 0, -6)),
        a.clone().lerp(b, 0.33).add(wide.clone().multiplyScalar(0.6)),
        a
          .clone()
          .lerp(b, 0.66)
          .add(wide.multiplyScalar(0.55))
          .add(V(0, (r() - 0.5) * 12, 0)),
        b
          .clone()
          .add(off.clone().multiplyScalar(1.05))
          .add(V(0, 0, 14)),
      )
      const s0 = r()
      for (let s = 0; s < SEG; s++) {
        curve.getPoint(s / SEG, p)
        curve.getPoint((s + 1) / SEG, q)
        pos.push(p.x, p.y, p.z, q.x, q.y, q.z)
        t.push(s / SEG, (s + 1) / SEG)
        seed.push(s0, s0)
      }
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1))
  geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1))
  return geo
}

export function dust(count: number) {
  const g = new Graph()
  const r = rng(222)
  for (let i = 0; i < count; i++) {
    const z = 80 - r() * 1280
    const ang = r() * Math.PI * 2
    const rad = 18 + r() * 70
    g.node(V(Math.cos(ang) * rad, Math.sin(ang) * rad * 0.7, z), 0.18 + r() * 0.3, COLORS.node)
  }
  return g
}

/**
 * Sparse star field spread the full depth of the network. Suggests a latent
 * embedding space or the data cloud an LLM reasons over. Never fires, purely
 * ambient. Sizes are scaled so larger points register at overview distance
 * (~700 u) and smaller ones emerge as the camera dives in.
 */
export function ambient(count: number) {
  const g = new Graph()
  const r = rng(888)
  for (let i = 0; i < count; i++) {
    const z = 150 - r() * 1600
    const ang = r() * Math.PI * 2
    // Bias distribution toward the inner ring; some stragglers fan out wide
    const t = r()
    const rad = 60 + t * t * 220
    const ysqueeze = 0.6 + r() * 0.4
    // 20 % are "feature" markers sized to show at overview distance (~700 u)
    const size = r() < 0.2 ? 2.2 + r() * 1.8 : 1.0 + r() * r() * 1.4
    g.node(V(Math.cos(ang) * rad, Math.sin(ang) * rad * ysqueeze, z), size, COLORS.node)
  }
  return g
}
