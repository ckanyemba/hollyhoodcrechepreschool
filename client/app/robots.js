// Generates /robots.txt and points search engines at the sitemap.
import { siteUrl } from "@/lib/siteUrl";

export default function robots() {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
