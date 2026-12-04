import { Layer } from '../components/layout/Layer'
import { Eyebrow } from '../components/ui/Eyebrow'
import { LAYER } from '../content'

export function AboutSection() {
  return (
    <Layer index={LAYER.about}>
      <article className="card">
        <Eyebrow>About me</Eyebrow>
        <h2>Building at the intersection of software and AI</h2>
        <p>
          I'm a Computer Science graduate from BRAC University, with a strong interest in building software products
          and exploring how AI can solve practical problems. My work spans full-stack development, applied machine
          learning, and computer vision.
        </p>
        <p>
          I enjoy being involved in the entire product journey: understanding a problem, shaping an idea, building a
          solution, and improving it through feedback. Whether I'm developing a web application or exploring a research
          question, I like turning ideas into things that actually work.
        </p>
        <p className="note">One artificial neuron, representing the building blocks of intelligence.</p>
      </article>
    </Layer>
  )
}
