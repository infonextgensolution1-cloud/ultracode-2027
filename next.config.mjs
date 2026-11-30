/** NGMS HostAfrica-native Node.js deployment. No third-party Worker or serverless API origins. */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Shared hosting kills builds that fork many workers.
  experimental: { cpus: 1 },
  images: {
    deviceSizes: [360, 480, 640, 750, 828, 1080, 1200, 1920],
    formats: ["image/avif", "image/webp"],
  },
  env: {
    NEXT_PUBLIC_NGMS_ENV: "hostafrica",
    NEXT_PUBLIC_NGMS_CMS_WRITES_ENABLED: "true",
  },
  // Old addresses from the previous site. Temporary (307) until each page is rebuilt or retired.
  async redirects() {
    return [
      ["/projects", "/portfolio"], ["/maintenance", "/maintenance-packages"], ["/packages", "/maintenance-packages"],
      ["/corporate", "/body-corporate-maintenance"], ["/security-complex-maintenance", "/body-corporate-maintenance"],
      ["/prices", "/price-list"], ["/reviews", "/"], ["/areas", "/services"], ["/spring-solar", "/services/solar-panel-cleaning"],
      ["/campaign/solar", "/services/solar-panel-cleaning"], ["/campaign/:slug", "/services"],
      ["/services/:slug/:suburb", "/services/:slug"],
      ["/solar-panel-cleaning/:location((?!helderberg$).*)", "/solar-panel-cleaning/helderberg"],
      ["/solar-panel-cleaning-helderberg", "/solar-panel-cleaning/helderberg"],
      ["/solar-maintenance-somerset-west", "/solar-panel-cleaning/helderberg"],
      ["/solar-cleaning-gordons-bay-overberg", "/solar-panel-cleaning/helderberg"],
    ].map(([source, destination]) => ({ source, destination, permanent: false }));
  },
  async headers() {
    return [
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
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
