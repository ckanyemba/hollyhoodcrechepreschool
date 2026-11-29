// Server-only: where the Express API lives. Never sent to the browser.
// The browser calls this site's own /api/* paths and Next.js forwards them here.
const API_URL = (process.env.API_URL || "http://localhost:4000").replace(/\/$/, "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // AVIF keeps more detail than WebP/JPEG at the same file size; WebP is the fallback.
    formats: ["image/avif", "image/webp"],
    qualities: [75, 90],
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
};

export default nextConfig;
