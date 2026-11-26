import EnquiryForm from "@/components/EnquiryForm";
import { site } from "@/lib/site";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">Contact</p>
          <h1>We&apos;d love to hear from you</h1>
          <p className="lead">Questions, tour bookings or just saying hello: get in touch any way you like.</p>
        </div>
      </section>

      <section className="section">
        <div className="container split">
          <div className="contact-details">
            <div className="card">
              <h3>📍 Address</h3>
              <p>{site.address}</p>
              <a href={site.mapUrl} target="_blank" rel="noopener noreferrer">
                Open in Google Maps →
              </a>
            </div>
            <div className="card">
              <h3>📞 Phone & email</h3>
              <p>
                <a href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a>
                <br />
                <a href={`mailto:${site.email}`}>{site.email}</a>
              </p>
            </div>
            <div className="card">
              <h3>🕖 Hours</h3>
              {site.hours.map((h) => (
                <p key={h.days}>
                  <strong>{h.days}:</strong> {h.time}
                </p>
              ))}
            </div>
          </div>
          <div className="card form-card">
            <h2>Send us a message</h2>
            <EnquiryForm type="contact" />
          </div>
        </div>
      </section>
    </>
  );
}
