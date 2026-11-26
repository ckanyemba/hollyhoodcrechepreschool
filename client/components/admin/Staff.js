"use client";

import { useState } from "react";
import { useAdmin, useResource, RecordForm, Modal, SectionHead, Notice, fmtDate, programLabel, useProgramOptions } from "./ui";

const staffFields = (programOptions) => [
  { name: "name", label: "Full name", required: true },
  { name: "role", label: "Role", type: "select", options: ["Principal", "Teacher", "Assistant", "Cook", "Cleaner", "Driver", "Admin", "Volunteer"].map((r) => ({ value: r, label: r })) },
  { name: "program", label: "Class", type: "select", options: programOptions },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "email", label: "Email", type: "email" },
  { name: "startDate", label: "Start date", type: "date" },
  { name: "qualifications", label: "Qualifications (e.g. ECD Level 4, First Aid)", full: true },
  { name: "active", label: "Currently employed", type: "checkbox", default: true },
  { name: "notes", label: "Notes", type: "textarea", full: true },
];

export default function Staff() {
  const programOptions = useProgramOptions();
  const { call } = useAdmin();
  const { data, loading, error, reload } = useResource("/api/admin/staff");
  const settings = useResource("/api/admin/settings");
  const learners = useResource("/api/admin/learners?status=active");
  const [editing, setEditing] = useState(null);

  async function save(values) {
    if (editing._id) await call(`/api/admin/staff/${editing._id}`, { method: "PATCH", body: values });
    else await call("/api/admin/staff", { method: "POST", body: values });
    setEditing(null);
    reload();
  }

  async function remove() {
    if (!window.confirm(`Delete ${editing.name}? Usually it is better to untick "Currently employed".`)) return;
    await call(`/api/admin/staff/${editing._id}`, { method: "DELETE" });
    setEditing(null);
    reload();
  }

  const items = data?.items || [];
  const active = items.filter((s) => s.active);
  // Learners per practitioner per class, to spot classes that are short of staff.
  const ratios = (settings.data?.programs || []).map((p) => {
    const kids = (learners.data?.items || []).filter((l) => l.program === p.program).length;
    const staff = active.filter((s) => s.program === p.program).length;
    return { id: p.program, kids, staff, ratio: staff ? Math.round((kids / staff) * 10) / 10 : null };
  });

  return (
    <>
      <SectionHead title="Staff">
        <button className="btn btn-blue btn-sm" onClick={() => setEditing({})}>
          + Add staff member
        </button>
      </SectionHead>

      <div className="stat-grid">
        {ratios.map((r) => (
          <div key={r.id} className={`stat-tile ${r.kids && !r.staff ? "tone-warning" : ""}`}>
            <span className="stat-label">{programLabel(r.id)} ratio</span>
            <strong className="stat-value">{r.ratio != null ? `1 : ${r.ratio}` : "—"}</strong>
            <span className="stat-sub">
              {r.staff} staff · {r.kids} learners {r.kids && !r.staff ? "· ⚠ no staff assigned" : ""}
            </span>
          </div>
        ))}
      </div>

      {error && <Notice tone="warning">{error}</Notice>}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Class</th>
              <th>Phone</th>
              <th>Started</th>
            </tr>
          </thead>
          <tbody>
            {items.map((s) => (
              <tr key={s._id} onClick={() => setEditing(s)} className={s.active ? "" : "inactive"}>
                <td>
                  <strong>{s.name}</strong>
                  {!s.active && <span className="tag">former</span>}
                </td>
                <td>{s.role || "—"}</td>
                <td>{s.program ? programLabel(s.program) : "—"}</td>
                <td>{s.phone || "—"}</td>
                <td>{fmtDate(s.startDate)}</td>
              </tr>
            ))}
            {!loading && items.length === 0 && (
              <tr>
                <td colSpan={5} className="empty">
                  No staff added yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <Modal title={editing._id ? editing.name : "Add staff member"} onClose={() => setEditing(null)} wide>
          <RecordForm
            fields={staffFields(programOptions)}
            initial={editing}
            onSubmit={save}
            onCancel={() => setEditing(null)}
            extra={editing._id && (
              <button type="button" className="link-danger" onClick={remove}>
                Delete staff member
              </button>
            )}
          />
        </Modal>
      )}
    </>
  );
}
