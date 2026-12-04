import type * as THREE from 'three'
import type { Mode } from './core/theme'

/** What the engine reports back to the page. */
export interface Hooks {
  onLayer(i: number): void
  onProject(i: number): void
  onMilestone(i: number): void
  onVisionStep(i: number): void
  onCluster(v: number): void
  onAutopilot(on: boolean): void
  onSkillGroup(i: number): void
}

export interface Options {
  mode: Mode
  /** skip the opening reveal, used when only the mode changed */
  instant?: boolean
  spikes?: number
}

/** A pointer that is currently down. */
export interface Press {
  id: number
  x: number
  y: number
  t: number
  moved: number
  lastX: number
  lastY: number
  drag: boolean
  onTag: boolean
  trail: { t: number; x: number; y: number }[]
  ring: HTMLElement | null
}

/** Where the camera sits for one scroll stop. */
export interface Pose {
  target: THREE.Vector3
  dir: THREE.Vector3
  dist: number
  ox: number
  oy: number
}
