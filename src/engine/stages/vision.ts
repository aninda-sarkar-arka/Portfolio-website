import * as THREE from 'three'
import { COLORS, Graph, NeuralLayer, rng, type LayerOptions } from '../core/layer'
import { isDay } from '../core/theme'
import { V, canvasTexture, crisp, damp, smooth, type MakeLabel, type Stage } from './common'

/*
 * EdgeNetV4, explained without a photo: first three separate networks, one per
 * question, then they fold into one shared backbone with three heads. Scrolling
 * drives it left to right, and the last step runs backwards to show where the
 * network looked.
 */

/** The region of the input the answer depends on, in layer coordinates (0 to 1). */
const SPOT = { u: 0.66, v: 0.64 }

/** Neurons along one side of each backbone layer, widest first. */
const GRIDS = [13, 11, 9, 7, 5, 4]
interface Head {
  q: string
  /** shorter wording for narrow screens */
  brief: string
  a: string
  n: number
  /** index of the winning output, counted from the top */
  win: number
}

const HEADS: Head[] = [
  { q: 'Defective?', brief: 'Defective?', a: 'yes or no', n: 2, win: 0 },
  { q: 'Which defect?', brief: 'Defect type?', a: '1 of 8', n: 8, win: 2 },
  { q: 'Which product?', brief: 'Product?', a: '1 of 17', n: 17, win: 11 },
]

interface Layout {
  planes: { p: THREE.Vector3; s: number }[]
  neck: THREE.Vector3
  heads: { stalk: THREE.Vector3; centre: THREE.Vector3; gap: number; label: THREE.Vector3 }[]
  title: THREE.Vector3
  /** the three separate models shown first: layer positions, their output and where each row sits */
  mini: { xs: number[]; sizes: number[]; out: number; label: number; rows: number[] }
  tall: boolean
}

const planes = (xs: number[], sizes: number[], y: number) => xs.map((x, i) => ({ p: V(x, y, 0), s: sizes[i] }))

const WIDE: Layout = {
  planes: planes([-21, -13, -5.8, 0.4, 5.6, 10], [17, 14.5, 12, 9.6, 7.4, 5.6], 0),
  neck: V(14.8, 0, 0),
  heads: [
    { stalk: V(17.6, 7, 0), centre: V(21, 9, 0), gap: 2.4, label: V(22.8, 9, 0) },
    { stalk: V(17.6, 1, 0), centre: V(21, 1, 0), gap: 0.95, label: V(22.8, 1, 0) },
    { stalk: V(17.6, -6, 0), centre: V(21, -8, 0), gap: 0.52, label: V(22.8, -8, 0) },
  ],
  title: V(-4, 12.6, 0),
  mini: { xs: [-17.5, -9.5, -2.5, 3.5], sizes: [8.4, 7, 5.6, 4.2], out: 10.5, label: 12.5, rows: [9, -0.8, -10.6] },
  tall: false,
}

const column = (x: number, gap: number) => ({
  stalk: V(x, -0.6, 0),
  centre: V(x, -6.6, 0),
  gap,
  label: V(x, -13.4, 0),
})

const TALL: Layout = {
  planes: planes([-13.4, -7.6, -2.4, 2.4, 6.8, 10.8], [11.4, 9.8, 8.2, 6.8, 5.6, 4.4], 7.4),
  neck: V(15.4, 7.4, 0),
  heads: [column(-15, 2.6), column(0, 0.95), column(15, 0.48)],
  title: V(0, 15.6, 0),
  mini: { xs: [-14.5, -9, -4, 0.6], sizes: [6.2, 5.2, 4.2, 3.2], out: 5.4, label: 7.2, rows: [10, 1, -8] },
  tall: true,
}

/** How far the backbone layers are turned away from the viewer. */
const YAW = 0.92

/** A point on a layer turned about its upright axis; u and v run 0 to 1. */
const onPlane = (c: THREE.Vector3, size: number, yaw: number, u: number, v: number) =>
  V(c.x + Math.cos(yaw) * (u - 0.5) * size, c.y + (v - 0.5) * size, c.z - Math.sin(yaw) * (u - 0.5) * size)

/** How strongly a point of a layer belongs to the region of interest. */
const focus = (u: number, v: number) => Math.exp(-((u - SPOT.u) ** 2 + (v - SPOT.v) ** 2) / 0.022)

const quad = new THREE.PlaneGeometry(1, 1)
const square = new THREE.BufferGeometry().setFromPoints([V(-0.5, -0.5), V(0.5, -0.5), V(0.5, 0.5), V(-0.5, 0.5)])
const flat = (opts: THREE.MeshBasicMaterialParameters) =>
  new THREE.MeshBasicMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    ...opts,
  })

/** One layer drawn as a faint tinted pane with an outline. */
function pane(p: THREE.Vector3, size: number, order: number) {
  const mesh = new THREE.Mesh(quad, flat({ color: COLORS.node }))
  const rim = new THREE.LineLoop(
    square,
    new THREE.LineBasicMaterial({ color: COLORS.node, transparent: true, depthTest: false }),
  )
  for (const o of [mesh, rim]) {
    o.position.copy(p)
    o.scale.setScalar(size * 1.04)
    o.rotation.y = YAW
    o.renderOrder = order
  }
  return { mesh, rim }
}

/** One small network that answers one question on its own. */
function miniModel(shared: Record<string, THREE.IUniform>, L: Layout, h: number) {
  const group = new THREE.Group()
  const g = new Graph()
  const grids = [6, 5, 4, 3]
  const cells: number[][] = []
  const gaps: Wire[][] = grids.map(() => [])
  const wire = (gap: number, a: number, b: number) => {
    const edge = g.edges.length
    g.link(a, b)
    if (g.edges.length > edge) gaps[gap].push({ edge, a, b })
  }
  grids.forEach((n, k) => {
    const p = V(L.mini.xs[k], 0, 0)
    const ids: number[] = []
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        ids.push(
          g.node(onPlane(p, L.mini.sizes[k], YAW, (i + 0.5) / n, (j + 0.5) / n), L.tall ? 0.4 : 0.62, COLORS.node),
        )
      }
    }
    if (k) {
      for (const b of ids) {
        cells[k - 1]
          .slice()
          .sort((x, y) => g.pos[x].distanceToSquared(g.pos[b]) - g.pos[y].distanceToSquared(g.pos[b]))
          .slice(0, 2)
          .forEach((a) => wire(k - 1, a, b))
      }
    }
    cells.push(ids)
  })
  const tint = [COLORS.signal, COLORS.synapse, COLORS.pale][h]
  const out = g.node(V(L.mini.out, 0, 0), L.tall ? 1.3 : 1.8, tint)
  cells[3].forEach((c) => wire(3, c, out))
  const net = new NeuralLayer(g, shared, {
    curl: 0.04,
    directed: true,
    alpha: 0.16,
    segments: 3,
    speed: 24,
    refractory: 0.2,
    fade: [3, 16, 300, 480],
  })
  const sheets = L.mini.sizes.map((s, k) => pane(V(L.mini.xs[k], 0, 0), s, -10 + k))
  sheets.forEach(({ mesh, rim }) => group.add(mesh, rim))
  group.add(net.object)

  const rand = rng(7 + h)
  const forward = (t: number) => {
    const live = cells.map((layer) => layer.filter(() => rand() < 0.22))
    live.forEach((layer, k) => layer.forEach((c) => net.light(c, t + k * 0.2, 0.7)))
    const on = new Set(live.flat())
    on.add(out)
    gaps.forEach((list, k) => {
      for (const { edge, a, b } of list) if (on.has(a) && on.has(b)) net.sendPulse(edge, t + k * 0.2, 0.2, 0.85, 1)
    })
    net.light(out, t + 0.8, 1.2)
  }

  const show = (alpha: number) => {
    group.visible = alpha > 0.01
    net.opacity = alpha
    sheets.forEach(({ mesh, rim }) => {
      ;(mesh.material as THREE.MeshBasicMaterial).opacity = alpha * (isDay() ? 0.07 : 0.045)
      ;(rim.material as THREE.LineBasicMaterial).opacity = alpha * 0.5
    })
  }

  return { group, net, forward, show }
}

type Wire = { edge: number; a: number; b: number }

/** One complete diagram: wiring, outlines and the two directions of travel. */
function diagram(shared: Record<string, THREE.IUniform>, L: Layout) {
  const group = new THREE.Group()
  const rand = rng(31)
  const base = new Graph()
  const out = new Graph()
  const hotspot = new Graph()
  const wire = (g: Graph, list: Wire[], a: number, b: number) => {
    const edge = g.edges.length
    g.link(a, b)
    if (g.edges.length > edge) list.push({ edge, a, b })
  }

  const cells: { id: number; u: number; v: number; heat: number }[][] = []
  const gaps: Wire[][] = GRIDS.map(() => [])
  L.planes.forEach(({ p, s }, k) => {
    const n = GRIDS[k]
    const layer: (typeof cells)[number] = []
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const u = (i + 0.5) / n
        const v = (j + 0.5) / n
        const heat = focus(u, v)
        const at = onPlane(p, s, YAW, u, v)
        const size = (L.tall ? 0.42 : 0.66) + k * 0.05
        const id = base.node(at, size, COLORS.node)
        layer.push({ id, u, v, heat })
        if (heat > 0.3) hotspot.node(at.clone(), size * 1.15, COLORS.signal, -1, heat * (0.7 + k * 0.08))
      }
    }
    if (k) {
      for (const b of layer) {
        cells[k - 1]
          .slice()
          .sort((x, y) => (x.u - b.u) ** 2 + (x.v - b.v) ** 2 - ((y.u - b.u) ** 2 + (y.v - b.v) ** 2))
          .slice(0, 3)
          .forEach((a) => wire(base, gaps[k - 1], a.id, b.id))
      }
    }
    cells.push(layer)
  })
  const neck = base.node(L.neck.clone(), 1.6, COLORS.pale)
  cells[5].forEach((c) => wire(base, gaps[5], c.id, neck))

  // The three heads, in their own graph so they can wait their turn
  const root = out.node(L.neck.clone(), 0.01, COLORS.pale)
  const tints = [COLORS.signal, COLORS.synapse, COLORS.pale]
  const toStalk: Wire[] = []
  const toOutput: Wire[][] = [[], [], []]
  const stalks: number[] = []
  const outputs: number[][] = []
  HEADS.forEach((head, h) => {
    const spot = L.heads[h]
    const stalk = out.node(spot.stalk.clone(), 0.9, tints[h])
    stalks.push(stalk)
    wire(out, toStalk, root, stalk)
    const ids = Array.from({ length: head.n }, (_, i) => {
      const y = spot.centre.y + ((head.n - 1) / 2 - i) * spot.gap
      const size = Math.min(1.25, spot.gap * (head.n > 10 ? 1.45 : 1.1))
      const id = out.node(V(spot.centre.x, y, 0), size, tints[h])
      wire(out, toOutput[h], stalk, id)
      return id
    })
    outputs.push(ids)
  })
  // The defect-type head also reads three backbone depths
  const skips: Wire[] = []
  ;[1, 3, 5].forEach((k) => {
    const { p, s } = L.planes[k]
    const from = out.node(onPlane(p, s, YAW, 0.5, L.tall ? 0.06 : 0.94), 0.5, COLORS.synapse)
    wire(out, skips, from, stalks[1])
  })

  const options: LayerOptions = { curl: 0.04, directed: true, refractory: 0.2, fade: [3, 16, 300, 480] }
  const backbone = new NeuralLayer(base, shared, { ...options, alpha: 0.11, segments: 3, speed: 30 })
  const heads = new NeuralLayer(out, shared, { ...options, alpha: 0.34, segments: 14, speed: 20 })
  const hot = new NeuralLayer(hotspot, shared, options)
  group.add(backbone.object, heads.object, hot.object)

  // Each layer is a faint pane with an outline
  const sheets = L.planes.map(({ p, s }, k) => pane(p, s, -10 + k))
  sheets.forEach(({ mesh, rim }) => group.add(mesh, rim))

  // The warm patch on the first layer: where the answer came from
  const first = L.planes[0]
  const patch = new THREE.Mesh(
    quad,
    flat({
      map: canvasTexture(256, 256, (g) => {
        const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128)
        grad.addColorStop(0, 'rgba(255,66,30,0.95)')
        grad.addColorStop(0.35, 'rgba(255,150,40,0.7)')
        grad.addColorStop(1, 'rgba(255,170,40,0)')
        g.fillStyle = grad
        g.fillRect(0, 0, 256, 256)
      }),
    }),
  )
  patch.position.copy(onPlane(first.p, first.s, YAW, SPOT.u, SPOT.v))
  patch.scale.setScalar(first.s * 0.62)
  patch.rotation.y = YAW
  patch.renderOrder = 11
  crisp(patch)
  group.add(patch)

  // A ring marks the winning output of each head
  const circle = new THREE.BufferGeometry().setFromPoints(
    Array.from({ length: 28 }, (_, i) => V(Math.cos((i / 28) * Math.PI * 2), Math.sin((i / 28) * Math.PI * 2))),
  )
  const rings = HEADS.map((head, h) => {
    const ring = new THREE.LineLoop(
      circle,
      new THREE.LineBasicMaterial({ color: COLORS.signal, transparent: true, depthTest: false }),
    )
    ring.position.copy(out.pos[outputs[h][head.win]])
    ring.scale.setScalar(Math.max(0.55, out.size[outputs[h][head.win]] * 0.8))
    group.add(ring)
    return ring
  })

  const STEP = 0.17
  const pulses = (layer: NeuralLayer, list: Wire[], on: Set<number>, at: number, dur: number, power: number) => {
    for (const { edge, a, b } of list) {
      if (on.has(a) && on.has(b)) layer.sendPulse(edge, at, dur, power, power < 0 ? -1 : 1)
    }
  }

  /** One forward pass. `answers` also carries it on into the three heads. */
  const forward = (t: number, answers: boolean) => {
    const live = cells.map((layer) => layer.filter((c) => c.heat > 0.45 || rand() < 0.14))
    live.forEach((layer, k) => layer.forEach((c) => backbone.light(c.id, t + k * STEP, c.heat > 0.45 ? 0.82 : 0.62)))
    const on = new Set(live.flatMap((layer) => layer.map((c) => c.id)))
    on.add(neck)
    gaps.forEach((list, k) => pulses(backbone, list, on, t + k * STEP, STEP, 0.85))
    backbone.light(neck, t + 6 * STEP, 1.2)
    if (!answers) return
    const at = t + 6 * STEP
    const lit = new Set([root, ...stalks])
    pulses(heads, toStalk, lit, at, 0.3, 1)
    stalks.forEach((id) => heads.light(id, at + 0.3, 1))
    HEADS.forEach((head, h) => {
      const winner = outputs[h][head.win]
      pulses(heads, toOutput[h], new Set([stalks[h], winner]), at + 0.3, 0.25, 1.1)
      heads.light(winner, at + 0.55, 1.3)
    })
    skips.forEach(({ edge }) => heads.sendPulse(edge, at - 0.5, 0.8, 0.8, 1))
  }

  /** The reverse trip: from the defect head back to the layers that mattered. */
  const backward = (t: number) => {
    const winner = outputs[1][HEADS[1].win]
    heads.light(winner, t, -1.2)
    pulses(heads, toOutput[1], new Set([stalks[1], winner]), t, 0.25, -1.1)
    heads.light(stalks[1], t + 0.25, -1)
    pulses(heads, toStalk, new Set([root, stalks[1]]), t + 0.25, 0.3, -1.1)
    backbone.light(neck, t + 0.55, -1.2)
    for (let k = 5; k >= 2; k--) {
      const at = t + 0.55 + (5 - k) * STEP * 1.4
      const next = k === 5 ? new Set([neck]) : new Set(cells[k + 1].filter((c) => c.heat > 0.35).map((c) => c.id))
      const mine = cells[k].filter((c) => c.heat > 0.35)
      mine.forEach((c) => next.add(c.id))
      pulses(backbone, gaps[k], next, at, STEP * 1.4, -1.1)
      mine.forEach((c) => backbone.light(c.id, at + STEP * 1.4, -1.1))
    }
  }

  /** `k` holds how far each part of the story has come, all driven by scroll. */
  const show = (alpha: number, k: { layer: number[]; heads: number; looked: number }) => {
    const read = k.layer[5]
    backbone.opacity = alpha * (0.34 + 0.66 * k.layer[2])
    heads.opacity = alpha * (0.14 + 0.86 * k.heads)
    hot.opacity = alpha * read * 0.9
    ;(patch.material as THREE.MeshBasicMaterial).opacity = alpha * k.looked * (isDay() ? 0.8 : 0.7)
    sheets.forEach(({ mesh, rim }, i) => {
      ;(mesh.material as THREE.MeshBasicMaterial).opacity = alpha * k.layer[i] * (isDay() ? 0.08 : 0.055)
      ;(rim.material as THREE.LineBasicMaterial).opacity = alpha * (0.2 + k.layer[i] * 0.42)
    })
    rings.forEach((r) => ((r.material as THREE.LineBasicMaterial).opacity = alpha * k.heads))
  }

  const update = (t: number) => {
    backbone.update(t)
    heads.update(t)
  }

  return { group, backbone, forward, backward, show, update }
}

export function visionStage(shared: Record<string, THREE.IUniform>, label: MakeLabel): Stage {
  const group = new THREE.Group()
  const build = (L: Layout) => {
    const main = diagram(shared, L)
    const minis = [0, 1, 2].map((h) => miniModel(shared, L, h))
    main.group.add(...minis.map((m) => m.group))
    return { ...main, minis }
  }
  const wide = build(WIDE)
  const tall = build(TALL)
  group.add(wide.group, tall.group)

  let near = 0
  let p = 0
  let phase = 0
  let alpha = 1
  let L = WIDE
  let live = wide
  /** how far the three separate models have folded into one */
  let merged = 0
  const k = { layer: [0, 0, 0, 0, 0, 0], heads: 0, looked: 0 }

  const under = (i: number) => {
    const { p: at } = L.planes[i]
    return V(at.x, at.y - L.planes[0].s / 2 - (L.tall ? 1.1 : 1.6), 0)
  }
  // Sits a little higher while the three models are still stacked
  const titleAt = V()
  const title = label(
    group,
    () => titleAt.copy(L.title).setY(L.title.y + (L.tall ? 0 : 2.6 * (1 - merged))),
    'three separate models',
    'tag-note tag-strong',
    () => near,
  )
  const entry = label(
    group,
    () => under(0),
    'image in',
    'tag-note tag-strong',
    () => near * smooth(0.5, 1, merged),
  )
  label(
    group,
    () => under(2),
    'edges',
    'tag-note',
    () => near * k.layer[2] * smooth(0.5, 1, merged),
  )
  label(
    group,
    () => under(5),
    'patterns',
    'tag-note',
    () => near * k.layer[5],
  )

  // Each question starts beside its own model and travels to its head
  const questionAt = HEADS.map(() => V())
  const answers = HEADS.map((head, h) =>
    label(
      group,
      () => questionAt[h].set(L.mini.label, L.mini.rows[h], 0).lerp(L.heads[h].label, merged),
      `<span>${head.q}</span><strong>${head.a}</strong>`,
      'tag-answer',
      // They step back while the models fold together, then return with the answers
      () => near * Math.max(1 - smooth(0.05, 0.6, merged), 0.4 * smooth(0.6, 1, merged) + 0.6 * k.heads),
      'div',
    ),
  )

  return {
    group,
    net: () => (merged < 0.5 ? live.minis[1].net : live.backbone),
    nets: [wide, tall].flatMap((d) => [d.backbone, ...d.minis.map((m) => m.net)]),
    box: (portrait) => (portrait ? [40, 34] : [65, 31]),
    aim: (portrait) => ({ target: V(portrait ? 0 : 3, portrait ? 0.4 : 0, 0), dir: V(0, 0.05, 1) }),
    update: (f) => {
      near = f.near
      L = f.portrait ? TALL : WIDE
      live = f.portrait ? tall : wide
      wide.group.visible = !f.portrait
      tall.group.visible = f.portrait

      // Everything below follows the scroll, so it plays backwards as well as forwards
      p = damp(p, f.sub * 4, 9, f.dt)
      merged = smooth(0.72, 1.18, p)
      for (let i = 0; i < 6; i++) k.layer[i] = smooth(0.88 + i * 0.07, 1.16 + i * 0.07, p)
      k.heads = smooth(1.85, 2.2, p)
      k.looked = smooth(2.85, 3.3, p)
      const next = Math.min(3, Math.floor(f.sub * 4))
      phase = next

      const heading = merged < 0.5 ? 'three separate models' : 'one shared backbone'
      if (title.textContent !== heading) title.textContent = heading
      const caption = phase === 3 ? 'where it looked' : 'image in'
      if (entry.textContent !== caption) entry.textContent = caption
      answers.forEach((el, h) => {
        el.classList.toggle('on', phase >= 2)
        el.classList.toggle('solo', merged < 0.5)
        el.classList.toggle('tag-left', !f.portrait || merged < 0.5)
        // Short wording wherever room is tight: upright phones and phones turned sideways
        const question = f.portrait || window.innerHeight < 500 ? HEADS[h].brief : HEADS[h].q
        const span = el.firstElementChild!
        if (span.textContent !== question) span.textContent = question
      })

      // The three small models slide together and give way to the shared one
      const centreY = L.planes[0].p.y
      live.minis.forEach((m, h) => {
        m.group.position.y = L.mini.rows[h] * (1 - merged) + centreY * merged
        m.group.scale.setScalar(1 + merged * 0.35)
        m.show(alpha * (1 - smooth(0.35, 0.95, merged)))
        m.net.update(f.t)
      })

      group.rotation.y = Math.sin(f.t * 0.25) * 0.04 + f.spin * 0.25
      live.show(alpha * smooth(0.3, 1, merged), k)
      live.update(f.t)
    },
    fade: (o) => {
      alpha = o
    },
    heartbeat: (t) => {
      if (phase === 0) {
        live.minis.forEach((m, h) => m.forward(t + h * 0.25))
        return 2.6
      }
      if (phase === 3) {
        live.backward(t)
        return 2.4
      }
      live.forward(t, phase === 2)
      return 2.3
    },
  }
}
