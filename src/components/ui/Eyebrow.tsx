import type { ReactNode } from 'react'

/** The small section label at the top of a card. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="eyebrow">{children}</p>
}
