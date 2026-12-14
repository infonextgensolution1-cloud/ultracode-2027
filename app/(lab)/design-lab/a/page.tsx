import type { Metadata } from 'next'
import Link from 'next/link'
import LabBar from '@/components/design-lab/LabBar'
import TiltCard from '@/components/design-lab/TiltCard'
import { ZoomProvider, Zoomable } from '@/components/design-lab/ZoomViewer'
import {
  labAreas,
  labGallery,
  labHeroSlides,
  labJobs,
  labKpis,
  labSite,
  labStats,
  labSteps,
  labTel,
  labTopServices,
  labWhatsApp,
} from '@/components/design-lab/data'
import './a.css'

export const metadata: Metadata = { title: 'Option A — Workshop Depth' }

/*
  OPTION A — Workshop Depth
  Dark workshop surfaces, layered elevation, condensed headlines and an orange
  edge-light on hover. Cards lean a few degrees towards the pointer.
*/

export default function OptionA() {
  return (
    <ZoomProvider>
      <LabBar current="a" />
      <div className="la">
        <header className="la-head">
          <div className="la-wrap la-head__row">
            <Link href="/design-lab" className="la-logo">
              NextGen<span>Solar</span>
            </Link>
            <nav className="la-nav" aria-label="Main">
              <a href="#services">Services</a>
              <a href="#work">Our work</a>
              <a href="#how">How it works</a>
              <a href="#quote">Quote</a>
            </nav>
            <div className="la-head__cta">
              <a className="la-phone" href={labTel}>
                {labSite.phoneDisplay}
              </a>
              <a className="lab-btn lab-btn--primary la-head__quote" href="#quote">
                Get a free quote
              </a>
            </div>
          </div>
        </header>

        {/* ---------------- HERO ---------------- */}
        <section className="la-hero">
          <div className="la-hero__bg" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={labHeroSlides[0]} alt="" />
          </div>
          <div className="la-wrap la-hero__grid">
            <div className="la-hero__copy">
              <p className="lab-label">Helderberg · Strand · Somerset West</p>
              <h1 className="la-h1">
                One call.
                <br />
                <span className="la-o">All solutions.</span>
              </h1>
              <p className="la-lede">
                Solar panel cleaning, painting, waterproofing, paving, plumbing and electrical — one
                maintenance team for the whole property, priced in rand and photographed on
                completion.
              </p>
              <div className="la-hero__actions">
                <a className="lab-btn lab-btn--primary" href="#quote">
                  Get a free quote
                </a>
                <a className="lab-btn lab-btn--wa" href={labWhatsApp}>
                  WhatsApp us
                </a>
              </div>
              <p className="la-avail">
                <span className="la-avail__dot" aria-hidden="true" />
                Booking site visits this week
              </p>
            </div>

            <TiltCard className="la-hero__card" max={3} lift={4}>
              <div className="la-card la-card--photo">
                <Zoomable items={labGallery} index={2} className="la-card__media" hint="Zoom" />
                <div className="la-card__foot">
                  <strong>Solar array clean</strong>
                  <span>Somerset West · 18 panels</span>
                </div>
              </div>
            </TiltCard>
          </div>

          <div className="la-wrap">
            <ul className="la-stats">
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
        <section className="la-sec la-sec--dark" id="services">
          <div className="la-wrap">
            <p className="lab-label">What we do</p>
            <div className="la-sec__head">
              <h2 className="la-h2">Twelve trades, one accountable team</h2>
              <p className="la-sec__note">
                Every card is the same shape and carries the same promise: a photo, the job, one
                line on how we do it, and a direct way to price it.
              </p>
            </div>

            <div className="la-grid">
              {labTopServices.map((s, i) => (
                <TiltCard key={s.slug} className="la-grid__item">
                  <article className="la-card la-card--service">
                    <div className="la-card__media la-card__media--service">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s.photo} alt={s.name} loading="lazy" decoding="async" />
                      <span className="la-card__num">{String(i + 1).padStart(2, '0')}</span>
                    </div>
                    <div className="la-card__body">
                      <h3>{s.name}</h3>
                      <p>{s.blurb}</p>
                      <span className="la-card__link">
                        Quote this <span aria-hidden="true">→</span>
                      </span>
                    </div>
                  </article>
                </TiltCard>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- WORK / GALLERY ---------------- */}
        <section className="la-sec" id="work">
          <div className="la-wrap">
            <p className="lab-label">Recent work</p>
            <div className="la-sec__head">
              <h2 className="la-h2">Open any photo and zoom right in</h2>
              <p className="la-sec__note">
                Pinch, scroll or use the + and − buttons. Finish quality is the whole argument, so
                the photos are meant to be inspected.
              </p>
            </div>
            <div className="la-work">
              {labGallery.map((item, i) => (
                <figure key={item.src} className={`la-work__item la-work__item--${i + 1}`}>
                  <Zoomable items={labGallery} index={i} className="la-work__media" />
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
        <section className="la-sec la-sec--dark" id="how">
          <div className="la-wrap">
            <p className="lab-label">How it works</p>
            <h2 className="la-h2">From photo to finished job</h2>
            <ol className="la-steps">
              {labSteps.map((s) => (
                <li key={s.n}>
                  <span className="la-steps__n">{s.n}</span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------------- QUOTE ---------------- */}
        <section className="la-sec la-quote" id="quote">
          <div className="la-wrap la-quote__grid">
            <div>
              <p className="lab-label">Free quote</p>
              <h2 className="la-h2">Tell us the job</h2>
              <p className="la-lede la-lede--sm">
                Most quotes go out within 48 hours. Send photos on WhatsApp if it is easier — the
                same team reads both.
              </p>
              <ul className="la-assure">
                <li>Itemised labour and materials in rand</li>
                <li>Site visit across the Helderberg at no charge</li>
                <li>Before-and-after photos on every job</li>
              </ul>
              <div className="la-quote__direct">
                <a className="lab-btn lab-btn--wa" href={labWhatsApp}>
                  WhatsApp {labSite.phoneDisplay}
                </a>
                <a className="lab-btn lab-btn--ghost" href={labTel}>
                  Call now
                </a>
              </div>
            </div>

            {/* Presentation only — the live enquiry form and API are untouched. */}
            <div className="la-card la-form" aria-label="Quote request example">
              <p className="la-form__step">Step 1 of 2 · about 2 minutes</p>
              <div className="la-form__row">
                <label>
                  Your name
                  <input type="text" placeholder="Jacques" disabled />
                </label>
                <label>
                  Mobile
                  <input type="tel" placeholder="082 000 0000" disabled />
                </label>
              </div>
              <label className="la-form__full">
                Which service?
                <select disabled defaultValue="solar">
                  <option value="solar">Solar panel cleaning</option>
                </select>
              </label>
              <label className="la-form__full">
                Where is the property?
                <input type="text" placeholder="Strand" disabled />
              </label>
              <label className="la-form__full">
                What needs doing?
                <textarea rows={3} placeholder="18 panels, double storey, last cleaned a year ago." disabled />
              </label>
              <button type="button" className="lab-btn lab-btn--primary la-form__submit" disabled>
                Continue
              </button>
              <p className="la-form__fine">Sample layout. No data is sent from this preview.</p>
            </div>
          </div>
        </section>

        {/* ---------------- ADMIN DASHBOARD ---------------- */}
        <section className="la-sec la-sec--dark" id="admin">
          <div className="la-wrap">
            <p className="lab-label">Office view</p>
            <div className="la-sec__head">
              <h2 className="la-h2">The same surfaces, on your dashboard</h2>
              <p className="la-sec__note">
                Figures below are illustrative. The point is the layout: big numbers first, the
                week&apos;s jobs under them, everything thumb-reachable on a phone.
              </p>
            </div>
            <div className="la-kpis">
              {labKpis.map((k) => (
                <TiltCard key={k.label} max={3} lift={4}>
                  <div className="la-card la-kpi" data-tone={k.tone}>
                    <span className="la-kpi__label">{k.label}</span>
                    <strong className="la-kpi__value">{k.value}</strong>
                    <span className="la-kpi__delta">{k.delta}</span>
                  </div>
                </TiltCard>
              ))}
            </div>
            <div className="la-card la-table">
              <div className="la-table__head">
                <h3>This week</h3>
                <span>4 jobs</span>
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
                        <span className="la-pill" data-status={j.status}>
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
        <footer className="la-foot">
          <div className="la-wrap la-foot__grid">
            <div>
              <p className="la-logo la-logo--foot">
                NextGen<span>Solar</span>
              </p>
              <p className="la-foot__note">
                {labSite.name}. {labSite.region}.
              </p>
            </div>
            <div>
              <h3>Areas</h3>
              <ul className="la-foot__areas">
                {labAreas.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3>Contact</h3>
              <p>
                <a href={labTel}>{labSite.phoneDisplay}</a>
                <br />
                <a href={labWhatsApp}>WhatsApp</a>
              </p>
            </div>
          </div>
        </footer>

        {/* Sticky phone bar */}
        <div className="la-sticky">
          <a className="la-sticky__call" href={labTel}>
            Call {labSite.phoneDisplay}
          </a>
          <a className="la-sticky__wa" href={labWhatsApp}>
            WhatsApp
          </a>
        </div>
      </div>
    </ZoomProvider>
  )
}
