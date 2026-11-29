import EnquiryForm from "@/components/EnquiryForm";

export const metadata = { title: "Enrolment" };

const steps = [
  ["Send an enquiry", "Fill in the form and tell us a little about your child."],
  ["Visit us", "We'll call to arrange a tour so you can meet the team."],
  ["Secure a place", "Complete the registration forms and choose a start date."],
  ["Settling in", "Short visits in the first week help your child feel at home."],
];

export default async function EnrollPage({ searchParams }) {
  const { program } = await searchParams;
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">Enrolment</p>
          <h1>Join the Hollywood Star family</h1>
          <p className="lead">Enrolment is open all year, subject to space in each room.</p>
        </div>
      </section>

      <section className="section">
        <div className="container split">
          <div>
            <h2>How it works</h2>
            <ol className="steps">
              {steps.map(([title, text]) => (
                <li key={title}>
                  <strong>{title}</strong>
                  <span>{text}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="card form-card">
            <h2>Enrolment enquiry</h2>
            <EnquiryForm type="enrolment" defaultProgram={typeof program === "string" ? program : ""} />
          </div>
        </div>
      </section>
    </>
  );
}
