// Numbers you may want to tune.

/** Glow strength for each scroll stop, in the order of `layers` in content/navigation.ts. */
export const BLOOM = [0.62, 0.55, 0.45, 0.28, 0.4, 0.5, 0.6, 0.62]

/** Card under the picture instead of beside it. Must match styles/responsive/stacked.css. */
export const STACKED = '(max-width: 599px), (max-aspect-ratio: 11/10)'
/** Below this many free pixels, a layer uses its compact drawing. */
export const COMPACT = 600

/** How far one dragged pixel turns things. No hard spin limit — the network spins freely. */
export const TURN_PER_PX = 0.008
export const SPIN_LIMIT = Math.PI * 10
