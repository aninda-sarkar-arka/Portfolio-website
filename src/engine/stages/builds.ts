import * as THREE from 'three'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { COLORS, rng } from '../core/layer'
import { isDay, theme } from '../core/theme'
import { V, canvasTexture, clamp, damp, smooth, type MakeLabel, type Stage } from './common'

/*
 * One set of line pieces that rebuilds itself into a new object for each project.
 * Scrolling takes the old object apart and puts the next one together.
 * These are illustrations of what each project does, not screenshots.
 */

type P = [number, number, number]
/** f frame, m main, a accent, s second, q quiet */
type Tint = 'f' | 'm' | 'a' | 's' | 'q'
interface Piece {
  a: P
  b: P
  c: Tint
}

class Drawing {
  pieces: Piece[] = []

  line(a: P, b: P, c: Tint) {
    this.pieces.push({ a, b, c })
  }
  path(points: P[], c: Tint, closed = false) {
    for (let i = 0; i + 1 < points.length; i++) this.line(points[i], points[i + 1], c)
    if (closed) this.line(points[points.length - 1], points[0], c)
  }
  rect(x: number, y: number, z: number, w: number, h: number, c: Tint) {
    this.path(
      [
        [x - w / 2, y - h / 2, z],
        [x + w / 2, y - h / 2, z],
        [x + w / 2, y + h / 2, z],
        [x - w / 2, y + h / 2, z],
      ],
      c,
      true,
    )
  }
  arc(x: number, y: number, z: number, r: number, c: Tint, from = 0, to = Math.PI * 2, n = 20) {
    this.path(
      Array.from({ length: n + 1 }, (_, i): P => {
        const a = from + ((to - from) * i) / n
        return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]
      }),
      c,
    )
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: Tint) {
    this.rect(x, y, z - d / 2, w, h, c)
    this.rect(x, y, z + d / 2, w, h, c)
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        this.line([x + (sx * w) / 2, y + (sy * h) / 2, z - d / 2], [x + (sx * w) / 2, y + (sy * h) / 2, z + d / 2], c)
      }
    }
  }
  curve(a: P, b: P, c: P, d: P, tint: Tint, n = 22) {
    const bez = new THREE.CubicBezierCurve3(V(...a), V(...b), V(...c), V(...d))
    this.path(
      bez.getPoints(n).map((p): P => [p.x, p.y, p.z]),
      tint,
    )
  }
  ground(y: number) {
    for (let x = -16; x <= 16; x += 8) this.line([x, y, -8], [x, y, 8], 'q')
    for (let z = -8; z <= 8; z += 8) this.line([-16, y, z], [16, y, z], 'q')
  }
}

interface Project {
  draw(d: Drawing): void
  notes: [P, string][]
}

/** In the same order as `projects` in content/projects.ts. */
const PROJECTS: Project[] = [
  // EasyApply: a job post, the save prompt in front of it, the tracker below
  {
    draw: (d) => {
      d.rect(-3, 3, -3, 24, 16.5, 'f')
      d.line([-15, 8.4, -3], [9, 8.4, -3], 'f')
      for (const x of [-13.4, -11.9, -10.4]) d.arc(x, 9.8, -3, 0.45, 'f', 0, Math.PI * 2, 8)
      d.line([-13, 5.9, -3], [-3, 5.9, -3], 'm')
      d.line([-13, 5.3, -3], [-5.5, 5.3, -3], 'm')
      d.line([-13, 3.2, -3], [-2, 3.2, -3], 'f')
      d.line([-13, 1.4, -3], [-3.5, 1.4, -3], 'f')
      d.line([-13, -0.4, -3], [-2.5, -0.4, -3], 'f')
      d.rect(-10.2, -3, -3, 5.6, 2.4, 's')
      d.rect(7, 2.8, 4, 11.6, 9.6, 'a')
      d.path(
        [
          [3.2, 5.9, 4],
          [3.2, 1.3, 4],
          [4.9, 2.9, 4],
          [6.6, 1.3, 4],
          [6.6, 5.9, 4],
        ],
        'a',
        true,
      )
      d.line([8.2, 5, 4], [11.4, 5, 4], 'm')
      d.line([8.2, 3.2, 4], [10.6, 3.2, 4], 'm')
      d.rect(7, -0.5, 4, 8.4, 1.8, 'a')
      ;[-9.6, 0, 9.6].forEach((x, i) => {
        d.line([x - 3.6, -7.4, 1], [x + 3.6, -7.4, 1], 'm')
        for (let j = 0; j < 3 - i; j++) d.rect(x, -9.1 - j * 2, 1, 7.2, 1.4, i === 2 ? 'a' : 's')
      })
    },
    notes: [
      [[-9, 12.6, -3], 'job post'],
      [[7, 9.4, 4], 'save it'],
      [[0, -15.6, 1], 'your tracker'],
    ],
  },
  // LinkedIn Lead Automation: profile → 7 agents write and check → note sent
  {
    draw: (d) => {
      // LinkedIn profile page (behind)
      d.rect(-5, 2, -3, 20, 17, 'f')
      for (const x of [-13.4, -11.9, -10.4]) d.arc(x, 10.1, -3, 0.4, 'f', 0, Math.PI * 2, 8)
      d.line([-8.4, 10.1, -3], [4.4, 10.1, -3], 'f')
      d.line([-15, 8.0, -3], [5, 8.0, -3], 'f')
      // LinkedIn 'in' logo in page header
      d.rect(-14, 7.5, -3, 1.6, 1.6, 's')
      d.arc(-14.55, 7.95, -3, 0.1, 'm', 0, Math.PI * 2, 6)
      d.line([-14.55, 6.95, -3], [-14.55, 7.8, -3], 'm')
      d.line([-14.25, 6.95, -3], [-14.25, 7.6, -3], 'm')
      d.arc(-14.0, 7.6, -3, 0.25, 'm', Math.PI, 0, 8)
      d.line([-13.75, 6.95, -3], [-13.75, 7.6, -3], 'm')
      // Person photo
      d.arc(-10.2, 5.4, -3, 2.4, 'm', 0, Math.PI * 2, 14)
      d.arc(-10.2, 1.8, -3, 4.0, 'm', 0, Math.PI, 10)
      // Name in teal — genuine connection point the AI found
      d.line([-5.5, 7.0, -3], [4.0, 7.0, -3], 's')
      d.line([-5.5, 5.6, -3], [2.5, 5.6, -3], 'f')
      d.line([-5.5, 4.2, -3], [1.0, 4.2, -3], 'f')
      d.line([-14.5, 1.6, -3], [4.4, 1.6, -3], 'f')
      // Second teal highlight — another insight pulled from the profile
      d.line([-14.5, 0.2, -3], [4.4, 0.2, -3], 's')
      d.line([-14.5, -1.2, -3], [2.8, -1.2, -3], 'f')
      d.line([-14.5, -2.6, -3], [4.4, -2.6, -3], 'f')
      d.line([-14.5, -4.0, -3], [1.4, -4.0, -3], 'f')
      // "Add a note" connection request dialog (front)
      d.rect(8, 1.5, 3, 11, 9, 'a')
      d.line([2.5, 5.0, 3], [13.5, 5.0, 3], 'a')
      d.line([3.4, 3.8, 3], [12.6, 3.8, 3], 'm')
      d.line([3.4, 2.5, 3], [11.4, 2.5, 3], 'm')
      d.line([3.4, 1.2, 3], [9.8, 1.2, 3], 'm')
      // Send button — only appears once the quality score passes
      d.rect(8, -1.8, 3, 7, 1.4, 'a')
      // 7-agent pipeline strip (below the cards, left to right)
      const nodes: Array<[P, Tint]> = [
        [[-10, -8, -2], 'f'],
        [[-6.5, -8, -1.5], 'f'],
        [[-3, -8, -1], 's'],
        [[0, -8, -0.5], 's'],
        [[3.5, -8, 0], 's'],
        [[7, -8, 0.5], 'a'],
        [[10.5, -8, 1], 'a'],
      ]
      nodes.forEach(([p, c]) => d.arc(p[0], p[1], p[2], 0.5, c, 0, Math.PI * 2, 8))
      for (let i = 0; i < nodes.length - 1; i++) d.line(nodes[i][0], nodes[i + 1][0], 'q')
      // Quality rewrite loop: judge (node 6) back to writer (node 5)
      d.curve([7, -8, 0.5], [5.25, -10, 0.3], [3.5, -10, 0], [3.5, -8, 0], 's', 10)
      // Profile → pipeline, pipeline → dialog send button
      d.curve([-5, -6.5, -3], [-7.5, -7.5, -2.5], [-10, -8, -2], [-10, -8, -2], 'q', 8)
      d.curve([10.5, -8, 1], [10.5, -5.5, 1.5], [9, -3, 2.5], [8, -1.8, 3], 'a', 10)
    },
    notes: [
      [[-5, 12.5, -3], 'prospect profile'],
      [[8, 7.5, 3], 'adds a note'],
      [[0, -10.5, -0.5], 'quality-checked and sent'],
    ],
  },
  // Sheba: customers and trades, matched, talking
  {
    draw: (d) => {
      for (const y of [8, 0, -8]) {
        d.arc(-13, y + 1.5, 0, 1.4, 'm', 0, Math.PI * 2, 14)
        d.arc(-13, y - 2.6, 0, 2.7, 'm', 0, Math.PI, 10)
        d.line([-15.7, y - 2.6, 0], [-10.3, y - 2.6, 0], 'm')
      }
      // wrench: an open jaw on a straight handle
      const jaw = (deg: number, r = 2.3): P => [
        14.2 + Math.cos((deg * Math.PI) / 180) * r,
        9 + Math.sin((deg * Math.PI) / 180) * r,
        0,
      ]
      d.arc(14.2, 9, 0, 2.3, 'm', (82 * Math.PI) / 180, (200 * Math.PI) / 180, 10)
      d.arc(14.2, 9, 0, 2.3, 'm', (250 * Math.PI) / 180, (368 * Math.PI) / 180, 10)
      d.path([jaw(8), [14.6, 8.7, 0], [13.9, 9.4, 0], jaw(82)], 'm')
      d.path([jaw(200), [9.8, 6, 0], [10.9, 4.9, 0], jaw(250)], 'm')
      // bolt
      d.path(
        [
          [13.8, 3.4, 0],
          [10.8, -0.5, 0],
          [13, -0.5, 0],
          [12, -3.6, 0],
          [15.4, 0.7, 0],
          [13.2, 0.7, 0],
        ],
        'm',
        true,
      )
      // pot
      d.path(
        [
          [10.4, -7.6, 0],
          [11.1, -10.8, 0],
          [15, -10.8, 0],
          [15.7, -7.6, 0],
        ],
        'm',
      )
      d.line([9.6, -7.6, 0], [16.5, -7.6, 0], 'm')
      d.arc(13, -7.6, 0, 0.8, 'm', 0, Math.PI, 8)
      d.arc(10.2, -8.6, 0, 0.8, 'm', Math.PI * 0.5, Math.PI * 1.5, 6)
      d.arc(15.9, -8.6, 0, 0.8, 'm', -Math.PI * 0.5, Math.PI * 0.5, 6)
      for (const x of [11.6, 14.4]) d.curve([x, -6.2, 0], [x - 0.9, -5.4, 0], [x + 0.9, -4.6, 0], [x, -3.8, 0], 's', 6)
      // matches: the live one in accent
      d.curve([-10, 8, 0], [-3, 8, 5], [3, 8, 5], [9.4, 7.4, 0], 's')
      d.curve([-10, 0, 0], [-3, 0, 8], [3, 0, 8], [9.8, 0, 0], 'a', 30)
      d.curve([-10, -8, 0], [-3, -8, 5], [3, -9, 5], [9.4, -9, 0], 's')
      const bubble = (x: number, y: number, tail: number, c: Tint) => {
        d.rect(x, y, 6, 6.4, 3.2, c)
        d.path(
          [
            [x + tail * 2, y - 1.6, 6],
            [x + tail * 2.6, y - 3, 6],
            [x + tail * 0.8, y - 1.6, 6],
          ],
          c,
        )
        d.line([x - 2, y + 0.4, 6], [x + 2, y + 0.4, 6], 'f')
        d.line([x - 2, y - 0.5, 6], [x + 0.8, y - 0.5, 6], 'f')
      }
      bubble(-4, 4.6, -1, 'a')
      bubble(4, -3.2, 1, 's')
    },
    notes: [
      [[-13, 12.4, 0], 'customers'],
      [[13, 12.8, 0], 'trades'],
      [[0, -13.2, 4], 'match, chat, agree a price'],
    ],
  },
  // The live website: a house, its pin, an address bar above
  {
    draw: (d) => {
      d.ground(-10)
      d.box(-3, -5, 0, 14, 10, 10, 'm')
      for (const z of [-5, 5]) {
        d.path(
          [
            [-10, 0, z],
            [-3, 6, z],
            [4, 0, z],
          ],
          'm',
        )
      }
      d.line([-3, 6, -5], [-3, 6, 5], 'm')
      d.path(
        [
          [-4.6, -10, 5],
          [-4.6, -5.4, 5],
          [-1.4, -5.4, 5],
          [-1.4, -10, 5],
        ],
        'a',
      )
      for (const x of [-7.4, 1.4]) {
        d.rect(x, -3.4, 5, 3, 3, 's')
        d.line([x, -4.9, 5], [x, -1.9, 5], 's')
        d.line([x - 1.5, -3.4, 5], [x + 1.5, -3.4, 5], 's')
      }
      d.arc(-3, 2.1, 5, 1.2, 's', 0, Math.PI * 2, 12)
      d.arc(11, 4, 3, 3.2, 'a', -Math.PI / 6, (Math.PI * 7) / 6, 22)
      d.line([11 - 3.2 * 0.866, 2.4, 3], [11, -3.4, 3], 'a')
      d.line([11 + 3.2 * 0.866, 2.4, 3], [11, -3.4, 3], 'a')
      d.arc(11, 4, 3, 1.2, 'a', 0, Math.PI * 2, 12)
      d.rect(-2, 10.4, 0, 21, 3, 'f')
      d.arc(-10.8, 10.4, 0, 0.45, 'f', 0, Math.PI * 2, 8)
      d.arc(-9.3, 10.4, 0, 0.45, 'f', 0, Math.PI * 2, 8)
      d.line([-7.4, 10.4, 0], [5, 10.4, 0], 's')
    },
    notes: [
      [[-2, 13.6, 0], 'live website'],
      [[11, 9, 3], 'buyers'],
      [[0, -13, 8], 'built by a team of two'],
    ],
  },
  // The internal dashboard: tiles, bars and a rising line
  {
    draw: (d) => {
      d.ground(-10)
      const heights = [5, 8, 6.5, 11, 9.5, 14]
      const points = heights.map((h, i): P => [-13 + i * 5, -10 + h + 2.4, 2])
      heights.forEach((h, i) => d.box(-13 + i * 5, -10 + h / 2, 0, 3, h, 3, i === 5 ? 'a' : i % 2 ? 's' : 'f'))
      d.path(points, 'a')
      points.forEach(([x, y, z]) => d.arc(x, y, z, 0.6, 'm', 0, Math.PI * 2, 8))
      for (const x of [-12.5, -6, 0.5]) {
        d.rect(x, 10, -2, 5.4, 3.4, 'm')
        d.line([x - 1.8, 10.6, -2], [x + 0.4, 10.6, -2], 'f')
        d.line([x - 1.8, 9.2, -2], [x + 1.8, 9.2, -2], 's')
      }
    },
    notes: [
      [[-6, 13.6, -2], 'key numbers'],
      [[12, 9.6, 2], 'trend'],
      [[0, -13, 8], 'sales and marketing in one place'],
    ],
  },
  // FlatFinder: a city block with the homes that fit lit up
  {
    draw: (d) => {
      d.ground(-10)
      const towers = [
        { x: -12.5, h: 11, z: -3 },
        { x: -4.5, h: 17, z: 0 },
        { x: 4, h: 13, z: -2 },
        { x: 12.5, h: 9, z: 2 },
      ]
      const match = new Set(['0:1:0', '1:3:1', '1:1:0', '2:2:0', '3:0:1'])
      towers.forEach((t, i) => {
        d.box(t.x, -10 + t.h / 2, t.z, 6, t.h, 5, 'f')
        const rows = Math.floor((t.h - 2) / 3)
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < 2; c++) {
            const lit = match.has(`${i}:${r}:${c}`)
            const x = t.x - 1.4 + c * 2.8
            const y = -7.6 + r * 3
            d.rect(x, y, t.z + 2.5, 1.5, 1.6, lit ? 'a' : 'q')
            if (lit) d.rect(x, y, t.z + 2.5, 0.7, 0.8, 'a')
          }
        }
      })
      d.arc(8.5, 7, 6, 3.4, 'm', 0, Math.PI * 2, 28)
      d.line([10.9, 4.6, 6], [14.2, 1.3, 6], 'm')
    },
    notes: [
      [[-6, 10.4, 0], 'who each home is for'],
      [[0, -13, 8], 'only flats that will take you'],
    ],
  },
]

/** Cut the longest pieces in two until every drawing has the same number. */
function equalise(pieces: Piece[], count: number) {
  const out = pieces.slice()
  const length = (p: Piece) => Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2])
  const sizes = out.map(length)
  while (out.length < count) {
    let i = 0
    for (let k = 1; k < sizes.length; k++) if (sizes[k] > sizes[i]) i = k
    const { a, b, c } = out[i]
    const mid: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]
    out[i] = { a, b: mid, c }
    out.push({ a: mid, b, c })
    sizes[i] /= 2
    sizes.push(sizes[i])
  }
  // Bottom to top, so each new object seems to be built from the ground up
  return out.sort((p, q) => p.a[1] + p.b[1] - (q.a[1] + q.b[1]) || p.a[0] + p.b[0] - (q.a[0] + q.b[0]))
}

export function buildStage(shared: Record<string, THREE.IUniform>, label: MakeLabel): Stage {
  const group = new THREE.Group()
  const drawings = PROJECTS.map((project) => {
    const d = new Drawing()
    project.draw(d)
    return d.pieces
  })
  const count = Math.max(...drawings.map((d) => d.length))
  const tints: Record<Tint, THREE.Color> = {
    f: COLORS.node,
    m: COLORS.pale,
    a: COLORS.signal,
    s: COLORS.synapse,
    q: COLORS.fiber,
  }
  const shapes = drawings.map((drawing) => {
    const pieces = equalise(drawing, count)
    const position = new Float32Array(count * 6)
    const colour = new Float32Array(count * 6)
    pieces.forEach((p, i) => {
      position.set([...p.a, ...p.b], i * 6)
      tints[p.c].toArray(colour, i * 6)
      tints[p.c].toArray(colour, i * 6 + 3)
    })
    return { position, colour }
  })

  // The live buffers. Lines and their end points share them.
  const position = Float32Array.from(shapes[0].position)
  const colour = Float32Array.from(shapes[0].colour)

  const lineGeo = new LineSegmentsGeometry()
  lineGeo.setPositions(position)
  lineGeo.setColors(colour)
  const lineMat = new LineMaterial({
    vertexColors: true,
    linewidth: 1.7,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: theme.blending,
  })
  const lines = new LineSegments2(lineGeo, lineMat)
  lines.frustumCulled = false

  const dot = canvasTexture(64, 64, (g) => {
    g.fillStyle = '#fff'
    g.beginPath()
    g.arc(32, 32, 26, 0, Math.PI * 2)
    g.fill()
  })
  const dotGeo = new THREE.BufferGeometry()
  const dotPosition = new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage)
  const dotColour = new THREE.BufferAttribute(colour, 3).setUsage(THREE.DynamicDrawUsage)
  dotGeo.setAttribute('position', dotPosition)
  dotGeo.setAttribute('color', dotColour)
  const dotMat = new THREE.PointsMaterial({
    map: dot,
    size: 0.34,
    vertexColors: true,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: theme.blending,
  })
  const dots = new THREE.Points(dotGeo, dotMat)
  dots.frustumCulled = false
  group.add(lines, dots)

  const r = rng(808)
  const scatter = Array.from({ length: count }, () => V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(11))

  let near = 0
  let s = 0
  let alpha = 1
  let wave = -100
  let tapped = -100
  const tapAt = V()
  const weight = Array.from({ length: PROJECTS.length }, () => 0)

  PROJECTS.forEach((project, i) => {
    project.notes.forEach(([at, text]) => label(group, V(...at), text, 'tag-note tag-strong', () => near * weight[i]))
  })

  const mid = V()

  return {
    group,
    box: (portrait) => (portrait ? [36, 32] : [42, 33]),
    aim: () => ({ target: V(0, -1, 0), dir: V(0, 0.16, 1).normalize() }),
    update: (f) => {
      near = f.near
      lineMat.resolution.set(f.width, f.height)
      lineMat.linewidth = f.portrait ? 1.4 : 1.8

      // Position along the list of projects, taken straight from the scroll
      s = damp(s, f.sub * PROJECTS.length, 9, f.dt)
      const edge = Math.round(s)
      const crossing = edge >= 1 && edge < PROJECTS.length && Math.abs(s - edge) < 0.24
      const from = crossing ? edge - 1 : clamp(Math.floor(s), 0, PROJECTS.length - 1)
      const to = crossing ? edge : from
      const t = crossing ? (s - (edge - 0.24)) / 0.48 : 0
      weight.fill(0)
      if (crossing) {
        weight[from] = 1 - smooth(0, 0.35, t)
        weight[to] = smooth(0.65, 1, t)
      } else weight[from] = 1

      const a = shapes[from]
      const b = shapes[to]
      const front = ((f.t - wave) / 1.8) * 34 - 17
      const hot = [COLORS.signal.r, COLORS.signal.g, COLORS.signal.b]
      const ring = (f.t - tapped) * 28
      for (let i = 0; i < count; i++) {
        const o = i * 6
        const delay = (i / count) * 0.4
        const k = crossing ? smooth(0, 1, (t - delay) / 0.6) : 0
        const lift = Math.sin(k * Math.PI)
        for (let j = 0; j < 6; j++) {
          const axis = j % 3
          position[o + j] =
            a.position[o + j] + (b.position[o + j] - a.position[o + j]) * k + scatter[i].getComponent(axis) * lift
        }
        mid.set(
          (position[o] + position[o + 3]) / 2,
          (position[o + 1] + position[o + 4]) / 2,
          (position[o + 2] + position[o + 5]) / 2,
        )
        // A signal climbs the drawing now and then, and a tap sends a ring through it
        const climbing = Math.max(0, 1 - Math.abs(mid.y - front) / 2.2)
        const tap = ring < 60 ? Math.max(0, 1 - Math.abs(mid.distanceTo(tapAt) - ring) / 2.6) : 0
        const glow = Math.min(1, Math.max(climbing * 0.55, tap))
        for (let j = 0; j < 6; j++) {
          const base = a.colour[o + j] + (b.colour[o + j] - a.colour[o + j]) * k
          colour[o + j] = base + (hot[j % 3] - base) * glow
        }
      }
      ;(lineGeo.attributes.instanceStart as THREE.InterleavedBufferAttribute).data.needsUpdate = true
      ;(lineGeo.attributes.instanceColorStart as THREE.InterleavedBufferAttribute).data.needsUpdate = true
      dotPosition.needsUpdate = true
      dotColour.needsUpdate = true

      group.rotation.y = Math.sin(f.t * 0.32) * 0.26 + f.spin * 0.8
      lineMat.opacity = alpha * (isDay() ? 1 : 0.95)
      dotMat.opacity = alpha * 0.9
    },
    fade: (o) => {
      alpha = o
    },
    heartbeat: (t) => {
      wave = t
      return 3.2
    },
    tap: (ray) => {
      // Start the ring from the piece nearest to the pointer
      group.updateWorldMatrix(true, false)
      const world = V()
      let best = Infinity
      for (let i = 0; i < count; i++) {
        world.fromArray(position, i * 6).applyMatrix4(group.matrixWorld)
        const d = ray.ray.distanceSqToPoint(world)
        if (d < best) {
          best = d
          tapAt.fromArray(position, i * 6)
        }
      }
      tapped = shared.uTime.value
      return null
    },
  }
}
