import Image from "next/image";
import Link from "next/link";
import { getPortfolioPhotos } from "@/lib/queries";

export const revalidate = 60;

export const metadata = {
  alternates: { canonical: "/portfolio" },
  title: "Our Projects in the Helderberg",
  description: "Verified NextGen Solar project photographs from maintenance, cleaning and property improvement work across the Helderberg.",
};

function photoTitle(photo: { caption: string | null; alt_text: string | null; slot_key: string }) {
  return photo.caption?.trim() || photo.alt_text?.trim() || "NextGen Solar project photograph";
}

export default async function PortfolioPage() {
  const photos = await getPortfolioPhotos(12);
  const [featured, ...remaining] = photos;

  return (
    <main className="ngms-projects-page bg-[#f1f0ec] text-[#111111]">
      <div className="mx-auto max-w-[1500px] px-3 py-3 sm:px-6 sm:py-6 lg:px-8">
        <div className="ngms-projects-frame overflow-hidden border border-[#222222] bg-[#f8f7f3]">
          <header className="grid grid-cols-3 border-b border-[#222222] sm:grid-cols-[1fr_auto_auto_auto]">
            <Link href="/" aria-label="NextGen home" className="flex items-center px-4 py-4 text-lg font-black tracking-[0.16em] sm:px-6">
              NextGen Solar<span className="ml-2 text-[#ed4b26]">↗</span>
            </Link>
            <Link href="/services" className="flex items-center justify-center border-l border-[#222222] px-3 py-4 text-[10px] font-bold uppercase tracking-[0.14em] hover:bg-[#ed4b26] hover:text-white sm:px-5">Services</Link>
            <Link href="/portfolio" aria-current="page" className="flex items-center justify-center border-l border-[#222222] px-3 py-4 text-[10px] font-bold uppercase tracking-[0.14em] sm:px-5">Projects</Link>
            <Link href="/contact" className="col-span-3 flex items-center justify-between border-t border-[#222222] bg-[#ed4b26] px-4 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-[#c93618] sm:col-span-1 sm:border-l sm:border-t-0 sm:px-5">
              Start a project <span aria-hidden="true">↗</span>
            </Link>
          </header>

          <section className="grid min-h-[500px] grid-cols-1 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="relative flex flex-col justify-between p-5 sm:p-9 lg:p-12">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#ed4b26]">NextGen / Verified project archive</p>
                <h1 className="mt-8 text-[clamp(4.5rem,12vw,9rem)] font-black leading-[0.78] tracking-[-0.09em]">OUR WORK<span className="text-[#ed4b26]">.</span></h1>
                <h2 className="mt-4 max-w-[10ch] text-[clamp(2.5rem,6vw,5rem)] font-black uppercase leading-[0.86] tracking-[-0.065em] text-[#777773]">Built to last.</h2>
                <p className="mt-7 max-w-md text-sm leading-relaxed text-[#454545] sm:text-base">
                  {photos.length
                    ? "Photographs selected and published by the NextGen Solar team from completed maintenance and property improvement work."
                    : "Verified NextGen Solar project photographs have not been published yet. Stock service images are deliberately not shown as completed customer work."}
                </p>
                <div className="mt-6 flex flex-wrap gap-2 text-[9px] font-bold uppercase tracking-[0.12em] text-[#333333]">
                  <span className="border border-[#bdbbb5] px-3 py-2">01 / Verified project photos</span>
                  <span className="border border-[#bdbbb5] px-3 py-2">02 / Admin approved</span>
                  <span className="border border-[#bdbbb5] px-3 py-2">03 / Helderberg local</span>
                </div>
              </div>
              <div className="mt-10 flex items-end justify-between border-t border-[#bdbbb5] pt-4">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#777773]">One point of contact</p>
                  <p className="mt-1 text-sm font-semibold">One Call. All Solutions.</p>
                </div>
                <a href="#project-grid" className="flex h-12 w-12 items-center justify-center bg-[#ed4b26] text-2xl text-white transition hover:bg-[#111111]" aria-label="Scroll to projects">↓</a>
              </div>
            </div>

            <div className="relative min-h-[360px] overflow-hidden border-t border-[#222222] bg-[#242424] lg:min-h-[620px] lg:border-l lg:border-t-0">
              {featured ? (
                <>
                  <Image src={featured.image_url} alt={photoTitle(featured)} fill priority sizes="(max-width: 1024px) 100vw, 55vw" quality={82} unoptimized className="object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-black/10" />
                  <div className="absolute left-5 top-5 border border-white/60 px-3 py-2 text-[9px] font-bold uppercase tracking-[0.2em] text-white sm:left-8 sm:top-8">Verified NextGen Solar project photo</div>
                  <div className="absolute bottom-0 left-0 right-0 p-5 text-white sm:p-8">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ff714e]">Published project / 01</p>
                    <h2 className="mt-2 max-w-lg text-3xl font-black uppercase leading-[0.9] tracking-[-0.05em] sm:text-5xl">{photoTitle(featured)}</h2>
                    <p className="mt-3 text-xs text-white/80">Selected by the NextGen Solar team</p>
                  </div>
                </>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center text-white">
                  <span className="text-7xl font-light text-[#ed4b26]">+</span>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ff714e]">Portfolio awaiting approved photos</p>
                  <h2 className="max-w-md text-3xl font-black uppercase leading-tight sm:text-5xl">Real work.<br />Real photographs.</h2>
                  <p className="max-w-sm text-sm leading-relaxed text-white/65">The image archive will appear here when project photos are uploaded and assigned in the admin dashboard.</p>
                </div>
              )}
            </div>
          </section>

          <section id="project-grid" className="border-t border-[#222222] bg-[#e7e5df] px-4 py-8 sm:px-8 sm:py-12 lg:px-12">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#ed4b26]">02 / Project archive</p>
                <h2 className="mt-2 text-3xl font-black uppercase tracking-[-0.06em] sm:text-5xl">Made. Maintained. Improved.</h2>
              </div>
              <span className="hidden text-xs font-bold uppercase tracking-[0.14em] text-[#555555] sm:block">{String(photos.length).padStart(2, "0")} published photos ↘</span>
            </div>

            {remaining.length ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {remaining.map((photo, index) => (
                  <article key={photo.id} className="group min-w-0 border border-[#b4b2ab] bg-[#f8f7f3]">
                    <div className="relative aspect-[4/3] overflow-hidden bg-[#d4d2cc]">
                      <Image src={photo.image_url} alt={photoTitle(photo)} fill sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw" quality={76} unoptimized className="object-cover transition duration-500 group-hover:scale-[1.03]" />
                      <span className="absolute left-2 top-2 bg-[#ed4b26] px-2 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-white">Project photo {String(index + 2).padStart(2, "0")}</span>
                    </div>
                    <div className="flex min-h-24 flex-col p-4 sm:p-5">
                      <h3 className="text-lg font-black uppercase leading-tight tracking-[-0.035em]">{photoTitle(photo)}</h3>
                      <p className="mt-auto pt-3 text-xs text-[#777773]">Published by NextGen Solar</p>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="grid min-h-[260px] items-center border border-dashed border-[#aaa9a3] bg-[#f8f7f3] px-6 py-12 text-center">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ed4b26]">{featured ? "One photo published" : "No project photos published"}</p>
                  <h3 className="mt-3 text-2xl font-black uppercase leading-tight tracking-[-0.05em] sm:text-3xl">{featured ? "More project photographs are coming." : "Your real project photographs belong here."}</h3>
                  <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#555555]">
                    Upload job photographs in Admin → Media Library using the “Project photo” category, then assign them in Admin → Website Images → “12 portfolio project photos”. Assigned images appear here automatically.
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Link href="/admin/media-library" className="inline-flex min-h-11 items-center bg-[#111111] px-4 py-3 text-xs font-bold uppercase tracking-wide text-white hover:bg-[#333333]">Open Media Library ↗</Link>
                    <Link href="/admin/website-images" className="inline-flex min-h-11 items-center border border-[#111111] px-4 py-3 text-xs font-bold uppercase tracking-wide text-[#111111] hover:bg-[#ed4b26]">Assign Portfolio Photos ↗</Link>
                  </div>
                </div>
              </div>
            )}
          </section>

          <footer className="grid border-t border-[#222222] sm:grid-cols-[1fr_auto]">
            <div className="p-5 sm:p-8">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ed4b26]">NextGen Solar Clean & Maintenance Solutions</p>
              <p className="mt-2 text-xl font-black uppercase tracking-[-0.04em] sm:text-2xl">Good work speaks for itself.</p>
              <p className="mt-2 text-sm text-[#555555]">Strand · Gordon’s Bay · Somerset West · Overberg</p>
            </div>
            <Link href="/contact" className="flex items-center justify-between gap-6 border-t border-[#222222] bg-[#ed4b26] px-5 py-5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-[#111111] sm:border-l sm:border-t-0 sm:px-8">Start your project <span className="text-xl" aria-hidden="true">↗</span></Link>
          </footer>
        </div>
      </div>
    </main>
  );
}
