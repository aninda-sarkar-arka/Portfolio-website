import * as THREE from 'three'
import { COLORS, Graph, NeuralLayer } from '../core/layer'
import { V, type MakeLabel, type Stage } from './common'

/** One artificial neuron: weighted inputs, a sum, an activation, an output. */
export function originStage(shared: Record<string, THREE.IUniform>, label: MakeLabel): Stage {
  const g = new Graph()
  const group = new THREE.Group()

  const inputs = [
    { y: 10, name: 'Full-stack' },
    { y: 0, name: 'Applied ML' },
    { y: -10, name: 'Vision' },
  ]
  const sumAt = V(0, 0, 0)
  const actAt = V(11, 0, 0)
  const outAt = V(21, 0, 0)

  const sum = g.node(sumAt, 3.2, COLORS.pale)
  const act = g.node(actAt, 1.2, COLORS.synapse)
  const out = g.node(outAt, 4.2, COLORS.signal)
  const inputIds = inputs.map((inp) => {
    const id = g.node(V(-19, inp.y, 0), 2.8, COLORS.pale)
    g.link(id, sum)
    return id
  })
  g.link(sum, act)
  g.link(act, out)

  const net = new NeuralLayer(g, shared, {
    alpha: 0.55,
    speed: 15,
    decay: 0.985,
    curl: 0,
    segments: 28,
    refractory: 1.3,
    directed: true,
  })
  group.add(net.object)
  const wires = new THREE.LineBasicMaterial({ color: COLORS.node, transparent: true, depthTest: false })
  const segment = (a: THREE.Vector3, b: THREE.Vector3) =>
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), wires))
  inputs.forEach((inp) => {
    const from = V(-19, inp.y, 0)
    segment(
      from.clone().lerp(sumAt, 2.4 / from.distanceTo(sumAt)),
      sumAt.clone().lerp(from, 3.6 / from.distanceTo(sumAt)),
    )
  })
  segment(V(3.6, 0, 0), V(actAt.x - 3.4, 0, 0))
  segment(V(actAt.x + 3.4, 0, 0), V(outAt.x - 3, 0, 0))

  const lineMat = (color: THREE.Color) => new THREE.LineBasicMaterial({ color, transparent: true, depthTest: false })
  const rings = lineMat(COLORS.node)
  const sig = lineMat(COLORS.signal)

  // Units are drawn as circles, the way network diagrams draw them
  const ring = (at: THREE.Vector3, r: number, mat: THREE.LineBasicMaterial) => {
    const pts = Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2
      return V(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r, at.z)
    })
    group.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), mat))
  }
  inputs.forEach((inp) => ring(V(-19, inp.y, 0), 2.4, rings))
  ring(sumAt, 3.6, rings)
  ring(outAt, 3, sig)

  // The activation function, drawn as the S curve it is
  const curve = Array.from({ length: 41 }, (_, i) => {
    const x = (i / 40) * 2 - 1
    return V(actAt.x + x * 2.8, (1 / (1 + Math.exp(-x * 6)) - 0.5) * 4.6, 0)
  })
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve), sig))
  const frame = [V(-3.4, -3.2), V(3.4, -3.2), V(3.4, 3.2), V(-3.4, 3.2)].map((p) => p.add(actAt))
  group.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(frame), rings))

  let near = 0
  const a = () => near
  inputs.forEach((inp, i) => {
    label(group, V(-19, inp.y + 4.3, 0), `<i>x${i + 1}</i> ${inp.name}`, 'tag-node', a)
    label(group, V(-9.5, inp.y * 0.5 + (inp.y >= 0 ? 1.5 : -1.5), 0), `w${i + 1}`, 'tag-mono', a)
  })
  label(group, V(0, -6.4, 0), 'Σ sum', 'tag-mono tag-head', a)
  label(group, V(11, -6.4, 0), 'activation', 'tag-mono tag-head', a)
  label(group, V(21, -6.4, 0), 'output:<br>me, so far', 'tag-node tag-centre', a)

  return {
    group,
    net: () => net,
    box: () => [54, 32],
    aim: () => ({ target: V(0.5, 0, 0), dir: V(0, 0.04, 1) }),
    update: (f) => {
      near = f.near
      group.rotation.y = Math.sin(f.t * 0.3) * 0.08 + f.spin * 0.4
      net.update(f.t)
    },
    fade: (o) => {
      net.opacity = o
      sig.opacity = o
      rings.opacity = o * 0.85
      wires.opacity = o * 0.7
    },
    heartbeat: (t) => {
      inputIds.forEach((id) => net.fire(id, t, 1.2))
      return 2.4
    },
  }
}
