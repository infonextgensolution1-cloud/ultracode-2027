'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { whatsappLink } from '@/lib/site'
import { Arrow, WhatsAppGlyph } from './shared'

// "Get a price today": pick a service and an area, and WhatsApp opens with the
// message ready to send. Uses the same /whatsapp-chat route as every other
// WhatsApp button, so it opens WhatsApp (app on phones, WhatsApp Web on desktop).

const CORE = ['Strand', 'Gordon’s Bay', 'Somerset West']
const ELSEWHERE = 'Somewhere else'

export default function QuickQuote({ services }: { services: { slug: string; name: string }[] }) {
  const [service, setService] = useState<string | null>(null)
  const [area, setArea] = useState<string | null>(null)

  const message = useMemo(() => {
    const what = service ? `a quote for ${service.toLowerCase()}` : 'a quote'
    const where = area && area !== ELSEWHERE ? ` in ${area}` : area === ELSEWHERE ? ' outside the Helderberg' : ''
    return `Hi NextGen, I'd like ${what}${where}. I'll send a photo of the job.`
  }, [service, area])

  return (
    <section className="ngx-qq" aria-labelledby="ngx-qq-title">
      <div className="ngx-wrap ngx-qq__grid">
        <div className="ngx-qq__intro" data-reveal>
          <p className="ngx-label">
            <span className="ngx-label__i">00</span>
            <span className="ngx-label__t">Quick quote</span>
          </p>
          <h2 id="ngx-qq-title" className="ngx-h2">
            Get a price <span className="ngx-o">today.</span>
          </h2>
          <p className="ngx-qq__p">
            Pick the job and the area. WhatsApp opens with your message ready — add a photo and we come back with a fixed, written
            price, most often the same day.
          </p>
          <Link href="/quote" className="ngx-textlink">
            Prefer a form? Request a quote <Arrow />
          </Link>
        </div>

        <div className="ngx-qq__panel" data-reveal>
          <fieldset className="ngx-qq__set">
            <legend>
              <b>1</b> What needs doing?
            </legend>
            <div className="ngx-chips">
              {services.map((s) => (
                <button
                  key={s.slug}
                  type="button"
                  className="ngx-chip"
                  aria-pressed={service === s.name}
                  onClick={() => setService((v) => (v === s.name ? null : s.name))}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="ngx-qq__set">
            <legend>
              <b>2</b> Where is the property?
            </legend>
            <div className="ngx-chips">
              {[...CORE, ELSEWHERE].map((a) => (
                <button
                  key={a}
                  type="button"
                  className="ngx-chip"
                  aria-pressed={area === a}
                  onClick={() => setArea((v) => (v === a ? null : a))}
                >
                  {a}
                </button>
              ))}
            </div>
            <p className="ngx-qq__note" aria-live="polite">
              {area === ELSEWHERE
                ? 'Overberg, Stellenbosch, Paarl, Worcester and Cape Town: flat R350 callout.'
                : area
                  ? `No callout fee in ${area}.`
                  : 'No callout fee in Strand, Gordon’s Bay and Somerset West.'}
            </p>
          </fieldset>
          <div className="ngx-qq__send">
            <p className="ngx-qq__msg">
              <span>Your message</span>“{message}”
            </p>
            <a href={whatsappLink(message)} target="_blank" rel="noopener noreferrer" className="ngx-btn ngx-btn--orange ngx-btn--block">
              <WhatsAppGlyph className="ngx-ic" />
              Send on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
