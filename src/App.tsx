import { useEffect, useState } from 'react'
import { Header } from './components/layout/Header'
import { Summary } from './components/summary/Summary'
import { LAYER, layers } from './content'
import { useMode } from './hooks/useMode'
import { useWorld } from './hooks/useWorld'
import { AboutSection } from './sections/AboutSection'
import { ClusteringSection } from './sections/ClusteringSection'
import { ContactSection } from './sections/ContactSection'
import { ExperienceSection } from './sections/ExperienceSection'
import { HomeSection } from './sections/HomeSection'
import { LoopSection } from './sections/LoopSection'
import { ProjectsSection } from './sections/ProjectsSection'
import { ResearchSection } from './sections/ResearchSection'
import { SkillsSection } from './sections/SkillsSection'

/** Puts the page together. Each section lives in src/sections. */
export default function App() {
  // useMode comes first: the page colours must be set before the engine is built
  const { mode, toggleMode } = useMode()
  const { refs, world, state, go, chooseCluster, chooseGroup } = useWorld(mode)

  const [sound, setSound] = useState(false)
  // A link ending in #summary opens straight on the one-page summary
  const [summary, setSummary] = useState(() => window.location.hash === '#summary')

  // The network rests while the summary covers it
  useEffect(() => {
    world.current?.setPaused(summary)
  }, [world, summary, mode])

  const openSummary = () => {
    world.current?.setAutopilot(false)
    setSummary(true)
  }

  const toggleSound = () => {
    world.current?.setSound(!sound)
    setSound(!sound)
  }

  return (
    <>
      <canvas key={mode} ref={refs.canvas} className="world" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />
      <div ref={refs.labelRoot} className="labels" />

      <Header
        active={state.active}
        mode={mode}
        auto={state.auto}
        sound={sound}
        onGo={go}
        onSummary={openSummary}
        onToggleTour={() => world.current?.setAutopilot(!state.auto)}
        onToggleSound={toggleSound}
        onToggleMode={toggleMode}
      />

      <p className={`hint ${state.active === LAYER.home ? '' : 'gone'}`}>
        Click anywhere to fire a neuron. Hold longer for a bigger burst.
      </p>

      <main>
        <HomeSection onWork={openSummary} onTour={() => world.current?.setAutopilot(true)} onGo={go} />
        <AboutSection />
        <ResearchSection step={state.step} visible={state.active === LAYER.research} />
        <ClusteringSection value={state.cluster} onChange={chooseCluster} />
        <ProjectsSection current={state.project} />
        <ExperienceSection current={state.milestone} onGo={go} />
        <SkillsSection group={state.group} onSelect={chooseGroup} />
        <ContactSection
          counterRef={refs.counter}
          onForwardPass={() => world.current?.forwardPass()}
          onLoop={() => go(layers.length)}
        />
        <LoopSection />
      </main>

      <Summary open={summary} onClose={() => setSummary(false)} />
    </>
  )
}
