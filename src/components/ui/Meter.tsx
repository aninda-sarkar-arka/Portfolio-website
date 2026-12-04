import { ArrowDownIcon } from '@phosphor-icons/react'
import { icon } from './icon'

/** Shows how far the scroll has come inside a section, and what comes next. */
export function Meter({ next }: { next: string }) {
  return (
    <div className="meter">
      <span aria-hidden="true">
        <i />
      </span>
      <p>
        {next}{' '}
        <b aria-hidden="true">
          <ArrowDownIcon {...icon} size={12} />
        </b>
      </p>
    </div>
  )
}
