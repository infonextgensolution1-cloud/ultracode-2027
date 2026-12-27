import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SERVICES, getService } from "@/lib/services";
import { SUBURBS } from "@/lib/suburbs";
import { SOLAR_TIERS, SOLAR_SUBURB_TO_LOCATION } from "@/lib/solar-pricing";
import { SITE, whatsappLink } from "@/lib/site";
import { getServiceImages } from "@/lib/queries";
import { FALLBACK_SERVICE_IMAGES } from "@/lib/fallback-images";
import { Arrow, SectionHead, WhatsAppGlyph, pad } from "@/components/home2027/shared";

const STARTING_RAND: Record<string, number> = {
  "solar-panel-cleaning": 550,
  painting: 75,
  waterproofing: 180,
  paving: 280,
  plumbing: 850,
  electrical: 950,
  "pool-fibre-lining": 450,
  "high-pressure-cleaning": 25,
  "rubble-removal": 1800,
  "steelwork-welding": 650,
  handyman: 380,
};

export const revalidate = 60;

export function generateStaticParams() {
  return SERVICES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = getService(slug);
  if (!s) return {};
  return {
    title: s.metaTitle || s.seoHeading,
    description: s.metaDescription || s.description,
    alternates: { canonical: `/services/${s.slug}` },
    openGraph: {
      title: s.metaTitle || s.seoHeading,
      description: s.metaDescription || s.description,
      url: `/services/${s.slug}`,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: s.metaTitle || s.seoHeading,
      description: s.metaDescription || s.description,
    },
  };
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = getService(slug);
  if (!s) return notFound();
  const isSolar = s.slug === "solar-panel-cleaning";
  const serviceImages = await getServiceImages();
  const image = serviceImages[s.slug] || FALLBACK_SERVICE_IMAGES[s.slug] || null;
  const serviceIndex = SERVICES.findIndex((item) => item.slug === s.slug) + 1;
  const startingPrice = STARTING_RAND[s.slug];
  const serviceJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${SITE.url}/services/${s.slug}#service`,
        name: s.name,
        serviceType: s.name,
        description: s.description,
        url: `${SITE.url}/services/${s.slug}`,
        provider: { "@id": `${SITE.url}/#business`, "@type": "HomeAndConstructionBusiness", name: SITE.name, telephone: SITE.phone },
        areaServed: SITE.serviceAreas.map((a) => ({ "@type": "Place", name: `${a}, Western Cape` })),
        ...(startingPrice
          ? {
              offers: {
                "@type": "Offer",
                priceCurrency: "ZAR",
                price: startingPrice,
                priceSpecification: { "@type": "PriceSpecification", minPrice: startingPrice, priceCurrency: "ZAR" },
              },
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
          { "@type": "ListItem", position: 2, name: "Services", item: `${SITE.url}/services` },
          { "@type": "ListItem", position: 3, name: s.name, item: `${SITE.url}/services/${s.slug}` },
        ],
      },
      ...(s.faqs.length
        ? [
            {
              "@type": "FAQPage",
              mainEntity: s.faqs.map((faq) => ({
                "@type": "Question",
                name: faq.question,
                acceptedAnswer: { "@type": "Answer", text: faq.answer },
              })),
            },
          ]
        : []),
    ],
  };
  const areaHref = (sub: string) =>
    isSolar && SOLAR_SUBURB_TO_LOCATION[sub]
      ? `/solar-panel-cleaning/${SOLAR_SUBURB_TO_LOCATION[sub]}`
      : `/services/${s.slug}/${sub}`;
  const areaLinks = isSolar
    ? [
        { slug: "strand", name: "Strand" },
        { slug: "gordons-bay", name: "Gordon's Bay" },
        { slug: "somerset-west", name: "Somerset West" },
        { slug: "kleinmond", name: "Kleinmond" },
        { slug: "grabouw", name: "Grabouw & Elgin" },
        { slug: "bot-river", name: "Bot River" },
      ]
    : SUBURBS;

  return (
    <main className="ngx">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd).replace(/</g, '\\u003c') }} />
      <section className="ngx-subhero" aria-labelledby="ngx-sd-title">
        {image && (
          <div className="ngx-subhero__bg" aria-hidden="true">
            <Image src={image} alt="" fill priority sizes="100vw" unoptimized />
          </div>
        )}
        <div className="ngx-subhero__scrim" aria-hidden="true" />
        <div className="ngx-wrap ngx-subhero__in">
          <div>
            <Link href="/services" className="ngx-back">
              ← All services
            </Link>
            <p className="ngx-kicker">
              <span className="ngx-rule" aria-hidden="true" />
              Trade {pad(serviceIndex)} · Helderberg Basin
            </p>
            <h1 id="ngx-sd-title" className="ngx-subhero__title">
              {s.seoHeading}
            </h1>
            <p className="ngx-subhero__lead">{s.tagline}</p>
            <div className="ngx-subhero__cta">
              <Link href="/contact" className="ngx-btn ngx-btn--orange">
                Request a quote <Arrow />
              </Link>
              <a
                href={whatsappLink(`Hi NextGen, I'd like pricing information for ${s.name.toLowerCase()}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="ngx-btn ngx-btn--line"
              >
                <WhatsAppGlyph className="ngx-ic" />
                WhatsApp us
              </a>
              {isSolar && (
                <Link href="/roi-calculator" className="ngx-btn ngx-btn--line">
                  Check cleaning ROI
                </Link>
              )}
            </div>
          </div>

          <ul className="ngx-subhero__stats" aria-label="Service guarantees">
            <li>
              <span>01 / Local</span>
              <strong>R0</strong>
              <small>Helderberg callout</small>
            </li>
            <li>
              <span>02 / Quotes</span>
              <strong>Fixed</strong>
              <small>Written before we start</small>
            </li>
            <li>
              <span>03 / Contact</span>
              <strong>1 Team</strong>
              <small>Owner-managed crew</small>
            </li>
          </ul>
        </div>
      </section>

      <section className="ngx-sec ngx-sec--paper" aria-labelledby="ngx-sd-about">
        <div className="ngx-wrap ngx-split">
          <SectionHead
            index="01"
            label="The service"
            id="ngx-sd-about"
            title={isSolar ? "Keep your panels" : "Practical work."}
            accent={isSolar ? "earning their keep." : "Properly managed."}
            tone="light"
          />
          <div className="ngx-prose">
            <p>{s.description}</p>
            <p>
              One local point of contact, clear communication and agreed pricing before work starts. We coordinate the
              details so you can focus on the property.
            </p>
          </div>
        </div>
      </section>

      <section className="ngx-sec ngx-sec--dark" aria-labelledby="ngx-sd-included">
        <div className="ngx-wrap ngx-split">
          <SectionHead
            index="02"
            label="What’s included"
            id="ngx-sd-included"
            title="Clear scope"
            accent="on every job."
            sub="Everything we cover as standard so you know exactly what to expect before work begins."
          />
          <ul className="ngx-inclusions">
            {s.whatsIncluded.map((item, idx) => (
              <li key={item}>
                <span>{pad(idx + 1)}</span>
                <p>{item}</p>
                <Arrow />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ngx-sec ngx-sec--paper" aria-labelledby="ngx-sd-pricing">
        <div className="ngx-wrap ngx-split">
          <div>
            <SectionHead
              index="03"
              label={isSolar ? "Straightforward pricing" : "Scope & delivery"}
              id="ngx-sd-pricing"
              title={isSolar ? "Know where" : "Scope first."}
              accent={isSolar ? "you stand." : "Work agreed."}
              tone="light"
              sub={
                isSolar
                  ? "Send a roof photo and your panel count on WhatsApp. We’ll confirm a written price for your property, usually the same day."
                  : "Not VAT registered, so no VAT is added. Many jobs can be assessed from WhatsApp photos. Larger or more complex work receives a free site assessment and written quote before work begins."
              }
            />
            {isSolar ? (
              <a
                className="ngx-textlink ngx-textlink--light"
                href={whatsappLink(
                  "Hi NextGen, I'd like information about solar panel cleaning. I'll send a photo of my roof and the number of panels now."
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                Send a roof photo on WhatsApp <Arrow />
              </a>
            ) : (
              <Link href="/contact" className="ngx-textlink ngx-textlink--light">
                Tell us about your job <Arrow />
              </Link>
            )}
          </div>

          {isSolar ? (
            <div>
              <div className="ngx-tiers" style={{ marginBottom: 14 }}>
                <div className="ngx-tiers__head">
                  <span>Panel / job size</span>
                  <span>Starting price</span>
                </div>
                <ul>
                  {SOLAR_TIERS.map((tier) => (
                    <li key={tier.size}>
                      <span>{tier.size}</span>
                      <strong>{tier.price}</strong>
                    </li>
                  ))}
                </ul>
              </div>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--mut-l)", lineHeight: 1.55 }}>
                Not VAT registered, so no VAT is added. No callout fee in Strand, Gordon’s Bay or Somerset West. R350 callout outside the
                Helderberg Basin. Maintenance plans every 4–6 months qualify for 15% off and priority booking.
              </p>
            </div>
          ) : (
            <div className="ngx-guarantees" style={{ gridTemplateColumns: "1fr", marginBottom: 0 }}>
              <div>
                <span>01 / Photo or site assessment</span>
                <p>Send a WhatsApp photo for straightforward jobs, or book a free Helderberg site walk-through.</p>
              </div>
              <div>
                <span>02 / Written, fixed quote</span>
                <p>Itemised scope and price agreed directly with you before any work starts.</p>
              </div>
              <div>
                <span>03 / 70% deposit · 30% on completion</span>
                <p>Covers materials and locks in your booking; balance paid once you walk through the finished work.</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {s.faqs.length > 0 && (
        <section className="ngx-sec ngx-sec--dark" aria-labelledby="ngx-sd-faq">
          <div className="ngx-wrap ngx-split">
            <SectionHead index="04" label="Common questions" id="ngx-sd-faq" title="Good" accent="to know." />
            <div className="ngx-acc">
              {s.faqs.map((faq) => (
                <details key={faq.question}>
                  <summary>
                    <span>{faq.question}</span>
                    <i aria-hidden="true">+</i>
                  </summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="ngx-sec ngx-sec--ink" aria-labelledby="ngx-sd-areas">
        <div className="ngx-wrap">
          <SectionHead
            index="05"
            label="Local coverage"
            id="ngx-sd-areas"
            title="Serving the"
            accent="Helderberg Basin."
            sub="Local maintenance support for homes, body corporates, security complexes and light commercial properties."
          />
          <div className="ngx-area-grid">
            {areaLinks.map((sub) => (
              <Link key={sub.slug} href={areaHref(sub.slug)}>
                <span>{sub.name}</span>
                <Arrow />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="ngx-sec ngx-sec--ink ngx-sec--cta" aria-labelledby="ngx-sd-final">
        <div className="ngx-wrap">
          <div className="ngx-cta">
            <div className="ngx-cta__copy">
              <p className="ngx-label">
                <span className="ngx-label__i">06</span>
                <span className="ngx-label__t">Next step</span>
              </p>
              <h2 id="ngx-sd-final" className="ngx-cta__title">
                Let’s get it <span className="ngx-o">sorted.</span>
              </h2>
              <p className="ngx-cta__p">
                Tell us what your property needs. We’ll help define the scope and confirm a written price before work starts.
              </p>
              <div className="ngx-cta__btns">
                <Link href="/contact" className="ngx-btn ngx-btn--orange">
                  Contact NextGen Solar <Arrow />
                </Link>
                <Link href="/services" className="ngx-btn ngx-btn--line">
                  Explore all services
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
