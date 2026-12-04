import type { Metadata } from 'next'
import Link from 'next/link'
import { getSlotPhotos } from '@/lib/queries'
import { whatsappLink } from '@/lib/site'
import { COMMERCIAL_COMBOS, RECURRING_PACKAGES, SEASONAL_COMBOS, type Package } from '@/lib/packages'
import { Arrow, PhotoFill, SectionHead, WhatsAppGlyph, d, pad } from '@/components/home2027/shared'

export const revalidate = 60

export const metadata: Metadata = {
  alternates: { canonical: '/maintenance-packages' },
  title: 'Maintenance Packages in Strand & Somerset West',
  description:
    "Recurring, seasonal and complex maintenance packages in Strand, Gordon's Bay and Somerset West. Plans from R850 per visit, VAT excl.",
}

function PackageGrid({ packages, joinable = false }: { packages: Package[]; joinable?: boolean }) {
  return (
    <ul className="ngx-pkg">
      {packages.map((pkg, i) => (
        <li key={pkg.name} className={pkg.featured ? 'is-featured' : undefined} data-reveal style={d(i)}>
          <div className="ngx-pkg__top">
            <span>{pad(i + 1)} · {pkg.frequency}</span>
            {pkg.featured && <em>{pkg.badge || 'Featured'}</em>}
          </div>
          <h3>{pkg.name}</h3>
          <p className="ngx-pkg__price">{pkg.price}<small>{pkg.unit} · VAT excl.</small></p>
          <ul>{pkg.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
          <Link href={joinable ? '#join' : '/contact'} className={`ngx-btn ngx-btn--block ${pkg.featured ? 'ngx-btn--orange' : 'ngx-btn--line'}`}>
            {joinable ? 'Choose this plan' : 'Ask about this plan'} <Arrow />
          </Link>
        </li>
      ))}
    </ul>
  )
}

const SLOTS = ['maintenance_high_pressure', 'maintenance_painting', 'maintenance_paving']

export default async function MaintenancePackagesPage() {
  const photos = await getSlotPhotos(SLOTS)
  const gallery = SLOTS.flatMap((slot) => (photos[slot]?.image_url ? [{ src: photos[slot].image_url, caption: photos[slot].caption || 'NextGen Solar maintenance project' }] : []))

  return (
    <main className="ngx">
      <section className="ngx-subhero" aria-labelledby="ngx-mp-title">
        <div className="ngx-subhero__bg" aria-hidden="true">
          <PhotoFill photo={{ src: '/site-media/hero-slide-07.jpg', caption: '' }} sizes="100vw" priority />
        </div>
        <div className="ngx-subhero__scrim" aria-hidden="true" />
        <div className="ngx-wrap ngx-subhero__in">
          <div>
            <p className="ngx-kicker"><span className="ngx-rule" aria-hidden="true" />Planned care · Helderberg Basin</p>
            <h1 id="ngx-mp-title" className="ngx-subhero__title">Property maintenance <span className="ngx-o">packages.</span></h1>
            <p className="ngx-subhero__lead">Recurring care, seasonal jobs and shared properties across Strand, Gordon’s Bay and Somerset West. One point of contact.</p>
            <div className="ngx-subhero__cta">
              <a href="#recurring" className="ngx-btn ngx-btn--orange">Explore plans ↓</a>
              <Link href="/price-list" className="ngx-btn ngx-btn--line">Full price list <Arrow /></Link>
            </div>
          </div>
          <ul className="ngx-subhero__stats" aria-label="Package highlights">
            <li><span>01 / Recurring</span><strong>R850</strong><small>Per visit, from</small></li>
            <li><span>02 / Seasonal</span><strong>R2 150</strong><small>Once-off, from</small></li>
            <li><span>03 / Complexes</span><strong>R2 800</strong><small>Per visit, from</small></li>
          </ul>
        </div>
      </section>

      <section id="recurring" className="ngx-sec ngx-sec--paper" aria-labelledby="ngx-mp-recurring">
        <div className="ngx-wrap">
          <SectionHead index="01" label="Recurring plans" id="ngx-mp-recurring" title="Keep ahead" accent="of the work." tone="light" sub="Choose the visit frequency that fits your property, budget ahead and reduce last-minute call-outs." />
          <PackageGrid packages={RECURRING_PACKAGES} joinable />
          <p className="ngx-pkg__note">Panel counts above 20 are priced at the standard per-panel rate. Exact scope and pricing are confirmed before the first visit.</p>
        </div>
      </section>

      {gallery.length > 0 && (
        <section className="ngx-sec ngx-sec--dark" aria-labelledby="ngx-mp-work">
          <div className="ngx-wrap">
            <SectionHead index="02" label="Our work" id="ngx-mp-work" title="Real jobs." accent="Local properties." />
            <div className="ngx-pkg-photos">
              {gallery.map((photo) => (
                <figure key={photo.src}>
                  <div><PhotoFill photo={photo} sizes="(max-width: 700px) 100vw, 33vw" /></div>
                  <figcaption>{photo.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      <section id="seasonal" className="ngx-sec ngx-sec--paper" aria-labelledby="ngx-mp-seasonal">
        <div className="ngx-wrap">
          <SectionHead index="03" label="Seasonal combinations" id="ngx-mp-seasonal" title="Built for" accent="Cape weather." tone="light" sub="Prepare for winter rain or refresh for summer in one coordinated visit." />
          <PackageGrid packages={SEASONAL_COMBOS} />
          <p className="ngx-pkg__note">Once-off project pricing; final scope confirmed on site.</p>
        </div>
      </section>

      <section id="commercial" className="ngx-sec ngx-sec--dark" aria-labelledby="ngx-mp-commercial">
        <div className="ngx-wrap">
          <SectionHead index="04" label="Shared properties" id="ngx-mp-commercial" title="One team." accent="One plan." sub="Maintenance for body corporates, security complexes and light commercial sites." />
          <div className="ngx-pkg-light"><PackageGrid packages={COMMERCIAL_COMBOS} /></div>
          <p className="ngx-pkg__note">Typical starting scopes. Larger and multi-building sites are priced after a walk-through.</p>
        </div>
      </section>

      <section id="join" className="ngx-sec ngx-sec--ink ngx-sec--cta" aria-labelledby="ngx-mp-join">
        <div className="ngx-wrap">
          <div className="ngx-cta">
            <div className="ngx-cta__copy">
              <p className="ngx-label"><span className="ngx-label__i">05</span><span className="ngx-label__t">Talk to our team</span></p>
              <h2 id="ngx-mp-join" className="ngx-cta__title">Plan your <span className="ngx-o">maintenance.</span></h2>
              <p className="ngx-cta__p">Tell us about your home, complex or business and we’ll help you choose the right package.</p>
              <div className="ngx-cta__btns">
                <Link href="/contact" className="ngx-btn ngx-btn--orange">Contact our team <Arrow /></Link>
                <a href={whatsappLink("Hi NextGen, I'd like to ask about a maintenance package.")} target="_blank" rel="noopener noreferrer" className="ngx-btn ngx-btn--paper">
                  <WhatsAppGlyph className="ngx-ic" />WhatsApp NextGen Solar
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
