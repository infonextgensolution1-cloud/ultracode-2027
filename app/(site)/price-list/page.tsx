import Link from 'next/link'
import { whatsappLink } from '@/lib/site'
import { Arrow, SectionHead, WhatsAppGlyph, pad } from '@/components/home2027/shared'

export const metadata = {
  alternates: { canonical: '/price-list' },
  title: 'Price List | NextGen Solar Clean & Maintenance Solutions',
  description:
    "Clear starting rates for solar cleaning, painting, waterproofing, paving and more across Strand, Gordon's Bay and Somerset West.",
}

type Row = { label: string; price: string; note?: string }
type Table = { title: string; index: string; intro: string; rows: Row[]; cols: [string, string, string?] }

const tables: Table[] = [
  {
    title: 'Solar Panel Cleaning',
    index: '01',
    intro: 'Careful cleaning for residential solar systems. Final pricing depends on access and panel count.',
    cols: ['System size', 'Starting price', 'Notes'],
    rows: [
      { label: 'Up to 10 panels', price: 'R550', note: 'Gentle soft wash' },
      { label: '11–20 panels', price: 'R950', note: 'Most common residential size' },
      { label: '21–30 panels', price: 'R1 350' },
      { label: '31–40 panels', price: 'R1 700' },
      { label: '41+ panels', price: 'R50 / panel', note: 'Volume pricing' },
      { label: 'Maintenance plan (every 4–6 months)', price: '15% off', note: 'Priority booking' },
    ],
  },
  {
    title: 'High-Pressure Cleaning',
    index: '02',
    intro: 'Restore outdoor surfaces with the right pressure and cleaning method for the material.',
    cols: ['Service', 'Starting price', 'Notes'],
    rows: [
      { label: 'Driveway / paving', price: 'R28 / m²', note: 'Light to medium soiling' },
      { label: 'Exterior walls', price: 'R25 / m²' },
      { label: 'Roof (soft wash preferred)', price: 'R32 / m²', note: 'Tile or metal' },
      { label: 'Boundary walls', price: 'R30 / m²', note: 'Both sides quoted separately' },
      { label: 'Full exterior package', price: 'R2 200', note: 'Typical single-storey' },
    ],
  },
  {
    title: 'Painting',
    index: '03',
    intro: 'Labour and standard materials. Surface preparation, access and final coating system affect the price.',
    cols: ['Surface', 'Price per m²', 'Notes'],
    rows: [
      { label: 'Interior walls (2 coats)', price: 'R75–R110', note: 'Good condition, mid-range acrylic' },
      { label: 'Exterior walls (2 coats)', price: 'R85–R130', note: 'Coastal-grade paint recommended' },
      { label: 'Ceilings', price: 'R65–R95' },
      { label: 'Roof (metal / tile)', price: 'R55–R95', note: 'Includes wash & prep' },
      { label: 'Feature wall / feature colour', price: '+R25 / m²' },
    ],
  },
  {
    title: 'Waterproofing',
    index: '04',
    intro: 'System selection is based on the surface, water ingress, exposure and required preparation.',
    cols: ['System', 'Price per m²', 'Notes'],
    rows: [
      { label: 'Acrylic / liquid membrane', price: 'R180–R280', note: 'Balconies, parapets, light roofs' },
      { label: 'Torch-on bitumen (single layer)', price: 'R260–R380', note: 'Flat roofs' },
      { label: 'Torch-on (double layer)', price: 'R340–R480', note: 'High-exposure or long-life' },
      { label: 'Wall damp treatment', price: 'R120–R180', note: 'Rising / penetrating damp' },
      { label: 'Balcony full rebuild', price: 'R1 400 / m²', note: 'Tiles extra' },
    ],
  },
  {
    title: 'Other Core Services',
    index: '05',
    intro: 'Starting rates for common property maintenance jobs. Materials and job-specific requirements may be additional.',
    cols: ['Service', 'Starting price', 'Unit / notes'],
    rows: [
      { label: 'Gutter cleaning & flush', price: 'R650', note: 'Per house, single storey' },
      { label: 'Plumbing — basic call-out + 1 hour', price: 'R850', note: 'Labour only' },
      { label: 'Electrical — basic call-out + 1 hour', price: 'R950', note: 'COC extra if required' },
      { label: 'Pool fibre lining', price: 'R450 / m²', note: 'Includes surface prep' },
      { label: 'Paving (new)', price: 'R280 / m²', note: 'Supply + lay; stock subject to availability' },
      { label: 'Steelwork / welding', price: 'R650 / hour', note: 'Materials additional' },
      { label: 'Rubble removal', price: 'R1 800', note: 'Per bakkie load' },
      { label: 'Handyman hourly rate', price: 'R380 / hour', note: 'Minimum 2 hours' },
      { label: 'Crack repair', price: 'R65 / m' },
      { label: 'Old paint stripping', price: 'R80 / m²' },
    ],
  },
]

function PriceTable({ table }: { table: Table }) {
  return (
    <section id={`service-${table.index}`} className="ngx-rate" aria-labelledby={`rate-title-${table.index}`}>
      <div className="ngx-rate__intro">
        <p className="ngx-label" style={{ marginBottom: 10 }}>
          <span className="ngx-label__i">{table.index}</span>
          <span className="ngx-label__t">Rate card</span>
        </p>
        <h2 id={`rate-title-${table.index}`}>{table.title}</h2>
        <p>{table.intro}</p>
      </div>
      <div className="ngx-table-wrap">
        <table className="ngx-table">
          <thead>
            <tr>
              {table.cols.filter(Boolean).map((col) => (
                <th key={col}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, idx) => (
              <tr key={row.label}>
                <td>
                  <span className="ngx-table__idx">{pad(idx + 1)}</span>
                  {row.label}
                </td>
                <td className="ngx-table__price">{row.price}</td>
                <td className="ngx-table__note">{row.note ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default function PriceListPage() {
  return (
    <main className="ngx">
      <section className="ngx-subhero" aria-labelledby="ngx-price-title">
        <div className="ngx-wrap ngx-subhero__in">
          <div>
            <p className="ngx-kicker">
              <span className="ngx-rule" aria-hidden="true" />
              Transparent rates · ZAR (excl. VAT)
            </p>
            <h1 id="ngx-price-title" className="ngx-subhero__title">
              Clear scope. <span className="ngx-o">Clear rates.</span>
            </h1>
            <p className="ngx-subhero__lead">
              Straightforward starting prices for property maintenance across Strand, Gordon’s Bay, Somerset West and the
              Helderberg Basin. Scope and final pricing are always agreed in writing before work starts.
            </p>
            <div className="ngx-subhero__cta">
              <Link href="/contact" className="ngx-btn ngx-btn--orange">
                Request a written quote <Arrow />
              </Link>
              <a
                href={whatsappLink('Please send me more information about the NextGen Solar price list.')}
                target="_blank"
                rel="noopener noreferrer"
                className="ngx-btn ngx-btn--line"
              >
                <WhatsAppGlyph className="ngx-ic" />
                WhatsApp a photo
              </a>
            </div>
          </div>

          <ul className="ngx-subhero__stats" aria-label="Pricing commitments">
            <li>
              <span>01 / Local</span>
              <strong>R0</strong>
              <small>Callout in Helderberg</small>
            </li>
            <li>
              <span>02 / Solar</span>
              <strong>R550</strong>
              <small>Up to 10 panels</small>
            </li>
            <li>
              <span>03 / Offer</span>
              <strong>10%</strong>
              <small>Off first booking*</small>
            </li>
          </ul>
        </div>
      </section>

      <nav className="ngx-jump" aria-label="Jump to service rates">
        <div className="ngx-wrap">
          <ul className="ngx-jump__list">
            {tables.map((t) => (
              <li key={t.index}>
                <a href={`#service-${t.index}`}>
                  <b>{t.index}</b>
                  {t.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <section id="rate-card" className="ngx-sec ngx-sec--paper" aria-labelledby="ngx-ratecard-title">
        <div className="ngx-wrap">
          <SectionHead
            index="01"
            label="The rate card · 2026–27"
            id="ngx-ratecard-title"
            title="Know the"
            accent="starting point."
            tone="light"
            sub="All figures in South African Rand (ZAR). Final pricing depends on measurements, access, surface preparation and materials."
          />

          <div className="ngx-guarantees">
            <div>
              <span>01 / Assessment</span>
              <p>Free site assessment and agreed written pricing, with no obligation.</p>
            </div>
            <div>
              <span>02 / Local callout</span>
              <p>No callout fee in Strand, Gordon’s Bay or Somerset West (R350 outside the Helderberg).</p>
            </div>
            <div>
              <span>03 / First booking</span>
              <p>10% off your first booking, excluding solar panel cleaning.</p>
            </div>
          </div>

          {tables.map((table) => (
            <PriceTable key={table.index} table={table} />
          ))}

          <p style={{ marginTop: 24, fontSize: 13, color: 'var(--mut-l)', lineHeight: 1.6, borderTop: '1px solid var(--line-l-strong)', paddingTop: 20 }}>
            Materials and specialist requirements are confirmed in your agreed pricing. Materials sourced through established
            suppliers, including Builders Warehouse. Exterior work may be rescheduled if Cape weather intervenes.
          </p>
        </div>
      </section>

      <section className="ngx-sec ngx-sec--ink ngx-sec--cta" aria-labelledby="ngx-price-cta">
        <div className="ngx-wrap">
          <div className="ngx-cta">
            <div className="ngx-cta__copy">
              <p className="ngx-label">
                <span className="ngx-label__i">02</span>
                <span className="ngx-label__t">Get an exact figure</span>
              </p>
              <h2 id="ngx-price-cta" className="ngx-cta__title">
                Let’s price your <span className="ngx-o">actual job.</span>
              </h2>
              <p className="ngx-cta__p">
                Send a photo on WhatsApp or request a site visit. Most straightforward jobs get a written price the same day.
              </p>
              <div className="ngx-cta__btns">
                <Link href="/contact" className="ngx-btn ngx-btn--orange">
                  Contact NextGen Solar <Arrow />
                </Link>
                <a
                  href={whatsappLink('Please send me more information about the NextGen Solar price list.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ngx-btn ngx-btn--paper"
                >
                  <WhatsAppGlyph className="ngx-ic" />
                  WhatsApp NextGen Solar
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
