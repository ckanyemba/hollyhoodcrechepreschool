"use client";

import { useEffect, useState } from "react";
import { largeUrl, thumbProps, videoPosterUrl, videoUrl } from "@/lib/media";

// Matches .media-grid: one column on narrow phones, about 3 on tablets, about 4–5 on desktop.
const THUMB_SIZES = "(max-width: 460px) 92vw, (max-width: 900px) 33vw, 290px";

// Photo/video grid with a full-screen viewer.
export default function MediaGrid({ items }) {
  const [open, setOpen] = useState(null);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i + 1) % items.length);
      if (e.key === "ArrowLeft") setOpen((i) => (i - 1 + items.length) % items.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, items.length]);

  const current = open !== null ? items[open] : null;

  return (
    <>
      <ul className="media-grid">
        {items.map((m, i) => (
          <li key={m._id || m.publicId}>
            <button onClick={() => setOpen(i)} aria-label={m.caption || (m.resourceType === "video" ? "Play video" : "View photo")}>
              <img
                {...thumbProps(m, THUMB_SIZES)}
                alt={m.caption || "Learners at Hollywood Star Pre-School"}
                loading="lazy"
                decoding="async"
                width={480}
                height={480}
              />
              {m.resourceType === "video" && <span className="play">▶</span>}
            </button>
          </li>
        ))}
      </ul>

      {current && (
        <div className="lightbox" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <div className="lightbox-inner" onClick={(e) => e.stopPropagation()}>
            {current.resourceType === "video" ? (
              <video src={videoUrl(current.url)} poster={videoPosterUrl(current.url)} controls autoPlay playsInline />
            ) : (
              <img src={largeUrl(current.url)} alt={current.caption || "Gallery photo"} />
            )}
            {current.caption && <p>{current.caption}</p>}
          </div>
          <button className="lb-btn lb-close" onClick={() => setOpen(null)} aria-label="Close">
            ×
          </button>
          <button className="lb-btn lb-prev" onClick={(e) => (e.stopPropagation(), setOpen((open - 1 + items.length) % items.length))} aria-label="Previous">
            ‹
          </button>
          <button className="lb-btn lb-next" onClick={(e) => (e.stopPropagation(), setOpen((open + 1) % items.length))} aria-label="Next">
            ›
          </button>
        </div>
      )}
    </>
  );
}
