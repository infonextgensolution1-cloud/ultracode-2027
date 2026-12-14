import type { Metadata } from 'next'
import Link from 'next/link'
import LabBar from '@/components/design-lab/LabBar'
import { labGallery } from '@/components/design-lab/data'
import { ZoomProvider, Zoomable } from '@/components/design-lab/ZoomViewer'
import './index.css'

export const metadata: Metadata = { title: 'Compare the design options' }

const OPTIONS = [
  {
    id: 'a',
    name: 'Workshop Depth',
    href: '/design-lab/a',
    photo: '/site-media/hero-slide-01.jpg',
    summary:
      'Dark workshop surfaces with layered shadows, an orange edge-light on hover and condensed uppercase headlines. Closest to the site as it stands, but with real depth.',
    type: 'Barlow Condensed headlines · Inter body',
    best: 'Strongest on desktop. Reads as a working trade team.',
    watch: 'Dark screens can be harder to read outdoors in bright sun.',
  },
  {
    id: 'b',
    name: 'Blueprint Light',
    href: '/design-lab/b',
    photo: '/site-media/exterior-gordons-bay.jpg',
    summary:
      'A light, warm paper surface with a hairline blueprint grid, soft shading and a black header band. Body text one step larger, headings in sentence case.',
    type: 'Archivo headlines · Inter body, larger',
    best: 'Easiest to read on a phone in daylight. Photos pop against the light background.',
    watch: 'Less of the industrial, workshop feel than the dark options.',
  },
  {
    id: 'c',
    name: 'Bento Industrial',
    href: '/design-lab/c',
    photo: '/site-media/service-solar-panel-cleaning.jpg',
    summary:
      'Everything is a block. Frosted dark tiles of mixed sizes float above a lit backdrop, with a faint light following the pointer. The same block language runs through to the dashboard.',
    type: 'Space Grotesk headlines · Inter body',
    best: 'Most modern. Tiles reflow cleanly from a four-column desktop grid to a phone.',
    watch: 'Busiest of the three — needs good photography in every tile.',
  },
] as const

const SHADOWS = [
  { name: 'Step 1', note: 'Resting cards, list rows', cls: 'e1' },
  { name: 'Step 2', note: 'Standard cards, buttons', cls: 'e2' },
  { name: 'Step 3', note: 'Hover, lightbox, modals', cls: 'e3' },
]

export default function DesignLabIndex() {
  return (
    <ZoomProvider>
      <LabBar />
      <main className="li">
        <section className="li-hero lab-wrap">
          <p className="lab-label">Internal preview · not public</p>
          <h1 className="li-h1">Three design directions</h1>
          <p className="li-lede">
            Same content, same brand rules — black, white and orange with lime kept for focus rings
            and the availability dot. Open each option, then say which direction to take forward.
            Nothing here changes the live site: these pages sit in their own preview area and the
            homepage, forms and links are untouched.
          </p>
        </section>

        <section className="li-options lab-wrap">
          {OPTIONS.map((o) => (
            <article key={o.id} className="li-card">
              <Link href={o.href} className="li-card__media" aria-label={`Open option ${o.id.toUpperCase()}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={o.photo} alt="" loading="lazy" />
                <span className="li-card__badge">Option {o.id.toUpperCase()}</span>
              </Link>
              <div className="li-card__body">
                <h2>{o.name}</h2>
                <p className="li-card__summary">{o.summary}</p>
                <dl className="li-meta">
                  <div>
                    <dt>Type</dt>
                    <dd>{o.type}</dd>
                  </div>
                  <div>
                    <dt>Strength</dt>
                    <dd>{o.best}</dd>
                  </div>
                  <div>
                    <dt>Watch out</dt>
                    <dd>{o.watch}</dd>
                  </div>
                </dl>
                <Link className="lab-btn lab-btn--primary" href={o.href}>
                  Open option {o.id.toUpperCase()}
                </Link>
              </div>
            </article>
          ))}
        </section>

        <section className="li-sec lab-wrap">
          <p className="lab-label">Shared foundations</p>
          <h2 className="li-h2">What all three share</h2>
          <div className="li-found">
            <div className="li-found__block">
              <h3>Elevation — three steps</h3>
              <p>
                Depth comes from two layered shadows plus a one-pixel highlight along the top edge,
                so a panel reads as a lit surface rather than a floating rectangle.
              </p>
              <div className="li-shadows">
                {SHADOWS.map((s) => (
                  <div key={s.cls} className={`li-shadow li-shadow--${s.cls}`}>
                    <strong>{s.name}</strong>
                    <span>{s.note}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="li-found__block">
              <h3>Type scale</h3>
              <p>
                Headings and body sizes grow with the screen between fixed limits, so nothing has to
                be hand-tuned per breakpoint. Body copy holds a 48–65 character measure.
              </p>
              <div className="li-type">
                <span className="li-type__h1">Display</span>
                <span className="li-type__h2">Section heading</span>
                <span className="li-type__h3">Card heading</span>
                <span className="li-type__body">
                  Body copy at the reading size, which the A− and A+ control in the bar above scales
                  up or down for the whole page.
                </span>
              </div>
            </div>

            <div className="li-found__block">
              <h3>Zoom in and out</h3>
              <p>
                Every project photo opens in a full-screen viewer. Zoom with the + and − buttons, the
                scroll wheel, a two-finger pinch or a double-tap; drag to move around; Esc closes.
                Try it:
              </p>
              <div className="li-zoomrow">
                {labGallery.slice(0, 3).map((item, i) => (
                  <Zoomable key={item.src} items={labGallery} index={i} className="li-zoomrow__item" />
                ))}
              </div>
            </div>

            <div className="li-found__block">
              <h3>Motion and access</h3>
              <ul className="li-list">
                <li>Cards lean at most 4° towards the pointer, and not at all on touch screens.</li>
                <li>
                  Everything stops moving for a visitor whose device asks for reduced motion — the
                  pages stay fully readable.
                </li>
                <li>Lime focus ring on every link, button and field; 44px minimum tap targets.</li>
                <li>Black headers keep white text; no pink anywhere; prices in rand.</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="li-sec lab-wrap">
          <p className="lab-label">One thing to decide</p>
          <h2 className="li-h2">The orange button</h2>
          <p className="li-lede li-lede--sm">
            White text on the brand orange measures 3.2:1, which is under the 4.5:1 that WCAG AA asks
            for at button size. It is what the live site uses today, so nothing is broken — but if you
            want the buttons to pass, there are two ways, both still unmistakably NGMS orange. Tell me
            which you prefer and I will carry it through.
          </p>
          <div className="li-buttons">
            <div className="li-buttons__item">
              <span className="li-swatch li-swatch--now">Get a free quote</span>
              <strong>As it is now</strong>
              <span>White on #FF5514 · 3.2:1 · fails AA at this size</span>
            </div>
            <div className="li-buttons__item">
              <span className="li-swatch li-swatch--dark">Get a free quote</span>
              <strong>Near-black text</strong>
              <span>Keeps the exact brand orange · 6.2:1 · passes AA</span>
            </div>
            <div className="li-buttons__item">
              <span className="li-swatch li-swatch--deep">Get a free quote</span>
              <strong>Deeper orange fill</strong>
              <span>White on #C73A00 · 5.2:1 · passes AA</span>
            </div>
          </div>
        </section>

        <section className="li-sec lab-wrap">
          <p className="lab-label">What happens next</p>
          <h2 className="li-h2">Picking a direction</h2>
          <ol className="li-next">
            <li>
              Open A, B and C on your phone and on a laptop. The preview bar at the top switches
              between them.
            </li>
            <li>
              Tell me which one to take forward — or which parts of each (for example B&apos;s
              readability with C&apos;s photo tiles).
            </li>
            <li>
              I then build the chosen direction against the real homepage, service and portfolio
              pages on staging, keeping the existing routes, quotation forms, APIs and SEO exactly as
              they are, for your approval before anything goes live.
            </li>
          </ol>
        </section>
      </main>
    </ZoomProvider>
  )
}
