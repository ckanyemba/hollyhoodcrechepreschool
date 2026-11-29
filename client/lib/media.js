// Cloudinary URL helpers (safe to use in browser components).

// Insert a Cloudinary transformation into a delivery URL, e.g. "c_fill,w_600,h_600".
export function cld(url, transform) {
  if (!url || !url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/${transform}/`);
}

const asJpg = (url) => url.replace(/\.(mp4|mov|webm|m4v|3gp)$/i, ".jpg");

// Square thumbnail. A light sharpen after downscaling restores the crispness lost in resizing.
export const thumbUrl = (url, w) => cld(url, `c_fill,g_auto,w_${w},h_${w}/e_sharpen:60/q_auto:good,f_auto`);

// Full-screen photo: as large as the screen needs, but never enlarged beyond the original.
export const largeUrl = (url, w = 2400) => cld(url, `c_limit,w_${w},h_${w}/q_auto:best,f_auto`);

// Poster frame for a video (square when used as a thumbnail). so_auto: Cloudinary picks a clear frame.
export const videoThumbUrl = (url, w) => asJpg(cld(url, `so_auto,c_fill,g_auto,w_${w},h_${w}/e_sharpen:60/q_auto:good`));
export const videoPosterUrl = (url) => asJpg(cld(url, "so_auto/q_auto:best"));

// Videos are already compressed by WhatsApp, so keep re-compression to a minimum.
export const videoUrl = (url) => cld(url, "q_auto:best,vc_auto");

// Responsive sizes for square thumbnails so high-density screens get enough pixels.
const THUMB_WIDTHS = [240, 360, 480, 640, 840, 1080];

// Props for an <img> showing a gallery item as a square thumbnail.
export function thumbProps(media, sizes) {
  const isVideo = media.resourceType === "video";
  const make = isVideo ? videoThumbUrl : thumbUrl;
  // Never ask for more pixels than the original's short side has (that would only upscale).
  const max = Math.min(media.width || Infinity, media.height || Infinity);
  const widths = THUMB_WIDTHS.filter((w) => w <= max);
  if (Number.isFinite(max) && !widths.includes(max) && max < THUMB_WIDTHS.at(-1)) widths.push(max);
  return {
    src: make(media.url, widths.includes(480) ? 480 : widths.at(-1)),
    srcSet: widths.map((w) => `${make(media.url, w)} ${w}w`).join(", "),
    sizes,
  };
}
