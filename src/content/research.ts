// Research numbers, the EdgeNetV4 scroll story and the research entries on the summary page.

export const research = {
  stats: [
    { value: 0.957, decimals: 3, suffix: '', label: 'test macro F1' },
    { value: 99.3, decimals: 1, suffix: '%', label: 'binary accuracy' },
    { value: 99.97, decimals: 2, suffix: '%', label: 'product accuracy' },
    { value: 20, decimals: 0, suffix: ' ms', prefix: '<', label: 'per image' },
  ],
}

/** What scrolling walks through in EdgeNetV4. `short` is used in "Scroll for ...". */
export const visionSteps = [
  {
    title: 'Three questions, three models?',
    short: 'the problem',
    text: 'Checking parts by hand is manual work. Each part needs three answers, and a separate model for each adds complexity.',
  },
  {
    title: 'Learn once, use across tasks',
    short: 'the idea',
    text: 'EdgeNetV4 reads each image once through a shared backbone, building from simple edges to larger patterns with MBConv-SE blocks.',
  },
  {
    title: 'One forward pass, three predictions',
    short: 'the three answers',
    text: 'Three heads share the backbone to predict defect presence, defect type and product. The type head also reads three backbone depths.',
  },
  {
    title: 'Not just what, but where',
    short: 'where it looked',
    text: 'In the DefectVision web app, a Grad-CAM++ heatmap highlights the image regions that influenced each prediction.',
  },
]

export const studies = [
  {
    name: 'EdgeNetV4, undergraduate thesis',
    text: 'One network answers three quality checks on factory parts: defective or not, which defect and which product.',
    numbers: true,
    result: 'Accepted at IEEE ICCIT 2026',
    link: '',
  },
  {
    name: 'Music clustering with variational autoencoders',
    text: 'Compared four autoencoders for grouping music by genre without labels. Beta-VAE did best.',
    numbers: false,
    result: '',
    link: 'https://github.com/aninda-sarkar-arka/Unsupervised-Multi-Model-Music-Clustering-Using-Variational-Autoencoders',
  },
]
