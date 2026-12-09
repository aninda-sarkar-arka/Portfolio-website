import * as THREE from 'three'
import { edgeFragment, edgeVertex, nodeFragment, nodeVertex } from './shaders'
import { COLORS, isDay, theme } from './theme'

export { COLORS }

export type Rand = () => number

/** Small seeded generator so the network looks the same on every visit. */
export function rng(seed: number): Rand {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A graph under construction. */
export class Graph {
  pos: THREE.Vector3[] = []
  size: number[] = []
  color: THREE.Color[] = []
  heat: number[] = []
  group: number[] = []
  edges: [number, number][] = []
  private seen = new Set<string>()

  node(p: THREE.Vector3, size = 0.55, color = COLORS.node, group = -1, heat = 0) {
    this.pos.push(p)
    this.size.push(size)
    this.color.push(color)
    this.group.push(group)
    this.heat.push(heat)
    return this.pos.length - 1
  }

  link(a: number, b: number) {
    if (a === b) return
    const key = a < b ? `${a}:${b}` : `${b}:${a}`
    if (this.seen.has(key)) return
    this.seen.add(key)
    this.edges.push([a, b])
  }

  /** Connect each node in `ids` to its k nearest neighbours within `ids`. */
  nearest(ids: number[], k: number, maxDist = Infinity) {
    for (const i of ids) {
      const best: { j: number; d: number }[] = []
      for (const j of ids) {
        if (i === j) continue
        const d = this.pos[i].distanceToSquared(this.pos[j])
        if (d > maxDist * maxDist) continue
        if (best.length < k) {
          best.push({ j, d })
          best.sort((x, y) => x.d - y.d)
        } else if (d < best[k - 1].d) {
          best[k - 1] = { j, d }
          best.sort((x, y) => x.d - y.d)
        }
      }
      for (const b of best) this.link(i, b.j)
    }
  }
}

export interface LayerOptions {
  curl?: number
  segments?: number
  alpha?: number
  speed?: number
  decay?: number
  refractory?: number
  directed?: boolean
  seed?: number
  backDim?: number
  fade?: [number, number, number, number]
}

interface Spike {
  t: number
  node: number
  power: number
  edge: number
}

/** A renderable neural graph that can carry action potentials. */
export class NeuralLayer {
  readonly object = new THREE.Group()
  readonly count: number
  readonly positions: THREE.Vector3[]
  private adj: { edge: number; other: number; dir: number }[][]
  private edgeLen: number[] = []
  readonly edges: [number, number][]
  private lastFire: Float32Array
  private queue: Spike[] = []
  private fireAttr: THREE.BufferAttribute
  private pulseAttr: THREE.BufferAttribute
  private nodeMat: THREE.ShaderMaterial
  private edgeMat: THREE.ShaderMaterial
  private segments: number
  private speed: number
  private decay: number
  private refractory: number
  private edgeIndex = new Map<string, number>()
  onSpike?: (power: number) => void

  constructor(graph: Graph, shared: Record<string, THREE.IUniform>, opts: LayerOptions = {}) {
    const {
      curl = 0.16,
      segments = 5,
      alpha = 0.16,
      speed = 26,
      decay = 0.82,
      refractory = 0.9,
      directed = false,
      seed = 11,
    } = opts
    const rand = rng(seed)
    this.segments = segments
    this.speed = speed
    this.decay = decay
    this.refractory = refractory
    this.count = graph.pos.length
    this.positions = graph.pos
    this.edges = graph.edges
    this.lastFire = new Float32Array(this.count).fill(-100)
    this.adj = graph.pos.map(() => [])

    // Nodes
    const n = this.count
    const p = new Float32Array(n * 3)
    const c = new Float32Array(n * 3)
    const seeds = new Float32Array(n)
    const fire = new Float32Array(n * 2)
    graph.pos.forEach((v, i) => {
      v.toArray(p, i * 3)
      graph.color[i].toArray(c, i * 3)
      seeds[i] = rand()
      fire[i * 2] = -100
    })
    const ng = new THREE.BufferGeometry()
    ng.setAttribute('position', new THREE.BufferAttribute(p, 3))
    ng.setAttribute('aColor', new THREE.BufferAttribute(c, 3))
    ng.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(graph.size), 1))
    ng.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
    ng.setAttribute('aHeat', new THREE.BufferAttribute(new Float32Array(graph.heat), 1))
    ng.setAttribute('aGroup', new THREE.BufferAttribute(new Float32Array(graph.group), 1))
    this.fireAttr = new THREE.BufferAttribute(fire, 2).setUsage(THREE.DynamicDrawUsage)
    ng.setAttribute('aFire', this.fireAttr)

    // Edges, each bent into a soft curve like a dendrite
    const m = graph.edges.length
    const vertsPerEdge = segments * 2
    const ep = new Float32Array(m * vertsPerEdge * 3)
    const et = new Float32Array(m * vertsPerEdge)
    const pulse = new Float32Array(m * vertsPerEdge * 4)
    const mid = new THREE.Vector3()
    const off = new THREE.Vector3()
    const a1 = new THREE.Vector3()
    graph.edges.forEach(([a, b], e) => {
      const A = graph.pos[a]
      const B = graph.pos[b]
      const len = A.distanceTo(B)
      this.edgeLen.push(len)
      this.adj[a].push({ edge: e, other: b, dir: 1 })
      if (!directed) this.adj[b].push({ edge: e, other: a, dir: -1 })
      this.edgeIndex.set(`${a}:${b}`, e)
      off.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(len * curl * 2)
      mid.addVectors(A, B).multiplyScalar(0.5).add(off)
      const curve = new THREE.QuadraticBezierCurve3(A, mid.clone(), B)
      for (let s = 0; s < segments; s++) {
        for (let k = 0; k < 2; k++) {
          const t = (s + k) / segments
          const v = e * vertsPerEdge + s * 2 + k
          curve.getPoint(t, a1).toArray(ep, v * 3)
          et[v] = t
          pulse[v * 4] = -100
          pulse[v * 4 + 1] = 1
        }
      }
    })
    const eg = new THREE.BufferGeometry()
    eg.setAttribute('position', new THREE.BufferAttribute(ep, 3))
    eg.setAttribute('aT', new THREE.BufferAttribute(et, 1))
    this.pulseAttr = new THREE.BufferAttribute(pulse, 4).setUsage(THREE.DynamicDrawUsage)
    eg.setAttribute('aPulse', this.pulseAttr)

    const common = {
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: theme.blending,
    }
    this.nodeMat = new THREE.ShaderMaterial({
      ...common,
      vertexShader: nodeVertex,
      fragmentShader: nodeFragment,
      uniforms: {
        ...shared,
        uOpacity: { value: 1 },
        uHighlight: { value: -1 },
        uHot: { value: COLORS.hot },
        uGain: { value: isDay() ? 1.35 : 1 },
        uBackDim: { value: opts.backDim ?? 0 },
        uFade: { value: new THREE.Vector4(...(opts.fade ?? [3, 16, 110, 230])) },
      },
    })
    this.edgeMat = new THREE.ShaderMaterial({
      ...common,
      vertexShader: edgeVertex,
      fragmentShader: edgeFragment,
      uniforms: {
        ...shared,
        uBase: { value: COLORS.fiber },
        // Thin lines need more weight on a light ground
        uBaseAlpha: { value: isDay() ? Math.min(1, alpha * 1.7) : alpha * 2.0 },
        uBackDim: { value: opts.backDim ?? 0 },
        uFade: { value: new THREE.Vector4(...(opts.fade ?? [3, 16, 110, 230])) },
        uOpacity: { value: 1 },
      },
    })
    const lines = new THREE.LineSegments(eg, this.edgeMat)
    const points = new THREE.Points(ng, this.nodeMat)
    lines.frustumCulled = false
    points.frustumCulled = false
    this.object.add(lines, points)
  }

  set opacity(v: number) {
    this.nodeMat.uniforms.uOpacity.value = v
    this.edgeMat.uniforms.uOpacity.value = v
  }

  set highlight(group: number) {
    this.nodeMat.uniforms.uHighlight.value = group
  }

  private mark(attr: THREE.BufferAttribute, start: number, count: number) {
    // Past a few hundred ranges a full upload is cheaper.
    if (attr.updateRanges.length < 300) attr.addUpdateRange(start, count)
    else attr.clearUpdateRanges()
    attr.needsUpdate = true
  }

  /** Light one neuron. A time in the future schedules it. Negative power is a backward pass. */
  light(node: number, time: number, power: number) {
    this.lastFire[node] = time
    const arr = this.fireAttr.array as Float32Array
    arr[node * 2] = time
    arr[node * 2 + 1] = power
    this.mark(this.fireAttr, node * 2, 2)
    this.onSpike?.(Math.abs(power))
  }

  sendPulse(edge: number, time: number, dur: number, power: number, dir: number) {
    const verts = this.segments * 2
    const arr = this.pulseAttr.array as Float32Array
    const start = edge * verts * 4
    for (let v = 0; v < verts; v++) {
      const o = start + v * 4
      arr[o] = time
      arr[o + 1] = dur
      arr[o + 2] = power
      arr[o + 3] = dir
    }
    this.mark(this.pulseAttr, start, verts * 4)
  }

  /** Fire one neuron. The signal spreads to its neighbours and fades. */
  fire(node: number, time: number, power = 1, fromEdge = -1) {
    if (node < 0 || node >= this.count) return
    if (time - this.lastFire[node] < this.refractory) return
    this.light(node, time, Math.min(power, 1.4))
    const next = power * this.decay
    if (next < 0.14) return
    for (const { edge, other, dir } of this.adj[node]) {
      if (edge === fromEdge || this.queue.length > 1400) continue
      if (time - this.lastFire[other] < this.refractory) continue
      const dur = Math.max(0.08, this.edgeLen[edge] / this.speed)
      this.sendPulse(edge, time, dur, Math.min(power, 1.1), dir)
      this.queue.push({ t: time + dur, node: other, power: next, edge })
    }
  }

  /** Run a signal along a fixed chain of neurons without branching. */
  firePath(chain: number[], time: number, speed: number, power = 1) {
    let t = time
    for (let i = 0; i < chain.length - 1; i++) {
      const a = chain[i]
      const b = chain[i + 1]
      let e = this.edgeIndex.get(`${a}:${b}`)
      let dir = 1
      if (e === undefined) {
        e = this.edgeIndex.get(`${b}:${a}`)
        dir = -1
      }
      if (e === undefined) continue
      const dur = Math.max(0.02, this.edgeLen[e] / speed)
      this.sendPulse(e, t, dur, power, dir)
      t += dur
      this.queue.push({ t, node: -(b + 1), power, edge: e })
    }
  }

  update(time: number) {
    if (!this.queue.length) return
    const due: Spike[] = []
    const later: Spike[] = []
    for (const s of this.queue) (s.t <= time ? due : later).push(s)
    this.queue = later
    for (const s of due) {
      // Negative ids mark path spikes, which light a neuron without spreading.
      if (s.node < 0) this.light(-s.node - 1, time, s.power)
      else this.fire(s.node, time, s.power, s.edge)
    }
  }

  clear() {
    this.queue.length = 0
  }
}
