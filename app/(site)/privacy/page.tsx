import Link from 'next/link'
import { SITE } from '@/lib/site'

export const metadata = {
  alternates: { canonical: '/privacy' },
  title: "Privacy Policy (POPIA)",
  description: 'How NextGen handles personal information when you visit this informational website or contact the business directly.',
}

const sections = [
  { title: 'Who we are', body: `${SITE.name} is a property maintenance business based in Strand, Western Cape. We are responsible for personal information that we receive directly when you contact or engage our business. Contact us at ${SITE.email} or ${SITE.phoneDisplay}.` },
  { title: 'What this website collects', body: 'This website is an informational website. It does not provide customer accounts, a customer portal, enquiry forms, quotation request forms, online registration or file uploads. The website does not ask you to submit personal details through an on-site form. Our hosting provider may process basic technical request information in server logs for website operation, security and troubleshooting.' },
  { title: 'Contacting us directly', body: 'If you choose to contact NextGen Solar by telephone, email or WhatsApp, we will receive the information you choose to share through that channel, such as your name, contact details and the content of your message. WhatsApp and email are operated by their respective providers and are subject to their own privacy terms.' },
  { title: 'Why we use information', body: 'Information you provide directly may be used to respond to your communication, provide information about our services, arrange work you request, meet legal obligations and maintain appropriate business records. We do not sell personal information.' },
  { title: 'Service providers and transfers', body: 'The public website is intended to be hosted using the HostAfrica hosting service selected by NextGen Solar. When you use external links such as WhatsApp, email or embedded map content, those services may process technical information under their own privacy policies. The precise server-log retention and processing locations depend on the applicable provider terms.' },
  { title: 'Cookies and analytics', body: 'The public website migration removes the previous admin, portal, enquiry, quotation and visitor-presence features. No advertising or behavioural profiling is intended as part of this public-only website. The website counts page views and clicks on WhatsApp and telephone buttons with its own counter. This counter sets no cookies and does not store IP addresses or personal details; it records only the page path, the campaign source (taken from the link you arrived by), the device type and the date. Do Not Track is respected. Your browser or linked third-party services may still use their own technical cookies or storage.' },
  { title: 'Your rights under POPIA', body: 'Subject to applicable law, you may ask what personal information we hold about you, request correction or deletion where appropriate, object to certain processing, or withdraw consent where processing is based on consent. You may also lodge a complaint with the Information Regulator of South Africa.' },
  { title: 'Contact', body: `For privacy questions or requests, contact NextGen Solar at ${SITE.email} or ${SITE.phoneDisplay}.` },
]

export default function PrivacyPage() {
  return <main className="min-h-screen bg-jet px-4 py-16 text-paper sm:py-24"><div className="mx-auto max-w-4xl"><p className="text-xs font-bold uppercase tracking-[.2em] text-orange">NextGen Solar / Privacy</p><h1 className="mt-4 font-heading text-4xl font-extrabold uppercase sm:text-6xl">Privacy policy</h1><p className="mt-5 max-w-2xl text-sm leading-7 text-mist">This notice describes the public informational website scope. It should be reviewed against the final hosting provider settings and NextGen Solar business practices before launch.</p><div className="mt-12 space-y-9">{sections.map((section) => <section key={section.title} className="border-t border-darkgrey pt-6"><h2 className="font-heading text-xl font-bold uppercase">{section.title}</h2><p className="mt-3 max-w-3xl text-sm leading-7 text-mist">{section.body}</p></section>)}</div><Link href="/contact" className="mt-10 inline-flex border border-orange px-5 py-3 text-sm font-bold uppercase text-orange">Contact NextGen Solar ↗</Link></div></main>
}
