/** NGMS HostAfrica-native Node.js deployment. No third-party Worker or serverless API origins. */
// Old duplicate solar area pages → the full per-town solar pages (keeps SEO in one place).
const SOLAR_AREA_REDIRECTS = {
  strand: 'strand',
  'gordons-bay': 'gordons-bay',
  'somerset-west': 'somerset-west',
  kleinmond: 'kleinmond',
  grabouw: 'grabouw-elgin',
  elgin: 'grabouw-elgin',
  'bot-river': 'bot-river',
}

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // HostAfrica has another package-lock.json in the account home directory.
  // Keep Next.js output tracing rooted at this app, not /home/ACCOUNT.
  outputFileTracingRoot: process.cwd(),
  // Shared hosting kills builds that fork many workers.
  experimental: { cpus: 1 },
  images: {
    deviceSizes: [360, 480, 640, 750, 828, 1080, 1200, 1600],
    minimumCacheTTL: 2592000,
    formats: ["image/avif", "image/webp"],
  },
  env: {
    NEXT_PUBLIC_NGMS_ENV: "hostafrica",
    NEXT_PUBLIC_NGMS_CMS_WRITES_ENABLED: "true",
  },
  async redirects() {
    return [
      // The second address serves the same app; send visitors and Google to www. API calls are left alone.
      { source: '/:path((?!api/).*)', has: [{ type: 'host', value: 'nextgen.getmaintenance.co.za' }], destination: 'https://www.nextgensolarmaintenance.co.za/:path', permanent: true },
      // Quote buttons point at /quote; the enquiry form lives on the contact page.
      { source: '/quote', destination: '/contact', permanent: false },
      { source: '/before-after', destination: '/portfolio', permanent: false },
      { source: '/projects', destination: '/portfolio', permanent: true },
      // Legacy public paths observed failing in production. Use canonical destinations.
      { source: '/maintenance', destination: '/maintenance-packages', permanent: true },
      { source: '/corporate', destination: '/body-corporate-maintenance', permanent: true },
      { source: '/reviews', destination: '/#reviews', permanent: true },
      ...Object.entries(SOLAR_AREA_REDIRECTS).map(([from, to]) => ({
        source: `/services/solar-panel-cleaning/${from}`,
        destination: `/solar-panel-cleaning/${to}`,
        permanent: true,
      })),
      // Older standalone solar pages that competed with the per-town pages for the same searches.
      { source: '/solar-panel-cleaning-helderberg', destination: '/services/solar-panel-cleaning', permanent: true },
      { source: '/solar-maintenance-somerset-west', destination: '/solar-panel-cleaning/somerset-west', permanent: true },
      { source: '/solar-cleaning-gordons-bay-overberg', destination: '/solar-panel-cleaning/gordons-bay', permanent: true },
      // Duplicate price and package pages.
      { source: '/prices', destination: '/price-list', permanent: true },
      { source: '/packages', destination: '/maintenance-packages', permanent: true },
    ]
  },
  async rewrites() {
    return [
      // Campaign landing pages: standalone HTML in public/, served without the site header/footer.
      { source: '/spring-solar', destination: '/spring-solar.html' },
    ]
  },
  async headers() {
    return [
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
      { source: "/admin", headers: [{ key: "X-Frame-Options", value: "DENY" }, { key: "Content-Security-Policy", value: "frame-ancestors 'none'" }] },
      {
        source: "/api/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
    ];
  },
};
export default nextConfig;
