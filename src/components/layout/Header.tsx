import { useEffect, useRef } from 'react'
import {
  ListBulletsIcon,
  MoonIcon,
  PlayIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  StopIcon,
  SunIcon,
} from '@phosphor-icons/react'
import { menu, profile } from '../../content'
import type { Mode } from '../../engine/core/theme'
import { icon } from '../ui/icon'

interface HeaderProps {
  /** index of the scroll stop on screen */
  active: number
  mode: Mode
  auto: boolean
  sound: boolean
  onGo: (layer: number) => void
  onSummary: () => void
  onToggleTour: () => void
  onToggleSound: () => void
  onToggleMode: () => void
}

export function Header(props: HeaderProps) {
  const { active, mode, auto, sound, onGo, onSummary, onToggleTour, onToggleSound, onToggleMode } = props
  const nav = useRef<HTMLElement>(null)
  const current = menu.findIndex((m) => m.covers.some((layer) => layer === active))

  // On a narrow screen the menu scrolls sideways, so keep the current name in view
  useEffect(() => {
    const bar = nav.current
    const item = bar?.children[Math.max(0, current)] as HTMLElement | undefined
    if (!bar || !item || bar.scrollWidth <= bar.clientWidth) return
    bar.scrollTo({ left: item.offsetLeft - (bar.clientWidth - item.offsetWidth) / 2, behavior: 'smooth' })
  }, [current])

  return (
    <header className="hud top">
      <button className="mark" onClick={() => onGo(0)} aria-label="Back to the start">
        {profile.short}
        <span>.net</span>
      </button>

      <nav ref={nav} className="menu" aria-label="Sections">
        {menu.map((m, i) => (
          <button
            key={m.name}
            className={i === current ? 'on' : ''}
            aria-current={i === current ? 'true' : undefined}
            onClick={() => onGo(m.layer)}
          >
            {m.name}
          </button>
        ))}
      </nav>

      <div className="controls">
        <button className="tool brief" aria-haspopup="dialog" onClick={onSummary}>
          <ListBulletsIcon {...icon} />
          <span>Summary</span>
        </button>
        <button
          className="tool tour"
          aria-pressed={auto}
          aria-label={auto ? 'Stop the auto tour' : 'Start the auto tour'}
          onClick={onToggleTour}
        >
          {auto ? <StopIcon {...icon} /> : <PlayIcon {...icon} />}
          <span>{auto ? 'Stop' : 'Tour'}</span>
        </button>
        <button
          className="tool sound"
          aria-pressed={sound}
          aria-label={sound ? 'Turn sound off' : 'Turn sound on'}
          onClick={onToggleSound}
        >
          {sound ? <SpeakerHighIcon {...icon} /> : <SpeakerSlashIcon {...icon} />}
        </button>
        <button
          className="mode"
          role="switch"
          aria-checked={mode === 'day'}
          aria-label="Day mode"
          title={mode === 'day' ? 'Switch to night mode' : 'Switch to day mode'}
          onClick={onToggleMode}
        >
          <i aria-hidden="true" />
          <MoonIcon {...icon} className="moon" />
          <SunIcon {...icon} className="sun" />
        </button>
      </div>
    </header>
  )
}
