import { useLayoutEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Mode } from '../engine/core/theme'

const STORAGE_KEY = 'arka-mode'

const savedMode = (): Mode => {
  try {
    if (window.matchMedia('(max-width: 768px)').matches) return 'day'
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved === 'night' ? 'night' : 'day'
  } catch {
    return 'day'
  }
}

/** Night or day. Opens in day mode and remembers the visitor's choice. */
export function useMode() {
  const [mode, setMode] = useState<Mode>(savedMode)

  useLayoutEffect(() => {
    document.documentElement.dataset.mode = mode
  }, [mode])

  const toggleMode = () => {
    const next: Mode = mode === 'day' ? 'night' : 'day'
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* private browsing: the choice just lasts for this visit */
    }
    const apply = () => flushSync(() => setMode(next))
    const doc = document as Document & { startViewTransition?: (update: () => void) => unknown }
    if (doc.startViewTransition) doc.startViewTransition(apply)
    else apply()
  }

  return { mode, toggleMode }
}
