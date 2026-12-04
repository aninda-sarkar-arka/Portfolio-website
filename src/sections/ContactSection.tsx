import { useState, type Ref } from 'react'
import { ArrowClockwiseIcon } from '@phosphor-icons/react'
import { Layer } from '../components/layout/Layer'
import { CvLink } from '../components/ui/CvLink'
import { Eyebrow } from '../components/ui/Eyebrow'
import { icon } from '../components/ui/icon'
import { LAYER, profile } from '../content'

interface ContactProps {
  /** the 3D engine writes the spike count into this element */
  counterRef: Ref<HTMLElement>
  onForwardPass: () => void
  onLoop: () => void
}

export function ContactSection({ counterRef, onForwardPass, onLoop }: ContactProps) {
  const [copied, setCopied] = useState<'idle' | 'yes' | 'no'>('idle')

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied('yes')
    } catch {
      setCopied('no')
    }
    window.setTimeout(() => setCopied('idle'), 2400)
  }

  return (
    <Layer index={LAYER.contact}>
      <div className="contact card">
        <Eyebrow>Get in touch</Eyebrow>
        <h2>Send a signal</h2>
        <p>Got an idea, a research opportunity or a project in AI and software? I'd love to hear about it.</p>
        <div className="email">
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
          <button onClick={copyEmail} aria-live="polite">
            {copied === 'yes' ? 'Copied' : copied === 'no' ? 'Select and copy' : 'Copy email'}
          </button>
        </div>
        <div className="actions">
          <a className="ghost" href={profile.linkedin} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          <a className="ghost" href={profile.github} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <CvLink className="ghost" />
          <button className="primary" onClick={onForwardPass}>
            Run a forward pass
          </button>
        </div>
        <p className="fired">
          <b ref={counterRef}>0</b> spikes fired on the way here.
        </p>
        <button className="restart" onClick={onLoop}>
          Keep scrolling to loop back. There's always another connection. <ArrowClockwiseIcon {...icon} size={13} />
        </button>
      </div>
    </Layer>
  )
}
