// Public address of this website, for sitemap.xml and robots.txt (server-only).
// Set SITE_URL to the real domain; on Vercel it falls back to the project's production domain.
export const siteUrl = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");
