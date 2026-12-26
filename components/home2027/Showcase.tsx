import Image from 'next/image'
import Link from 'next/link'
import { SOLAR_TIERS } from '@/lib/solar-pricing'
import CompareSlider from '@/components/home2026/CompareSlider'
import { TESTIMONIALS } from '@/lib/testimonials'
import { Arrow, PhotoFill, SectionHead, d, needsUnoptimized, pad, type Photo } from './shared'

// Services bento, flagship solar cleaning (with live site price tiers),
// before/after interactive proof and live Google reviews.

export function Services({
  services,
  images,
}: {
  services: { slug: string; name: string; tagline: string }[]
  images: Record<string, string | undefined>
}) {
  const n = services.length
  return (
    <section className="ngx-sec ngx-sec--dark" aria-labelledby="ngx-services-title">
      <div className="ngx-wrap">
        <SectionHead
          index="03"
          label="What we do"
          id="ngx-services-title"
          title="One team."
          accent="Many solutions."
          sub="Twelve trades coordinated under one roof — from solar cleaning and waterproofing to electrical, plumbing and complex upkeep."
          aside={
            <Link href="/services" className="ngx-btn ngx-btn--line">
              View all services <Arrow />
            </Link>
          }
        />

        <ul className="ngx-svc">
          {services.map((s, i) => {
            const image = images[s.slug]
            const feature = i === 0
            const wide = !feature && i === n - 1 && n % 2 === 0
            return (
              <li key={s.slug} className={feature ? 'is-feature' : wide ? 'is-wide' : undefined} data-reveal style={d(i % 4)}>
                <Link href={`/services/${s.slug}`} className="ngx-svc__card">
                  {image ? (
                    <Image
                      src={image}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      unoptimized={needsUnoptimized(image)}
                    />
                  ) : (
                    <span className="ngx-svc__ph" aria-hidden="true" />
                  )}
                  <span className="ngx-svc__scrim" aria-hidden="true" />
                  <span className="ngx-svc__top">
                    <span className="ngx-svc__num">{pad(i + 1)}</span>
                    {feature && <span className="ngx-svc__badge">Flagship</span>}
                  </span>
                  <span className="ngx-svc__body">
                    <h3>{s.name}</h3>
                    <p>{s.tagline}</p>
                    <span className="ngx-svc__link">
                      Explore service<span className="sr-only">: {s.name}</span> <Arrow />
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

export function SolarFlagship({ photo }: { photo?: Photo }) {
  const facts = [
    ['01', 'Gentle soft-wash method', 'Safe for glass, frames and manufacturer warranties'],
    ['02', 'Before-and-after photos', 'Sent on completion so you can inspect the array'],
    ['03', 'Local Helderberg crew', 'No callout fee in Strand, Gordon’s Bay & Somerset West'],
  ]
  const caption =
    photo?.caption && photo.caption !== 'NextGen Solar panel cleaning project' && photo.caption !== 'NGMS solar panel cleaning project' && photo.caption !== 'Service imagery'
      ? photo.caption
      : ''
  return (
    <section className="ngx-sec ngx-sec--paper" aria-labelledby="ngx-solar-title">
      <div className="ngx-wrap ngx-solar">
        <div className="ngx-solar__copy" data-reveal>
          <SectionHead
            index="04"
            label="Flagship service · Solar"
            id="ngx-solar-title"
            title="Clean panels."
            accent="Clear results."
            tone="light"
            sub="Coastal salt, dust and pollen build up on solar panels and quietly cut generation. Our careful soft-wash service restores output, with before-and-after photos on every clean."
          />

          <div className="ngx-tiers" aria-label="Solar panel cleaning starting prices">
            <div className="ngx-tiers__head">
              <span>Starting prices (excl. VAT)</span>
              <Link href="/price-list" className="ngx-textlink ngx-textlink--light">
                Full price list <Arrow />
              </Link>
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

          <div className="ngx-solar__cta">
            <Link href="/solar-panel-cleaning/helderberg" className="ngx-btn ngx-btn--orange">
              Solar panel cleaning <Arrow />
            </Link>
            <Link href="/roi-calculator" className="ngx-btn ngx-btn--light-line">
              Check cleaning ROI
            </Link>
          </div>
        </div>

        <div className="ngx-solar__media" data-reveal style={d(1)}>
          {photo?.src && (
            <figure className="ngx-frame">
              <div className="ngx-frame__in">
                <PhotoFill photo={photo} sizes="(max-width: 960px) 100vw, 48vw" />
                {caption && <figcaption>{caption}</figcaption>}
              </div>
            </figure>
          )}
          <ol className="ngx-solar__facts">
            {facts.map(([num, title, detail]) => (
              <li key={num}>
                <strong>{num}</strong>
                <div>
                  <h3>{title}</h3>
                  <p>{detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

export type ProofPair = { before: string; after: string; caption: string; location: string }

export function BeforeAfter({ pairs }: { pairs: ProofPair[] }) {
  if (pairs.length === 0) return null
  return (
    <section className="ngx-sec ngx-sec--ink" aria-labelledby="ngx-ba-title">
      <div className="ngx-wrap">
        <SectionHead
          index="05"
          label="Visible proof"
          id="ngx-ba-title"
          title="Before."
          accent="After."
          sub="Drag the handle across each photo to compare the finished work."
          aside={
            <Link href="/portfolio" className="ngx-btn ngx-btn--orange">
              View more projects <Arrow />
            </Link>
          }
        />
        <ul className="ngx-ba">
          {pairs.map((p, i) => (
            <li key={p.after} data-reveal style={d(i)}>
              <article className="ngx-ba__card">
                <CompareSlider before={p.before} after={p.after} label={p.caption || p.location || 'NextGen Solar project'} />
                <div className="ngx-ba__meta">
                  <p>{p.caption || 'Completed maintenance work'}</p>
                  {p.location && <small>{p.location}</small>}
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export async function GoogleReviews() {
  const { getGoogleReviews } = await import('@/lib/google-reviews')
  const data = await getGoogleReviews()
  const stars = (n?: number) => '★★★★★'.slice(0, Math.max(1, Math.min(5, Math.round(n ?? 5))))

  return (
    <section id="reviews" className="ngx-sec ngx-sec--paper" aria-labelledby="ngx-reviews-title">
      <div className="ngx-wrap">
        <SectionHead
          index="06"
          label="Google reviews"
          id="ngx-reviews-title"
          title="Real feedback"
          accent="from NextGen customers."
          tone="light"
          sub="Live reviews from our Google Business Profile, with a direct link to leave your own review."
          aside={
            <div className="ngx-rev__btns">
              <a href={data.writeAReviewUri} target="_blank" rel="noopener noreferrer" className="ngx-btn ngx-btn--orange">
                <span aria-hidden="true">★ </span>Leave a Google review
              </a>
              <a href={data.reviewsUri} target="_blank" rel="noopener noreferrer" className="ngx-btn ngx-btn--light-line">
                Read all Google reviews
              </a>
            </div>
          }
        />

        <div className="ngx-rev">
          <div className="ngx-rev__score" data-reveal>
            {data.rating ? (
              <>
                <p className="ngx-rev__k">Google rating</p>
                <p className="ngx-rev__big">{data.rating.toFixed(1)}</p>
                <p className="ngx-rev__stars" aria-hidden="true">
                  ★★★★★
                </p>
                <p className="ngx-rev__n">{data.userRatingCount ? `${data.userRatingCount} verified reviews` : 'Latest rating'}</p>
              </>
            ) : (
              <>
                <p className="ngx-rev__t">See what customers say on Google</p>
                <a href={data.reviewsUri} target="_blank" rel="noopener noreferrer" className="ngx-rev__a">
                  Read all Google reviews <Arrow />
                </a>
              </>
            )}
            <p className="ngx-rev__fine">Powered by Google. Reviews remain on Google.</p>
          </div>

          <div className="ngx-rev__list">
            {data.reviews.length > 0 ? (
              data.reviews.slice(0, 4).map((r, i) => (
                <article key={r.googleMapsUri ?? `google-review-${i}`} className="ngx-rev__card" data-reveal style={d(i)}>
                  <div className="ngx-rev__row">
                    <p className="ngx-rev__who">{r.authorName ?? 'Google customer'}</p>
                    <span className="ngx-rev__stars" aria-label={`${r.rating ?? 5} out of 5 stars`}>
                      {stars(r.rating)}
                    </span>
                  </div>
                  {r.relativePublishTimeDescription && <p className="ngx-rev__when">{r.relativePublishTimeDescription}</p>}
                  {r.text && <p className="ngx-rev__text">{r.text}</p>}
                  {r.googleMapsUri && (
                    <a href={r.googleMapsUri} target="_blank" rel="noopener noreferrer" className="ngx-rev__a">
                      View review <Arrow />
                    </a>
                  )}
                </article>
              ))
            ) : (
              <>
                {TESTIMONIALS.map((r, i) => (
                  <article key={r.name} className="ngx-rev__card" data-reveal style={d(i)}>
                    <div className="ngx-rev__row">
                      <p className="ngx-rev__who">{r.name}</p>
                      <span className="ngx-rev__stars" aria-label="5 out of 5 stars">
                        ★★★★★
                      </span>
                    </div>
                    <p className="ngx-rev__when">{r.source}</p>
                    <p className="ngx-rev__text">{r.quote}</p>
                  </article>
                ))}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
