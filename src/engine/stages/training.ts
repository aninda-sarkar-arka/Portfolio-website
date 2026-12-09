import * as THREE from 'three'
import { COLORS, Graph, NeuralLayer } from '../core/layer'
import { isDay } from '../core/theme'
import { V, damp, glowSprite, type MakeLabel, type Stage } from './common'

/** A made-up loss surface: high at the start, with one valley to find. */
const height = (x: number, z: number) =>
  13 * ((x - 21) / 50) ** 2 + 4 * ((z - 9) / 20) ** 2 + 0.8 * Math.sin(x * 0.3) * Math.sin(z * 0.33 + 1) - 6

const CHECKPOINTS = [
  [-26, -12],
  [-13, -7],
  [-1, -1],
  [10, 4],
  [21, 9],
]
const NX = 37
const NZ = 23

/** The timeline as gradient descent: each milestone is one step further down. */
export function trainingStage(
  shared: Record<string, THREE.IUniform>,
  label: MakeLabel,
  years: string[],
  milestone: () => number,
): Stage {
  const g = new Graph()
  const low = new THREE.Color(isDay() ? '#12877c' : '#55b8ad')
  const high = new THREE.Color(isDay() ? '#3d559e' : '#6e87c9')
  const ids: number[][] = []
  for (let i = 0; i < NX; i++) {
    ids.push([])
    for (let k = 0; k < NZ; k++) {
      const x = -30 + (i / (NX - 1)) * 60
      const z = -18 + (k / (NZ - 1)) * 36
      const y = height(x, z)
      const mix = Math.min(1, Math.max(0, (y + 6) / 16))
      ids[i].push(g.node(V(x, y, z), 0.4, low.clone().lerp(high, mix)))
      if (i) g.link(ids[i - 1][k], ids[i][k])
      if (k) g.link(ids[i][k - 1], ids[i][k])
    }
  }
  const net = new NeuralLayer(g, shared, { alpha: 0.55, speed: 40, decay: 0.9, curl: 0, segments: 1 })
  const group = new THREE.Group()
  group.add(net.object)

  // The route downhill, hugging the surface
  const flat = new THREE.CatmullRomCurve3(CHECKPOINTS.map(([x, z]) => V(x, 0, z)))
  const at = (t: number) => {
    const p = flat.getPoint(Math.min(1, Math.max(0, t)))
    p.y = height(p.x, p.z) + 0.8
    return p
  }
  const SAMPLES = 160
  const route = Array.from({ length: SAMPLES + 1 }, (_, i) => at(i / SAMPLES))
  const routeGeo = new THREE.BufferGeometry().setFromPoints(route)
  const aheadMat = new THREE.LineDashedMaterial({
    color: COLORS.pale,
    dashSize: 0.9,
    gapSize: 0.9,
    transparent: true,
    depthTest: false,
  })
  const ahead = new THREE.Line(routeGeo, aheadMat)
  ahead.computeLineDistances()
  const doneMat = new THREE.LineBasicMaterial({ color: COLORS.signal, transparent: true, depthTest: false })
  const done = new THREE.Line(routeGeo.clone(), doneMat)
  group.add(ahead, done)

  const marks = CHECKPOINTS.map(([x, z]) => {
    const m = glowSprite(2.6)
    m.position.set(x, height(x, z) + 0.8, z)
    group.add(m)
    return m
  })
  const ball = glowSprite(7)
  group.add(ball)

  // The loss axis
  const axisMat = new THREE.LineBasicMaterial({ color: COLORS.node, transparent: true, depthTest: false })
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(-31, -4, -18), V(-31, 18, -18)]), axisMat))

  let near = 0
  let s = 0
  let alpha = 1
  const a = () => near
  CHECKPOINTS.forEach(([x, z], i) => {
    const el = label(
      group,
      V(x, height(x, z) + 4, z),
      years[i],
      'tag-mono tag-year',
      () => near * (i === milestone() ? 1 : 0.72),
    )
    el.dataset.i = String(i)
  })
  label(group, V(-31, 20, -18), 'loss', 'tag-mono', a)
  label(group, V(21, -10, 9), 'minimum', 'tag-mono', a)

  return {
    group,
    net: () => net,
    wholeBesideCard: true,
    box: (portrait) => (portrait ? [34, 30] : [52, 34]),
    // Camera follows the ball down the slope on all screen sizes
    aim: (portrait) => ({
      target: V(ball.position.x * (portrait ? 0.75 : 0.55), ball.position.y * (portrait ? 0.35 : 0.28), 0),
      dir: V(0.06, 0.6, 1).normalize(),
    }),
    update: (f) => {
      near = f.near
      s = damp(s, milestone(), 2.4, f.dt)
      const t = s / (CHECKPOINTS.length - 1)
      ball.position.copy(at(t))
      done.geometry.setDrawRange(0, Math.round(t * SAMPLES) + 1)
      marks.forEach((m, i) => {
        m.material.opacity = alpha * (i <= milestone() ? 1 : 0.35)
        m.scale.setScalar(i === milestone() ? 4.4 + Math.sin(f.t * 4) * 0.5 : 2.4)
      })
      group.rotation.y = Math.sin(f.t * 0.16) * 0.12 + f.spin * 0.5
      net.update(f.t)
    },
    fade: (o) => {
      alpha = o
      net.opacity = o
      ball.material.opacity = o
      doneMat.opacity = o
      aheadMat.opacity = o * 0.45
      axisMat.opacity = o * 0.5
    },
    heartbeat: (t) => {
      // A ripple spreads out from wherever the optimiser currently is
      const x = Math.round(((ball.position.x + 30) / 60) * (NX - 1))
      const z = Math.round(((ball.position.z + 18) / 36) * (NZ - 1))
      net.fire(ids[Math.min(NX - 1, Math.max(0, x))][Math.min(NZ - 1, Math.max(0, z))], t, 1.1)
      return 2.6
    },
  }
}
