import { useEffect, useRef, useState } from 'react'
import { research } from '../../content'

/** Research numbers count up the first time the visitor arrives. */
export function Stats({ run }: { run: boolean }) {
  const [k, setK] = useState(1)
  const done = useRef(false)

  useEffect(() => {
    if (!run || done.current) return
    done.current = true
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t0 = performance.now()
    let raf = 0
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 1400)
      setK(1 - (1 - p) ** 3)
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(raf)
      setK(1)
    }
  }, [run])

  return (
    <dl className="stats">
      {research.stats.map((s) => (
        <div key={s.label}>
          <dd>
            {s.prefix}
            {(s.value * (s.prefix ? 1 : k)).toFixed(s.decimals)}
            {s.suffix}
          </dd>
          <dt>{s.label}</dt>
        </div>
      ))}
    </dl>
  )
}
