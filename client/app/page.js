import Link from "next/link";
import { programs, site } from "@/lib/site";

const reasons = [
  { icon: "🛡️", title: "Safe & secure", text: "Controlled access, trained first-aiders on every shift and a strict pick-up policy." },
  { icon: "🌱", title: "Learning through play", text: "Age-appropriate activities that build curiosity, confidence and early skills." },
  { icon: "🍎", title: "Healthy meals", text: "Fresh breakfast, lunch and snacks prepared daily, with allergies catered for." },
  { icon: "💬", title: "Daily updates", text: "You'll know how your child ate, slept and played, every single day." },
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div>
            <p className="eyebrow">Daycare · Preschool · Aftercare</p>
            <h1>
              Where little ones <span className="highlight">bloom</span>
            </h1>
            <p className="lead">
              {site.tagline} At {site.name} we care for children from 3 months to 9 years in a home-from-home
              setting full of laughter, routine and play.
            </p>
            <div className="btn-row">
              <Link href="/enroll" className="btn btn-primary">
                Start enrolment
              </Link>
              <Link href="/contact" className="btn btn-ghost">
                Book a visit
              </Link>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="blob blob-a" />
            <div className="blob blob-b" />
            <div className="hero-card">
              <span className="hero-emoji">🧸</span>
              <strong>Open weekdays</strong>
              <span>{site.hours[0].time}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">Why parents choose us</p>
            <h2>Care you can count on</h2>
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
            <p className="eyebrow">Our programmes</p>
            <h2>A room for every stage</h2>
          </div>
          <div className="grid-4">
            {programs.map((p) => (
              <Link key={p.id} href={`/programs#${p.id}`} className="card program-card" style={{ "--accent": p.colour }}>
                <span className="pill">{p.ages}</span>
                <h3>{p.name}</h3>
                <p>{p.summary}</p>
                <span className="card-link">Learn more →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container cta">
          <div>
            <h2>Come and see us</h2>
            <p>Spaces fill up quickly. Book a tour, meet our team and see the rooms for yourself.</p>
          </div>
          <div className="btn-row">
            <Link href="/enroll" className="btn btn-primary">
              Enrol now
            </Link>
            <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="btn btn-ghost">
              Call {site.phone}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
