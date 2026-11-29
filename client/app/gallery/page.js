import Link from "next/link";
import { getGallery } from "@/lib/gallery.server";
import MediaGrid from "@/components/MediaGrid";
import PageHero from "@/components/PageHero";
import { heroPhotos } from "@/lib/heroPhotos";

export const metadata = { title: "Gallery" };
export const revalidate = 300;

export default async function GalleryPage() {
  const items = await getGallery();
  const videos = items.filter((m) => m.resourceType === "video");
  const photos = items.filter((m) => m.resourceType === "image");

  return (
    <>
      <PageHero
        eyebrow="Gallery"
        title="Our little stars in action"
        lead="Outings, celebrations, classroom fun and everyday moments at Hollywood Star."
        photo={heroPhotos.gallery}
      />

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
