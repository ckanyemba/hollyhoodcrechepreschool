const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

// Insert a Cloudinary transformation into a delivery URL, e.g. "c_fill,w_600,h_600".
export function cld(url, transform) {
  if (!url || !url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/${transform}/`);
}

export const imageUrl = (url, w = 800, h) => cld(url, `c_fill,g_auto,w_${w}${h ? `,h_${h}` : ""},q_auto,f_auto`);

// Poster frame for a video.
export const videoPoster = (url, w = 800, h) =>
  cld(url, `so_1,c_fill,w_${w}${h ? `,h_${h}` : ""},q_auto`).replace(/\.(mp4|mov|webm|m4v|3gp)$/i, ".jpg");

export const videoUrl = (url) => cld(url, "q_auto,vc_auto");

// Server-side fetch of the public gallery. Returns [] if the API is unreachable so pages still render.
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
