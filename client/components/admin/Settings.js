"use client";

import { useEffect, useMemo, useState } from "react";
import { useAdmin, useResource, SectionHead, Notice } from "./ui";
import { buildSite, defaultPrograms, defaultSite } from "@/lib/site";

const DETAIL_FIELDS = [
  { key: "tagline", label: "Tagline", hint: "Shown at the top of the home page and in the footer." },
  { key: "welcome", label: "Welcome heading", type: "textarea", rows: 2 },
  { key: "intro", label: "Introduction", type: "textarea", rows: 4, hint: "Home page banner and About us." },
  { key: "founder", label: "Founder" },
  { key: "phone", label: "Phone number", hint: "e.g. 073 561 2386. Used for the call links." },
  { key: "whatsapp", label: "WhatsApp number", hint: "Leave blank to use the phone number." },
  { key: "email", label: "Email address", type: "email" },
  { key: "address1", label: "Address line 1" },
  { key: "address2", label: "Address line 2" },
  { key: "mapUrl", label: "Google Maps link", type: "url", full: true },
  { key: "ecdId", label: "ECD ID number" },
  { key: "npo", label: "NPO number" },
];

// Form state from saved overrides: every field shows its current live value.
function toForm(saved) {
  const { site, programs } = buildSite(saved);
  return {
    ...Object.fromEntries(DETAIL_FIELDS.map((f) => [f.key, site[f.key] || ""])),
    hours: site.hours.map((h) => ({ ...h })),
    classes: Object.fromEntries(programs.map((p) => [p.id, { name: p.name, ages: p.ages, summary: p.summary, details: p.details.join("\n") }])),
  };
}

// Only store what differs from the built-in defaults, so defaults keep applying elsewhere.
function toOverrides(form) {
  const out = {};
  for (const f of DETAIL_FIELDS) {
    const v = form[f.key].trim();
    if (v && v !== (defaultSite[f.key] || "")) out[f.key] = v;
  }
  const hours = form.hours.map((h) => ({ days: h.days.trim(), time: h.time.trim() })).filter((h) => h.days && h.time);
  if (hours.length && JSON.stringify(hours) !== JSON.stringify(defaultSite.hours)) out.hours = hours;
  const classes = {};
  for (const p of defaultPrograms) {
    const c = form.classes[p.id];
    const entry = {};
    for (const k of ["name", "ages", "summary"]) if (c[k].trim() && c[k].trim() !== p[k]) entry[k] = c[k].trim();
    const details = c.details.split("\n").map((d) => d.trim()).filter(Boolean);
    if (details.length && JSON.stringify(details) !== JSON.stringify(p.details)) entry.details = details;
    if (Object.keys(entry).length) classes[p.id] = entry;
  }
  if (Object.keys(classes).length) out.classes = classes;
  return out;
}

export default function Settings() {
  const { call } = useAdmin();
  const { data, error } = useResource("/api/admin/settings");
  const [form, setForm] = useState(null);
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!data) return;
    setForm(toForm(data.site));
    setRows(defaultPrograms.map((p) => data.programs.find((r) => r.program === p.id) || { program: p.id, capacity: 0, monthlyFee: 0 }));
  }, [data]);

  const changed = () => setStatus("");
  const setField = (k, v) => (setForm((f) => ({ ...f, [k]: v })), changed());
  const setHour = (i, k, v) => (setForm((f) => ({ ...f, hours: f.hours.map((h, j) => (j === i ? { ...h, [k]: v } : h)) })), changed());
  const setClass = (id, k, v) => (setForm((f) => ({ ...f, classes: { ...f.classes, [id]: { ...f.classes[id], [k]: v } } })), changed());
  const setRow = (id, k, v) => (setRows((r) => r.map((row) => (row.program === id ? { ...row, [k]: v === "" ? "" : Number(v) } : row))), changed());

  const overrides = useMemo(() => (form ? toOverrides(form) : {}), [form]);
  const customised = Object.keys(overrides).length;

  async function save(e) {
    e.preventDefault();
    setStatus("saving");
    try {
      const res = await call("/api/admin/settings", {
        method: "PUT",
        body: { site: overrides, programs: rows.map((r) => ({ ...r, capacity: r.capacity || 0, monthlyFee: r.monthlyFee || 0 })) },
      });
      setForm(toForm(res.site));
      setStatus("saved");
    } catch (err) {
      setStatus(err.message);
    }
  }

  function resetAll() {
    if (!window.confirm("Put all website text back to the original wording? (Capacities and fees are not affected.)")) return;
    setForm(toForm({}));
    changed();
  }

  if (error) return <Notice tone="warning">{error}</Notice>;
  if (!form) return <p className="muted">Loading settings…</p>;

  return (
    <form onSubmit={save}>
      <SectionHead title="Settings">
        <SaveBar status={status} />
      </SectionHead>

      <section className="settings-card">
        <h2 className="h-sub">School details</h2>
        <p className="muted">Shown across the public website. Clear a field to go back to the original wording.</p>
        <div className="form-grid admin-form">
          {DETAIL_FIELDS.map((f) => (
            <label key={f.key} className={f.full || f.type === "textarea" ? "full" : ""}>
              <span>{f.label}</span>
              {f.type === "textarea" ? (
                <textarea rows={f.rows} value={form[f.key]} onChange={(e) => setField(f.key, e.target.value)} />
              ) : (
                <input type={f.type || "text"} value={form[f.key]} onChange={(e) => setField(f.key, e.target.value)} />
              )}
              {f.hint && <small className="muted">{f.hint}</small>}
            </label>
          ))}
        </div>
      </section>

      <section className="settings-card">
        <h2 className="h-sub">Opening hours</h2>
        <div className="hours-list">
          {form.hours.map((h, i) => (
            <div key={i} className="hours-row">
              <input aria-label="Days" placeholder="e.g. Monday – Friday" value={h.days} onChange={(e) => setHour(i, "days", e.target.value)} />
              <input aria-label="Times" placeholder="e.g. 06:30 – 17:30" value={h.time} onChange={(e) => setHour(i, "time", e.target.value)} />
              <button type="button" className="icon-btn small" aria-label="Remove row" onClick={() => (setForm((f) => ({ ...f, hours: f.hours.filter((_, j) => j !== i) })), changed())}>
                ×
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="link-btn" onClick={() => (setForm((f) => ({ ...f, hours: [...f.hours, { days: "", time: "" }] })), changed())}>
          + Add a row
        </button>
      </section>

      <section className="settings-card">
        <h2 className="h-sub">Classes</h2>
        <p className="muted">
          Name, ages and description appear on the website. Capacity drives the &ldquo;spaces left&rdquo; and &ldquo;full in&rdquo;
          forecasts; the monthly fee is the default for new learners (you can still change it per learner).
        </p>
        <div className="class-cards">
          {defaultPrograms.map((p) => {
            const c = form.classes[p.id];
            const row = rows.find((r) => r.program === p.id) || {};
            return (
              <fieldset key={p.id} className="class-card" style={{ "--accent": p.colour }}>
                <legend>{p.group}</legend>
                <div className="form-grid admin-form">
                  <label>
                    <span>Class name</span>
                    <input value={c.name} onChange={(e) => setClass(p.id, "name", e.target.value)} />
                  </label>
                  <label>
                    <span>Ages</span>
                    <input value={c.ages} onChange={(e) => setClass(p.id, "ages", e.target.value)} />
                  </label>
                  <label className="full">
                    <span>Short description</span>
                    <textarea rows={2} value={c.summary} onChange={(e) => setClass(p.id, "summary", e.target.value)} />
                  </label>
                  <label className="full">
                    <span>Highlights (one per line)</span>
                    <textarea rows={4} value={c.details} onChange={(e) => setClass(p.id, "details", e.target.value)} />
                  </label>
                  <label>
                    <span>Capacity (places)</span>
                    <input type="number" min={0} value={row.capacity ?? ""} onChange={(e) => setRow(p.id, "capacity", e.target.value)} />
                  </label>
                  <label>
                    <span>Default monthly fee (R)</span>
                    <input type="number" min={0} step={10} value={row.monthlyFee ?? ""} onChange={(e) => setRow(p.id, "monthlyFee", e.target.value)} />
                  </label>
                </div>
              </fieldset>
            );
          })}
        </div>
      </section>

      <div className="settings-foot">
        <span className="muted small">
          {customised ? `${customised} section${customised === 1 ? "" : "s"} changed from the original wording. ` : "Using the original website wording. "}
          Saved changes appear on the website within about a minute.
        </span>
        <button type="button" className="link-btn" onClick={resetAll}>
          Restore original wording
        </button>
        <SaveBar status={status} />
      </div>
    </form>
  );
}

function SaveBar({ status }) {
  return (
    <span className="save-bar">
      {status === "saved" && <span className="ok">✔ Saved</span>}
      {status && !["saving", "saved"].includes(status) && <span className="form-error">{status}</span>}
      <button className="btn btn-blue btn-sm" disabled={status === "saving"}>
        {status === "saving" ? "Saving…" : "Save settings"}
      </button>
    </span>
  );
}
