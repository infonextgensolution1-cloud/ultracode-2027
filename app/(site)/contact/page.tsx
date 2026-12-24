import type { ReactNode } from 'react'
import Image from 'next/image'
import WhatsAppEnquiryForm from './WhatsAppEnquiryForm'
import { SITE, whatsappLink } from '@/lib/site'
import { Arrow, PhoneGlyph, SectionHead, WhatsAppGlyph } from '@/components/home2027/shared'

const CONTACT_TITLE = 'Contact Us | Strand, Gordon’s Bay & Somerset West'
const CONTACT_DESC =
  'Call, WhatsApp or contact NextGen Solar Clean & Maintenance Solutions — Strand, Gordon’s Bay, Somerset West and the Overberg.'

export const metadata = {
  title: CONTACT_TITLE,
  description: CONTACT_DESC,
  alternates: { canonical: '/contact' },
  openGraph: { title: CONTACT_TITLE, description: CONTACT_DESC, url: '/contact' },
}

const CORE_AREAS = ['Strand', 'Gordon’s Bay', 'Somerset West']
const EXTENDED_AREAS = ['Helderberg Basin', 'Overberg', 'Stellenbosch', 'Paarl', 'Worcester', 'Cape Town']

function DirectCard({
  href,
  label,
  value,
  icon,
  external,
}: {
  href: string
  label: string
  value: string
  icon: ReactNode
  external?: boolean
}) {
  return (
    <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="ngx-direct__card">
      <span>
        <strong>{label}</strong>
        <small>{value}</small>
      </span>
      <span className="ngx-direct__ic" aria-hidden="true">
        {icon}
      </span>
    </a>
  )
}

export default function ContactPage() {
  return (
    <main className="ngx">
      <section className="ngx-subhero" aria-labelledby="ngx-contact-title">
        <div className="ngx-subhero__bg" aria-hidden="true">
          <Image
            src="/site-media/exterior-gordons-bay.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
          />
        </div>
        <div className="ngx-subhero__scrim" aria-hidden="true" />
        <div className="ngx-wrap ngx-subhero__in">
          <div>
            <p className="ngx-kicker">
              <span className="ngx-rule" aria-hidden="true" />
              NextGen Solar Clean &amp; Maintenance Solutions · Helderberg
            </p>
            <h1 id="ngx-contact-title" className="ngx-subhero__title">
              Contact us. <span className="ngx-o">Let’s talk.</span>
            </h1>
            <p className="ngx-subhero__lead">
              Property maintenance, handled by one local team. Tell us what needs attention — send a photo on WhatsApp or
              use the form below and we’ll come back with a clear written quote.
            </p>
            <div className="ngx-subhero__cta">
              <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="ngx-btn ngx-btn--orange">
                <WhatsAppGlyph className="ngx-ic" />
                WhatsApp our team
              </a>
              <a href={`tel:${SITE.phone}`} className="ngx-btn ngx-btn--line">
                <PhoneGlyph className="ngx-ic" />
                Call {SITE.phoneDisplay}
              </a>
            </div>
          </div>

          <ul className="ngx-subhero__stats" aria-label="Contact highlights">
            <li>
              <span>01 / Local</span>
              <strong>3 Towns</strong>
              <small>No callout fee locally</small>
            </li>
            <li>
              <span>02 / Trades</span>
              <strong>12</strong>
              <small>Service categories</small>
            </li>
            <li>
              <span>03 / Replies</span>
              <strong>Same day</strong>
              <small>Most WhatsApp quotes</small>
            </li>
          </ul>
        </div>
      </section>

      <section className="ngx-sec ngx-sec--paper" aria-labelledby="ngx-form-title">
        <div className="ngx-wrap">
          <SectionHead
            index="01"
            label="Start a conversation"
            id="ngx-form-title"
            title="Tell us what"
            accent="needs fixing."
            tone="light"
            sub="From a single repair to planned body corporate maintenance, get a straight conversation about scope, timing and price."
          />

          <div className="ngx-contact-grid">
            <div className="ngx-direct">
              <p className="ngx-label" style={{ marginBottom: 4 }}>
                <span className="ngx-label__i">01</span>
                <span className="ngx-label__t">Direct contact</span>
              </p>
              <DirectCard
                href={`tel:${SITE.phone}`}
                label="Call our team"
                value={SITE.phoneDisplay}
                icon={<PhoneGlyph className="ngx-ic" />}
              />
              <DirectCard
                href={whatsappLink()}
                label="WhatsApp"
                value="Send a photo or message directly"
                icon={<WhatsAppGlyph className="ngx-ic" />}
                external
              />
              <DirectCard
                href={`mailto:${SITE.email}`}
                label="Email"
                value={SITE.email}
                icon={<Arrow />}
              />
              <div className="ngx-direct__hours">
                <p style={{ margin: 0, fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--mut-d)' }}>
                  Business hours
                </p>
                <p style={{ margin: '6px 0 2px', fontFamily: 'var(--display)', fontSize: 24, fontWeight: 800, textTransform: 'uppercase' }}>
                  Monday – Saturday
                </p>
                <p style={{ margin: 0, fontSize: 14, color: 'var(--mut-d)' }}>07:00 – 19:00</p>
              </div>
            </div>

            <WhatsAppEnquiryForm />
          </div>
        </div>
      </section>

      <section className="ngx-sec ngx-sec--dark" aria-labelledby="ngx-where-title">
        <div className="ngx-wrap ngx-af">
          <div>
            <SectionHead
              index="02"
              label="Where we work"
              id="ngx-where-title"
              title="Local knowledge."
              accent="Reliable service."
              sub="Based in the Helderberg Basin, serving homeowners, body corporates, security complexes and light commercial properties."
            />
            <div className="ngx-af__panel">
              <div className="ngx-af__zone">
                <p className="ngx-af__k">
                  <i className="ngx-dot" aria-hidden="true" />
                  No callout fee
                </p>
                <ul className="ngx-tags ngx-tags--o">
                  {CORE_AREAS.map((area) => (
                    <li key={area}>{area}</li>
                  ))}
                </ul>
              </div>
              <div className="ngx-af__zone">
                <p className="ngx-af__k">Flat R350 callout outside Helderberg</p>
                <ul className="ngx-tags">
                  {EXTENDED_AREAS.map((area) => (
                    <li key={area}>{area}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="ngx-map">
            <iframe
              title="NextGen Solar on Google Maps — live map"
              src="https://www.google.com/maps?q=place_id:ChIJA4Z3AZU_jUURHiApfVOkoNY&z=12&output=embed"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
            <p className="ngx-map__link">
              <a href="https://www.google.com/maps/search/?api=1&query=NextGen%20Solar%20Cleaning%20Maintenance%20Solutions&query_place_id=ChIJA4Z3AZU_jUURHiApfVOkoNY" target="_blank" rel="noopener noreferrer">
                Open in Google Maps
              </a>
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
