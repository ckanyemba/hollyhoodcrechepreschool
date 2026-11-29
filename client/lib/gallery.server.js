// Server components only: never import this from a "use client" file.
// API_URL is a server-only env var and is not bundled for the browser.
const API_URL = (process.env.API_URL || "http://localhost:4000").replace(/\/$/, "");

// Public gallery items. Returns [] if the API is unreachable so pages still render.
export async function getGallery({ featured = false, limit } = {}) {
  try {
    const qs = new URLSearchParams({ ...(featured ? { featured: "true" } : {}), ...(limit ? { limit: String(limit) } : {}) });
    const res = await fetch(`${API_URL}/api/media?${qs}`, { next: { revalidate: 300 } });
    if (!res.ok) return [];
    return (await res.json()).items || [];
  } catch {
    return [];
  }
}
