import Link from "next/link";
import { site } from "@/lib/site";

export const metadata = { title: "About us" };

const values = [
  { title: "Kindness first", text: "Every child is greeted by name, comforted when upset and celebrated for who they are." },
  { title: "Play is learning", text: "We follow children's interests and turn everyday play into chances to learn." },
  { title: "Partnership with parents", text: "You know your child best. We keep you informed and listen to what you tell us." },
  { title: "Safety without fuss", text: "Clear routines and secure premises, so children are free to explore." },
];

const day = [
  ["06:30", "Doors open, free play and breakfast"],
  ["08:30", "Circle time: songs, weather and news"],
  ["09:00", "Themed activities and outdoor play"],
  ["11:30", "Lunch"],
  ["12:00", "Nap and quiet time"],
  ["14:30", "Snack, then stories and creative play"],
  ["15:30", "Outdoor games until collection"],
  ["17:30", "Doors close"],
];

export default function AboutPage() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">About us</p>
          <h1>A creche that feels like family</h1>
          <p className="lead">
            {site.name} was started with one idea: children thrive when they feel safe, loved and curious. Our
            team of caring, qualified practitioners brings that idea to life every day.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>What we believe</h2>
          </div>
          <div className="grid-2">
            {values.map((v) => (
              <div key={v.title} className="card">
                <h3>{v.title}</h3>
                <p>{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-tint">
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
            <h2>Meet the team in person</h2>
            <p>The best way to get to know us is to visit. We&apos;d love to show you around.</p>
          </div>
          <Link href="/contact" className="btn btn-primary">
            Book a tour
          </Link>
        </div>
      </section>
    </>
  );
}
