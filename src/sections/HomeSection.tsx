import { Facts } from '../components/hero/Facts'
import { Hero } from '../components/hero/Hero'
import { Layer } from '../components/layout/Layer'
import { LAYER } from '../content'

interface HomeProps {
  onWork: () => void
  onTour: () => void
  onGo: (layer: number) => void
}

export function HomeSection({ onWork, onTour, onGo }: HomeProps) {
  return (
    <Layer index={LAYER.home} foot={<Facts onPick={onGo} />}>
      <Hero onWork={onWork} onTour={onTour} onNews={() => onGo(LAYER.research)} />
    </Layer>
  )
}
