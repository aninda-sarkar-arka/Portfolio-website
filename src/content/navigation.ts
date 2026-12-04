// Scroll stops, header menu and the facts row on the first screen.

/** One entry per scroll stop. `side` is where the text card sits on wide screens. */
export const layers = [
  { id: 'input', name: 'Home', side: 'left' },
  { id: 'origin', name: 'About', side: 'right' },
  { id: 'research', name: 'Research', side: 'left' },
  { id: 'latent', name: 'Clustering', side: 'right' },
  { id: 'builds', name: 'Projects', side: 'left' },
  { id: 'path', name: 'Experience', side: 'left' },
  { id: 'skills', name: 'Skills', side: 'right' },
  { id: 'contact', name: 'Contact', side: 'left' },
] as const

/** Position of each section in `layers`, so sections are named rather than numbered. */
export const LAYER = {
  home: 0,
  about: 1,
  research: 2,
  clustering: 3,
  projects: 4,
  experience: 5,
  skills: 6,
  contact: 7,
} as const

/** The header shortcuts. `covers` lists the scroll stops each one stands for. */
export const menu = [
  { name: 'About', layer: LAYER.about, covers: [LAYER.about] },
  { name: 'Research', layer: LAYER.research, covers: [LAYER.research, LAYER.clustering] },
  { name: 'Projects', layer: LAYER.projects, covers: [LAYER.projects] },
  { name: 'Experience', layer: LAYER.experience, covers: [LAYER.experience] },
  { name: 'Skills', layer: LAYER.skills, covers: [LAYER.skills] },
  { name: 'Contact', layer: LAYER.contact, covers: [LAYER.contact] },
]

/** The work at a glance, along the bottom of the first screen on wide windows. */
export const facts = [
  { label: 'Research', value: 'EdgeNetV4, multi-task defect detection', layer: LAYER.research },
  { label: 'Built', value: 'EasyApply, Sheba, FlatFinder and more', layer: LAYER.projects },
  { label: 'Researching at', value: 'ELITE Research Lab, Student Researcher', layer: LAYER.experience },
  { label: 'Working at', value: 'Prime Pursuit Properties, Product and Marketing', layer: LAYER.experience },
]
