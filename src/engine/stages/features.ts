import * as THREE from 'three'
import { COLORS, Graph, NeuralLayer, rng } from '../core/layer'
import { V, type MakeLabel, type Stage } from './common'

export interface FeatureStage extends Stage {
  highlight(group: number): void
}

/** Skills as features on a sphere: related ones are wired together. */
export function featureStage(
  shared: Record<string, THREE.IUniform>,
  label: MakeLabel,
  groups: { items: string[] }[],
  filler: number,
  pick: (group: number) => void,
  clock: () => number,
): FeatureStage {
  const g = new Graph()
  const r = rng(77)
  const R = 15
  const fib = (i: number, n: number, rad: number) => {
    const y = 1 - ((i + 0.5) / n) * 2
    const s = Math.sqrt(1 - y * y)
    const a = i * Math.PI * (3 - Math.sqrt(5))
    return V(Math.cos(a) * s * rad, y * rad, Math.sin(a) * s * rad)
  }
  const flat = groups.flatMap((grp, gi) => grp.items.map((name) => ({ name, gi })))
  const named = flat.map((item, i) => {
    // Spread neighbours in the list across the sphere
    const slot = (i * 8) % flat.length
    const id = g.node(fib(slot, flat.length, R), 1.5, COLORS.pale, item.gi)
    return { ...item, id }
  })
  const dots: number[] = []
  for (let i = 0; i < filler; i++) dots.push(g.node(fib(i, filler, R * (0.62 + r() * 0.34)), 0.32, COLORS.node))
  g.nearest(dots, 2)
  for (const n of named) {
    named
      .filter((m) => m.gi === n.gi && m.id !== n.id)
      .sort((a, b) => g.pos[a.id].distanceTo(g.pos[n.id]) - g.pos[b.id].distanceTo(g.pos[n.id]))
      .slice(0, 2)
      .forEach((m) => g.link(n.id, m.id))
    dots
      .slice()
      .sort((a, b) => g.pos[a].distanceTo(g.pos[n.id]) - g.pos[b].distanceTo(g.pos[n.id]))
      .slice(0, 4)
      .forEach((d) => g.link(n.id, d))
  }
  const net = new NeuralLayer(g, shared, { alpha: 0.18, speed: 24, decay: 0.66, curl: 0.14 })
  const group = new THREE.Group()
  group.add(net.object)

  let near = 0
  const els = named.map((s) => {
    const el = label(group, g.pos[s.id], s.name, `tag-skill g${s.gi}`, () => near, 'button')
    const ping = () => {
      net.fire(s.id, clock(), 1.2)
      pick(s.gi)
    }
    el.addEventListener('click', ping)
    el.addEventListener('pointerenter', (e) => {
      // Not while dragging, when names sweep under the pointer
      const p = e as PointerEvent
      if (p.pointerType === 'mouse' && p.buttons === 0) ping()
    })
    return { el, gi: s.gi }
  })

  return {
    group,
    net: () => net,
    box: () => [35, 35],
    update: (f) => {
      near = f.near
      group.rotation.y = f.t * 0.09 + f.spin
      group.rotation.x = Math.sin(f.t * 0.13) * 0.18
      net.update(f.t)
    },
    fade: (o) => {
      net.opacity = o
    },
    highlight: (gi) => {
      net.highlight = gi
      els.forEach((s) => s.el.classList.toggle('dim', gi >= 0 && s.gi !== gi))
      if (gi >= 0) named.filter((s) => s.gi === gi).forEach((s) => net.fire(s.id, clock(), 1))
    },
    heartbeat: (t) => {
      net.fire(named[Math.floor(Math.random() * named.length)].id, t, 1)
      return 1.1
    },
  }
}
