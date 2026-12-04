import { ArrowUpRightIcon } from '@phosphor-icons/react'
import { Layer } from '../components/layout/Layer'
import { Eyebrow } from '../components/ui/Eyebrow'
import { icon } from '../components/ui/icon'
import { LAYER } from '../content'

const CODE =
  'https://github.com/aninda-sarkar-arka/Unsupervised-Multi-Model-Music-Clustering-Using-Variational-Autoencoders'

interface ClusteringProps {
  /** 0 to 1: how organised the latent space looks */
  value: number
  onChange: (value: number) => void
}

export function ClusteringSection({ value, onChange }: ClusteringProps) {
  const percent = Math.round(value * 100)
  return (
    <Layer index={LAYER.clustering}>
      <article className="card">
        <Eyebrow>Research · unsupervised learning</Eyebrow>
        <h2>Finding patterns in music without labels</h2>
        <p>
          Can a model group songs without being told the genres? I compared four variational autoencoders. Beta-VAE
          clustered the genres best.
        </p>
        <label className="slider" htmlFor="cluster">
          <span>
            Explore the latent space <b>{percent}%</b>
          </span>
          <input
            id="cluster"
            type="range"
            min={0}
            max={100}
            value={percent}
            onChange={(e) => onChange(Number(e.target.value) / 100)}
          />
          <small>Conceptual illustration, not experiment data</small>
        </label>
        <p className="now">Research interests: computer vision, NLP, LLMs and small language models.</p>
        <a className="link" href={CODE} target="_blank" rel="noreferrer">
          View the code <ArrowUpRightIcon {...icon} size={13} />
        </a>
      </article>
    </Layer>
  )
}
