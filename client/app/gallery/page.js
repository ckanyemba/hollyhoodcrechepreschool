import Link from "next/link";
import { getGallery } from "@/lib/gallery.server";
import MediaGrid from "@/components/MediaGrid";

export const metadata = { title: "Gallery" };
export const revalidate = 300;

export default async function GalleryPage() {
  const items = await getGallery();
  const videos = items.filter((m) => m.resourceType === "video");
  const photos = items.filter((m) => m.resourceType === "image");

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">Gallery</p>
          <h1>Our little stars in action</h1>
          <p className="lead">Outings, celebrations, classroom fun and everyday moments at Hollywood Star.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {items.length === 0 && (
            <p className="empty-note">
              Photos are on their way. In the meantime, <Link href="/contact">come and visit us</Link>.
            </p>
          )}
          {videos.length > 0 && (
            <>
              <h2>Videos</h2>
              <MediaGrid items={videos} />
            </>
          )}
          {photos.length > 0 && (
            <>
              <h2 style={{ marginTop: videos.length ? 48 : 0 }}>Photos</h2>
              <MediaGrid items={photos} />
            </>
          )}
        </div>
      </section>
    </>
  );
}
