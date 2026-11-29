import Image from "next/image";

// Page header band with a background photo, a navy shade for readable text, and a photo credit.
// `photo` comes from lib/heroPhotos.js.
export default function PageHero({ eyebrow, title, lead, photo }) {
  return (
    <section className="page-hero">
      {photo && (
        <>
          <Image
            src={photo.src}
            alt=""
            fill
            priority
            sizes="(max-width: 600px) 180vw, 100vw"
            placeholder="blur"
            quality={90}
            className="hero-bg"
            style={{ objectPosition: photo.position || "center" }}
          />
          <div className="hero-shade" aria-hidden="true" />
        </>
      )}
      <div className="container">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
      </div>
      {photo?.credit && (
        <p className="photo-credit">
          Photo:{" "}
          <a href={photo.credit.source} target="_blank" rel="noopener noreferrer">
            {photo.credit.author}
          </a>
          ,{" "}
          <a href={photo.credit.licenseUrl} target="_blank" rel="noopener noreferrer license">
            {photo.credit.license}
          </a>
        </p>
      )}
    </section>
  );
}
