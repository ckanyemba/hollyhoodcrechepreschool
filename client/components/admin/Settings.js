"use client";

import { useEffect, useState } from "react";
import { useAdmin, useResource, SectionHead, Notice, programLabel } from "./ui";
import { programs } from "@/lib/site";

export default function Settings() {
  const { call } = useAdmin();
  const { data, error } = useResource("/api/admin/settings");
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!data) return;
    // Make sure every class on the website has a row.
    setRows(programs.map((p) => data.programs.find((r) => r.program === p.id) || { program: p.id, capacity: 0, monthlyFee: 0 }));
  }, [data]);

  const set = (i, k, v) => {
    setRows((r) => r.map((row, j) => (j === i ? { ...row, [k]: v === "" ? "" : Number(v) } : row)));
    setStatus("");
  };

  async function save(e) {
    e.preventDefault();
    setStatus("saving");
    try {
      await call("/api/admin/settings", { method: "PUT", body: { programs: rows.map((r) => ({ ...r, capacity: r.capacity || 0, monthlyFee: r.monthlyFee || 0 })) } });
      setStatus("saved");
    } catch (err) {
      setStatus(err.message);
    }
  }

  return (
    <>
      <SectionHead title="Settings" />
      {error && <Notice tone="warning">{error}</Notice>}
      <form className="settings-card" onSubmit={save}>
        <h2 className="h-sub">Classes</h2>
        <p className="muted">
          Capacity drives the &ldquo;spaces left&rdquo; and &ldquo;full in&rdquo; forecasts. The monthly fee is the default
          for new learners in that class (you can still change it per learner).
        </p>
        <table className="data-table">
          <thead>
            <tr>
              <th>Class</th>
              <th>Capacity (places)</th>
              <th>Default monthly fee (R)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.program} className="no-click">
                <td>
                  <strong>{programs.find((p) => p.id === r.program)?.name}</strong>
                  <br />
                  <small>{programLabel(r.program)}</small>
                </td>
                <td>
                  <input type="number" min={0} value={r.capacity} onChange={(e) => set(i, "capacity", e.target.value)} />
                </td>
                <td>
                  <input type="number" min={0} step={10} value={r.monthlyFee} onChange={(e) => set(i, "monthlyFee", e.target.value)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="form-actions">
          {status === "saved" && <span className="ok">✔ Saved</span>}
          {status && !["saving", "saved"].includes(status) && <span className="form-error">{status}</span>}
          <button className="btn btn-blue btn-sm" disabled={status === "saving" || !rows.length}>
            {status === "saving" ? "Saving…" : "Save settings"}
          </button>
        </div>
      </form>
      <Notice>
        Website text (contact details, class names, welcome message) lives in <code>client/lib/site.js</code>.
      </Notice>
    </>
  );
}
