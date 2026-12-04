import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react'

const NAME = ['Aninda', 'Sarkar', 'Arka']

/**
 * The name arrives the way a signal crosses a network: each letter starts as a
 * handful of neurons, fires, and fills in. Tapping the name runs it again.
 * While visible, it replays automatically every 10 seconds.
 */
export function Name({ live }: { live: boolean }) {
  const [run, setRun] = useState(live ? 1 : 0)
  const [firing, setFiring] = useState(live)
  const ref = useRef<HTMLHeadingElement>(null)
  const last = NAME.join('').length - 1
  let i = 0

  useEffect(() => {
    if (!live) return
    let visible = true
    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0].isIntersecting
      },
      { threshold: 0.1 },
    )
    if (ref.current) observer.observe(ref.current)
    const id = setInterval(() => {
      if (!visible) return
      setRun((r) => r + 1)
      setFiring(true)
    }, 10000)
    return () => {
      clearInterval(id)
      observer.disconnect()
    }
  }, [live])

  return (
    <h1
      ref={ref}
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
