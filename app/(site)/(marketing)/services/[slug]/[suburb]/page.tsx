import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SERVICES, getService } from "@/lib/services";
import { SUBURBS, getSuburb } from "@/lib/suburbs";
import { SITE } from "@/lib/site";
import { isIndexableServiceArea } from "@/lib/area-seo";
import { getSuburbContent } from "@/lib/suburb-content";
import NgmsIcon from "@/components/NgmsIcon";

// One thin, genuinely local page per service x suburb combination —
// catches long-tail searches like "solar panel cleaning strand" or
// "waterproofing gordon's bay" that a single generic services page won't rank for.
export function generateStaticParams() {
  return SERVICES.flatMap((s) => SUBURBS.map((sub) => ({ slug: s.slug, suburb: sub.slug })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; suburb: string }>;
}): Promise<Metadata> {
  const { slug, suburb } = await params;
  const s = getService(slug);
  const sub = getSuburb(suburb);
  if (!s || !sub) return {};
  const local = getSuburbContent(s.slug, sub.slug, sub.name);
  const title = local?.title ?? `${s.name} in ${sub.name}`;
  const description = local
    ? `${local.heading}. ${sub.calloutNote} Call or WhatsApp NextGen Solar for a written quote.`
    : `${s.name} in ${sub.name}, ${sub.region}. ${sub.calloutNote} Prompt service information from NextGen Solar Clean & Maintenance Solutions.`;
  return {
    title,
    description,
    openGraph: { title, description, url: `/services/${s.slug}/${sub.slug}`, locale: "en_ZA", type: "website", images: ["/opengraph-image"] },
    twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
    alternates: { canonical: `/services/${s.slug}/${sub.slug}` },
    // Short templated page: kept for visitors, but only the worthwhile ones are indexed (lib/area-seo.ts).
    ...(isIndexableServiceArea(s.slug, sub.slug) ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function ServiceSuburbPage({
  params,
}: {
  params: Promise<{ slug: string; suburb: string }>;
}) {
  const { slug, suburb } = await params;
  const s = getService(slug);
  const sub = getSuburb(suburb);
  if (!s || !sub) return notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${SITE.url}/services/${s.slug}/${sub.slug}#service`,
        name: `${s.name} in ${sub.name}`,
        serviceType: s.name,
        url: `${SITE.url}/services/${s.slug}/${sub.slug}`,
        provider: {
          "@id": `${SITE.url}/#business`,
          "@type": "HomeAndConstructionBusiness",
          name: SITE.name,
          telephone: SITE.phone,
          email: SITE.email,
        },
        areaServed: {
          "@type": "Place",
          name: `${sub.name}, Western Cape, South Africa`,
        },
        description: `${s.name} in ${sub.name} (${sub.region}). ${sub.calloutNote} ${s.description}`,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
          { "@type": "ListItem", position: 2, name: "Services", item: `${SITE.url}/services` },
          { "@type": "ListItem", position: 3, name: s.name, item: `${SITE.url}/services/${s.slug}` },
          { "@type": "ListItem", position: 4, name: sub.name, item: `${SITE.url}/services/${s.slug}/${sub.slug}` },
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

  const local = getSuburbContent(s.slug, sub.slug, sub.name);
  const otherSuburbs = SUBURBS.filter((x) => x.slug !== sub.slug);

  return (
    <section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      <div className="bg-graphite border-b border-line py-14 px-4 text-center">
        <div className="group flex w-fit mx-auto mb-5 rounded-2xl bg-jet border border-darkgrey p-3 hover:border-orange transition-colors">
          <NgmsIcon name={s.slug} className="h-14 w-14 md:h-16 md:w-16" />
        </div>
        <p className="kicker">{sub.region}</p>
        <h1 className="text-3xl md:text-5xl">
          {s.name} in {sub.name}
        </h1>
        <p className="text-mist mt-2">{s.tagline}</p>
      </div>

      <div className="wrap max-w-[720px] py-10">
        <p className="text-mist leading-relaxed">{s.description}</p>
        <p className="text-mist leading-relaxed mt-4">{sub.blurb}</p>

        {local && (
          <>
            <h2 className="text-xl mt-8 mb-3">{local.heading}</h2>
            <p className="text-mist leading-relaxed">{local.body}</p>
            <p className="text-mist leading-relaxed mt-3">{local.send}</p>
          </>
        )}

        <h2 className="text-xl mt-8 mb-3">What&rsquo;s included</h2>
        <ul className="space-y-2">
          {s.whatsIncluded.map((p) => (
            <li key={p} className="card !py-3 !px-4 text-sm text-mist">{p}</li>
          ))}
        </ul>
        <p className="text-mist text-xs mt-3">
          Not VAT registered, so no VAT is added. Most jobs are priced from WhatsApp photos, usually the same day; bigger jobs get a free
          site visit and agreed pricing.
        </p>
        <p className="text-orange text-sm font-semibold mt-2">{sub.calloutNote}</p>

        <p className="mt-8">
          <Link
            href="/contact"
            className="btn-quote"
          >
            Contact NextGen Solar for {sub.name}
          </Link>
        </p>

        <div className="mt-12 pt-8 border-t border-line">
          <h2 className="text-lg mb-3">{s.name} in other areas we serve</h2>
          <div className="flex flex-wrap gap-2">
            {otherSuburbs.map((o) => (
              <Link
                key={o.slug}
                href={`/services/${s.slug}/${o.slug}`}
                className="text-sm px-3 py-1.5 rounded-full border border-line text-mist hover:border-orange hover:text-orange transition-colors"
              >
                {o.name}
              </Link>
            ))}
          </div>
          <p className="mt-6">
            <Link href={`/services/${s.slug}`} className="text-blue font-bold">
              ← Back to {s.name} overview
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
