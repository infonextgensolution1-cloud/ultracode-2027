import Link from 'next/link'
import type { ReactNode } from 'react'
import { SITE, whatsappLink } from '@/lib/site'
import { FAQS } from '@/lib/faqs'
import { getWeather, tradeConditions, type Weather, type WxKind } from '@/lib/helderberg'
import { Arrow, PhotoFill, SectionHead, WhatsAppGlyph, d, pad, type Photo } from './shared'

// Trust & conversion sections: Why NextGen, How it works, Body corporates,
// Live Helderberg weather, Service areas + FAQ, and Final CTA.

/* ---------- WHY NextGen Solar ---------- */

const REASONS = [
  {
    title: 'One team, twelve trades',
    body: 'Solar, painting, waterproofing, plumbing, electrical and more, coordinated by one Helderberg crew.',
  },
  {
    title: 'Written, fixed quotes',
    body: 'A written quote before we start. What we quote is what you pay — no surprise line items.',
  },
  {
    title: 'Owner on site',
    body: 'The business is run hands-on by the owner, so the person who quotes is the person accountable for the work.',
  },
  {
    title: 'Planned around Cape weather',
    body: 'Painting, waterproofing and paving are scheduled around winter rain so coatings and joints cure properly.',
  },
  {
    title: 'Photos when it’s done',
    body: 'Before-and-after photos on completion, so you can see the work even if you weren’t home.',
  },
  {
    title: 'Fast WhatsApp replies',
    body: 'Send a photo and we come back with a price — most quote requests are answered the same day.',
  },
]

export function WhyNgms({ photo }: { photo?: Photo }) {
  return (
    <section className="ngx-sec ngx-sec--ink" aria-labelledby="ngx-why-title">
      <div className="ngx-wrap ngx-why">
        <figure className="ngx-why__photo ngx-frame" data-reveal>
          <div className="ngx-frame__in">
            <PhotoFill photo={photo} sizes="(max-width: 960px) 100vw, 38vw" />
            <figcaption>{photo?.caption && photo.caption !== 'Service imagery' ? photo.caption : 'Helderberg Basin'}</figcaption>
          </div>
        </figure>
        <div className="ngx-why__copy">
          <SectionHead
            index="07"
            label="Why NextGen"
            id="ngx-why-title"
            title="Maintenance you"
            accent="don’t have to chase."
          />
          <ul className="ngx-why__list">
            {REASONS.map((r, i) => (
              <li key={r.title} data-reveal style={d(i % 2)}>
                <p className="ngx-why__n">{pad(i + 1)}</p>
                <h3>{r.title}</h3>
                <p>{r.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

/* ---------- HOW IT WORKS ---------- */

const STEPS: { n: string; title: string; body: string; icon: ReactNode }[] = [
  {
    n: '01',
    title: 'Send the job',
    body: 'WhatsApp a photo or call us — tell us what needs doing and where.',
    icon: (
      <>
        <path d="M4 8h3l2-3h6l2 3h3v11H4V8Z" />
        <circle cx="12" cy="13" r="3.5" />
      </>
    ),
  },
  {
    n: '02',
    title: 'Get a straight quote',
    body: 'Fixed, itemised price — often the same day. No site visit needed for most jobs.',
    icon: (
      <>
        <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
        <path d="M9 8h6M9 12h6" />
      </>
    ),
  },
  {
    n: '03',
    title: 'We get it done',
    body: 'One scheduled crew, right tools for the trade, worked around Cape weather when it matters.',
    icon: <path d="M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5L15 12l-3-3 2.5-2.5Z" />,
  },
  {
    n: '04',
    title: 'Walkthrough & follow-up',
    body: 'We check the work with you. Ask about a maintenance plan for priority booking and a discount.',
    icon: (
      <>
        <path d="M5 4h14v17H5V4Z" />
        <path d="m8.5 12 2.5 2.5 4.5-5" />
      </>
    ),
  },
]

export function HowItWorks() {
  return (
    <section className="ngx-sec ngx-sec--paper" aria-labelledby="ngx-process-title">
      <div className="ngx-wrap">
        <div className="ngx-process__top">
          <SectionHead
            index="08"
            label="How it works"
            id="ngx-process-title"
            title="From photo to"
            accent="finished job in four steps."
            tone="light"
          />

          <div className="ngx-terms" data-reveal style={d(1)}>
            <div className="ngx-terms__head">
              <span className="ngx-terms__k">Payment terms</span>
              <span className="ngx-terms__m">EFT or cash</span>
            </div>
            <div className="ngx-terms__bar" role="img" aria-label="70 percent deposit, 30 percent on completion">
              <span className="ngx-terms__dep">
                <strong data-count={70} data-suffix="%">
                  70%
                </strong>{' '}
                deposit
              </span>
              <span className="ngx-terms__bal">30% done</span>
            </div>
            <p className="ngx-terms__txt">
              70% deposit confirms your booking and covers materials. The remaining 30% is due on completion.
            </p>
          </div>
        </div>

        <ol className="ngx-steps">
          {STEPS.map((s, i) => (
            <li key={s.n} data-reveal style={d(i)}>
              <div className="ngx-steps__card">
                <div className="ngx-steps__top">
                  <span className="ngx-steps__n">{s.n}</span>
                  <span className="ngx-steps__ic">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      {s.icon}
                    </svg>
                  </span>
                </div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/* ---------- BODY CORPORATES ---------- */

const BC_POINTS: { title: string; body: string; icon: ReactNode }[] = [
  {
    title: 'Rooftop & communal solar',
    body: 'Scheduled soft-wash cleans for shared arrays, planned around residents and access rules.',
    icon: (
      <>
        <path d="M3 8h18l-2 9H5L3 8Z" />
        <path d="M9 8l-1 9M15 8l1 9M4 12.5h16" />
      </>
    ),
  },
  {
    title: 'One contractor, one invoice',
    body: 'Solar, high-pressure cleaning, painting, waterproofing and paving handled by one team, so there’s one point of contact for the trustees.',
    icon: (
      <>
        <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
        <path d="M9 8h6M9 12h6" />
      </>
    ),
  },
  {
    title: 'Written scope before we start',
    body: 'Free site walk-through, then a written quote the trustees can table at the next meeting.',
    icon: (
      <>
        <path d="M5 4h14v17H5V4Z" />
        <path d="M9 9h6M9 13h6M9 17h3" />
      </>
    ),
  },
]

export function BodyCorporate({ photo }: { photo?: Photo }) {
  return (
    <section className="ngx-sec ngx-sec--dark" aria-labelledby="ngx-bc-title">
      <div className="ngx-wrap ngx-bc">
        <div className="ngx-bc__copy">
          <SectionHead
            index="09"
            label="Body corporates & security complexes"
            id="ngx-bc-title"
            title="One contractor"
            accent="for the whole complex."
            sub="Quarterly and annual maintenance plans for complexes across Strand, Somerset West and Gordon’s Bay. Recent complex work includes painting, paving and waterproofing at Cosmos Mews in Strand."
          />

          <ol className="ngx-bc__steps" aria-label="How a complex assessment works" data-reveal>
            {['Assess', 'Quote', 'Maintain'].map((s, i) => (
              <li key={s}>
                <b>{pad(i + 1)}</b>
                <span>{s}</span>
              </li>
            ))}
          </ol>

          <ul className="ngx-bc__points">
            {BC_POINTS.map((p, i) => (
              <li key={p.title} data-reveal style={d(i)}>
                <span className="ngx-bc__ic">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {p.icon}
                  </svg>
                </span>
                <div>
                  <h3>{p.title}</h3>
                  <p>{p.body}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="ngx-bc__cta" data-reveal>
            <Link href="/quote" className="ngx-btn ngx-btn--orange">
              Request a complex assessment <Arrow />
            </Link>
            <Link href="/maintenance-packages" className="ngx-btn ngx-btn--line">
              View body corporate plans
            </Link>
          </div>
        </div>

        <figure className="ngx-bc__photo ngx-frame" data-reveal style={d(1)}>
          <div className="ngx-frame__in">
            <PhotoFill photo={photo} sizes="(max-width: 960px) 100vw, 46vw" />
            <figcaption>
              <b>Complex maintenance</b>
              {photo?.caption && photo.caption !== 'Complex maintenance' && photo.caption !== 'Service imagery'
                ? ` · ${photo.caption}`
                : ''}
            </figcaption>
          </div>
        </figure>
      </div>
    </section>
  )
}

/* ---------- HELDERBERG TODAY (weather) ---------- */

const ICONS: Record<WxKind, ReactNode> = {
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  moon: <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />,
  partly: (
    <>
      <circle cx="8" cy="8" r="3" />
      <path d="M8 2v1M2 8h1M3.8 3.8l.7.7M12.2 3.8l-.7.7" />
      <path d="M17.5 20H10a3.5 3.5 0 0 1-.4-6.98 5 5 0 0 1 9.6 1.1A3 3 0 0 1 17.5 20z" />
    </>
  ),
  cloud: <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" />,
  fog: <path d="M3 8h18M5 12h14M3 16h18M7 20h10" />,
  rain: (
    <>
      <path d="M16 13v8M8 13v8M12 15v8" />
      <path d="M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25" />
    </>
  ),
  storm: (
    <>
      <path d="M19 16.9A5 5 0 0 0 18 7h-1.26a8 8 0 1 0-11.62 9" />
      <path d="M13 11l-4 6h6l-4 6" />
    </>
  ),
}

function WxIcon({ kind, className }: { kind: WxKind; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ICONS[kind]}
    </svg>
  )
}

function dayName(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-ZA', { weekday: 'short', timeZone: 'UTC' })
}

export function WeatherView({ weather }: { weather: Weather | null }) {
  if (!weather) return null
  const { now, workDay, workDayIsToday, next } = weather
  const calls = tradeConditions(workDay, { raining: workDayIsToday && (now.kind === 'rain' || now.kind === 'storm') })

  return (
    <section className="ngx-sec ngx-sec--paper" aria-labelledby="ngx-weather-title">
      <div className="ngx-wrap">
        <SectionHead
          index="10"
          label="Helderberg today"
          id="ngx-weather-title"
          title="Weather &"
          accent="outdoor work."
          tone="light"
          sub="Live conditions in the Helderberg Basin. We confirm your booking directly and reschedule around rain and wind at no charge."
        />

        <div className="ngx-wx" data-reveal style={d(1)}>
          <div className="ngx-wx__left">
            <p className="ngx-wx__k">Right now in the Helderberg</p>
            <div className="ngx-wx__now">
              <div>
                <p className="ngx-wx__temp">{now.temp}&deg;</p>
                <p className="ngx-wx__meta">
                  {now.label} &middot; Wind {now.wind} km/h &middot; Humidity {now.humidity}%
                </p>
              </div>
              <WxIcon kind={now.kind} className="ngx-wx__icon" />
            </div>

            <ul className="ngx-wx__days">
              {next.map((day) => (
                <li key={day.date}>
                  <p className="ngx-wx__dn">{dayName(day.date)}</p>
                  <WxIcon kind={day.kind} className="ngx-wx__di" />
                  <p className="ngx-wx__dt">
                    {day.max}&deg; <span>/ {day.min}&deg;</span>
                  </p>
                  <p className="ngx-wx__dr">{day.rainMm >= 1 ? `Rain ${Math.round(day.rainMm)} mm` : 'Dry'}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="ngx-wx__right">
            <div className="ngx-wx__calls">
              <p className="ngx-wx__h">Outdoor work {workDayIsToday ? 'today' : 'tomorrow'}</p>
              <ul>
                {calls.map((c) => (
                  <li key={c.trade}>
                    <span className="ngx-wx__trade">{c.trade}</span>
                    <span className="ngx-wx__note">{c.note}</span>
                    <span className={`ngx-pill ${c.go ? 'is-go' : 'is-hold'}`}>{c.go ? 'Go' : 'Hold'}</span>
                  </li>
                ))}
              </ul>
              <p className="ngx-wx__fine">A guide only. Forecast data:{' '}
                <a href="https://www.met.no/en" target="_blank" rel="noopener noreferrer">
                  MET Norway
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export async function WeatherToday() {
  return <WeatherView weather={await getWeather()} />
}

/* ---------- SERVICE AREAS + FAQ ---------- */

const CORE_AREAS = ['Strand', "Gordon's Bay", 'Somerset West']
const EXTENDED_AREAS = ['Kleinmond', 'Grabouw & Elgin', 'Bot River', 'Stellenbosch', 'Paarl', 'Worcester', 'Cape Town']

export function AreasAndFaq() {
  const faqs = FAQS.slice(0, 6)
  return (
    <section className="ngx-sec ngx-sec--dark" aria-label="Service area and frequently asked questions">
      <div className="ngx-wrap ngx-af">
        <div className="ngx-af__areas" aria-labelledby="ngx-areas-title">
          <SectionHead
            index="11"
            label="Service area"
            id="ngx-areas-title"
            title="Based in the"
            accent="Helderberg Basin."
          />

          <div className="ngx-af__panel" data-reveal style={d(1)}>
            <div className="ngx-af__zone">
              <p className="ngx-af__k">
                <i className="ngx-dot" aria-hidden="true" />
                No callout fee
              </p>
              <ul className="ngx-tags ngx-tags--o">
                {CORE_AREAS.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
            <div className="ngx-af__zone">
              <p className="ngx-af__k">Flat R350 callout</p>
              <ul className="ngx-tags">
                {EXTENDED_AREAS.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          </div>

          <ul className="ngx-af__links" data-reveal style={d(2)}>
            {[
              ['/property-maintenance/strand', 'Property maintenance in Strand'],
              ['/property-maintenance/somerset-west', 'Property maintenance in Somerset West'],
              ['/property-maintenance/gordons-bay', "Property maintenance in Gordon's Bay"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href}>
                  <span>{label}</span>
                  <Arrow />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="ngx-af__faq" aria-labelledby="ngx-faq-title">
          <SectionHead
            index="12"
            label="FAQ"
            id="ngx-faq-title"
            title="Good"
            accent="to know."
          />

          <div className="ngx-acc">
            {faqs.map((f, i) => (
              <details key={f.q} data-reveal style={d(i)}>
                <summary>
                  <span>{f.q}</span>
                  <i aria-hidden="true">+</i>
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>

          <Link href="/faq" className="ngx-textlink">
            All questions <Arrow />
          </Link>
        </div>
      </div>
    </section>
  )
}

/* ---------- FINAL CTA ---------- */

export function FinalCta({ photo }: { photo?: Photo }) {
  return (
    <section className="ngx-sec ngx-sec--ink ngx-sec--cta" aria-labelledby="ngx-cta-title">
      <div className="ngx-wrap">
        <div className="ngx-cta" data-reveal>
          {photo?.src && (
            <div className="ngx-cta__bg" aria-hidden="true">
              <PhotoFill photo={{ src: photo.src, caption: '' }} sizes="100vw" />
            </div>
          )}
          <div className="ngx-cta__scrim" aria-hidden="true" />
          <div className="ngx-cta__copy">
            <p className="ngx-label">
              <span className="ngx-label__i">13</span>
              <span className="ngx-label__t">Get started</span>
            </p>
            <h2 id="ngx-cta-title" className="ngx-cta__title">
              Tell us what needs doing. <span className="ngx-o">We’ll take it from there.</span>
            </h2>
            <p className="ngx-cta__p">
              Send a photo on WhatsApp or fill in the quote form. Most requests get a written price the same day.
            </p>
            <div className="ngx-cta__btns">
              <Link href="/quote" className="ngx-btn ngx-btn--orange">
                Request a quote <Arrow />
              </Link>
              <a
                href={whatsappLink("Hi NextGen, I'd like a quote please.")}
                target="_blank"
                rel="noopener noreferrer"
                className="ngx-btn ngx-btn--paper"
              >
                <WhatsAppGlyph className="ngx-ic" />
                WhatsApp {SITE.phoneDisplay}
              </a>
            </div>
            <Link href="/body-corporate-maintenance" className="ngx-textlink">
              Body corporate? Book a site walk-through <Arrow />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
