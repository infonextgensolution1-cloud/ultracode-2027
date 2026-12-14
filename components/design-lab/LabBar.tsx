import Link from 'next/link'
import { labOptions } from './data'
import TextSize from './TextSize'

/** Preview bar: switch between options and change text size. Not part of any design. */
export default function LabBar({ current }: { current?: 'a' | 'b' | 'c' }) {
  return (
    <div className="lab-bar">
      <span className="lab-bar__tag">
        <span className="lab-bar__dot" aria-hidden="true" />
        NGMS Design Lab
      </span>
      <TextSize />
      <nav className="lab-bar__links" aria-label="Design options">
        <Link className="lab-bar__link" href="/design-lab">
          Compare
        </Link>
        {labOptions.map((o) => (
          <Link
            key={o.id}
            className="lab-bar__link"
            href={o.href}
            aria-current={current === o.id ? 'page' : undefined}
          >
            {o.id.toUpperCase()} · {o.name}
          </Link>
        ))}
      </nav>
    </div>
  )
}
