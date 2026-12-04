import * as THREE from 'three'
import { COLORS, Graph, NeuralLayer, rng } from '../core/layer'
import { isDay } from '../core/theme'
import { CENTERS, V } from './common'

/** Neurons per column of the big network, input to output. */
const ROWS = [7, 9, 11, 11, 11, 11, 9, 5]
const GAP = 46
const SHEETS = [-46, 0, 46]
const STEP = 0.42

/** The whole portfolio as one feed-forward network: each column is a scroll stop. */
export class Overview {
  readonly net: NeuralLayer
  private columns: number[][] = []
  private byColumn: { edge: number; a: number; b: number }[][] = []
  private rand = rng(404)

  constructor(shared: Record<string, THREE.IUniform>) {
    const g = new Graph()
    const r = rng(17)
    ROWS.forEach((rows, k) => {
      const ids: number[] = []
      const c = CENTERS[k]
      const inside = k > 0 && k < ROWS.length - 1
      for (let i = 0; i < rows; i++) {
        const y = (i - (rows - 1) / 2) * GAP
        for (const x of SHEETS) {
          // The centre of each hidden column is the doorway into that layer
          const hub = inside && x === 0 && y === 0
          const end = k === 0 || k === ROWS.length - 1
          ids.push(
            g.node(
              V(c.x + x, c.y + y, c.z),
              hub ? 34 : end ? 14 : 12.5,
              hub ? COLORS.signal : end ? COLORS.pale : COLORS.node,
              k,
            ),
          )
        }
      }
      this.columns.push(ids)
    })
    for (let k = 0; k < ROWS.length - 1; k++) {
      const from = this.columns[k]
      const to = this.columns[k + 1]
      for (const a of from) {
        const picks = new Set<number>()
        while (picks.size < 5) picks.add(to[Math.floor(r() * to.length)])
        picks.forEach((b) => g.link(a, b))
      }
    }
    this.net = new NeuralLayer(g, shared, {
      // Thin lines wash out on paper, so day draws them a little stronger
      alpha: isDay() ? 0.26 : 0.21,
      speed: 330,
      decay: 0.8,
      curl: 0,
      segments: 3,
      directed: true,
      fade: [20, 90, 2600, 4200],
    })
    g.edges.forEach(([a, b], edge) => {
      const k = g.group[a]
      ;(this.byColumn[k] ||= []).push({ edge, a, b })
    })
  }

  /** Where the name tag of column k sits: under the column, or over it. */
  tag(k: number, above: boolean) {
    const half = ((ROWS[k] - 1) / 2) * GAP + 50
    return V(CENTERS[k].x, CENTERS[k].y + (above ? half : -half), CENTERS[k].z)
  }

  /** The outermost points, used to fit the whole network on any screen. */
  hull() {
    return ROWS.flatMap((rows, k) => {
      const c = CENTERS[k]
      const half = ((rows - 1) / 2) * GAP + 70
      return [-1, 1].flatMap((sy) => [-46, 46].map((x) => V(c.x + x, c.y + sy * half, c.z)))
    })
  }

  /** A clean layer-by-layer pass. Backward passes run output to input in teal. */
  wave(t: number, backward = false) {
    const power = backward ? -1.1 : 1.1
    const active = this.columns.map((ids) => new Set(ids.filter(() => this.rand() < 0.42)))
    const last = ROWS.length - 1
    for (let k = 0; k <= last; k++) {
      const at = t + (backward ? last - k : k) * STEP
      active[k].forEach((n) => this.net.light(n, at, power))
    }
    for (let k = 0; k < last; k++) {
      const at = t + (backward ? last - 1 - k : k) * STEP
      for (const { edge, a, b } of this.byColumn[k]) {
        if (active[k].has(a) && active[k + 1].has(b)) {
          this.net.sendPulse(edge, at, STEP, power, backward ? -1 : 1)
        }
      }
    }
  }
}
