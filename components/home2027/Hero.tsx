'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { SITE, whatsappLink } from '@/lib/site'
import type { LandingSlide } from '@/components/home/HomeHero'
import { Arrow, PhoneGlyph, WhatsAppGlyph, needsUnoptimized, pad } from './shared'

// Homepage hero (2027): the approved two-line headline beside a large photo
// slider. The slides come from Admin → Media hero slides, same as before.

const MAX_SLIDES = 8
const INTERVAL = 6500

const PROOF: [string, string][] = [
  ['Local team', 'Helderberg Basin'],
  ['Written quotes', 'Clear scope and price'],
  ['Quality workmanship', 'One accountable contact'],
  ['Local knowledge', 'Strand to Somerset West'],
]

export default function Hero({
  slides,
  tradeCount,
  days = 'Mon–Sat',
  open = '07:00',
  close = '19:00',
}: {
  slides: LandingSlide[]
  tradeCount: number
  days?: string
  open?: string
  close?: string
}) {
  const list = slides.slice(0, MAX_SLIDES)
  const count = list.length
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(false)
  const touchX = useRef<number | null>(null)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mq.matches)
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  const go = useCallback((n: number) => setIndex(((n % count) + count) % count), [count])

  useEffect(() => {
    if (count < 2 || !playing || paused || reduced) return
    const id = window.setTimeout(() => go(index + 1), INTERVAL)
    return () => window.clearTimeout(id)
  }, [index, count, playing, paused, reduced, go])

  const active = list[index]
  const running = playing && !paused && !reduced && count > 1

  return (
    <section className="ngx-hero" aria-labelledby="ngx-hero-title">
      <div className="ngx-hero__grid">
        <div className="ngx-hero__copy">
          <p className="ngx-kicker">
            <span className="ngx-rule" aria-hidden="true" />
            Helderberg Basin · Strand · Gordon’s Bay · Somerset West
          </p>
          <h1 id="ngx-hero-title" className="ngx-hero__title">
            <span>One call.</span>{' '}
            <span className="ngx-o">All solutions.</span>
          </h1>
          <p className="ngx-hero__lead">
            One accountable team for solar panel cleaning, painting, waterproofing, paving, plumbing, electrical and more
            <span className="ngx-hero__lead-more"> — serving homes, body corporates and businesses across the Helderberg Basin</span>.
          </p>
          <div className="ngx-hero__cta">
            <Link href="/quote" className="ngx-btn ngx-btn--orange">
              Get a free quote <Arrow />
            </Link>
            <a href={`tel:${SITE.phone}`} className="ngx-btn ngx-btn--line">
              <PhoneGlyph className="ngx-ic" />
              Call {SITE.phoneDisplay}
            </a>
          </div>
          <a
            href={whatsappLink("Hi NextGen, I'd like a quote please.")}
            target="_blank"
            rel="noopener noreferrer"
            className="ngx-hero__wa"
          >
            <WhatsAppGlyph className="ngx-hero__wa-ic" />
            <span>
              <strong>WhatsApp a photo</strong>
              <small>Most quote requests answered the same day</small>
            </span>
            <Arrow />
          </a>
          <ul className="ngx-hero__proof">
            {PROOF.map(([a, b]) => (
              <li key={a}>
                <strong>{a}</strong>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="ngx-hero__stage">
          <div
            className="ngx-hero__frame"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            onTouchStart={(e) => {
              setPaused(true)
              touchX.current = e.touches[0].clientX
            }}
            onTouchEnd={(e) => {
              const start = touchX.current
              touchX.current = null
              setPaused(false)
              if (start == null || count < 2) return
              const dx = e.changedTouches[0].clientX - start
              if (Math.abs(dx) > 48) go(index + (dx < 0 ? 1 : -1))
            }}
          >
            <div className="ngx-hero__media" role="group" aria-roledescription="carousel" aria-label="NextGen Solar project photos">
              {count === 0 ? (
                <div className="ngx-ph">
                  <span className="ngx-ph__k">NextGen · Helderberg Basin</span>
                  <span className="ngx-ph__t">Real work. Clear results.</span>
                </div>
              ) : (
                list.map((s, i) => {
                  // Only the current, next and previous slides load; the rest wait their turn.
                  const near = i === index || i === (index + 1) % count || i === (index - 1 + count) % count
                  return (
                    <div
                      key={`${s.image_url}-${i}`}
                      className={`ngx-slide${i === index ? ' is-active' : ''}`}
                      aria-hidden={i === index ? undefined : true}
                    >
                      {(near || i === 0) && (
                        <Image
                          src={s.image_url}
                          alt={s.alt_text}
                          fill
                          priority={i === 0}
                          sizes="(max-width: 1120px) 100vw, 68vw"
                          unoptimized={needsUnoptimized(s.image_url)}
                        />
                      )}
                    </div>
                  )
                })
              )}
              <div className="ngx-hero__shade" aria-hidden="true" />
              <div className="ngx-hero__tag" aria-hidden="true">
                <strong>{tradeCount}</strong>
                <span>
                  Trades
                  <br />
                  one team
                </span>
              </div>
              <div className="ngx-hero__bar">
                {count > 0 && (
                  <p className="ngx-hero__count" aria-live="polite">
                    <b>{pad(index + 1)}</b>
                    <span>/ {pad(count)}</span>
                  </p>
                )}
                {active?.caption && <p className="ngx-hero__caption">{active.caption}</p>}
                {count > 1 && (
                  <div className="ngx-hero__ctrl">
                    <button type="button" onClick={() => go(index - 1)} aria-label="Previous photo">
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M10 3 5 8l5 5" />
                      </svg>
                    </button>
                    <button type="button" onClick={() => go(index + 1)} aria-label="Next photo">
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path d="m6 3 5 5-5 5" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlaying((p) => !p)}
                      aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
                      aria-pressed={!playing}
                    >
                      {playing ? (
                        <svg viewBox="0 0 16 16" aria-hidden="true">
                          <path d="M5.5 3.5v9M10.5 3.5v9" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 16 16" aria-hidden="true">
                          <path d="M5 3.5v9l7-4.5-7-4.5Z" />
                        </svg>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
            {count > 1 && (
              <div className="ngx-hero__bars" data-running={running} role="group" aria-label="Choose photo">
                {list.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => go(i)}
                    aria-label={`Show photo ${i + 1} of ${count}`}
                    aria-current={i === index ? 'true' : undefined}
                    className={i === index ? 'is-on' : i < index ? 'is-done' : ''}
                  >
                    <span style={{ animationDuration: `${INTERVAL}ms` }} />
                  </button>
                ))}
              </div>
            )}
          </div>
          <p className="ngx-hero__hours">
            <i className="ngx-dot" aria-hidden="true" />
            {days} · {open}–{close}
            <span className="ngx-hero__hours-sep" aria-hidden="true" />
            No callout fee in Strand, Gordon’s Bay &amp; Somerset West
          </p>
        </div>
      </div>
    </section>
  )
}
