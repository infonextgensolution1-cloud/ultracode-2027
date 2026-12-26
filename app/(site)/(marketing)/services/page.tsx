import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SERVICES } from "@/lib/services";
import { getServiceImages } from "@/lib/queries";
import { FALLBACK_SERVICE_IMAGES } from "@/lib/fallback-images";
import { whatsappLink } from "@/lib/site";
import { Arrow, SectionHead, WhatsAppGlyph, pad } from "@/components/home2027/shared";
import { HowItWorks } from "@/components/home2027/Trust";

export const revalidate = 60;
export const metadata: Metadata = {
  alternates: { canonical: "/services" },
  title: "Property Maintenance Services in the Helderberg",
  description:
    "Solar panel cleaning and 11 more property maintenance trades coordinated by one local team across Strand, Gordon's Bay and Somerset West.",
};

const PRICING: Record<string, string> = {
  "solar-panel-cleaning": "From R550",
  painting: "From R75/m²",
  waterproofing: "From R180/m²",
  paving: "From R280/m²",
  plumbing: "From R850",
  electrical: "From R950",
  "pool-fibre-lining": "From R450/m²",
  "high-pressure-cleaning": "From R25/m²",
  "rubble-removal": "From R1 800/load",
  "steelwork-welding": "From R650/hour",
  handyman: "From R380/hour",
  "subcontractor-work": "Contact us",
};

const HERO_IMAGE = FALLBACK_SERVICE_IMAGES["solar-panel-cleaning"];

export default async function ServicesPage() {
  const dbImages = await getServiceImages();
  const images = { ...FALLBACK_SERVICE_IMAGES, ...dbImages };

  return (
    <main className="ngx">
      <section className="ngx-subhero" aria-labelledby="ngx-svc-page-title">
        <div className="ngx-subhero__bg" aria-hidden="true">
          <Image src={images["solar-panel-cleaning"] || HERO_IMAGE} alt="" fill priority sizes="100vw" unoptimized />
        </div>
        <div className="ngx-subhero__scrim" aria-hidden="true" />
        <div className="ngx-wrap ngx-subhero__in">
          <div>
            <p className="ngx-kicker">
              <span className="ngx-rule" aria-hidden="true" />
              Service directory · Helderberg Basin
            </p>
            <h1 id="ngx-svc-page-title" className="ngx-subhero__title">
              Property maintenance <span className="ngx-o">services.</span>
            </h1>
            <p className="ngx-subhero__lead">
              Twelve practical maintenance trades. One accountable local team. From solar panel cleaning to planned property
              repairs, keep the work coordinated and the next step clear.
            </p>
            <div className="ngx-subhero__cta">
              <Link href="/contact" className="ngx-btn ngx-btn--orange">
                Contact NextGen Solar <Arrow />
              </Link>
              <a href="#service-range" className="ngx-btn ngx-btn--line">
                Explore services ↓
              </a>
            </div>
          </div>

          <ul className="ngx-subhero__stats" aria-label="Service highlights">
            <li>
              <span>01 / Coverage</span>
              <strong>{SERVICES.length}</strong>
              <small>Maintenance trades</small>
            </li>
            <li>
              <span>02 / Pricing</span>
              <strong>R550</strong>
              <small>Solar clean from</small>
            </li>
            <li>
              <span>03 / Local</span>
              <strong>R0</strong>
              <small>Callout in Helderberg</small>
            </li>
          </ul>
        </div>
      </section>

      <section id="service-range" className="ngx-sec ngx-sec--paper" aria-labelledby="ngx-dir-title">
        <div className="ngx-wrap">
          <SectionHead
            index="01"
            label="Service directory"
            id="ngx-dir-title"
            title="The right trade."
            accent="One contact."
            tone="light"
            sub="Book one job or coordinate several. We assess your property, agree the scope and confirm written pricing before work starts across Strand, Gordon’s Bay and Somerset West."
            aside={
              <Link href="/price-list" className="ngx-btn ngx-btn--light-line">
                Full price list <Arrow />
              </Link>
            }
          />

          <article className="ngx-dir-feat">
            <div className="ngx-dir-feat__media">
              <Image
                src={images["solar-panel-cleaning"] || HERO_IMAGE}
                alt="Solar panel cleaning service"
                fill
                sizes="(max-width: 960px) 100vw, 52vw"
                unoptimized
              />
              <span className="ngx-dir-feat__badge">Flagship · 01</span>
            </div>
            <div className="ngx-dir-feat__body">
              <div>
                <p className="ngx-label" style={{ marginBottom: 10 }}>
                  <span className="ngx-label__i">01</span>
                  <span className="ngx-label__t">Solar panel cleaning</span>
                </p>
                <h3>Let the sun do its job.</h3>
                <p>
                  Gentle soft-wash cleaning to remove coastal salt, dust and seasonal pollen, with before-and-after photos
                  and repeat visits planned around your property.
                </p>
              </div>
              <div className="ngx-dir-feat__foot">
                <strong className="ngx-dir-price">{PRICING["solar-panel-cleaning"]}</strong>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                  <Link href="/services/solar-panel-cleaning" className="ngx-btn ngx-btn--orange">
                    Explore service <Arrow />
                  </Link>
                  <Link href="/roi-calculator" className="ngx-btn ngx-btn--light-line">
                    Check ROI
                  </Link>
                </div>
              </div>
            </div>
          </article>

          <ul className="ngx-dir-grid">
            {SERVICES.filter((s) => s.slug !== "solar-panel-cleaning").map((s, i) => (
              <li key={s.slug}>
                <Link href={`/services/${s.slug}`} className="ngx-dir-card">
                  <div className="ngx-dir-card__media">
                    {images[s.slug] && (
                      <Image
                        src={images[s.slug]}
                        alt=""
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        unoptimized
                      />
                    )}
                    <span className="ngx-dir-card__num">{pad(i + 2)}</span>
                  </div>
                  <div className="ngx-dir-card__body">
                    <h3>{s.name}</h3>
                    <p>{s.tagline}</p>
                    <div className="ngx-dir-card__foot">
                      <strong>{PRICING[s.slug]}</strong>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        Explore<span className="sr-only">: {s.name}</span> <Arrow />
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ngx-sec ngx-sec--ink" aria-labelledby="ngx-svc-cta-title">
        <div className="ngx-wrap">
          <div className="ngx-cta">
            <div className="ngx-cta__copy">
              <p className="ngx-label">
                <span className="ngx-label__i">02</span>
                <span className="ngx-label__t">Start with a plan</span>
              </p>
              <h2 id="ngx-svc-cta-title" className="ngx-cta__title">
                Good work starts <span className="ngx-o">with a clear plan.</span>
              </h2>
              <p className="ngx-cta__p">
                Tell us what your property needs. We’ll help identify the right trade, agree the scope and confirm the price
                before work starts.
              </p>
              <div className="ngx-cta__btns">
                <Link href="/contact" className="ngx-btn ngx-btn--orange">
                  Contact our team <Arrow />
                </Link>
                <a
                  href={whatsappLink("Hi NextGen, I'd like help choosing a service.")}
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

      <HowItWorks />
    </main>
  );
}
