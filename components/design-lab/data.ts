import { services } from '@/lib/services'
import { site, whatsappLink } from '@/lib/site'
import type { ZoomItem } from './ZoomViewer'

/*
  Sample content for the design options. Real service names and real project
  photography, so the layouts are judged on the business's own material. No
  API calls and no admin data: these pages are previews only.
*/

export const labSite = site
export const labWhatsApp = whatsappLink('Hi NextGen Solar, I would like to request a quote.')
export const labTel = `tel:${site.phone}`

export type LabService = {
  slug: string
  name: string
  tagline: string
  photo: string
  blurb: string
}

const BLURBS: Record<string, string> = {
  'solar-panel-cleaning': 'Soft-wash cleaning that protects the glass and your warranty.',
  painting: 'Proper prep, quality systems, interior and exterior.',
  waterproofing: 'Roofs, balconies and parapets sealed before the winter rain.',
  paving: 'Driveways and walkways laid level, compacted and edged.',
  plumbing: 'Leaks, geysers, taps and blockages sorted the same week.',
  electrical: 'Lights, plugs, DB boards and fault-finding by qualified hands.',
  'high-pressure-cleaning': 'Driveways, walls and paving back to their original colour.',
  'pool-fibre-lining': 'Re-lining and repairs that stop the slow leak for good.',
  'rubble-removal': 'Site cleared, loaded and legally disposed of.',
  'steelwork-welding': 'Gates, railings, burglar bars and repairs on site.',
  handyman: 'The list of small jobs, done in one visit.',
  'subcontractor-work': 'Reliable trade capacity for builders and agents.',
}

export const labServices: LabService[] = services.map((s) => ({
  slug: s.slug,
  name: s.name,
  tagline: s.tagline,
  photo: `/site-media/service-${s.slug}.jpg`,
  blurb: BLURBS[s.slug] ?? s.tagline,
}))

/** The six services the options lead with. */
export const labTopServices = labServices.slice(0, 6)

export const labGallery: ZoomItem[] = [
  {
    src: '/site-media/renovation-cosmos-mews.jpg',
    alt: 'Renovated unit interior with freshly painted walls and new fittings',
    title: 'Full unit renovation',
    meta: 'Cosmos Mews, Strand',
  },
  {
    src: '/site-media/paving-cosmos-mews.jpg',
    alt: 'Newly laid paving outside a residential unit',
    title: 'Driveway paving',
    meta: 'Cosmos Mews, Strand',
  },
  {
    src: '/site-media/service-solar-panel-cleaning.jpg',
    alt: 'Technician soft-washing a rooftop solar array',
    title: 'Solar array clean',
    meta: 'Somerset West',
  },
  {
    src: '/site-media/exterior-gordons-bay.jpg',
    alt: 'Exterior of a coastal home after painting and maintenance',
    title: 'Exterior repaint',
    meta: "Gordon's Bay",
  },
  {
    src: '/site-media/service-waterproofing.jpg',
    alt: 'Waterproofing membrane applied to a flat roof',
    title: 'Roof waterproofing',
    meta: 'Strand',
  },
  {
    src: '/site-media/handyman-security-gate.jpg',
    alt: 'Security gate repaired and repainted',
    title: 'Security gate repair',
    meta: 'Somerset West',
  },
]

export const labHeroSlides = [
  '/site-media/hero-slide-01.jpg',
  '/site-media/hero-slide-05.jpg',
  '/site-media/hero-slide-09.jpg',
]

export const labStats = [
  { value: '12', label: 'Trades under one call' },
  { value: '4.9', label: 'Google review average' },
  { value: '48h', label: 'Typical quote turnaround' },
  { value: '9', label: 'Areas covered' },
]

export const labSteps = [
  { n: '01', title: 'Tell us the job', body: 'Send photos on WhatsApp or fill in the short form. Two minutes.' },
  { n: '02', title: 'Site visit or photo quote', body: 'We confirm scope and access, then price the work properly.' },
  { n: '03', title: 'Written quote in rand', body: 'Itemised labour and materials. No surprises on the invoice.' },
  { n: '04', title: 'Booked and done', body: 'Scheduled around the weather, with before-and-after photos.' },
]

/** Sample dashboard figures — illustrative only, not live business data. */
export const labKpis = [
  { label: 'Open enquiries', value: '14', delta: '+3 this week', tone: 'up' as const },
  { label: 'Quotes awaiting reply', value: 'R 186 400', delta: '7 quotes', tone: 'flat' as const },
  { label: 'Invoiced this month', value: 'R 94 250', delta: '+18%', tone: 'up' as const },
  { label: 'Overdue', value: 'R 12 800', delta: '2 invoices', tone: 'down' as const },
]

export const labJobs = [
  { ref: 'J-1042', client: 'Cosmos Views, Unit 36', trade: 'Renovation', when: 'Mon 15 Dec', status: 'In progress' },
  { ref: 'J-1043', client: 'Seaview Body Corporate', trade: 'Solar cleaning', when: 'Tue 16 Dec', status: 'Scheduled' },
  { ref: 'J-1044', client: 'M. Petersen, Strand', trade: 'Waterproofing', when: 'Thu 18 Dec', status: 'Quote sent' },
  { ref: 'J-1045', client: 'Harbour Island complex', trade: 'High-pressure clean', when: 'Fri 19 Dec', status: 'Scheduled' },
]

export const labAreas = [
  'Strand',
  "Gordon's Bay",
  'Somerset West',
  'Stellenbosch',
  'Kleinmond',
  'Grabouw',
  'Bot River',
  'Overberg',
]

export const labOptions = [
  { id: 'a', name: 'Workshop Depth', href: '/design-lab/a' },
  { id: 'b', name: 'Blueprint Light', href: '/design-lab/b' },
  { id: 'c', name: 'Bento Industrial', href: '/design-lab/c' },
] as const
