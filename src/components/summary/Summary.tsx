import { useEffect, useRef, type ReactNode } from 'react'
import { ArrowUpRightIcon, XIcon } from '@phosphor-icons/react'
import { education, now, profile, projects, research, skillGroups, studies } from '../../content'

function Out({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="link" href={href} target="_blank" rel="noreferrer">
      {children} <ArrowUpRightIcon size={13} weight="bold" aria-hidden="true" />
    </a>
  )
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="block">
      <h3>{title}</h3>
      <div>{children}</div>
    </section>
  )
}

/**
 * Everything on one plain page, for someone with a minute to spare: what Arka
 * does now, what he has researched and built, and his part in each.
 */
export function Summary({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      d.showModal()
      d.scrollTop = 0
    } else if (!open && d.open) d.close()
    document.documentElement.classList.toggle('summary-open', open)
    return () => document.documentElement.classList.remove('summary-open')
  }, [open])

  return (
    <dialog
      ref={ref}
      className="summary"
      aria-labelledby="summary-name"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="sheet">
        <header>
          <div>
            <h2 id="summary-name">{profile.name}</h2>
            <p>{profile.line}</p>
          </div>
          <button className="close" onClick={onClose} aria-label="Close the summary">
            <XIcon size={18} weight="bold" aria-hidden="true" />
          </button>
        </header>

        <div className="actions">
          <a className="primary" href={`mailto:${profile.email}`}>
            Email me
          </a>
          <a className="ghost" href={profile.linkedin} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          <a className="ghost" href={profile.github} target="_blank" rel="noreferrer">
            GitHub
          </a>
          {profile.cv && (
            <a className="ghost" href={profile.cv} target="_blank" rel="noreferrer">
              Download CV
            </a>
          )}
        </div>

        <Block title="Now">
          {now.map((r) => (
            <article key={r.title}>
              <h4>{r.title}</h4>
              <p>{r.where}</p>
            </article>
          ))}
        </Block>

        <Block title="Research">
          {studies.map((s) => (
            <article key={s.name}>
              <h4>{s.name}</h4>
              <p>{s.text}</p>
              {s.numbers && (
                <dl className="numbers">
                  {research.stats.map((n) => (
                    <div key={n.label}>
                      <dd>
                        {n.prefix}
                        {n.value.toFixed(n.decimals)}
                        {n.suffix}
                      </dd>
                      <dt>{n.label}</dt>
                    </div>
                  ))}
                </dl>
              )}
              {s.result && <p className="result">{s.result}</p>}
              {s.link && <Out href={s.link}>View the code</Out>}
            </article>
          ))}
        </Block>

        <Block title="Built">
          {projects.map((p) => (
            <article key={p.name}>
              <h4>{p.name}</h4>
              <p>{p.text}</p>
              <p className="why">
                <b>Why</b> {p.why}
              </p>
              <p className="role">
                <b>My part</b> {p.role}
              </p>
              <p className="stack">{p.stack.join(', ')}</p>
              {p.link && <Out href={p.link}>{p.linkLabel}</Out>}
            </article>
          ))}
        </Block>

        <Block title="Skills">
          {skillGroups.map((g) => (
            <article key={g.key}>
              <h4>{g.name}</h4>
              <p>{g.items.join(', ')}</p>
            </article>
          ))}
        </Block>

        <Block title="Education and activities">
          {education.map((e) => (
            <article key={e.title}>
              <h4>{e.title}</h4>
              <p>{e.text}</p>
            </article>
          ))}
        </Block>
      </div>
    </dialog>
  )
}
