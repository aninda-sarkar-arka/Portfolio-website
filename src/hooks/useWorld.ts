import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { layers } from '../content'
import type { Mode } from '../engine/core/theme'
import { World } from '../engine/world'

/**
 * Owns the 3D engine and mirrors what it reports into React state.
 * Attach `canvas`, `labelRoot` and `counter` to their elements.
 */
export function useWorld(mode: Mode) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const labelRoot = useRef<HTMLDivElement>(null)
  const counter = useRef<HTMLElement>(null)
  const world = useRef<World | null>(null)
  const carried = useRef({ spikes: 0, started: false })

  const [active, setActive] = useState(0)
  const [project, setProject] = useState(0)
  const [milestone, setMilestone] = useState(0)
  const [step, setStep] = useState(0)
  const [cluster, setCluster] = useState(0)
  const [group, setGroup] = useState(-1)
  const [auto, setAuto] = useState(false)

  // A change of mode redraws the network on a fresh canvas, at the same place
  useLayoutEffect(() => {
    try {
      const w = new World(
        canvas.current!,
        labelRoot.current!,
        counter.current!,
        {
          onLayer: setActive,
          onProject: setProject,
          onMilestone: setMilestone,
          onVisionStep: setStep,
          onCluster: setCluster,
          onAutopilot: setAuto,
          onSkillGroup: setGroup,
        },
        { mode, instant: carried.current.started, spikes: carried.current.spikes },
      )
      w.setSections(Array.from(document.querySelectorAll<HTMLElement>('[data-layer], [data-loop]')))
      world.current = w
      return () => {
        carried.current = { spikes: w.spikes, started: true }
        w.destroy()
        world.current = null
        setAuto(false)
        setGroup(-1)
      }
    } catch (err) {
      // No WebGL: the page still reads as a normal portfolio.
      console.warn(err)
      document.documentElement.classList.add('no-gl')
    }
  }, [mode])

  /** Scroll to a section, optionally part of the way through it. */
  const go = useCallback((i: number, p = 0) => {
    if (world.current) world.current.goTo(i, p)
    else document.getElementById(layers[i % layers.length].id)?.scrollIntoView()
  }, [])

  const chooseCluster = (value: number) => {
    setCluster(value)
    world.current?.setCluster(value)
  }

  const chooseGroup = (next: number) => {
    setGroup(next)
    world.current?.setSkillGroup(next)
  }

  return {
    refs: { canvas, labelRoot, counter },
    world,
    state: { active, project, milestone, step, cluster, group, auto },
    go,
    chooseCluster,
    chooseGroup,
  }
}
