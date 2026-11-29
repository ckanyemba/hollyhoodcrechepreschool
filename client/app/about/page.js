import Link from "next/link";
import { getSiteContent } from "@/lib/siteContent.server";
import PageHero from "@/components/PageHero";
import { heroPhotos } from "@/lib/heroPhotos";

export const metadata = { title: "About us" };

const values = [
  { title: "Every child is a star", text: "We celebrate each child's personality, pace and talents, and help them shine." },
  { title: "Learning through play", text: "Our play-based curriculum builds curiosity, confidence, language and early maths skills." },
  { title: "Care and safety", text: "A secure, clean and loving environment where children feel at home." },
  { title: "Partnership with parents", text: "We keep families informed and work together for every child's growth." },
];

const day = [
  ["06:30", "Arrival, free play and breakfast"],
  ["08:30", "Morning ring: greetings, songs, days of the week and weather"],
  ["09:00", "Themed learning: colours, shapes, numbers and letters"],
  ["10:00", "Snack and outdoor play"],
  ["11:00", "Creative activities: art, music and movement"],
  ["12:00", "Lunch"],
  ["12:30", "Nap and quiet time"],
  ["14:30", "Snack, stories and free play"],
  ["17:30", "Home time"],
];

export default async function AboutPage() {
  const { site } = await getSiteContent();
  return (
    <>
      <PageHero eyebrow="About us" title="Small stars, big dreams" lead={site.intro} photo={heroPhotos.about} />

      <section className="section">
        <div className="container split">
          <div>
            <h2>Our story</h2>
            <p>
              {site.fullName} was founded by <strong>{site.founder}</strong> to give children in the heart of
              Johannesburg a safe, joyful and stimulating place to begin their learning journey.
            </p>
            <p>
              We are a registered Early Childhood Development centre (ECD ID {site.ecdId}) and a registered
              non-profit organisation (NPO {site.npo}).
            </p>
          </div>
          <div className="card facts">
            <h3>At a glance</h3>
            <dl>
              <dt>Founder</dt>
              <dd>{site.founder}</dd>
              <dt>ECD ID</dt>
              <dd>{site.ecdId}</dd>
              <dt>NPO No</dt>
              <dd>{site.npo}</dd>
              <dt>Where</dt>
              <dd>{site.addressLines.join(", ")}</dd>
            </dl>
          </div>
        </div>
      </section>

      <section className="section section-tint">
        <div className="container">
          <div className="section-head">
            <h2>What we believe</h2>
          </div>
          <div className="grid-2">
            {values.map((v) => (
              <div key={v.title} className="card">
                <h3>⭐ {v.title}</h3>
                <p>{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container narrow">
          <div className="section-head">
            <h2>A typical day</h2>
            <p>Times are a guide. Babies follow their own feeding and sleep routines.</p>
          </div>
          <ol className="timeline">
            {day.map(([time, what]) => (
              <li key={time}>
                <span className="time">{time}</span>
                <span>{what}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="container cta">
          <div>
            <h2>Come and see us</h2>
            <p>The best way to get to know Hollywood Star is to visit. We&apos;d love to show you around.</p>
          </div>
          <Link href="/contact" className="btn btn-gold">
            Book a visit
          </Link>
        </div>
      </section>
    </>
  );
}
