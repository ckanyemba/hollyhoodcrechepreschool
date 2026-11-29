"use client";

import { useState } from "react";
import { useAdmin, useResource, RecordForm, Modal, SectionHead, Notice, useProgramOptions, programLabel, ageText, fmtDate, money } from "./ui";

const PARENT_FIELDS = { guardianPhone: "the phone number", address: "the address", medicalNotes: "the medical notes" };

export const learnerFields = (programOptions) => [
  { name: "firstName", label: "First name", required: true },
  { name: "lastName", label: "Surname", required: true },
  { name: "dob", label: "Date of birth", type: "date" },
  { name: "gender", label: "Gender", type: "select", options: [{ value: "girl", label: "Girl" }, { value: "boy", label: "Boy" }, { value: "other", label: "Other" }] },
  { name: "program", label: "Class", type: "select", options: programOptions, required: true, default: "preschool" },
  { name: "status", label: "Status", type: "select", required: true, default: "active", options: [{ value: "active", label: "Active" }, { value: "waitlist", label: "Waiting list" }, { value: "left", label: "Left" }] },
  { name: "enrolledOn", label: "Start date", type: "date", default: new Date().toISOString() },
  { name: "leftOn", label: "Leaving date", type: "date" },
  { name: "monthlyFee", label: "Monthly fee", type: "number", min: 0, step: 10 },
  { name: "guardianName", label: "Parent / guardian" },
  { name: "guardianPhone", label: "Guardian phone", type: "tel" },
  { name: "guardianEmail", label: "Guardian email (parent portal sign-in)", type: "email" },
  { name: "address", label: "Home address", full: true },
  { name: "medicalNotes", label: "Allergies & medical notes", type: "textarea", full: true },
  { name: "notes", label: "Other notes", type: "textarea", full: true },
];

export default function Learners({ prefill, clearPrefill }) {
  const programOptions = useProgramOptions();
  const { call } = useAdmin();
  const [filters, setFilters] = useState({ status: "active", program: "", q: "" });
  const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
  const { data, loading, error, reload } = useResource(`/api/admin/learners?${qs}`);
  const settings = useResource("/api/admin/settings");
  const [editing, setEditing] = useState(prefill ? { ...prefill } : null);

  const feeFor = (program) => settings.data?.programs?.find((p) => p.program === program)?.monthlyFee;

  async function save(values) {
    if (!values.monthlyFee && values.monthlyFee !== 0) values.monthlyFee = feeFor(values.program) || 0;
    if (values.status === "left" && !values.leftOn) values.leftOn = new Date().toISOString();
    if (editing._id) await call(`/api/admin/learners/${editing._id}`, { method: "PATCH", body: values });
    else {
      await call("/api/admin/learners", { method: "POST", body: { ...values, enquiry: editing.enquiry } });
      if (editing.enquiry) await call(`/api/admin/enquiries/${editing.enquiry}`, { method: "PATCH", body: { status: values.status === "waitlist" ? "waitlist" : "enrolled" } });
    }
    close();
    reload();
  }

  async function remove() {
    if (!window.confirm(`Delete ${editing.firstName} ${editing.lastName} permanently? Their payment and attendance history will no longer show a name. Usually it is better to mark them as "Left".`)) return;
    await call(`/api/admin/learners/${editing._id}`, { method: "DELETE" });
    close();
    reload();
  }

  async function markSeen() {
    await call(`/api/admin/learners/${editing._id}/seen`, { method: "POST" });
    setEditing((e) => ({ ...e, parentUpdatedAt: undefined, parentUpdatedFields: undefined }));
    reload();
  }

  function close() {
    setEditing(null);
    clearPrefill?.();
  }

  const items = data?.items || [];

  return (
    <>
      <SectionHead title="Learners">
        <button className="btn btn-blue btn-sm" onClick={() => setEditing({})}>
          + Add learner
        </button>
      </SectionHead>

      <div className="toolbar">
        <input type="search" placeholder="Search learner or guardian…" onKeyDown={(e) => e.key === "Enter" && setFilters({ ...filters, q: e.currentTarget.value.trim() })} onBlur={(e) => setFilters({ ...filters, q: e.currentTarget.value.trim() })} />
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="active">Active</option>
          <option value="waitlist">Waiting list</option>
          <option value="left">Left</option>
          <option value="">All</option>
        </select>
        <select value={filters.program} onChange={(e) => setFilters({ ...filters, program: e.target.value })}>
          <option value="">All classes</option>
          {programOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <span className="muted small">{items.length} shown</span>
      </div>

      {error && <Notice tone="warning">{error}</Notice>}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Class</th>
              <th>Age</th>
              <th>Guardian</th>
              <th>Started</th>
              <th className="num">Fee</th>
            </tr>
          </thead>
          <tbody>
            {items.map((l) => (
              <tr key={l._id} onClick={() => setEditing(l)}>
                <td>
                  <strong>
                    {l.firstName} {l.lastName}
                  </strong>
                  {l.medicalNotes && <span className="tag tag-warn" title={l.medicalNotes}>medical</span>}
                  {l.status !== "active" && <span className="tag">{l.status}</span>}
                  {l.parentUpdatedAt && <span className="tag tag-warn">updated by parent</span>}
                </td>
                <td>{programLabel(l.program)}</td>
                <td>{ageText(l.dob)}</td>
                <td>
                  {l.guardianName || "—"}
                  {l.guardianPhone && (
                    <>
                      <br />
                      <small>
                        <a href={`tel:${l.guardianPhone}`} onClick={(e) => e.stopPropagation()}>
                          {l.guardianPhone}
                        </a>
                      </small>
                    </>
                  )}
                </td>
                <td>{fmtDate(l.enrolledOn)}</td>
                <td className="num">{money(l.monthlyFee)}</td>
              </tr>
            ))}
            {!loading && items.length === 0 && (
              <tr>
                <td colSpan={6} className="empty">
                  No learners here yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <Modal title={editing._id ? `${editing.firstName} ${editing.lastName}` : editing.enquiry ? "Enrol from enquiry" : "Add learner"} onClose={close} wide>
          {editing.parentUpdatedAt && (
            <Notice tone="warning">
              The parent changed {(editing.parentUpdatedFields || []).map((f) => PARENT_FIELDS[f] || f).join(", ")} on{" "}
              {fmtDate(editing.parentUpdatedAt)}.{" "}
              <button type="button" className="link-btn" onClick={markSeen}>
                Mark as seen
              </button>
            </Notice>
          )}
          <RecordForm
            fields={learnerFields(programOptions).map((f) => (f.name === "monthlyFee" ? { ...f, label: `Monthly fee${feeFor(editing.program || "preschool") ? ` (class default ${money(feeFor(editing.program || "preschool"))})` : ""}` } : f))}
            initial={editing}
            onSubmit={save}
            onCancel={close}
            extra={editing._id && (
              <button type="button" className="link-danger" onClick={remove}>
                Delete learner
              </button>
            )}
          />
        </Modal>
      )}
    </>
  );
}
