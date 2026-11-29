"use client";

import { useCallback, useEffect, useState } from "react";
import { useAdmin, SectionHead, Notice, fmtDate, programLabel } from "./ui";
import { classGroups } from "@/lib/site";

export const STATUSES = [
  ["new", "New"],
  ["contacted", "Contacted"],
  ["tour_booked", "Tour booked"],
  ["enrolled", "Enrolled"],
  ["waitlist", "Waitlist"],
  ["closed", "Closed"],
];
const statusLabel = Object.fromEntries(STATUSES);

export default function Enquiries({ onEnrol }) {
  const { call } = useAdmin();
  const [stats, setStats] = useState(null);
  const [list, setList] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ status: "", program: "", q: "", page: 1 });
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v !== "" && v != null));
    try {
      const [s, l] = await Promise.all([call("/api/admin/stats"), call(`/api/admin/enquiries?${qs}`)]);
      setStats(s);
      setList(l);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [call, filters]);

  useEffect(() => {
    load();
  }, [load]);

  function replaceItem(updated) {
    setList((l) => ({ ...l, items: l.items.map((i) => (i._id === updated._id ? updated : i)) }));
    setSelected(updated);
  }

  async function changeStatus(item, status) {
    try {
      replaceItem(await call(`/api/admin/enquiries/${item._id}`, { method: "PATCH", body: { status } }));
      setStats(await call("/api/admin/stats"));
    } catch (err) {
      setError(err.message);
    }
  }

  async function addNote(item, text) {
    replaceItem(await call(`/api/admin/enquiries/${item._id}/notes`, { method: "POST", body: { text } }));
  }

  async function remove(item) {
    if (!window.confirm(`Delete the enquiry from ${item.parentName}? This cannot be undone.`)) return;
    try {
      await call(`/api/admin/enquiries/${item._id}`, { method: "DELETE" });
      setSelected(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const setFilter = (k, v) => setFilters((f) => ({ ...f, [k]: v, page: 1 }));

  return (
    <>
      <SectionHead title="Enquiries">
        <button className="btn btn-ghost btn-sm" onClick={load}>
          Refresh
        </button>
      </SectionHead>

      <section className="status-row">
        <button className={`status-chip ${filters.status === "" ? "on" : ""}`} onClick={() => setFilter("status", "")}>
          <span>All</span>
          <strong>{stats?.total ?? "–"}</strong>
        </button>
        {STATUSES.map(([key, label]) => (
          <button key={key} className={`status-chip ${filters.status === key ? "on" : ""}`} onClick={() => setFilter("status", key)}>
            <span>{label}</span>
            <strong>{stats?.byStatus?.[key] ?? "–"}</strong>
          </button>
        ))}
      </section>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search name, email, phone…"
          onKeyDown={(e) => e.key === "Enter" && setFilter("q", e.currentTarget.value.trim())}
          onBlur={(e) => e.currentTarget.value.trim() !== filters.q && setFilter("q", e.currentTarget.value.trim())}
        />
        <select value={filters.program} onChange={(e) => setFilter("program", e.target.value)}>
          <option value="">All classes</option>
          {classGroups.map((p) => (
            <option key={p.id} value={p.id}>
              {p.group}
            </option>
          ))}
          <option value="unsure">Not sure</option>
        </select>
      </div>

      {error && <Notice tone="warning">{error}</Notice>}

      <div className="crm-layout">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Received</th>
                <th>Parent</th>
                <th>Child</th>
                <th>Class</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((item) => (
                <tr key={item._id} className={selected?._id === item._id ? "selected" : ""} onClick={() => setSelected(item)}>
                  <td>{fmtDate(item.createdAt)}</td>
                  <td>
                    <strong>{item.parentName}</strong>
                    <br />
                    <small>{item.email}</small>
                  </td>
                  <td>{item.type === "contact" ? <em>Contact message</em> : item.childName || "—"}</td>
                  <td>{item.type === "contact" ? "—" : programLabel(item.program)}</td>
                  <td>
                    <span className={`badge badge-${item.status}`}>{statusLabel[item.status]}</span>
                  </td>
                </tr>
              ))}
              {!loading && list.items.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty">
                    No enquiries match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {list.pages > 1 && (
            <div className="pager">
              <button className="btn btn-ghost btn-sm" disabled={list.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>
                ← Prev
              </button>
              <span>
                Page {list.page} of {list.pages}
              </span>
              <button className="btn btn-ghost btn-sm" disabled={list.page >= list.pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>
                Next →
              </button>
            </div>
          )}
        </div>

        {selected && (
          <EnquiryDetail
            key={selected._id}
            item={selected}
            onClose={() => setSelected(null)}
            onStatus={(s) => changeStatus(selected, s)}
            onNote={(t) => addNote(selected, t)}
            onDelete={() => remove(selected)}
            onEnrol={() => {
              const [firstName, ...rest] = (selected.childName || "").trim().split(/\s+/);
              onEnrol({
                firstName: firstName || "",
                lastName: rest.join(" "),
                dob: selected.childDob,
                program: classGroups.some((p) => p.id === selected.program) ? selected.program : "preschool",
                enrolledOn: selected.startDate || new Date().toISOString(),
                status: "active",
                guardianName: selected.parentName,
                guardianPhone: selected.phone,
                guardianEmail: selected.email,
                notes: selected.message,
                enquiry: selected._id,
              });
            }}
          />
        )}
      </div>
    </>
  );
}

function EnquiryDetail({ item, onClose, onStatus, onNote, onDelete, onEnrol }) {
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  async function submitNote(e) {
    e.preventDefault();
    if (!note.trim()) return;
    setSaving(true);
    setErr("");
    try {
      await onNote(note.trim());
      setNote("");
    } catch (error) {
      setErr(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <aside className="detail">
      <div className="detail-head">
        <h2>{item.parentName}</h2>
        <button className="icon-btn" onClick={onClose} aria-label="Close">
          ×
        </button>
      </div>
      <dl>
        <dt>Email</dt>
        <dd>
          <a href={`mailto:${item.email}`}>{item.email}</a>
        </dd>
        <dt>Phone</dt>
        <dd>
          {item.phone ? (
            <>
              <a href={`tel:${item.phone}`}>{item.phone}</a> ·{" "}
              <a href={`https://wa.me/${item.phone.replace(/\D/g, "").replace(/^0/, "27")}`} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
            </>
          ) : (
            "—"
          )}
        </dd>
        {item.type === "enrolment" && (
          <>
            <dt>Child</dt>
            <dd>{item.childName || "—"}</dd>
            <dt>Date of birth</dt>
            <dd>{fmtDate(item.childDob)}</dd>
            <dt>Class</dt>
            <dd>{programLabel(item.program)}</dd>
            <dt>Start date</dt>
            <dd>{fmtDate(item.startDate)}</dd>
          </>
        )}
        <dt>Received</dt>
        <dd>{new Date(item.createdAt).toLocaleString("en-ZA")}</dd>
      </dl>
      {item.message && <blockquote>{item.message}</blockquote>}

      <label className="detail-status">
        Status
        <select value={item.status} onChange={(e) => onStatus(e.target.value)}>
          {STATUSES.map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
      </label>

      {item.type === "enrolment" && item.status !== "enrolled" && (
        <button className="btn btn-gold btn-sm" onClick={onEnrol}>
          ⭐ Enrol as learner
        </button>
      )}

      <h3>Notes</h3>
      <ul className="notes">
        {(item.notes || []).map((n) => (
          <li key={n._id}>
            <p>{n.text}</p>
            <small>
              {n.author} · {new Date(n.createdAt).toLocaleString("en-ZA")}
            </small>
          </li>
        ))}
        {!item.notes?.length && <li className="muted">No notes yet.</li>}
      </ul>
      <form onSubmit={submitNote} className="note-form">
        <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note (call log, visit date…)" />
        {err && <p className="form-error">{err}</p>}
        <button className="btn btn-blue btn-sm" disabled={saving || !note.trim()}>
          {saving ? "Saving…" : "Add note"}
        </button>
      </form>

      <button className="link-danger" onClick={onDelete}>
        Delete enquiry
      </button>
    </aside>
  );
}
