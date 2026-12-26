import Link from 'next/link'
import { Arrow, SectionHead, d } from './shared'

// Intro bands directly below the hero: black-and-lime ticker (matching the
// owner's approved ticker), audience selector, and the local-point-of-contact
// stats band.

const TICKER = [
  'Local team',
  'Helderberg Basin',
  'Written quotes',
  'Clear scope and price',
  'Quality workmanship',
  'One accountable contact',
  'Local knowledge',
  'Strand to Somerset West',
]

export function Marquee() {
  const row = (hidden?: boolean) => (
    <ul className="ngx-marquee__row" aria-hidden={hidden ? true : undefined}>
      {TICKER.map((t) => (
        <li key={t}>
          <span>{t}</span>
          <i aria-hidden="true">▲</i>
        </li>
      ))}
    </ul>
  )
  return (
    <div className="ngx-marquee" role="region" aria-label="Why customers choose NextGen">
      <div className="ngx-marquee__track">
        {row()}
        {row(true)}
      </div>
    </div>
  )
}

const CLIENTS = [
  {
    n: '01',
    k: 'Residential',
    t: 'Homeowners',
    s: 'Solar cleaning, painting, waterproofing and repairs — handled by one Helderberg crew.',
    cta: 'Request a home quote',
    href: '/quote?type=homeowner',
    tone: 'paper',
  },
  {
    n: '02',
    k: 'Shared property',
    t: 'Body Corporates',
    s: 'Planned quarterly and annual upkeep for complexes, with one invoice and trustee-ready quotes.',
    cta: 'View complex plans',
    href: '/body-corporate-maintenance',
    tone: 'ink',
  },
  {
    n: '03',
    k: 'Commercial',
    t: 'Businesses',
    s: 'One accountable contact for ongoing property maintenance, washdowns and compliance work.',
    cta: 'Book a site quote',
    href: '/quote?type=commercial',
    tone: 'orange',
  },
] as const

export function Audience() {
  return (
    <section className="ngx-sec ngx-sec--paper" aria-labelledby="ngx-clients-title">
      <div className="ngx-wrap">
        <SectionHead
          index="01"
          label="Start here"
          id="ngx-clients-title"
          title="Who are we"
          accent="helping today?"
          tone="light"
        />
        <ul className="ngx-aud">
          {CLIENTS.map((c, i) => (
            <li key={c.href} data-reveal style={d(i)}>
              <Link href={c.href} className={`ngx-aud__card ngx-aud__card--${c.tone}`}>
                <div className="ngx-aud__top">
                  <span className="ngx-aud__n">{c.n}</span>
                  <span className="ngx-aud__k">{c.k}</span>
                  <span className="ngx-aud__go" aria-hidden="true">
                    <Arrow />
                  </span>
                </div>
                <div className="ngx-aud__body">
                  <h3>{c.t}</h3>
                  <p>{c.s}</p>
                </div>
                <span className="ngx-aud__cta">
                  {c.cta} <Arrow />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const PILLARS = [
  { href: '/services', n: '01', t: 'Best services', s: 'Practical maintenance solutions delivered by one accountable team.' },
  { href: '/portfolio', n: '02', t: 'Complete solutions', s: 'Residential, commercial and shared-property work in one place.' },
  { href: '/about', n: '03', t: 'Quality workmanship', s: 'Clear scopes, considered workmanship and visible project results.' },
  { href: '/contact', n: '04', t: 'Quick support', s: 'Speak directly to our team and send through your requirements.' },
]

export function LocalContact({ tradeCount }: { tradeCount: number }) {
  const stats = [
    { n: tradeCount, label: 'Trades, one team', sub: 'Coordinated in-house' },
    { n: 3, label: 'Towns, no callout fee', sub: 'Strand · Gordon’s Bay · Somerset West' },
    { n: 550, prefix: 'R', label: 'Solar clean from', sub: 'Up to 10 panels, excl. VAT' },
    { n: 4, label: 'Steps to a finished job', sub: 'Photo to final walkthrough' },
  ]
  return (
    <section className="ngx-sec ngx-sec--ink" aria-labelledby="ngx-intro-title">
      <div className="ngx-wrap">
        <div className="ngx-contact" data-reveal>
          <div className="ngx-contact__copy">
            <p className="ngx-label ngx-label--on-orange">
              <span className="ngx-label__i">02</span>
              <span className="ngx-label__t">One local point of contact</span>
            </p>
            <h2 id="ngx-intro-title" className="ngx-h2 ngx-h2--on-orange">
              Less chasing. <span className="ngx-w">More getting done.</span>
            </h2>
            <p className="ngx-contact__p">
              From solar panel cleaning to repairs, painting and exterior maintenance, NextGen Solar helps homeowners, body corporates and
              businesses manage property work with one reliable team.
            </p>
            <div className="ngx-contact__cta">
              <Link href="/services" className="ngx-btn ngx-btn--ink">
                View all services <Arrow />
              </Link>
              <Link href="/price-list" className="ngx-btn ngx-btn--ink-line">
                See price list
              </Link>
            </div>
          </div>

          <ul className="ngx-stats">
            {stats.map((s) => (
              <li key={s.label} className="ngx-stat">
                <strong data-count={s.n} data-prefix={s.prefix}>
                  {s.prefix}
                  {s.n}
                </strong>
                <span className="ngx-stat__l">{s.label}</span>
                <small className="ngx-stat__s">{s.sub}</small>
              </li>
            ))}
          </ul>
        </div>

        <ul className="ngx-pillars" aria-label="Why customers choose NextGen Solar">
          {PILLARS.map((p, i) => (
            <li key={p.t} data-reveal style={d(i)}>
              <Link href={p.href} className="ngx-pillar">
                <span className="ngx-pillar__n">{p.n}</span>
                <h3>{p.t}</h3>
                <p>{p.s}</p>
                <span className="ngx-pillar__more">
                  Explore<span className="sr-only">: {p.t}</span> <Arrow />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
