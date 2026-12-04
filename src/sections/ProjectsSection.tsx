import { ArrowUpRightIcon } from '@phosphor-icons/react'
import { Layer } from '../components/layout/Layer'
import { Eyebrow } from '../components/ui/Eyebrow'
import { icon } from '../components/ui/icon'
import { Meter } from '../components/ui/Meter'
import { LAYER, projects } from '../content'

/** One card whose contents change as the scroll moves from project to project. */
export function ProjectsSection({ current }: { current: number }) {
  return (
    <Layer index={LAYER.projects}>
      <article className="card">
        <Eyebrow>Projects</Eyebrow>
        <div className="deck">
          {projects.map((p, i) => (
            <div key={p.name} className={i === current ? 'on' : ''}>
              <p className="kind">{p.kind}</p>
              <h2>{p.name}</h2>
              <p>{p.text}</p>
              <p className="role">
                <b>My part</b> {p.role}
              </p>
              <ul className="chips">
                {p.stack.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              {p.link && (
                <a className="link" href={p.link} target="_blank" rel="noreferrer">
                  {p.linkLabel} <ArrowUpRightIcon {...icon} size={13} />
                </a>
              )}
            </div>
          ))}
        </div>
        <Meter
          next={current < projects.length - 1 ? `Scroll for ${projects[current + 1].name}` : 'Scroll on to experience'}
        />
      </article>
    </Layer>
  )
}
