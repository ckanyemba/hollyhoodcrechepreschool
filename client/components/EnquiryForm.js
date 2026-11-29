"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useSite } from "@/components/SiteProvider";

export default function EnquiryForm({ type = "enrolment", defaultProgram = "" }) {
  const { programs } = useSite();
  const [state, setState] = useState({ status: "idle", error: "" });
  const isEnrolment = type === "enrolment";

  async function onSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    body.type = type;
    setState({ status: "sending", error: "" });
    try {
      await api("/api/enquiries", { method: "POST", body });
      form.reset();
      setState({ status: "sent", error: "" });
    } catch (err) {
      setState({ status: "idle", error: err.message });
    }
  }

  if (state.status === "sent") {
    return (
      <div className="form-success" role="status">
        <h3>Thank you!</h3>
        <p>We&apos;ve received your {isEnrolment ? "enrolment enquiry" : "message"} and will be in touch within one working day.</p>
        <button className="btn btn-ghost" onClick={() => setState({ status: "idle", error: "" })}>
          Send another
        </button>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      {/* Honeypot: hidden from people, often filled in by bots */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />

      <div className="form-row">
        <label>
          Your name *
          <input name="parentName" required maxLength={120} autoComplete="name" />
        </label>
        <label>
          Phone
          <input name="phone" type="tel" maxLength={40} autoComplete="tel" />
        </label>
      </div>
      <label>
        Email *
        <input name="email" type="email" required maxLength={200} autoComplete="email" />
      </label>

      {isEnrolment && (
        <>
          <div className="form-row">
            <label>
              Child&apos;s name
              <input name="childName" maxLength={120} />
            </label>
            <label>
              Child&apos;s date of birth
              <input name="childDob" type="date" />
            </label>
          </div>
          <div className="form-row">
            <label>
              Programme
              <select name="program" defaultValue={defaultProgram || "unsure"}>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.ages})
                  </option>
                ))}
                <option value="unsure">Not sure yet</option>
              </select>
            </label>
            <label>
              Preferred start date
              <input name="startDate" type="date" />
            </label>
          </div>
        </>
      )}

      <label>
        {isEnrolment ? "Anything we should know?" : "Your message *"}
        <textarea
          name="message"
          rows={5}
          maxLength={3000}
          required={!isEnrolment}
          placeholder={isEnrolment ? "Allergies, half or full days, questions about fees…" : "Ask us anything, or tell us when you'd like to visit."}
        />
      </label>

      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}

      <button className="btn btn-primary" disabled={state.status === "sending"}>
        {state.status === "sending" ? "Sending…" : isEnrolment ? "Send enrolment enquiry" : "Send message"}
      </button>
    </form>
  );
}
