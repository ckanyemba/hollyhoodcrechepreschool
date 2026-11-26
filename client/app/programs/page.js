import Link from "next/link";
import { programs } from "@/lib/site";

export const metadata = { title: "Classes" };

export default function ProgramsPage() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">Our classes</p>
          <h1>Care that grows with your child</h1>
          <p className="lead">
            Each age group has its own class, routine and practitioners, so every child gets the attention they need.
          </p>
        </div>
      </section>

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
