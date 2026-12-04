import type { Metadata } from 'next'
import { Barlow_Condensed } from 'next/font/google'
import SeasonalBanner from '@/components/SeasonalBanner'
import DiscountPopup from '@/components/DiscountPopup'
import Hero from '@/components/home2027/Hero'
import Effects from '@/components/home2027/Effects'
import QuickQuote from '@/components/home2027/QuickQuote'
import { Marquee, Audience, LocalContact } from '@/components/home2027/Intro'
import { Services, SolarFlagship, BeforeAfter, GoogleReviews } from '@/components/home2027/Showcase'
import { WhyNgms, HowItWorks, BodyCorporate, WeatherToday, AreasAndFaq, FinalCta } from '@/components/home2027/Trust'
import { services } from '@/lib/services'
import { getBusinessHours } from '@/lib/business-hours'
import { getBeforeAfter, getHeroSlides, getServiceImages, getSlotPhotos } from '@/lib/queries'
// 2027 homepage redesign. Every rule is scoped to .ngx.
import './homepage-2027.css'

// Display face for condensed headlines (the rest of the site keeps Inter + Poppins).
const display = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700', '800', '900'],
  variable: '--ngx-display',
  display: 'swap',
})

// Admin-managed homepage media should become visible promptly after an edit.
export const revalidate = 60
export const metadata: Metadata = { alternates: { canonical: '/' } }

export default async function HomePage() {
  const [hours, slides, serviceImages, beforeAfter, slotPhotos] = await Promise.all([
    getBusinessHours(),
    getHeroSlides(),
    getServiceImages(),
    getBeforeAfter(),
    getSlotPhotos(['hero_solar', 'hero_feature', 'mission_left', 'mission_right']),
  ])
  const proofPairs = beforeAfter
    .filter((photo) => photo.before_image_url && photo.after_image_url)
    .slice(0, 3)
    .map((photo) => ({
      before: photo.before_image_url,
      after: photo.after_image_url,
      caption: photo.caption || '',
      location: photo.location || '',
    }))
  const tradeCount = services.length

  return (
    <>
      <SeasonalBanner />
      <DiscountPopup />

      <main className={`ngx ${display.variable}`}>
        <Effects />
        <Hero slides={slides} tradeCount={tradeCount} days={hours.days} open={hours.open} close={hours.close} />
        <Marquee />
        <QuickQuote services={services.map((s) => ({ slug: s.slug, name: s.name }))} />
        <Audience />
        <LocalContact tradeCount={tradeCount} />
        <Services services={services} images={serviceImages} />
        <SolarFlagship
          photo={
            slotPhotos.hero_solar?.image_url
              ? {
                  src: slotPhotos.hero_solar.image_url,
                  caption: slotPhotos.hero_solar.caption || 'NGMS solar panel cleaning project',
                }
              : undefined
          }
        />
        <BeforeAfter pairs={proofPairs} />
        <GoogleReviews />
        <WhyNgms
          photo={
            slotPhotos.mission_left
              ? { src: slotPhotos.mission_left.image_url, caption: slotPhotos.mission_left.caption || 'Recent NGMS maintenance project' }
              : undefined
          }
        />
        <HowItWorks />
        <BodyCorporate
          photo={
            slotPhotos.hero_feature
              ? { src: slotPhotos.hero_feature.image_url, caption: slotPhotos.hero_feature.caption || 'Complex maintenance' }
              : undefined
          }
        />
        <WeatherToday />
        <AreasAndFaq />
        <FinalCta
          photo={
            slotPhotos.mission_right
              ? { src: slotPhotos.mission_right.image_url, caption: slotPhotos.mission_right.caption || 'NextGen maintenance project' }
              : undefined
          }
        />
      </main>
    </>
  )
}
