import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import localFont from 'next/font/local'
import { FacebookIcon, WhatsAppIcon } from '@/lib/icons'
import { LOGO_DATA_URI } from '@/lib/logo'
import { SITE, whatsappLink } from '@/lib/site'
import { site as officeSite } from '@/lib/office-site'
import { services } from '@/lib/services'
import { SiteHeader } from '@/components/site-header'
import { getBusinessHours, hoursLabel, hoursDayNames, type BusinessHours } from '@/lib/business-hours'
import { Phone } from 'lucide-react'
import PWARegister from '@/components/PWARegister'
import AttributionTracker from '@/components/AttributionTracker'
import SiteAnalytics from '@/components/SiteAnalytics'
import { getGoogleReviews, type GoogleReviewsData } from '@/lib/google-reviews'
import './globals.css'
import './ngms-industrial-editorial.css'
import './typography.css'
import './homepage-2027.css'
import './interactions.css'
import './homepage-refresh.css'
import Interactions from '@/components/Interactions'
import './buttons.css'
import './homepage-v3.css'
// Approved design direction (Option A, "Workshop Depth"). Loaded last so it
// refines the existing styles; see DESIGN.md.
import './workshop-depth.css'

// Solar Forge type system: locally bundled Inter for body/UI, Poppins for display headings,
// and Barlow Condensed for 2027 industrial-editorial headlines (.ngx).
const bodyFont = localFont({ src: '../../public/fonts/inter-latin-variable.woff2', weight: '100 900', variable: '--font-body', display: 'swap' })
const headingFont = localFont({ src: [
  { path: '../../public/fonts/poppins-500-normal.woff2', weight: '500' },
  { path: '../../public/fonts/poppins-600-normal.woff2', weight: '600' },
  { path: '../../public/fonts/poppins-700-normal.woff2', weight: '700' },
  { path: '../../public/fonts/poppins-800-normal.woff2', weight: '800' },
], variable: '--font-heading', display: 'swap' })
const displayFont = localFont({ src: [
  { path: '../../public/fonts/barlow-condensed-600-normal.woff2', weight: '600' },
  { path: '../../public/fonts/barlow-condensed-700-normal.woff2', weight: '700' },
  { path: '../../public/fonts/barlow-condensed-800-normal.woff2', weight: '800' },
  { path: '../../public/fonts/barlow-condensed-900-normal.woff2', weight: '900' },
], variable: '--ngx-display', display: 'swap' })

const FACEBOOK_URL = 'https://www.facebook.com/p/Nextgen-Solar-Maintenance-Solutions-61590183304623/'
const WHATSAPP_URL = whatsappLink()

const SITE_TITLE = 'NextGen Solar Clean & Maintenance Solutions | Helderberg'
const SITE_DESCRIPTION =
  'Solar panel cleaning, painting, waterproofing, paving, plumbing, electrical and property maintenance across Strand, Gordon’s Bay and Somerset West. One call. All solutions.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE_TITLE, template: '%s | NextGen Solar' },
  description: SITE_DESCRIPTION,
  applicationName: SITE.shortName,
  generator: 'Next.js',
  robots: {
    index: officeSite.indexable,
    follow: officeSite.indexable,
    googleBot: {
      index: officeSite.indexable,
      follow: officeSite.indexable,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    siteName: SITE.name,
    locale: 'en_ZA',
    type: 'website',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'NextGen Solar Clean & Maintenance Solutions — One Call. All Solutions.' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/opengraph-image'],
  },
  icons: {
    icon: [{ url: '/logo.png', sizes: '192x192', type: 'image/png' }],
    apple: '/logo.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0A0A0A',
  colorScheme: 'dark',
}

const localBusinessJsonLd = (hours: BusinessHours, gbp?: GoogleReviewsData) => ({
  '@context': 'https://schema.org',
  '@type': 'HomeAndConstructionBusiness',
  '@id': `${SITE.url}/#business`,
  name: SITE.name,
  alternateName: SITE.shortName,
  url: SITE.url,
  logo: `${SITE.url}/opengraph-image`,
  image: `${SITE.url}/opengraph-image`,
  telephone: SITE.phone,
  email: SITE.email,
  slogan: 'One Call. All Solutions.',
  priceRange: 'R550+',
  address: { '@type': 'PostalAddress', addressLocality: 'Strand', addressRegion: 'Western Cape', addressCountry: 'ZA' },
  areaServed: SITE.serviceAreas.map((name) => ({ '@type': 'Place', name: `${name}, Western Cape` })),
  openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: hoursDayNames(hours.days), opens: hours.open, closes: hours.close }],
  contactPoint: [{ '@type': 'ContactPoint', telephone: SITE.phone, contactType: 'customer service', areaServed: 'ZA' }],
  sameAs: [FACEBOOK_URL],
  ...(gbp?.rating && gbp.userRatingCount
    ? {
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: Number(gbp.rating.toFixed(1)),
          reviewCount: gbp.userRatingCount,
          bestRating: 5,
          worstRating: 1,
        },
      }
    : {}),
  ...(gbp?.reviews?.length
    ? {
        review: gbp.reviews.slice(0, 4).map((r) => ({
          '@type': 'Review',
          author: { '@type': 'Person', name: r.authorName || 'Google Customer' },
          reviewRating: { '@type': 'Rating', ratingValue: r.rating ?? 5, bestRating: 5 },
          reviewBody: r.text || '',
        })),
      }
    : {}),
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Property maintenance services',
    itemListElement: services.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.name, url: `${SITE.url}/services/${s.slug}` } })),
  },
})

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [hours, gbp] = await Promise.all([getBusinessHours(), getGoogleReviews()])
  return (
    <html lang="en-ZA" className={`font-body ${bodyFont.variable} ${headingFont.variable} ${displayFont.variable}`}>
      <body className="bg-jet font-body">
        <a href="#main-content" className="skip-link">Skip to content</a>
        <PWARegister />
        <AttributionTracker />
        <SiteAnalytics />
        <Interactions />
        {/* Escape "<" so review text from Google can never close this script tag and run as script. */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd(hours, gbp)).replace(/</g, '\\u003c') }} />
        <SiteHeader hours={hoursLabel(hours)} />
        <div id="main-content" tabIndex={-1} className="outline-none">
          {children}
        </div>
        <footer data-site-marketing className="bg-jet text-mist text-sm border-t border-darkgrey">
          <div className="border-b border-darkgrey">
            <div className="max-w-6xl mx-auto px-4 py-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div>
                <p className="font-heading font-bold text-2xl sm:text-3xl text-paper uppercase tracking-tight">One call. <span className="text-blue">All solutions.</span></p>
                <p className="text-mist mt-1">Property maintenance across Strand, Gordon&rsquo;s Bay and Somerset West.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn-quote">WhatsApp NextGen Solar</a>
              </div>
            </div>
          </div>
          <div className="max-w-6xl mx-auto px-4 pt-10 sm:pt-12 pb-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-10">
            <div>
              <img src={LOGO_DATA_URI} alt={`${SITE.name} logo`} width={160} height={48} className="h-12 w-auto mb-4" />
              <p>Multi-trade property maintenance for homes, body corporates, security complexes and light commercial properties.</p>
              <div className="flex items-center gap-1 mt-3 -ml-2">
                <a href={FACEBOOK_URL} aria-label="NextGen on Facebook" className="text-facebook hover:opacity-80 p-2.5" target="_blank" rel="noopener noreferrer"><FacebookIcon className="h-7 w-7" /></a>
                <a href={WHATSAPP_URL} aria-label="WhatsApp NextGen" className="text-whatsapp hover:opacity-80 p-2.5" target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="h-7 w-7" /></a>
              </div>
            </div>
            <nav aria-label="Services">
              <h2 className="font-heading font-semibold text-paper mb-4 uppercase tracking-wide text-xs">Services</h2>
              <ul className="grid grid-cols-1 gap-x-3">
                {services.map((s) => <li key={s.slug}><Link href={s.slug === 'solar-panel-cleaning' ? '/services/solar-panel-cleaning' : `/services/${s.slug}`} className="hover:text-blue inline-flex items-center min-h-10 sm:min-h-0 sm:py-1">{s.name}</Link></li>)}
              </ul>
            </nav>
            <nav aria-label="Quick links">
              <h2 className="font-heading font-semibold text-paper mb-4 uppercase tracking-wide text-xs">Company</h2>
              <ul className="grid grid-cols-2 sm:grid-cols-1 gap-x-3">
                { [['/portfolio', 'Projects'], [WHATSAPP_URL, 'WhatsApp chat'], ['/gallery', 'Gallery'], ['/price-list', 'Price list'], ['/maintenance-packages', 'Maintenance plans'], ['/areas', 'Areas we serve'], ['/body-corporate-maintenance', 'Body corporates'], ['/roi-calculator', 'Instant estimator & ROI'], ['/about', 'About'], ['/faq', 'FAQ'], ['/contact', 'Contact']].map(([href, label]) => <li key={href}>{href.startsWith('https://') ? <a href={href} target="_blank" rel="noopener noreferrer" className="hover:text-blue inline-flex items-center min-h-10 sm:min-h-0 sm:py-1">{label}</a> : <Link href={href} className="hover:text-blue inline-flex items-center min-h-10 sm:min-h-0 sm:py-1">{label}</Link>}</li>)}
              </ul>
            </nav>
            <div>
              <h2 className="font-heading font-semibold text-paper mb-4 uppercase tracking-wide text-xs">Contact</h2>
              <ul className="space-y-1">
                <li><a href={`tel:${SITE.phone}`} className="text-paper font-semibold hover:text-blue inline-block py-2 sm:py-1">{SITE.phoneDisplay}</a></li>
                <li className="break-all"><a href={`mailto:${SITE.email}`} className="hover:text-blue inline-block py-2 sm:py-1">{SITE.email}</a></li>
                <li>{hoursLabel(hours).replace(/–/g, '\u2013')}</li>
                <li className="pt-2">Strand &middot; Gordon&rsquo;s Bay &middot; Somerset West</li>
                <li>Also serving the Overberg, Stellenbosch, Paarl, Worcester and Cape Town</li>
                <li className="text-paper">R350 callout fee outside the Helderberg</li>
              </ul>
            </div>
          </div>
          <div className="max-w-6xl mx-auto px-4 pb-24 sm:pb-8 sm:pr-32 pt-6 border-t border-darkgrey text-xs flex flex-wrap items-center justify-between gap-3">
            <span className="opacity-80">&copy; {new Date().getFullYear()} {SITE.name}. All rights reserved. Helderberg Basin, Western Cape &middot; Sole proprietor, not VAT registered.</span>
            <span className="flex flex-wrap gap-x-5">
              <Link href="/terms" className="hover:text-blue inline-flex items-center min-h-10 sm:min-h-0 sm:py-1">Terms &amp; Conditions</Link>
              <Link href="/privacy" className="hover:text-blue inline-flex items-center min-h-10 sm:min-h-0 sm:py-1">Privacy Policy (POPIA)</Link>
              <a href="/login" aria-label="NGMS owner sign in" title="NGMS" rel="nofollow" className="inline-flex items-center rounded-full border border-darkgrey px-2.5 py-1 text-[10px] font-bold tracking-[0.18em] text-mist/70 transition-colors hover:border-orange hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange">NGMS</a>
            </span>
          </div>
        </footer>
        <a data-site-marketing href={WHATSAPP_URL} aria-label="WhatsApp NextGen — start a chat" target="_blank" rel="noopener noreferrer" className="hidden sm:flex fixed z-50 items-center justify-center h-16 w-16 sm:h-[5.5rem] sm:w-[5.5rem] rounded-full border border-orange bg-jet shadow-[0_0_0_1px_rgba(255,106,0,0.25),0_8px_28px_rgba(0,0,0,0.45)] transition-transform duration-200 hover:scale-105 hover:shadow-[0_0_20px_rgba(255,106,0,0.18)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange" style={{ bottom: 'calc(1rem + env(safe-area-inset-bottom))', right: 'calc(1rem + env(safe-area-inset-right))' }}>
          <WhatsAppIcon className="h-10 w-10 text-[#25D366] drop-shadow-[0_0_8px_rgba(37,211,102,0.8)]" />
        </a>
        <div className="sm:hidden fixed inset-x-0 bottom-0 z-50 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] bg-jet/95 backdrop-blur-xl border-t border-darkgrey" data-site-marketing>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn-quote !min-h-12 !py-2">WhatsApp NextGen Solar</a>
            <a href={`tel:${SITE.phone}`} aria-label={`Call NextGen on ${SITE.phoneDisplay}`} className="flex min-h-12 min-w-12 items-center justify-center rounded-xl border border-darkgrey bg-jet px-3 py-2 text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B7FF00]">
              <Phone className="h-6 w-6" aria-hidden="true" />
            </a>
          </div>
        </div>
      </body>
    </html>
  )
}