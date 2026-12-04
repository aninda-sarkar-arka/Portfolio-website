import { facts } from '../../content'

/** The work at a glance, along the bottom of the first screen on wide windows. */
export function Facts({ onPick }: { onPick?: (layer: number) => void }) {
  return (
    <div className="facts">
      {facts.map((f) => (
        <button key={f.label} onClick={() => onPick?.(f.layer)}>
          <span>{f.label}</span>
          <strong>{f.value}</strong>
        </button>
      ))}
    </div>
  )
}
