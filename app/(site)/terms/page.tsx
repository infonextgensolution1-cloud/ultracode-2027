import Link from 'next/link'
import { SITE } from '@/lib/site'

export const metadata = {
  alternates: { canonical: '/terms' },
  title: 'Terms & Conditions | NextGen Solar Clean & Maintenance',
  description: 'General website and service terms for NextGen Solar Clean & Maintenance Solutions.',
}

const sections = [
  { title: 'Website information', points: ['The information on this website is provided for general guidance about NextGen Solar services, service areas and indicative pricing.', 'Service descriptions, availability and indicative prices may change. Please contact NextGen Solar to confirm current information before making decisions.'] },
  { title: 'Bookings and payment', points: ['Work is scheduled only after the scope, timing and applicable payment arrangements have been discussed and agreed directly with NextGen Solar.', 'Any deposit, balance, cancellation or payment conditions will be communicated before work is scheduled.', 'Additional work outside the agreed scope must be discussed and approved before it proceeds.'] },
  { title: 'Callout fees and service area', points: ['Callouts inside the Helderberg Basin (Strand, Gordon’s Bay and Somerset West) are free.', 'A R350 callout fee may apply outside the Helderberg Basin, including the Overberg, Stellenbosch, Paarl, Worcester and Cape Town. Confirm applicability when contacting NextGen Solar.'] },
  { title: 'Weather and scheduling', points: ['Exterior painting, waterproofing, solar cleaning and paving may be rescheduled where weather or site conditions make the work unsafe or unsuitable.', 'If a change is required, NextGen Solar will contact the customer to discuss an alternative date.'] },
  { title: 'Promotions', points: ['Promotional offers are subject to the stated eligibility, exclusions and validity period.', 'Any applicable promotion must be mentioned when contacting NextGen Solar and confirmed by the business before work is booked.'] },
]

export default function TermsPage() {
  return <main className="bg-jet"><section className="bg-jet px-4 py-10 text-center text-white sm:py-14"><p className="mb-2 font-heading text-sm font-bold uppercase tracking-wide text-orange">NextGen Solar Clean &amp; Maintenance</p><h1 className="font-heading text-4xl font-bold text-paper sm:text-6xl">Terms &amp; Conditions</h1><p className="mx-auto mt-4 max-w-xl text-lg text-mist">General terms for using this website and engaging NextGen Solar services.</p></section><section className="border-y border-darkgrey bg-graphite px-4 py-10 sm:py-14"><div className="mx-auto max-w-3xl space-y-6">{sections.map((section) => <article key={section.title} className="rounded-card border border-darkgrey bg-cardgrey p-6 sm:p-8"><h2 className="mb-3 font-heading text-xl font-bold text-paper sm:text-2xl">{section.title}</h2><ul className="list-disc space-y-2 pl-5 text-base leading-relaxed text-mist">{section.points.map((point) => <li key={point}>{point}</li>)}</ul></article>)}<article className="rounded-card border border-darkgrey bg-cardgrey p-6 sm:p-8"><h2 className="mb-3 font-heading text-xl font-bold text-paper">Questions</h2><p className="text-base leading-relaxed text-mist">Call <a href={`tel:${SITE.phone}`} className="text-orange hover:underline">{SITE.phoneDisplay}</a> or email <a href={`mailto:${SITE.email}`} className="break-all text-orange hover:underline">{SITE.email}</a>.</p></article><p className="text-center text-sm text-mist">See our <Link href="/privacy" className="text-orange hover:underline">Privacy Policy</Link> or <Link href="/contact" className="text-orange hover:underline">contact NextGen Solar</Link>.</p></div></section></main>
}
