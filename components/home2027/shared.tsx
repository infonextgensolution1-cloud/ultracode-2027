import Image from 'next/image'
import type { CSSProperties, ReactNode } from 'react'

// Shared bits for the 2027 homepage (components/home2027/*). Every class is
// prefixed "ngx-" and styled in app/(site)/homepage-2027.css, scoped to .ngx.

export type Photo = { src: string; caption: string }

/** Staggered reveal delay: <li data-reveal style={d(i)}> */
export const d = (i: number): CSSProperties => ({ ['--d' as string]: `${Math.min(i, 8) * 60}ms` }) as CSSProperties

/** Keep local HostAfrica media API images out of the Next.js optimiser. */
export const needsUnoptimized = (src: string) =>
  src.startsWith('/api/media/') || src.includes('images.unsplash.com')

export const pad = (n: number) => String(n).padStart(2, '0')

export function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={`ngx-arrow ${className}`}>
      <path d="M4 12 12 4M5.5 4H12v6.5" />
    </svg>
  )
}

/** Section header in the "spec sheet" style: index · label rule, then the headline. */
export function SectionHead({
  index,
  label,
  id,
  title,
  accent,
  sub,
  aside,
  tone = 'dark',
}: {
  index: string
  label: string
  id: string
  title: ReactNode
  accent?: ReactNode
  sub?: ReactNode
  aside?: ReactNode
  tone?: 'dark' | 'light'
}) {
  return (
    <div className={`ngx-head ngx-head--${tone}`} data-reveal>
      <p className="ngx-label">
        <span className="ngx-label__i">{index}</span>
        <span className="ngx-label__t">{label}</span>
      </p>
      <div className="ngx-head__row">
        <div className="ngx-head__main">
          <h2 id={id} className="ngx-h2">
            {title}
            {accent && (
              <>
                {' '}
                <span className="ngx-o">{accent}</span>
              </>
            )}
          </h2>
          {sub && <p className="ngx-head__sub">{sub}</p>}
        </div>
        {aside && <div className="ngx-head__aside">{aside}</div>}
      </div>
    </div>
  )
}

/** Photo that fills its (positioned) parent, or a branded placeholder when no photo is set in Admin → Media. */
export function PhotoFill({ photo, sizes, priority = false }: { photo?: Photo; sizes: string; priority?: boolean }) {
  if (!photo?.src) {
    return (
      <div className="ngx-ph" aria-hidden="true">
        <span className="ngx-ph__k">NextGen · Helderberg Basin</span>
        <span className="ngx-ph__t">Real work. Clear results.</span>
      </div>
    )
  }
  return <Image src={photo.src} alt={photo.caption} fill sizes={sizes} priority={priority} unoptimized={needsUnoptimized(photo.src)} />
}

export function WhatsAppGlyph({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91A9.85 9.85 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.22 8.22 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24a8.24 8.24 0 0 1 8.24 8.25c0 4.54-3.7 8.23-8.24 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.17.24-.64.8-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z" />
    </svg>
  )
}

export function PhoneGlyph({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round">
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
    </svg>
  )
}
