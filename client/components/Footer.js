"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { site } from "@/lib/site";

export default function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <h3>{site.name}</h3>
          <p>{site.tagline}</p>
        </div>
        <div>
          <h4>Visit us</h4>
          <p>{site.address}</p>
          <p>
            <a href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a>
            <br />
            <a href={`mailto:${site.email}`}>{site.email}</a>
          </p>
        </div>
        <div>
          <h4>Opening hours</h4>
          {site.hours.map((h) => (
            <p key={h.days}>
              <strong>{h.days}</strong>
              <br />
              {h.time}
            </p>
          ))}
        </div>
        <div>
          <h4>Quick links</h4>
          <p>
            <Link href="/programs">Programmes</Link>
            <br />
            <Link href="/enroll">Enrolment</Link>
            <br />
            <Link href="/contact">Book a tour</Link>
          </p>
        </div>
      </div>
      <div className="container footer-bottom">
        © {new Date().getFullYear()} {site.name}. All rights reserved.
      </div>
    </footer>
  );
}
