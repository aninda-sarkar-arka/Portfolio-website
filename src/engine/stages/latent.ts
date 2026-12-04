import * as THREE from 'three'
import { COLORS, Graph, NeuralLayer, rng, type Rand } from '../core/layer'
import { latentFragment, latentVertex } from '../core/shaders'
import { isDay, theme } from '../core/theme'
import { V, smooth, type Stage } from './common'

function unit(r: Rand) {
  const z = r() * 2 - 1
  const a = r() * Math.PI * 2
  const s = Math.sqrt(1 - z * z)
  return V(s * Math.cos(a), s * Math.sin(a), z)
}

/** A cloud of unlabelled points that sorts itself into clusters. */
export function latentStage(shared: Record<string, THREE.IUniform>, count: number, mix: () => number): Stage {
  const r = rng(21)
  const centers = [V(-14, 6, 3), V(0, 13, -9), V(14, 6, 5), V(-11, -8, -7), V(3, -2, 12), V(11, -11, -5)]
  const hues = isDay()
    ? ['#6b645a', '#11796f', '#c46200', '#3a5fa6', '#a2492a', '#4c7a3e']
    : ['#dde2ec', '#67c4bb', '#ffae4d', '#8aa9e0', '#d98f6c', '#a7c79b']
  const palette = hues.map((c) => new THREE.Color(c))
  const start = new Float32Array(count * 3)
  const end = new Float32Array(count * 3)
  const col = new Float32Array(count * 3)
  const seed = new Float32Array(count)
  const gauss = () => Math.sqrt(-2 * Math.log(r() + 1e-6)) * Math.cos(2 * Math.PI * r())
  for (let i = 0; i < count; i++) {
    const k = i % centers.length
    unit(r)
      .multiplyScalar(Math.cbrt(r()) * 20)
      .toArray(start, i * 3)
    centers[k]
      .clone()
      .add(V(gauss(), gauss(), gauss()).multiplyScalar(1.55))
      .toArray(end, i * 3)
    palette[k].toArray(col, i * 3)
    seed[i] = r()
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(start, 3))
  geo.setAttribute('aEnd', new THREE.BufferAttribute(end, 3))
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))

  const material = new THREE.ShaderMaterial({
    vertexShader: latentVertex,
    fragmentShader: latentFragment,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: theme.blending,
    uniforms: { ...shared, uMix: { value: 0 }, uOpacity: { value: 1 }, uAlpha: { value: isDay() ? 0.9 : 0.52 } },
  })
  const cloud = new THREE.Points(geo, material)
  cloud.frustumCulled = false

  // Cluster centroids, which appear as the points settle
  const g = new Graph()
  const ids = centers.map((p) => g.node(p.clone(), 1.8, COLORS.pale))
  ids.forEach((a, i) => {
    g.link(a, ids[(i + 1) % ids.length])
    g.link(a, ids[(i + 2) % ids.length])
  })
  const net = new NeuralLayer(g, shared, { alpha: 0.1, speed: 22, decay: 0.55, segments: 10 })

  const group = new THREE.Group()
  group.add(cloud, net.object)
  let alpha = 1

  return {
    group,
    net: () => net,
    box: (portrait) => (portrait ? [38, 36] : [42, 36]),
    update: (f) => {
      group.rotation.y = f.t * 0.07 + f.spin
      material.uniforms.uMix.value = mix()
      material.uniforms.uOpacity.value = alpha
      net.opacity = alpha * smooth(0.35, 0.9, mix())
      net.update(f.t)
    },
    fade: (o) => {
      alpha = o
    },
    heartbeat: (t) => {
      net.fire(Math.floor(Math.random() * net.count), t, 0.9)
      return 1.5
    },
  }
}
