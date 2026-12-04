import { CheckIcon } from '@phosphor-icons/react'
import { Layer } from '../components/layout/Layer'
import { Eyebrow } from '../components/ui/Eyebrow'
import { icon } from '../components/ui/icon'
import { Meter } from '../components/ui/Meter'
import { Stats } from '../components/ui/Stats'
import { LAYER, visionSteps } from '../content'

interface ResearchProps {
  /** which part of the EdgeNetV4 story the scroll is on */
  step: number
  /** true while this section is on screen */
  visible: boolean
}

export function ResearchSection({ step, visible }: ResearchProps) {
  return (
    <Layer index={LAYER.research}>
      <article className="card vision">
        <Eyebrow>Research · undergraduate thesis</Eyebrow>
        <h2>EdgeNetV4: three predictions, one model</h2>
        <p className="status">
          <i aria-hidden="true">
            <CheckIcon {...icon} size={10} />
          </i>
          Accepted at IEEE ICCIT 2026
        </p>
        <div className="deck">
          {visionSteps.map((v, i) => (
            <div key={v.title} className={i === step ? 'on' : ''}>
              <h3>{v.title}</h3>
              <p>{v.text}</p>
            </div>
          ))}
        </div>
        <Meter
          next={step < visionSteps.length - 1 ? `Scroll for ${visionSteps[step + 1].short}` : 'Scroll on to clustering'}
        />
        <Stats run={visible} />
        <p className="note">
          Illustration, not model output. Benchmark: 21,344 images from MVTec AD, Casting Product and Magnetic Tile.
        </p>
      </article>
    </Layer>
  )
}
