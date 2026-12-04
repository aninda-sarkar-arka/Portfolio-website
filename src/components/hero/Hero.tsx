import { ArrowUpRightIcon } from '@phosphor-icons/react'
import { now } from '../../content'
import { CvLink } from '../ui/CvLink'
import { icon } from '../ui/icon'
import { Name } from './Name'

interface HeroProps {
  onWork?: () => void
  onTour?: () => void
  onNews?: () => void
}

/** The opening screen. A second copy sits at the end so the scroll can loop. */
export function Hero({ onWork, onTour, onNews }: HeroProps) {
  return (
    <div className="hero">
      <button className="news" onClick={onNews}>
        <i aria-hidden="true" />
        EdgeNetV4 accepted at IEEE ICCIT 2026
        <ArrowUpRightIcon {...icon} size={12} />
      </button>
      <Name live={!!onWork} />
      <p className="lede">I build software products and explore intelligent systems.</p>
      <ul className="meta">
        {now.map((r) => (
          <li key={r.title}>
            {r.title}, {r.where.split(',')[0]}
          </li>
        ))}
      </ul>
      <div className="actions">
        <button className="primary" onClick={onWork}>
          Explore my work
        </button>
        <button className="ghost" onClick={onTour}>
          Take a guided tour
        </button>
        <CvLink className="ghost" />
      </div>
      <p className="scroll-cue">
        <i /> Scroll to explore the network
      </p>
      <p className="touch-hint">Tap anywhere to fire a neuron. Hold for a bigger burst.</p>
    </div>
  )
}
