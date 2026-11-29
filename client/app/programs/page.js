import Link from "next/link";
import { getSiteContent } from "@/lib/siteContent.server";
import PageHero from "@/components/PageHero";
import { heroPhotos } from "@/lib/heroPhotos";

export const metadata = { title: "Classes" };

export default async function ProgramsPage() {
  const { programs } = await getSiteContent();
  return (
    <>
      <PageHero
        eyebrow="Our classes"
        title="Care that grows with your child"
        lead="Each age group has its own class, routine and practitioners, so every child gets the attention they need."
        photo={heroPhotos.classes}
      />

      <section className="section">
        <div className="container program-list">
          {programs.map((p) => (
            <article key={p.id} id={p.id} className="program-row" style={{ "--accent": p.colour }}>
              <div className="program-badge">
                <span className="pill">{p.ages}</span>
                <h2>{p.name}</h2>
                <p className="ratio">{p.group}</p>
              </div>
              <div>
                <p className="lead">{p.summary}</p>
                <ul className="ticks">
                  {p.details.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
                <Link href={`/enroll?program=${p.id}`} className="btn btn-blue">
                  Enquire about {p.name}
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="section section-tint">
        <div className="container narrow">
          <div className="section-head">
            <h2>Fees</h2>
            <p>
              Fees depend on your child&apos;s class. Send an enquiry or call us and we&apos;ll share the current fee
              schedule.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
