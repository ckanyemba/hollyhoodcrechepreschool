// Generates /sitemap.xml. Every public page is listed; /admin and /api are deliberately left out.
// Gallery photos of children are NOT listed, so the sitemap doesn't push them into image search.
import { siteUrl } from "@/lib/siteUrl";

const pages = [
  { path: "/", priority: 1.0, changeFrequency: "weekly", images: ["/logo.jpeg", "/hero-background.jpg"] },
  { path: "/about", priority: 0.8, changeFrequency: "monthly", images: ["/heroes/about.jpg"] },
  { path: "/programs", priority: 0.9, changeFrequency: "monthly", images: ["/heroes/classes.jpg"] },
  { path: "/enroll", priority: 0.9, changeFrequency: "monthly" },
  { path: "/gallery", priority: 0.7, changeFrequency: "weekly", images: ["/heroes/gallery.jpg"] },
  { path: "/contact", priority: 0.8, changeFrequency: "monthly", images: ["/heroes/contact.jpg"] },
];

export default function sitemap() {
  const lastModified = new Date(); // date of the latest deployment
  return pages.map(({ path, priority, changeFrequency, images }) => ({
    url: `${siteUrl}${path === "/" ? "" : path}`,
    lastModified,
    changeFrequency,
    priority,
    ...(images ? { images: images.map((i) => `${siteUrl}${i}`) } : {}),
  }));
}
