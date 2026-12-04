import { Fragment, useState, type CSSProperties } from 'react'

const NAME = ['Aninda', 'Sarkar', 'Arka']

/**
 * The name arrives the way a signal crosses a network: each letter starts as a
 * handful of neurons, fires, and fills in. Tapping the name runs it again.
 */
export function Name({ live }: { live: boolean }) {
  const [run, setRun] = useState(live ? 1 : 0)
  const [firing, setFiring] = useState(live)
  const last = NAME.join('').length - 1
  let i = 0

  return (
    <h1
      aria-label={NAME.join(' ')}
      className={firing ? 'firing' : ''}
      onClick={() => {
        if (!live) return
        setRun((r) => r + 1)
        setFiring(true)
      }}
      onAnimationEnd={(e) => {
        if (e.animationName === 'wake' && (e.target as HTMLElement).dataset.i === String(last)) setFiring(false)
      }}
    >
      {NAME.map((word) => (
        <Fragment key={word}>
          <span className="word" aria-hidden="true">
            {[...word].map((ch) => {
              const n = i++
              return (
                <span key={`${run}-${n}`} className="ch" data-i={n} style={{ '--i': n } as CSSProperties}>
                  {ch}
                </span>
              )
            })}
          </span>{' '}
        </Fragment>
      ))}
    </h1>
  )
}
