import { Facts } from '../components/hero/Facts'
import { Hero } from '../components/hero/Hero'

/** A still copy of the first screen after the last section, so scrolling can wrap round to the start. */
export function LoopSection() {
  return (
    <section data-loop className="layer layer-loop side-left" aria-hidden="true" inert>
      <div className="stage">
        <div className="fader">
          <Hero />
        </div>
        <Facts />
      </div>
    </section>
  )
}
