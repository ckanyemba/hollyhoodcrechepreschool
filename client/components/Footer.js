"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSite } from "@/components/SiteProvider";

export default function Footer() {
  const { site } = useSite();
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <h3>{site.name} ⭐</h3>
          <p className="footer-tag">{site.tagline}</p>
          <p className="small">
            ECD ID No: {site.ecdId}
            <br />
            NPO No: {site.npo}
          </p>
        </div>
        <div>
          <h4>Visit us</h4>
          <p>
            {site.addressLines.map((l) => (
              <span key={l}>
                {l}
                <br />
              </span>
            ))}
          </p>
          <a href={site.mapUrl} target="_blank" rel="noopener noreferrer">
            Directions →
          </a>
        </div>
        <div>
          <h4>Talk to us</h4>
          <p>
            <a href={`tel:${site.phoneIntl}`}>{site.phone}</a>
            <br />
            <a href={site.whatsappUrl} target="_blank" rel="noopener noreferrer">
              WhatsApp us
            </a>
            <br />
            <a href={`mailto:${site.email}`}>{site.email}</a>
          </p>
        </div>
        <div>
          <h4>Explore</h4>
          <p>
            <Link href="/programs">Our classes</Link>
            <br />
            <Link href="/gallery">Photo &amp; video gallery</Link>
            <br />
            <Link href="/enroll">Enrolment</Link>
            <br />
            <Link href="/parents">Parent login</Link>
            <br />
            <Link href="/admin">Staff login</Link>
          </p>
        </div>
      </div>
      <div className="container footer-bottom">
        © {new Date().getFullYear()} {site.fullName}. Founded by {site.founder}.
      </div>
    </footer>
  );
}
