import { Layer } from '../components/layout/Layer'
import { Eyebrow } from '../components/ui/Eyebrow'
import { LAYER, skillGroups } from '../content'

interface SkillsProps {
  /** selected group, or -1 for none */
  group: number
  onSelect: (group: number) => void
}

export function SkillsSection({ group, onSelect }: SkillsProps) {
  return (
    <Layer index={LAYER.skills}>
      <article className="card">
        <Eyebrow>Skills</Eyebrow>
        <h2>What I work with</h2>
        <p>Tap a group to light it up, or drag the sphere.</p>
        <div className="filters">
          {skillGroups.map((g, i) => (
            <button key={g.key} aria-pressed={group === i} onClick={() => onSelect(group === i ? -1 : i)}>
              {g.name}
            </button>
          ))}
        </div>
        <ul className="skill-list">
          {skillGroups.map((g) => (
            <li key={g.key}>
              <b>{g.name}:</b> {g.items.join(', ')}
            </li>
          ))}
        </ul>
      </article>
    </Layer>
  )
}
