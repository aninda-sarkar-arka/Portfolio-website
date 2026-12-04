import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { layers as LAYERS, projects, skillGroups, milestones } from '../content'
import { Synth } from './core/audio'
import { COLORS, NeuralLayer } from './core/layer'
import { isDay, setMode, theme } from './core/theme'
import { fiberFragment, fiberVertex } from './core/shaders'
import { buildStage } from './stages/builds'
import {
  CENTERS,
  CRISP,
  V,
  clamp,
  damp,
  glowSprite,
  smooth,
  type Label,
  type MakeLabel,
  type Stage,
} from './stages/common'
import { featureStage, type FeatureStage } from './stages/features'
import { latentStage } from './stages/latent'
import { originStage } from './stages/origin'
import { Overview } from './stages/overview'
import { trainingStage } from './stages/training'
import { ambient, dust, transit } from './stages/transit'
import { visionStage } from './stages/vision'
import { BLOOM, COMPACT, STACKED, TURN_PER_PX } from './config'
import type { Hooks, Options, Pose, Press } from './types'

export type { Hooks, Options }

// Colours are authored in sRGB and written straight to the screen.
THREE.ColorManagement.enabled = false

/** One synth for the page, so sound carries on across a change of mode. */
const synth = new Synth()

/** Scroll stops. 0 and 7 are the whole network; 1 to 6 are its layers up close. */
const N = LAYERS.length
const LAST = N - 1

/** A press charges after a moment; the ring on screen follows the same curve. */
const chargeOf = (since: number) => clamp((performance.now() - since - 180) / 900)
const ringScale = (charge: number) => 0.4 + charge * 1.8

/** 1 when the camera sees the whole network, 0 when it is inside a layer. */
const wholeness = (u: number) => (u < LAST / 2 ? 1 - smooth(0.3, 0.92, u) : smooth(LAST - 0.92, LAST - 0.3, u))

export class World {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(50, 1, 0.5, 6000)
  private composer: EffectComposer | null = null
  private bloom: UnrealBloomPass | null = null
  private shared = {
    uTime: { value: 0 },
    uScale: { value: 600 },
    uReveal: { value: 0 },
    uMouse: { value: new THREE.Vector2(-9, -9) },
    uAspect: { value: 1 },
    uMaxPoint: { value: 120 },
    uSignal: { value: COLORS.signal },
    uReturn: { value: COLORS.back },
    uFade: { value: new THREE.Vector4(3, 16, 110, 230) },
  }
  private overview!: Overview
  private stages: (Stage | null)[] = []
  private features!: FeatureStage
  private fiberMat!: THREE.ShaderMaterial
  private dustLayer!: NeuralLayer
  private ambientLayer!: NeuralLayer
  private rider!: THREE.Sprite
  private trail!: THREE.Line
  private trailPts: THREE.Vector3[] = []
  private labels: Label[] = []
  private overviewPose: Pose | null = null
  private overviewKey = ''
  /** header height and where each layer's card sits, so the picture can use what is left */
  private free: { top: number; bottom: number; left: number; right: number; floor: number }[] = []
  private stacked = false
  private lastMeasure = 0

  private time = 0
  private last = performance.now()
  private raf = 0
  private u = 0
  private targetU = 0
  private wrapT = 0
  private sub = Array.from({ length: N }, () => 0)
  private sections: HTMLElement[] = []
  private bounds: { start: number; end: number }[] = []
  private width = 1
  private height = 1
  private dpr = 1
  private mouse = new THREE.Vector2()
  private spin = 0
  private spinVel = 0
  private tilt = 0
  private tiltVel = 0
  private touchMode: 'undecided' | 'scroll' | 'interact' = 'undecided'
  private down: Press | null = null
  private dim = 1
  private nextPulse = 0
  private lastHover = 0
  private activeLayer = -1
  private project = 0
  private milestone = 0
  private visionStep = 0
  private mix = 0
  private mixOverride: number | null = null
  private lastMixSent = -1
  private skillGroup = -1
  private backward = false
  spikes = 0
  private lastCounter = -1
  private born = 0
  private lastY = 0
  private heading = 1
  private idleSince = 0
  private touching = false
  private auto = false
  private autoY = 0
  private slowFrames = 0
  private paused = false
  private cleanups: (() => void)[] = []
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  private small = Math.min(window.innerWidth, window.innerHeight) < 700

  private canvas: HTMLCanvasElement
  private labelRoot: HTMLElement
  private counter: HTMLElement
  private hooks: Hooks

  constructor(canvas: HTMLCanvasElement, labelRoot: HTMLElement, counter: HTMLElement, hooks: Hooks, options: Options) {
    setMode(options.mode)
    this.spikes = options.spikes ?? 0
    // An instant world starts with the network already lit
    if (options.instant) this.born = this.time = 10
    this.lastY = window.scrollY
    this.canvas = canvas
    this.labelRoot = labelRoot
    this.counter = counter
    this.hooks = hooks
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
    })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.renderer.setClearColor(COLORS.ink, 1)
    this.dpr = Math.min(window.devicePixelRatio || 1, this.small ? 1.6 : 1.75)
    this.renderer.setPixelRatio(this.dpr)
    this.build()
    this.listen()
    this.resize()
    if (this.reduced || options.instant) this.shared.uReveal.value = 1.1
    this.raf = requestAnimationFrame(this.frame)
  }

  /* ── construction ─────────────────────────────────────────────── */

  private label: MakeLabel = (owner, pos, html, cls, alpha, tag = 'span') => {
    const el = document.createElement(tag)
    el.className = `tag3d ${cls}`
    el.innerHTML = html
    el.style.visibility = 'hidden'
    this.labelRoot.appendChild(el)
    this.labels.push({ el, owner, pos: typeof pos === 'function' ? pos : () => pos, alpha })
    return el
  }

  private watch(net: NeuralLayer, layer: number) {
    net.onSpike = (p) => {
      this.spikes++
      const here = layer === 0 ? this.activeLayer === 0 || this.activeLayer === LAST : this.activeLayer === layer
      if (here) synth.tick(p)
    }
  }

  private build() {
    const small = this.small
    const clock = () => this.time

    this.overview = new Overview(this.shared)
    this.scene.add(this.overview.net.object)
    this.watch(this.overview.net, 0)

    // Name tags on the whole network: tap one to dive into it
    LAYERS.forEach((l, k) => {
      const el = this.label(
        this.overview.net.object,
        () => this.overview.tag(k, k % 2 === 1),
        l.name,
        'tag-column',
        () => wholeness(this.u) ** 8 * smooth(1.2, 2.2, this.time),
        'button',
      )
      el.tabIndex = -1
      el.addEventListener('click', () => this.goTo(k, k === 0 || k === LAST ? 0 : 0.02))
    })

    this.features = featureStage(
      this.shared,
      this.label,
      skillGroups,
      small ? 220 : 360,
      (gi) => {
        this.hooks.onSkillGroup(gi)
        this.setSkillGroup(gi)
      },
      clock,
    )
    this.stages = [
      null,
      originStage(this.shared, this.label),
      visionStage(this.shared, this.label),
      latentStage(this.shared, small ? 1100 : 2200, () => this.mix),
      buildStage(this.shared, this.label),
      trainingStage(
        this.shared,
        this.label,
        milestones.map((m) => m.when),
        () => this.milestone,
      ),
      this.features,
      null,
    ]
    this.stages.forEach((stage, i) => {
      if (!stage) return
      stage.group.position.copy(CENTERS[i])
      this.scene.add(stage.group)
      const nets = stage.nets ?? (stage.net ? [stage.net()] : [])
      nets.forEach((net) => this.watch(net, i))
    })

    this.fiberMat = new THREE.ShaderMaterial({
      vertexShader: fiberVertex,
      fragmentShader: fiberFragment,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: theme.blending,
      uniforms: {
        uFlow: { value: 0 },
        uWarp: { value: 0 },
        uOpacity: { value: 0 },
        uBase: { value: COLORS.fiber },
        uSignal: { value: COLORS.signal },
        uFade: this.shared.uFade,
      },
    })
    const fibers = new THREE.LineSegments(transit(small ? 20 : 28), this.fiberMat)
    fibers.frustumCulled = false
    this.scene.add(fibers)

    this.dustLayer = new NeuralLayer(dust(small ? 700 : 1200), this.shared, {})
    this.scene.add(this.dustLayer.object)

    this.ambientLayer = new NeuralLayer(ambient(small ? 1000 : 2600), this.shared, {
      fade: [5, 22, 1300, 2000],
    })
    this.ambientLayer.opacity = 0.22
    this.scene.add(this.ambientLayer.object)

    // The signal the visitor rides between layers
    this.rider = glowSprite(3.6)
    this.scene.add(this.rider)

    const tg = new THREE.BufferGeometry()
    tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(36 * 3), 3))
    const tc = new Float32Array(36 * 3)
    for (let i = 0; i < 36; i++) {
      const k = (1 - i / 35) ** 2
      // Night fades to black, which adds nothing; day fades into the paper
      if (isDay())
        COLORS.ink
          .clone()
          .lerp(COLORS.signal, k)
          .toArray(tc, i * 3)
      else tc.set([1 * k, 0.68 * k, 0.3 * k], i * 3)
    }
    tg.setAttribute('color', new THREE.BufferAttribute(tc, 3))
    this.trail = new THREE.Line(
      tg,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthTest: false,
        blending: theme.blending,
      }),
    )
    this.trail.frustumCulled = false
    this.scene.add(this.trail)

    // Glow only makes sense on a dark ground
    if (!this.small && !isDay()) {
      this.composer = new EffectComposer(this.renderer)
      this.composer.addPass(new RenderPass(this.scene, this.camera))
      this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.62, 0.5, 0.165) // threshold sits above the off-black ground
      this.composer.addPass(this.bloom)
    }
  }

  /* ── public controls ──────────────────────────────────────────── */

  /** The eight layer sections, followed by the copy of the first one used to loop. */
  setSections(els: HTMLElement[]) {
    this.sections = els
    this.measure()
    this.readScroll()
    this.u = this.targetU
  }

  /** Stops drawing while something covers the whole page. */
  setPaused(on: boolean) {
    this.paused = on
  }

  setSound(on: boolean) {
    synth.toggle(on)
  }

  setCluster(v: number) {
    this.mixOverride = v
  }

  setSkillGroup(gi: number) {
    this.skillGroup = gi
    this.features.highlight(gi)
  }

  /** Run one pass through the whole network. Alternates with the backward pass. */
  forwardPass() {
    this.overview.wave(this.time, this.backward)
    this.backward = !this.backward
    this.nextPulse = this.time + 4
  }

  setAutopilot(on: boolean) {
    this.auto = on
    if (on) this.autoY = window.scrollY
    this.hooks.onAutopilot(on)
  }

  goTo(layer: number, progress = 0) {
    const b = this.bounds[layer]
    if (!b) return
    if (this.auto) this.setAutopilot(false)
    const top = b.start + (b.end - b.start) * progress + (progress || layer === N ? 0 : 1)
    window.scrollTo({ top, behavior: this.reduced ? 'instant' : 'smooth' })
  }

  destroy() {
    cancelAnimationFrame(this.raf)
    this.cleanups.forEach((f) => f())
    this.labelRoot.textContent = ''
    this.down?.ring?.remove()
    this.composer?.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }

  /* ── input ────────────────────────────────────────────────────── */

  private on<K extends keyof WindowEventMap>(
    type: K,
    fn: (e: WindowEventMap[K]) => void,
    opts?: AddEventListenerOptions,
  ) {
    window.addEventListener(type, fn, opts)
    this.cleanups.push(() => window.removeEventListener(type, fn, opts))
  }

  private listen() {
    const isUI = (t: EventTarget | null) => t instanceof Element && !!t.closest('a,button,input,h1,dialog,.card,.hud')
    const stopAuto = () => {
      if (this.auto) this.setAutopilot(false)
    }

    this.on('resize', () => this.resize())
    this.on('wheel', stopAuto, { passive: true })
    this.on('touchstart', () => (this.touching = true), { passive: true })
    const lift = (e: TouchEvent) => {
      if (e.touches.length) return
      this.touching = false
      this.idleSince = performance.now()
    }
    this.on('touchend', lift, { passive: true })
    this.on('touchcancel', lift, { passive: true })
    this.on('touchstart', (e) => !isUI(e.target) && stopAuto(), { passive: true })
    this.on('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Escape'].includes(e.key)) stopAuto()
    })

    const setMouse = (x: number, y: number) => {
      this.mouse.set((x / this.width) * 2 - 1, -(y / this.height) * 2 + 1)
      this.shared.uMouse.value.copy(this.mouse)
    }

    const release = (e: PointerEvent, cancelled: boolean) => {
      if (e.pointerType !== 'mouse') {
        window.setTimeout(() => this.shared.uMouse.value.set(-9, -9), 700)
      }
      const d = this.down
      if (!d || e.pointerId !== d.id) return
      this.down = null
      d.ring?.remove()
      // Let go while still moving and it coasts on at the same speed
      const first = d.trail[0]
      const last = d.trail[d.trail.length - 1]
      if (!cancelled && first && last.t > first.t && performance.now() - last.t < 80) {
        this.spinVel = ((last.x - first.x) / (last.t - first.t)) * 1000 * TURN_PER_PX
        this.tiltVel = ((last.y - first.y) / (last.t - first.t)) * 1000 * TURN_PER_PX
      }
      if (cancelled || d.moved > 12 || d.onTag) return
      this.stimulate(e.clientX, e.clientY, chargeOf(d.t))
    }

    this.on('pointermove', (e) => {
      setMouse(e.clientX, e.clientY)
      const d = this.down
      if (d && e.pointerId === d.id) {
        if (e.pointerType === 'mouse' && e.buttons === 0) return release(e, true)
        const dx = e.clientX - d.x
        d.moved = Math.max(d.moved, Math.hypot(dx, e.clientY - d.y))
        // A little slack first, so a tap or a vertical scroll never turns anything
        if (!d.drag && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - d.y)) {
          // Touch rotates when: on a tag, OR the initial swipe was near-horizontal (interact mode)
          if (e.pointerType !== 'touch' || d.onTag || this.touchMode === 'interact') {
            d.drag = true
            d.lastX = e.clientX
            d.lastY = e.clientY
          }
        }
        if (d.drag) {
          const now = performance.now()
          const dxDrag = e.clientX - d.lastX
          const dyDrag = e.clientY - d.lastY
          this.turnBy(dxDrag * TURN_PER_PX)
          if (wholeness(this.u) > 0.3) this.tiltBy(dyDrag * TURN_PER_PX)
          d.lastX = e.clientX
          d.lastY = e.clientY
          d.trail.push({ t: now, x: e.clientX, y: e.clientY })
          while (d.trail.length > 2 && now - d.trail[0].t > 100) d.trail.shift()
        }
        if (d.moved > 12 && d.ring) {
          d.ring.remove()
          d.ring = null
        }
      }
      // Brushing past a neuron excites it
      if (e.pointerType === 'mouse' && !isUI(e.target) && this.time - this.lastHover > 0.14) {
        this.lastHover = this.time
        const net = this.activeNet()
        const best = net && this.rank(e.clientX, e.clientY, net)[0]
        if (net && best && best.d < 22) net.fire(best.node, this.time, 0.62)
      }
    })

    this.on('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0) return
      // Names floating in the 3D world can be dragged like the world itself
      const onTag = e.target instanceof Element && !!e.target.closest('.tag-skill,.tag-column')
      if (!onTag && isUI(e.target)) return
      setMouse(e.clientX, e.clientY)
      this.spinVel = 0 // grabbing stops any coasting
      this.down?.ring?.remove()
      const ring = onTag ? null : this.ringAt('charge', e.clientX, e.clientY)
      if (ring) ring.style.scale = String(ringScale(0))
      this.down = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        t: performance.now(),
        moved: 0,
        lastX: e.clientX,
        lastY: e.clientY,
        drag: false,
        onTag,
        trail: [],
        ring,
      }
    })

    this.on('pointerup', (e) => release(e, false))
    this.on('pointercancel', (e) => release(e, true))
    // A long press charges a burst, so it must not open a menu
    this.on('contextmenu', (e) => {
      if (this.down) e.preventDefault()
    })
    this.on('blur', () => {
      this.down?.ring?.remove()
      this.down = null
    })

    // Canvas touch: near-vertical swipes (< 65°) scroll the page; near-horizontal
    // swipes (>= 65°) rotate the network. touchMode is shared with pointermove.
    let tsStart: { x: number; y: number } | null = null
    let tsLast: { x: number; y: number } | null = null
    const onCanvasTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        this.touchMode = 'interact'
        return
      }
      if (isUI(e.target)) {
        this.touchMode = 'interact'
        return
      }
      tsStart = tsLast = { x: e.touches[0].clientX, y: e.touches[0].clientY }
      this.touchMode = 'undecided'
    }
    const onCanvasTouchMove = (e: TouchEvent) => {
      if (!tsStart || !tsLast || e.touches.length !== 1) return
      const t = e.touches[0]
      if (this.touchMode === 'undecided') {
        const dx = t.clientX - tsStart.x
        const dy = t.clientY - tsStart.y
        if (Math.hypot(dx, dy) > 6) {
          // atan2(|dx|, |dy|) is 0 when vertical, 90 when horizontal
          this.touchMode = Math.atan2(Math.abs(dx), Math.abs(dy)) * (180 / Math.PI) < 65 ? 'scroll' : 'interact'
        }
      }
      if (this.touchMode !== 'scroll') return
      e.preventDefault()
      window.scrollBy(0, -(t.clientY - tsLast.y))
      tsLast = { x: t.clientX, y: t.clientY }
      if (this.down) this.down.drag = false
    }
    this.canvas.addEventListener('touchstart', onCanvasTouchStart, { passive: true })
    this.canvas.addEventListener('touchmove', onCanvasTouchMove, { passive: false })
    this.cleanups.push(() => {
      this.canvas.removeEventListener('touchstart', onCanvasTouchStart)
      this.canvas.removeEventListener('touchmove', onCanvasTouchMove)
    })
  }

  private ringAt(cls: string, x: number, y: number) {
    const el = document.createElement('span')
    el.className = cls
    el.style.left = `${x}px`
    el.style.top = `${y}px`
    document.body.appendChild(el)
    return el
  }

  private turnBy(rad: number) {
    this.spin += rad
  }

  private tiltBy(rad: number) {
    // Soft resistance past ±0.6 rad so the camera never flips upside down
    const over = Math.abs(this.tilt) - 0.6
    if (over > 0 && Math.sign(rad) === Math.sign(this.tilt)) {
      rad *= Math.max(0, 1 - over / 0.3) * 0.5
    }
    this.tilt += rad
  }

  private activeNet(): NeuralLayer | undefined {
    const i = Math.round(this.u)
    return i === 0 || i === LAST ? this.overview.net : this.stages[i]?.net?.()
  }

  private stimulate(x: number, y: number, charge: number) {
    const layer = Math.round(this.u)
    // The ripple starts from the size the charge ring had reached
    const ring = this.ringAt('ripple', x, y)
    ring.style.setProperty('--from', String(ringScale(charge)))
    ring.style.setProperty('--s', String(1 + charge * 2.5))
    window.setTimeout(() => ring.remove(), 800)

    // Tapping a screen at the side brings that project forward
    const stage = this.stages[layer]
    if (stage?.tap) {
      const ray = new THREE.Raycaster()
      ray.setFromCamera(new THREE.Vector2((x / this.width) * 2 - 1, -(y / this.height) * 2 + 1), this.camera)
      const progress = stage.tap(ray)
      if (progress !== null) return this.goTo(layer, progress)
    }

    const net = this.activeNet()
    if (!net) return
    const hits = this.rank(x, y, net)
    const amount = 1 + Math.round(charge * 14)
    for (let i = 0; i < amount && i * 3 < hits.length; i++) {
      net.fire(hits[i * 3].node, this.time, 1.15 + charge * 0.25)
    }
  }

  private rank(x: number, y: number, net: NeuralLayer) {
    const v = new THREE.Vector3()
    net.object.updateWorldMatrix(true, false)
    const out: { node: number; d: number }[] = []
    for (let i = 0; i < net.count; i++) {
      v.copy(net.positions[i]).applyMatrix4(net.object.matrixWorld).project(this.camera)
      if (v.z > 1) continue
      const d = Math.hypot(((v.x + 1) / 2) * this.width - x, ((1 - v.y) / 2) * this.height - y)
      out.push({ node: i, d })
    }
    return out.sort((a, b) => a.d - b.d)
  }

  /* ── scroll ───────────────────────────────────────────────────── */

  private get portrait() {
    return this.camera.aspect < 0.9
  }

  /**
   * The part of the screen this layer's card leaves empty, in pixels. Everything
   * drawn for the layer is fitted into it, so words never sit on the picture.
   */
  private area(i: number) {
    let card = this.free[i]
    if (!card) return null
    const loop = this.free[N]
    if (i === LAST && loop) {
      // Slide to the first screen's framing before the loop jumps back to it
      const k = smooth(0, 1, this.wrapT)
      const mix = (a: number, b: number) => a + (b - a) * k
      card = {
        top: card.top,
        floor: mix(card.floor, loop.floor),
        bottom: mix(card.bottom, loop.bottom),
        left: mix(card.left, loop.left),
        right: mix(card.right, loop.right),
      }
    }
    if (this.stacked) {
      const top = card.top + 6
      return { x0: 0, x1: this.width, top, bottom: Math.max(card.bottom - 12, top + 150) }
    }
    const gap = clamp(this.width * 0.012, 10, 28)
    const onRight = LAYERS[i].side === 'right'
    const x0 = onRight ? gap : card.right + gap
    const x1 = onRight ? card.left - gap : this.width - gap
    return { x0, x1: Math.max(x1, x0 + 200), top: card.top + 4, bottom: Math.min(this.height, card.floor) - 12 }
  }

  /** True when the free space is narrow, as on a phone or a half-width window. */
  private compact(i: number) {
    if (this.portrait) return true
    if (!this.stacked && this.stages[i]?.wholeBesideCard) return false
    const a = this.area(i)
    return !!a && a.x1 - a.x0 < COMPACT
  }

  private resize() {
    this.width = this.canvas.clientWidth || window.innerWidth
    this.height = this.canvas.clientHeight || window.innerHeight
    this.renderer.setSize(this.width, this.height, false)
    this.composer?.setPixelRatio(this.dpr)
    this.composer?.setSize(this.width, this.height)
    this.camera.aspect = this.width / this.height
    this.shared.uAspect.value = this.camera.aspect
    this.shared.uMaxPoint.value = 80 * this.dpr
    this.overviewPose = null
    this.labels.forEach((l) => (l.w = undefined))
    this.stacked = window.matchMedia(STACKED).matches
    this.measure()
  }

  private measure() {
    const vh = window.innerHeight
    this.bounds = this.sections.map((el) => {
      const start = el.offsetTop
      return { start, end: start + Math.max(0, el.offsetHeight - vh) }
    })
    const header = document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0
    this.free = this.sections.map((el) => {
      const stage = el.firstElementChild as HTMLElement
      const card = stage.querySelector<HTMLElement>('.fader > *')
      const pad = parseFloat(getComputedStyle(stage).paddingBottom) || 0
      const box = card?.getBoundingClientRect()
      // A bottom row, where shown, is also off limits to the picture
      const foot = stage.querySelector<HTMLElement>('.facts')
      const floor = foot?.offsetHeight ? foot.offsetTop : stage.clientHeight
      return {
        top: header,
        bottom: stage.clientHeight - pad - (card?.offsetHeight ?? 0),
        left: box?.left ?? 0,
        right: box?.right ?? 0,
        floor,
      }
    })
  }

  private readScroll() {
    const b = this.bounds
    if (b.length <= N) return
    let y = window.scrollY

    // Past the end sits a copy of the first screen. Both show the same view,
    // so jumping back to the top there cannot be seen.
    if (y >= b[N].start - 2 && this.u > LAST - 0.05) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      y = 0
      this.u = 0
      this.nextPulse = this.time + 0.3
      if (this.auto) this.setAutopilot(false)
    }

    let i = 0
    while (i < LAST && y >= b[i + 1].start) i++
    for (let k = 0; k < N; k++) this.sub[k] = clamp((y - b[k].start) / Math.max(1, b[k].end - b[k].start))
    this.wrapT = i === LAST ? clamp((y - b[LAST].end) / Math.max(1, b[N].start - b[LAST].end)) : 0
    if (y <= b[i].end || i === LAST) this.targetU = i
    else {
      const t = clamp((y - b[i].end) / (b[i + 1].start - b[i].end))
      const k = clamp((t - 0.03) / 0.94)
      this.targetU = i + k * k * k * (k * (k * 6 - 15) + 10)
    }
  }

  /**
   * Resting half way between two layers leaves an almost empty screen, so a
   * pause there carries on to a layer, favouring the way the visitor was going.
   */
  private glide(now: number) {
    const y = window.scrollY
    if (Math.abs(y - this.lastY) > 0.5) {
      this.heading = y > this.lastY ? 1 : -1
      this.lastY = y
      this.idleSince = now
      return
    }
    if (this.auto || this.reduced || this.touching || this.down || now - this.idleSince < 650) return
    const b = this.bounds
    for (let i = 0; i < b.length - 1; i++) {
      const from = b[i].end
      const to = b[i + 1].start
      const t = (y - from) / Math.max(1, to - from)
      if (t <= 0.04 || t >= 0.96) continue
      const onward = this.heading > 0 ? t > 0.22 : t > 0.78
      window.scrollTo({ top: onward ? to + 1 : from, behavior: 'smooth' })
      this.idleSince = now
      return
    }
  }

  /* ── camera ───────────────────────────────────────────────────── */

  /** Where a layer may sit on screen, leaving room for the text. */
  private frameFor(i: number) {
    const a = this.area(i)
    if (!a) return { wx: 0.57, wy: 0.76, ox: 0, oy: 0 }
    const fit = this.stacked ? 0.95 : 0.93
    return {
      wx: ((a.x1 - a.x0) / this.width) * fit,
      wy: ((a.bottom - a.top) / this.height) * (this.stacked ? 1 : 0.95),
      ox: 0.5 - (a.x0 + a.x1) / 2 / this.width,
      oy: 0.5 - (a.top + a.bottom) / 2 / this.height,
    }
  }

  /** The view of the whole network, fitted to this screen. Used first and last. */
  private whole(i: number): Pose {
    const portrait = this.compact(i)
    // The outline used for fitting has a generous margin above and below
    const base = this.frameFor(i)
    const frame = this.stacked ? { ...base, wx: 0.97 } : { ...base, wy: base.wy * 1.1 }
    // The room differs between the first and last card
    const key = [frame.wx, frame.wy, frame.ox, frame.oy, portrait ? 1 : 0].map((v) => v.toFixed(4)).join()
    if (this.overviewPose && this.overviewKey === key) return this.overviewPose
    this.overviewKey = key
    const yaw = portrait ? 0.74 : 0.86
    const dir = V(Math.sin(yaw), 0.2, Math.cos(yaw)).normalize()
    const forward = dir.clone().negate()
    const right = forward
      .clone()
      .cross(V(0, 1, 0))
      .normalize()
    const up = right.clone().cross(forward)
    const tanV = Math.tan(THREE.MathUtils.degToRad(25))
    const tanH = tanV * this.camera.aspect
    const points = this.overview.hull()
    const target = new THREE.Box3().setFromPoints(points).getCenter(V())
    let dist = 1000
    for (let pass = 0; pass < 6; pass++) {
      dist = 0
      for (const p of points) {
        const rel = p.clone().sub(target)
        const depth = rel.dot(forward)
        dist = Math.max(
          dist,
          Math.abs(rel.dot(right)) / (tanH * frame.wx) - depth,
          Math.abs(rel.dot(up)) / (tanV * frame.wy) - depth,
        )
      }
      // Perspective makes the near end bigger, so re-centre on what is seen
      let x0 = 1e9
      let x1 = -1e9
      let y0 = 1e9
      let y1 = -1e9
      for (const p of points) {
        const rel = p.clone().sub(target)
        const z = dist + rel.dot(forward)
        x0 = Math.min(x0, rel.dot(right) / z)
        x1 = Math.max(x1, rel.dot(right) / z)
        y0 = Math.min(y0, rel.dot(up) / z)
        y1 = Math.max(y1, rel.dot(up) / z)
      }
      if (pass < 5) {
        target.addScaledVector(right, ((x0 + x1) / 2) * dist)
        target.addScaledVector(up, ((y0 + y1) / 2) * dist)
      }
    }
    this.overviewPose = { target, dir, dist, ox: frame.ox, oy: frame.oy }
    return this.overviewPose
  }

  private pose(i: number): Pose {
    const stage = this.stages[i]
    if (!stage) {
      const w = this.whole(i)
      return { ...w, target: w.target.clone(), dir: w.dir.clone() }
    }
    const frame = this.frameFor(i)
    const compact = this.compact(i)
    const [w, h] = stage.box(compact)
    const aim = stage.aim?.(compact)
    const tanV = Math.tan(THREE.MathUtils.degToRad(25))
    const dist = Math.max(w / 2 / (tanV * this.camera.aspect * frame.wx), h / 2 / (tanV * frame.wy))
    return {
      target: CENTERS[i].clone().add(aim?.target ?? V()),
      dir: (aim?.dir ?? V(0, 0.07, 1)).clone().normalize(),
      dist,
      ox: frame.ox,
      oy: frame.oy,
    }
  }

  private updateCamera() {
    const i = clamp(Math.floor(this.u), 0, LAST - 1)
    const f = clamp(this.u - i)
    const calm = this.reduced ? 0 : 1
    const zooming = i === 0 || i === LAST - 1
    let a = this.pose(i)
    let b = this.pose(i + 1)
    let pos: THREE.Vector3
    let target: THREE.Vector3
    let arc = 0
    let ox: number
    let oy: number
    let dist: number

    if (zooming) {
      // Diving out of the whole network into one layer, or pulling back out of it
      const far = i === 0 ? a : b
      const near = i === 0 ? b : a
      const s = i === 0 ? f : 1 - f
      dist = Math.exp(THREE.MathUtils.lerp(Math.log(far.dist), Math.log(near.dist), s))
      const closed = clamp((far.dist - dist) / (far.dist - near.dist))
      target = far.target.clone().lerp(near.target, closed)
      const turn = new THREE.Quaternion().setFromUnitVectors(far.dir, near.dir)
      const dir = far.dir.clone().applyQuaternion(new THREE.Quaternion().slerp(turn, smooth(0, 1, s)))
      pos = target.clone().addScaledVector(dir, dist)
      ox = far.ox + (near.ox - far.ox) * s
      oy = far.oy + (near.oy - far.oy) * s
    } else {
      arc = Math.sin(f * Math.PI)
      const side = i % 2 ? 1 : -1
      const pa = a.target.clone().addScaledVector(a.dir, a.dist)
      const pb = b.target.clone().addScaledVector(b.dir, b.dist)
      pos = pa.lerp(pb, f)
      target = a.target.lerp(b.target, f)
      pos.x += arc * side * 9 * calm
      pos.y += arc * 4 * calm
      dist = a.dist + (b.dist - a.dist) * f
      ox = a.ox + (b.ox - a.ox) * f
      oy = a.oy + (b.oy - a.oy) * f
    }

    // Gentle drift and parallax, in proportion to how far away we are
    const scale = dist / 55
    const drift = V(
      (this.mouse.x * 2.4 + Math.sin(this.time * 0.23) * 0.8) * calm,
      (this.mouse.y * 1.5 + Math.cos(this.time * 0.19) * 0.6) * calm,
      0,
    ).multiplyScalar(scale * (1 - wholeness(this.u) * 0.75))
    pos.add(drift.applyQuaternion(this.camera.quaternion))
    // Dragging turns and tilts the whole network when it is all in view
    const whole = wholeness(this.u)
    if (whole > 0.01) {
      pos
        .sub(target)
        .applyAxisAngle(V(0, 1, 0), -this.spin * whole)
        .add(target)
      const tiltAmt = this.tilt * 0.6 * whole
      if (Math.abs(tiltAmt) > 0.001) {
        const fwd = target.clone().sub(pos).normalize()
        const right = new THREE.Vector3().crossVectors(fwd, V(0, 1, 0)).normalize()
        if (right.lengthSq() > 0.1) pos.sub(target).applyAxisAngle(right, tiltAmt).add(target)
      }
    }

    const roll = arc * (i % 2 ? 1 : -1) * 0.16 * calm
    this.camera.position.copy(pos)
    this.camera.up.set(Math.sin(roll), Math.cos(roll), 0)
    this.camera.lookAt(target)
    this.camera.fov = 50 + arc * 20 * calm
    this.camera.setViewOffset(this.width, this.height, ox * this.width, oy * this.height, this.width, this.height)
    this.camera.updateMatrixWorld()
    const boost = this.portrait ? 1.22 : 1
    this.shared.uScale.value =
      ((this.height * this.dpr) / 2 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))) * boost
    return arc
  }

  /* ── life of the network ──────────────────────────────────────── */

  private heartbeat() {
    if (this.time < this.nextPulse) return
    const stage = this.stages[this.activeLayer]
    let wait = 3.4
    if (stage) wait = stage.heartbeat(this.time)
    else if (this.activeLayer === 0) this.overview.wave(this.time)
    else {
      // At the end the passes alternate: forward, then the error flows back
      this.overview.wave(this.time, this.backward)
      this.backward = !this.backward
    }
    this.nextPulse = this.time + wait * (this.reduced ? 3 : 1)
  }

  private enter(layer: number) {
    this.activeLayer = layer
    this.nextPulse = this.time + 0.15
    this.backward = false
    if (layer !== 6 && this.skillGroup >= 0) {
      this.setSkillGroup(-1)
      this.hooks.onSkillGroup(-1)
    }
    if (layer !== 3) this.mixOverride = null
    // Unwind whole turns before the whole network applies its swing limit
    if (layer === 0 || layer === LAST) this.spin = Math.atan2(Math.sin(this.spin), Math.cos(this.spin))
    this.hooks.onLayer(layer)
  }

  private updateStations(dt: number) {
    const active = Math.round(this.u)
    if (active !== this.activeLayer) this.enter(active)

    const step = (layer: number, count: number) => Math.min(count - 1, Math.floor(this.sub[layer] * count))
    const vision = step(2, 4)
    if (vision !== this.visionStep) {
      this.visionStep = vision
      this.nextPulse = this.time + 0.1
      this.hooks.onVisionStep(vision)
    }
    const project = step(4, projects.length)
    if (project !== this.project) {
      this.project = project
      this.hooks.onProject(project)
    }
    const milestone = step(5, milestones.length)
    if (milestone !== this.milestone) {
      this.milestone = milestone
      this.nextPulse = this.time + 0.4
      this.hooks.onMilestone(milestone)
    }

    const auto = this.u < 2.6 ? 0 : clamp(smooth(2.7, 3.0, this.u) * 0.45 + this.sub[3] * 0.75)
    // Follow the slider closely while it is in use, and ease when scroll drives it
    this.mix = damp(this.mix, this.mixOverride ?? auto, this.mixOverride === null ? 3.5 : 18, dt)
    const shown = Math.round((this.mixOverride ?? auto) * 100)
    if (shown !== this.lastMixSent) {
      this.lastMixSent = shown
      this.hooks.onCluster(shown / 100)
    }

    // Momentum after a drag, and a soft return from past the limit
    if (!this.down?.drag) {
      this.spin += this.spinVel * dt
      this.spinVel *= Math.exp(-dt * 2)
      this.tilt += this.tiltVel * dt
      this.tiltVel *= Math.exp(-dt * 3)
      this.tilt = Math.max(-0.6, Math.min(0.6, this.tilt))
      if (wholeness(this.u) > 0.3) this.tilt = damp(this.tilt, 0, 0.5, dt)
    }

    this.stages.forEach((stage, i) => {
      if (!stage) return
      const away = Math.abs(this.u - i)
      // Flying onward passes straight through a layer, so it must clear early
      const passing = this.u > i && i < LAST - 1
      const opacity = passing ? 1 - smooth(0.1, 0.36, away) : 1 - smooth(0.45, 0.95, away)
      stage.group.visible = opacity > 0.005
      stage.fade(opacity)
      stage.update({
        t: this.time,
        dt,
        sub: this.sub[i],
        near: 1 - smooth(0.08, 0.34, away),
        portrait: this.compact(i),
        spin: away < 0.6 ? this.spin : 0,
        width: this.width,
        height: this.height,
      })
    })

    const whole = wholeness(this.u)
    this.overview.net.opacity = whole
    this.overview.net.object.visible = whole > 0.005
    this.overview.net.update(this.time)
    // The fibres and dust belong to the flight between layers
    const inside = smooth(0.55, 1, this.u) * (1 - smooth(LAST - 1, LAST - 0.55, this.u))
    this.fiberMat.uniforms.uOpacity.value = 0.75 * inside
    this.dustLayer.opacity = 0.55 * inside
  }

  private updateLabels() {
    const v = new THREE.Vector3()
    const centre = new THREE.Vector3()
    const skills: { label: Label; x: number; y: number; alpha: number }[] = []
    // Beside a card, tags stay in the free area; under one, anywhere across
    const room = this.stacked ? null : this.area(Math.round(this.u))
    const from = room ? room.x0 - 6 : 4
    const to = room ? room.x1 + 6 : this.width - 4
    for (const label of this.labels) {
      const alpha0 = label.alpha()
      if (alpha0 <= 0.02) {
        label.el.style.visibility = 'hidden'
        continue
      }
      label.owner.updateWorldMatrix(true, false)
      v.copy(label.pos()).applyMatrix4(label.owner.matrixWorld)
      let alpha = alpha0
      if (label.el.classList.contains('tag-skill')) {
        // Names on the far side of the sphere recede
        centre.copy(CENTERS[6])
        const front = (v.distanceTo(this.camera.position) - centre.distanceTo(this.camera.position)) / 15
        alpha *= clamp(0.82 - front * 0.4, 0.46, 1)
      }
      v.project(this.camera)
      let x = ((v.x + 1) / 2) * this.width
      const y = ((1 - v.y) / 2) * this.height
      // Keep the wider tags on screen and off the card
      const left = label.el.classList.contains('tag-left')
      if (left || /tag-(column|note|node|year|answer|mono|skill)/.test(label.el.className)) {
        label.w ||= label.el.offsetWidth
        x = left ? clamp(x, from, to - label.w) : clamp(x, from + label.w / 2, to - label.w / 2)
      }
      label.el.style.visibility = v.z < 1 ? 'visible' : 'hidden'
      label.el.style.opacity = String(alpha)
      label.el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(${left ? '0' : '-50%'}, -50%)`
      if (label.el.classList.contains('tag-skill')) skills.push({ label, x, y, alpha })
    }

    // Where two skill names would sit on each other, the rear one steps back
    const placed: { x: number; y: number; half: number }[] = []
    skills.sort((a, b) => b.alpha - a.alpha)
    for (const { label, x, y, alpha } of skills) {
      label.w ||= label.el.offsetWidth
      const half = label.w / 2 - 8
      const clash = placed.some((p) => Math.abs(p.x - x) < p.half + half + 3 && Math.abs(p.y - y) < 17)
      if (!clash) placed.push({ x, y, half })
      label.shade = (label.shade ?? 1) + ((clash ? 0.06 : 1) - (label.shade ?? 1)) * 0.18
      label.el.style.opacity = String(alpha * label.shade)
    }
  }

  private updateRider(arc: number, dt: number) {
    const head = new THREE.Vector3(
      Math.sin(this.time * 3.1) * 1.1,
      -3.4 + Math.cos(this.time * 4.3) * 0.7,
      -24,
    ).applyMatrix4(this.camera.matrixWorld)
    this.trailPts.unshift(head)
    if (this.trailPts.length > 36) this.trailPts.pop()
    const attr = this.trail.geometry.getAttribute('position') as THREE.BufferAttribute
    for (let i = 0; i < 36; i++) {
      const p = this.trailPts[Math.min(i, this.trailPts.length - 1)]
      attr.setXYZ(i, p.x, p.y, p.z)
    }
    attr.needsUpdate = true
    const strength = this.reduced ? 0 : smooth(0.05, 0.5, arc)
    this.rider.position.copy(head)
    this.rider.material.opacity = strength
    this.rider.visible = strength > 0.01
    ;(this.trail.material as THREE.LineBasicMaterial).opacity = strength
    this.trail.visible = strength > 0.01
    this.fiberMat.uniforms.uWarp.value = this.reduced ? 0 : arc
    this.fiberMat.uniforms.uFlow.value += dt * (0.1 + arc * 0.55)
    if (this.bloom) {
      // Dense layers need less glow than open ones
      const i = clamp(Math.floor(this.u), 0, LAST - 1)
      const base = THREE.MathUtils.lerp(BLOOM[i], BLOOM[i + 1], clamp(this.u - i))
      this.bloom.strength = base + arc * 0.35
    }
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame)
    if (this.paused) {
      this.last = now
      return
    }
    const raw = (now - this.last) / 1000
    const dt = Math.min(0.05, Math.max(0.001, raw))
    this.last = now
    this.time += dt
    this.shared.uTime.value = this.time
    if (!this.reduced && !this.born) this.shared.uReveal.value = Math.min(1.1, this.time / 2.2)

    // Any scroll the tour did not make means the visitor has taken over
    if (this.auto && Math.abs(window.scrollY - this.autoY) > 60) this.setAutopilot(false)
    if (this.auto) {
      const travelling = Math.abs(this.targetU - Math.round(this.targetU)) > 0.01
      this.autoY += dt * window.innerHeight * (travelling ? 0.5 : 0.27)
      window.scrollTo({ top: this.autoY, behavior: 'instant' })
      if (this.autoY >= document.documentElement.scrollHeight - window.innerHeight + 4) this.setAutopilot(false)
    }

    this.readScroll()
    this.glide(now)
    if (this.reduced) {
      // No camera flights: show the nearest layer and cross-fade through the dark
      const k = Math.round(this.targetU)
      if (k !== this.u) {
        if (wholeness(k) < 1 || wholeness(this.u) < 1) this.dim = 0
        this.u = k
      }
      this.dim = damp(this.dim, 1 - smooth(0.2, 0.48, Math.abs(this.targetU - k)), 12, dt)
      this.canvas.style.opacity = this.labelRoot.style.opacity = this.dim.toFixed(3)
    } else this.u = damp(this.u, this.targetU, 5.5, dt)

    if (this.down?.ring) this.down.ring.style.scale = String(ringScale(chargeOf(this.down.t)))

    this.updateStations(dt)
    const arc = this.updateCamera()
    this.updateRider(arc, dt)
    if (this.born || this.time > 0.9) this.heartbeat()
    this.updateLabels()

    // Cards fade as the camera leaves their layer
    this.sections.forEach((el, i) => {
      let vis = 1 - smooth(0.1, 0.6, Math.abs(this.targetU - i))
      if (i === LAST) vis *= 1 - smooth(0, 0.45, this.wrapT)
      if (i === N) vis = smooth(0.5, 0.95, this.wrapT)
      el.style.setProperty('--vis', vis.toFixed(3))
      if (i < N) el.style.setProperty('--sub', this.sub[i].toFixed(3))
    })

    // Card heights settle after fonts load and text changes
    if (this.time - this.lastMeasure > 0.6) {
      this.lastMeasure = this.time
      this.measure()
    }

    if (this.time - this.lastCounter > 0.2) {
      this.lastCounter = this.time
      this.counter.textContent = this.spikes.toLocaleString('en-US')
    }

    // Drop the bloom pass if this device cannot keep up
    if (this.composer && raw > 0.022 && raw < 0.5 && this.time - this.born > 3) this.slowFrames++
    else this.slowFrames = Math.max(0, this.slowFrames - 1)
    if (this.slowFrames > 90) {
      this.composer?.dispose()
      this.composer = null
      this.bloom = null
    }

    if (this.composer) {
      this.camera.layers.set(0)
      this.composer.render()
      this.camera.layers.set(CRISP)
      this.renderer.autoClear = false
      this.renderer.render(this.scene, this.camera)
      this.renderer.autoClear = true
      this.camera.layers.set(0)
    } else {
      this.camera.layers.enableAll()
      this.renderer.render(this.scene, this.camera)
    }
  }
}
