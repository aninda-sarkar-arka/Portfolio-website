import { Layer } from '../components/layout/Layer'
import { Eyebrow } from '../components/ui/Eyebrow'
import { LAYER, milestones } from '../content'

interface ExperienceProps {
  current: number
  onGo: (layer: number, progress: number) => void
}

export function ExperienceSection({ current, onGo }: ExperienceProps) {
  return (
    <Layer index={LAYER.experience}>
      <article className="card">
        <Eyebrow>Experience and milestones</Eyebrow>
        <div className="deck">
          {milestones.map((m, i) => (
            <div key={m.title} className={i === current ? 'on' : ''}>
              <p className="when">{m.when}</p>
              <h2>{m.title}</h2>
              <p className="kind">{m.role}</p>
              <p>{m.text}</p>
            </div>
          ))}
        </div>
        <div className="steps">
          {milestones.map((m, i) => (
            <button
              key={m.title}
              className={i <= current ? 'lit' : ''}
              aria-label={`${m.when}: ${m.title}`}
              onClick={() => onGo(LAYER.experience, (i + 0.5) / milestones.length)}
            >
              <i />
            </button>
          ))}
        </div>
        <p className="note">Pictured as gradient descent, each checkpoint lower on the loss surface</p>
      </article>
    </Layer>
  )
}
