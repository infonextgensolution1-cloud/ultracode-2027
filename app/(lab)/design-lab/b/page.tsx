import type { Metadata } from 'next'
import Link from 'next/link'
import LabBar from '@/components/design-lab/LabBar'
import TiltCard from '@/components/design-lab/TiltCard'
import { ZoomProvider, Zoomable } from '@/components/design-lab/ZoomViewer'
import {
  labAreas,
  labGallery,
  labJobs,
  labKpis,
  labSite,
  labStats,
  labSteps,
  labTel,
  labTopServices,
  labWhatsApp,
} from '@/components/design-lab/data'
import './b.css'

export const metadata: Metadata = { title: 'Option B — Blueprint Light' }

/*
  OPTION B — Blueprint Light
  A light, high-contrast reading surface with a black header band, hairline
  blueprint grid and soft shading. Larger body text and sentence-case headings
  for visitors who are reading on a phone, often in bright sunlight.
*/

export default function OptionB() {
  return (
    <ZoomProvider>
      <LabBar current="b" />
      <div className="lb">
        <header className="lb-head">
          <div className="lb-wrap lb-head__row">
            <Link href="/design-lab" className="lb-logo">
              NextGen<span>Solar</span>
            </Link>
            <nav className="lb-nav" aria-label="Main">
              <a href="#services">Services</a>
              <a href="#work">Our work</a>
              <a href="#how">How it works</a>
              <a href="#admin">Office</a>
            </nav>
            <div className="lb-head__cta">
              <a className="lb-head__phone" href={labTel}>
                {labSite.phoneDisplay}
              </a>
              <a className="lab-btn lab-btn--primary lb-head__quote" href="#quote">
                Free quote
              </a>
            </div>
          </div>
        </header>

        {/* ---------------- HERO ---------------- */}
        <section className="lb-hero">
          <div className="lb-grid-bg" aria-hidden="true" />
          <div className="lb-wrap lb-hero__grid">
            <div>
              <p className="lb-eyebrow">Property maintenance · Helderberg Basin</p>
              <h1 className="lb-h1">
                One call. <span className="lb-o">All solutions.</span>
              </h1>
              <p className="lb-lede">
                Twelve trades, one team and one invoice. Solar panel cleaning, painting,
                waterproofing, paving, plumbing and electrical work across Strand, Gordon&apos;s Bay
                and Somerset West — quoted in rand, photographed on completion.
              </p>
              <div className="lb-hero__actions">
                <a className="lab-btn lab-btn--primary" href="#quote">
                  Get a free quote
                </a>
                <a className="lab-btn lab-btn--wa" href={labWhatsApp}>
                  WhatsApp us
                </a>
              </div>
              <ul className="lb-ticks">
                <li>No charge for a Helderberg site visit</li>
                <li>Quotes out within 48 hours</li>
                <li>Before-and-after photos as standard</li>
              </ul>
            </div>

            <div className="lb-hero__media">
              <Zoomable items={labGallery} index={3} className="lb-hero__photo" hint="Zoom in" />
              <div className="lb-hero__badge">
                <strong>4.9</strong>
                <span>Google review average</span>
              </div>
            </div>
          </div>
        </section>

        <section className="lb-statband">
          <div className="lb-wrap">
            <ul className="lb-stats">
              {labStats.map((s) => (
                <li key={s.label}>
                  <strong>{s.value}</strong>
                  <span>{s.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------------- SERVICES ---------------- */}
        <section className="lb-sec" id="services">
          <div className="lb-wrap">
            <div className="lb-sec__head">
              <div>
                <p className="lb-eyebrow lb-eyebrow--l">What we do</p>
                <h2 className="lb-h2">Pick the trade, get a price</h2>
              </div>
              <p className="lb-sec__note">
                Each card keeps the same shape so nothing looks more important than it is. The photo
                carries the quality, the line underneath says how we work.
              </p>
            </div>

            <div className="lb-services">
              {labTopServices.map((s) => (
                <TiltCard key={s.slug} max={2.5} lift={5}>
                  <article className="lb-svc">
                    <div className="lb-svc__media">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s.photo} alt={s.name} loading="lazy" decoding="async" />
                    </div>
                    <div className="lb-svc__body">
                      <h3>{s.name}</h3>
                      <p>{s.blurb}</p>
                      <span className="lb-svc__link">
                        Quote this job <span aria-hidden="true">→</span>
                      </span>
                    </div>
                  </article>
                </TiltCard>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- WORK ---------------- */}
        <section className="lb-sec lb-sec--paper2" id="work">
          <div className="lb-wrap">
            <div className="lb-sec__head">
              <div>
                <p className="lb-eyebrow lb-eyebrow--l">Recent work</p>
                <h2 className="lb-h2">Look as closely as you like</h2>
              </div>
              <p className="lb-sec__note">
                Every photo opens full screen, where you can zoom with the + and − buttons, the
                scroll wheel, a pinch or a double-tap.
              </p>
            </div>

            <div className="lb-work">
              {labGallery.map((item, i) => (
                <figure key={item.src} className="lb-work__item">
                  <Zoomable items={labGallery} index={i} className="lb-work__media" hint="Zoom in" />
                  <figcaption>
                    <strong>{item.title}</strong>
                    <span>{item.meta}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- HOW IT WORKS ---------------- */}
        <section className="lb-sec" id="how">
          <div className="lb-wrap">
            <p className="lb-eyebrow lb-eyebrow--l">How it works</p>
            <h2 className="lb-h2">Four steps, no guesswork</h2>
            <ol className="lb-steps">
              {labSteps.map((s) => (
                <li key={s.n}>
                  <span className="lb-steps__n">{s.n}</span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------------- QUOTE ---------------- */}
        <section className="lb-sec lb-sec--ink" id="quote">
          <div className="lb-wrap lb-quote__grid">
            <div>
              <p className="lb-eyebrow lb-eyebrow--d">Free quote</p>
              <h2 className="lb-h2 lb-h2--d">Tell us the job</h2>
              <p className="lb-lede lb-lede--d">
                Fill in the short form or send photos on WhatsApp. Either way the same team reads it
                and comes back with an itemised price in rand.
              </p>
              <div className="lb-quote__direct">
                <a className="lab-btn lab-btn--wa" href={labWhatsApp}>
                  WhatsApp {labSite.phoneDisplay}
                </a>
                <a className="lab-btn lab-btn--ghost" href={labTel}>
                  Call now
                </a>
              </div>
            </div>

            {/* Presentation only — the live enquiry form and API are untouched. */}
            <div className="lb-form" aria-label="Quote request example">
              <div className="lb-form__progress" aria-hidden="true">
                <span className="is-on" />
                <span className="is-on" />
                <span />
              </div>
              <p className="lb-form__step">Step 2 of 3 · the job itself</p>
              <label className="lb-field">
                <span>Which service?</span>
                <select disabled defaultValue="solar">
                  <option value="solar">Solar panel cleaning</option>
                </select>
              </label>
              <div className="lb-form__row">
                <label className="lb-field">
                  <span>Suburb</span>
                  <input type="text" placeholder="Strand" disabled />
                </label>
                <label className="lb-field">
                  <span>Property type</span>
                  <select disabled defaultValue="house">
                    <option value="house">Freestanding house</option>
                  </select>
                </label>
              </div>
              <label className="lb-field">
                <span>What needs doing?</span>
                <textarea rows={3} placeholder="18 panels, double storey, last cleaned a year ago." disabled />
              </label>
              <div className="lb-form__foot">
                <button type="button" className="lab-btn lab-btn--ghost-l" disabled>
                  Back
                </button>
                <button type="button" className="lab-btn lab-btn--primary" disabled>
                  Next: your details
                </button>
              </div>
              <p className="lb-form__fine">Sample layout. No data is sent from this preview.</p>
            </div>
          </div>
        </section>

        {/* ---------------- DASHBOARD ---------------- */}
        <section className="lb-sec lb-sec--paper2" id="admin">
          <div className="lb-wrap">
            <div className="lb-sec__head">
              <div>
                <p className="lb-eyebrow lb-eyebrow--l">Office view</p>
                <h2 className="lb-h2">Your dashboard, same language</h2>
              </div>
              <p className="lb-sec__note">
                Light surfaces read better on a phone in daylight. Figures are illustrative.
              </p>
            </div>

            <div className="lb-kpis">
              {labKpis.map((k) => (
                <div key={k.label} className="lb-kpi" data-tone={k.tone}>
                  <span className="lb-kpi__label">{k.label}</span>
                  <strong className="lb-kpi__value">{k.value}</strong>
                  <span className="lb-kpi__delta">{k.delta}</span>
                </div>
              ))}
            </div>

            <div className="lb-table">
              <div className="lb-table__head">
                <h3>This week</h3>
                <span>4 jobs scheduled</span>
              </div>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Ref</th>
                    <th scope="col">Client</th>
                    <th scope="col">Trade</th>
                    <th scope="col">Date</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {labJobs.map((j) => (
                    <tr key={j.ref}>
                      <td data-th="Ref">{j.ref}</td>
                      <td data-th="Client">{j.client}</td>
                      <td data-th="Trade">{j.trade}</td>
                      <td data-th="Date">{j.when}</td>
                      <td data-th="Status">
                        <span className="lb-pill" data-status={j.status}>
                          {j.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ---------------- FOOTER ---------------- */}
        <footer className="lb-foot">
          <div className="lb-wrap lb-foot__grid">
            <div>
              <p className="lb-logo lb-logo--foot">
                NextGen<span>Solar</span>
              </p>
              <p>
                {labSite.name}
                <br />
                {labSite.region}
              </p>
            </div>
            <div>
              <h3>Areas we cover</h3>
              <ul className="lb-foot__areas">
                {labAreas.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3>Get hold of us</h3>
              <p>
                <a href={labTel}>{labSite.phoneDisplay}</a>
                <br />
                <a href={labWhatsApp}>WhatsApp</a>
              </p>
            </div>
          </div>
        </footer>

        <div className="lb-sticky">
          <a className="lb-sticky__call" href={labTel}>
            Call {labSite.phoneDisplay}
          </a>
          <a className="lb-sticky__wa" href={labWhatsApp}>
            WhatsApp
          </a>
        </div>
      </div>
    </ZoomProvider>
  )
}
