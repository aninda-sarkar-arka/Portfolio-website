import { profile } from '../../content'

/** Appears only once `profile.cv` has a link. */
export function CvLink({ className }: { className: string }) {
  if (!profile.cv) return null
  return (
    <a className={className} href={profile.cv} target="_blank" rel="noreferrer">
      Download CV
    </a>
  )
}
