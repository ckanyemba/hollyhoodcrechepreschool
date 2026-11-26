import Link from "next/link";
import Image from "next/image";
import heroBackground from "@/public/hero-background.jpg";
import { getSiteContent } from "@/lib/siteContent.server";
import { getGallery } from "@/lib/gallery.server";
import Logo from "@/components/Logo";
import MediaGrid from "@/components/MediaGrid";

const reasonsFor = (site) => [
  { icon: "🎨", title: "Play-based learning", text: "Creativity, music, stories and hands-on play that spark curiosity every day." },
  { icon: "🛡️", title: "Safe & caring", text: "A secure centre with loving, attentive practitioners who know every child by name." },
  { icon: "🏅", title: "Registered ECD centre", text: `Registered NPO ${site.npo} with ECD ID ${site.ecdId}.` },
  { icon: "🌍", title: "Outings & celebrations", text: "Heritage days, Springbok days, zoo trips and concerts that build confidence." },
];

export default async function Home() {
  const { site, programs } = await getSiteContent();
  const reasons = reasonsFor(site);
  const media = await getGallery({ limit: 12 });
  const photos = media.filter((m) => m.resourceType === "image");
  const showcase = [...media.filter((m) => m.featured), ...photos.filter((m) => !m.featured)].slice(0, 8);

  return (
    <>
      <section className="hero">
        <Image src={heroBackground} alt="" fill priority sizes="(max-width: 860px) 330vw, 100vw" quality={80} placeholder="blur" className="hero-bg" />
        <div className="hero-shade" aria-hidden="true" />
        <div className="container hero-inner">
          <div>
            <p className="eyebrow on-blue">⭐ {site.tagline}</p>
            <h1>
              Every child is the <span className="gold">star</span> of their own learning journey
            </h1>
            <p className="lead">{site.intro}</p>
            <div className="btn-row">
              <Link href="/enroll" className="btn btn-gold">
                Enrol your child
              </Link>
              <Link href="/contact" className="btn btn-outline-light">
                Book a visit
              </Link>
            </div>
          </div>
          <div className="hero-badge">
            <Logo size={340} priority />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head center">
            <p className="eyebrow">Welcome</p>
            <h2>{site.welcome}</h2>
          </div>
          <div className="grid-4">
            {reasons.map((r) => (
              <div key={r.title} className="card">
                <div className="card-icon">{r.icon}</div>
                <h3>{r.title}</h3>
                <p>{r.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-tint">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">Our classes</p>
            <h2>A place for every little star</h2>
          </div>
          <div className="grid-3">
            {programs.map((p) => (
              <Link key={p.id} href={`/programs#${p.id}`} className="card program-card" style={{ "--accent": p.colour }}>
                <span className="pill">{p.group} · {p.ages}</span>
                <h3>{p.name}</h3>
                <p>{p.summary}</p>
                <span className="card-link">Learn more →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {showcase.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-head row-head">
              <div>
                <p className="eyebrow">Life at Hollywood Star</p>
                <h2>Moments that make us smile</h2>
              </div>
              <Link href="/gallery" className="btn btn-blue">
                See the full gallery
              </Link>
            </div>
            <MediaGrid items={showcase} size={360} />
          </div>
        </section>
      )}

      <section className="section">
        <div className="container cta">
          <div>
            <h2>Come and meet us</h2>
            <p>We&apos;re in the Embassy Building on Bree Street, in the heart of Johannesburg. Call, WhatsApp or pop in for a tour.</p>
          </div>
          <div className="btn-row">
            <Link href="/enroll" className="btn btn-gold">
              Enrol now
            </Link>
            <a href={site.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline-light">
              WhatsApp {site.phone}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
