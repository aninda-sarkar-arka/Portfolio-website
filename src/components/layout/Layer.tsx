import type { ReactNode } from 'react'
import { layers } from '../../content'

/** One scroll stop: a tall section with a sticky stage that holds the words. */
export function Layer({ index, children, foot }: { index: number; children: ReactNode; foot?: ReactNode }) {
  const l = layers[index]
  return (
    <section data-layer id={l.id} className={`layer layer-${l.id} side-${l.side}`} aria-label={l.name}>
      <div className="stage">
        <div className="fader">{children}</div>
        {foot}
      </div>
    </section>
  )
}
