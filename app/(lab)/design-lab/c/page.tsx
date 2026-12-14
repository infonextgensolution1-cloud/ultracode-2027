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
import './c.css'

export const metadata: Metadata = { title: 'Option C — Bento Industrial' }

/*
  OPTION C — Bento Industrial
  Everything is a block. Mixed-size tiles carry photography, numbers and
  actions, frosted dark panels float above a lit backdrop, and the same block
  language carries straight through to the dashboard.
*/

export default function OptionC() {
  return (
    <ZoomProvider>
      <LabBar current="c" />
      <div className="lc">
        <header className="lc-head">
          <div className="lc-wrap lc-head__row">
            <Link href="/design-lab" className="lc-logo">
              NextGen<span>Solar</span>
            </Link>
            <nav className="lc-nav" aria-label="Main">
              <a href="#services">Services</a>
              <a href="#work">Work</a>
              <a href="#how">Process</a>
              <a href="#admin">Office</a>
            </nav>
            <a className="lab-btn lab-btn--primary lc-head__quote" href="#quote">
              Free quote
            </a>
          </div>
        </header>

        {/* ---------------- HERO BENTO ---------------- */}
        <section className="lc-sec lc-sec--hero">
          <div className="lc-glow" aria-hidden="true" />
          <div className="lc-wrap">
            <div className="lc-bento">
              <TiltCard className="lc-cell lc-cell--headline" max={2} lift={3}>
                <div className="lc-tile lc-tile--headline">
                  <p className="lc-eyebrow">
                    <span className="lc-dot" aria-hidden="true" />
                    Helderberg Basin · booking this week
                  </p>
                  <h1 className="lc-h1">
                    One call.
                    <br />
                    <span className="lc-o">All solutions.</span>
                  </h1>
                  <p className="lc-lede">
                    Twelve trades under one accountable team — solar panel cleaning, painting,
                    waterproofing, paving, plumbing and electrical, priced in rand.
                  </p>
                  <div className="lc-actions">
                    <a className="lab-btn lab-btn--primary" href="#quote">
                      Get a free quote
                    </a>
                    <a className="lab-btn lab-btn--wa" href={labWhatsApp}>
                      WhatsApp
                    </a>
                  </div>
                </div>
              </TiltCard>

              <TiltCard className="lc-cell lc-cell--photo" max={2} lift={3}>
                <div className="lc-tile lc-tile--photo">
                  <Zoomable items={labGallery} index={2} className="lc-tile__media" hint="Zoom" />
                  <div className="lc-tile__cap">
                    <strong>Solar array clean</strong>
                    <span>Somerset West</span>
                  </div>
                </div>
              </TiltCard>

              <TiltCard className="lc-cell lc-cell--call" max={2} lift={3}>
                <a className="lc-tile lc-tile--call" href={labTel}>
                  <span className="lc-tile__k">Call the team</span>
                  <strong>{labSite.phoneDisplay}</strong>
                  <span className="lc-tile__sub">Mon–Fri 07:00–17:00 · Sat 08:00–13:00</span>
                </a>
              </TiltCard>

              {labStats.slice(0, 2).map((s) => (
                <TiltCard key={s.label} className="lc-cell lc-cell--stat" max={2} lift={3}>
                  <div className="lc-tile lc-tile--stat">
                    <strong>{s.value}</strong>
                    <span>{s.label}</span>
                  </div>
                </TiltCard>
              ))}

              <TiltCard className="lc-cell lc-cell--wide" max={2} lift={3}>
                <div className="lc-tile lc-tile--strip">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={labHeroSlides[1]} alt="NextGen Solar team on site in the Helderberg" loading="lazy" />
                  <div className="lc-tile__strip-copy">
                    <strong>One team, one invoice</strong>
                    <span>No chasing five different contractors for one property.</span>
                  </div>
                </div>
              </TiltCard>
            </div>
          </div>
        </section>

        {/* ---------------- SERVICES BENTO ---------------- */}
        <section className="lc-sec" id="services">
          <div className="lc-wrap">
            <div className="lc-sec__head">
              <div>
                <p className="lc-eyebrow lc-eyebrow--plain">Services</p>
                <h2 className="lc-h2">Blocks you can scan in one pass</h2>
              </div>
              <p className="lc-sec__note">
                Tile size shows what we are known for. The flagship runs wide; the rest hold the
                same square shape so the grid stays calm.
              </p>
            </div>

            <div className="lc-svcs">
              {labTopServices.map((s, i) => (
                <TiltCard key={s.slug} className={`lc-svc-cell lc-svc-cell--${i + 1}`} max={3} lift={5}>
                  <article className="lc-tile lc-svc">
                    <div className="lc-svc__media">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s.photo} alt={s.name} loading="lazy" decoding="async" />
                    </div>
                    <div className="lc-svc__body">
                      <h3>{s.name}</h3>
                      <p>{s.blurb}</p>
                      <span className="lc-svc__link">
                        Quote this <span aria-hidden="true">→</span>
                      </span>
                    </div>
                  </article>
                </TiltCard>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- WORK ---------------- */}
        <section className="lc-sec lc-sec--band" id="work">
          <div className="lc-wrap">
            <div className="lc-sec__head">
              <div>
                <p className="lc-eyebrow lc-eyebrow--plain">Recent work</p>
                <h2 className="lc-h2">Photographs you can open up</h2>
              </div>
              <p className="lc-sec__note">
                Tap any tile for the full-screen viewer: pinch, scroll or use the buttons to zoom in
                and out, drag to move around.
              </p>
            </div>

            <div className="lc-work">
              {labGallery.map((item, i) => (
                <figure key={item.src} className={`lc-work__item lc-work__item--${i + 1}`}>
                  <Zoomable items={labGallery} index={i} className="lc-work__media" />
                  <figcaption>
                    <strong>{item.title}</strong>
                    <span>{item.meta}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- PROCESS ---------------- */}
        <section className="lc-sec" id="how">
          <div className="lc-wrap">
            <p className="lc-eyebrow lc-eyebrow--plain">Process</p>
            <h2 className="lc-h2">Photo to finished job</h2>
            <div className="lc-steps">
              {labSteps.map((s) => (
                <div key={s.n} className="lc-tile lc-step">
                  <span className="lc-step__n">{s.n}</span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- QUOTE ---------------- */}
        <section className="lc-sec lc-sec--band" id="quote">
          <div className="lc-wrap lc-quote">
            <div className="lc-tile lc-quote__copy">
              <p className="lc-eyebrow lc-eyebrow--plain">Free quote</p>
              <h2 className="lc-h2">Tell us the job</h2>
              <p className="lc-lede">
                Two minutes now, an itemised price in rand within 48 hours. Prefer to talk? Call or
                send photos on WhatsApp.
              </p>
              <div className="lc-actions">
                <a className="lab-btn lab-btn--wa" href={labWhatsApp}>
                  WhatsApp {labSite.phoneDisplay}
                </a>
                <a className="lab-btn lab-btn--ghost" href={labTel}>
                  Call now
                </a>
              </div>
              <ul className="lc-assure">
                <li>Free site visit across the Helderberg</li>
                <li>Before-and-after photos on every job</li>
                <li>One invoice, whatever the trade mix</li>
              </ul>
            </div>

            {/* Presentation only — the live enquiry form and API are untouched. */}
            <div className="lc-tile lc-form" aria-label="Quote request example">
              <p className="lc-form__step">Quick quote</p>
              <div className="lc-chiprow" role="group" aria-label="Service">
                {['Solar clean', 'Painting', 'Waterproofing', 'Paving', 'Plumbing'].map((c, i) => (
                  <span key={c} className="lc-chip" data-on={i === 0 ? 'true' : undefined}>
                    {c}
                  </span>
                ))}
              </div>
              <div className="lc-form__row">
                <label className="lc-field">
                  <span>Name</span>
                  <input type="text" placeholder="Jacques" disabled />
                </label>
                <label className="lc-field">
                  <span>Mobile</span>
                  <input type="tel" placeholder="082 000 0000" disabled />
                </label>
              </div>
              <label className="lc-field">
                <span>Suburb</span>
                <input type="text" placeholder="Strand" disabled />
              </label>
              <label className="lc-field">
                <span>Anything we should know?</span>
                <textarea rows={3} placeholder="18 panels, double storey, last cleaned a year ago." disabled />
              </label>
              <button type="button" className="lab-btn lab-btn--primary lc-form__submit" disabled>
                Send enquiry
              </button>
              <p className="lc-form__fine">Sample layout. No data is sent from this preview.</p>
            </div>
          </div>
        </section>

        {/* ---------------- DASHBOARD BENTO ---------------- */}
        <section className="lc-sec" id="admin">
          <div className="lc-wrap">
            <div className="lc-sec__head">
              <div>
                <p className="lc-eyebrow lc-eyebrow--plain">Office view</p>
                <h2 className="lc-h2">Same blocks, your dashboard</h2>
              </div>
              <p className="lc-sec__note">
                Figures are illustrative. The tiles reflow to two columns on a phone, with the
                week&apos;s jobs as a single list underneath.
              </p>
            </div>

            <div className="lc-dash">
              {labKpis.map((k, i) => (
                <TiltCard key={k.label} className={`lc-dash__cell lc-dash__cell--${i + 1}`} max={3} lift={4}>
                  <div className="lc-tile lc-kpi" data-tone={k.tone}>
                    <span className="lc-kpi__label">{k.label}</span>
                    <strong className="lc-kpi__value">{k.value}</strong>
                    <span className="lc-kpi__delta">{k.delta}</span>
                  </div>
                </TiltCard>
              ))}

              <div className="lc-dash__cell lc-dash__cell--jobs">
                <div className="lc-tile lc-jobs">
                  <div className="lc-jobs__head">
                    <h3>This week</h3>
                    <span>4 jobs</span>
                  </div>
                  <ul className="lc-jobs__list">
                    {labJobs.map((j) => (
                      <li key={j.ref}>
                        <span className="lc-jobs__ref">{j.ref}</span>
                        <span className="lc-jobs__client">
                          <strong>{j.client}</strong>
                          <span>
                            {j.trade} · {j.when}
                          </span>
                        </span>
                        <span className="lc-pill" data-status={j.status}>
                          {j.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------- FOOTER ---------------- */}
        <footer className="lc-foot">
          <div className="lc-wrap lc-foot__grid">
            <div>
              <p className="lc-logo lc-logo--foot">
                NextGen<span>Solar</span>
              </p>
              <p className="lc-foot__note">
                {labSite.name}. {labSite.region}.
              </p>
            </div>
            <div>
              <h3>Areas</h3>
              <ul className="lc-foot__areas">
                {labAreas.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3>Contact</h3>
              <p className="lc-foot__note">
                <a href={labTel}>{labSite.phoneDisplay}</a>
                <br />
                <a href={labWhatsApp}>WhatsApp</a>
              </p>
            </div>
          </div>
        </footer>

        <div className="lc-sticky">
          <a className="lc-sticky__call" href={labTel}>
            Call {labSite.phoneDisplay}
          </a>
          <a className="lc-sticky__wa" href={labWhatsApp}>
            WhatsApp
          </a>
        </div>
      </div>
    </ZoomProvider>
  )
}
