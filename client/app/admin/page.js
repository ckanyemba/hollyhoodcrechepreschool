"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";
import Link from "next/link";
import { api } from "@/lib/api";
import { programs, site } from "@/lib/site";

const STATUSES = [
  ["new", "New"],
  ["contacted", "Contacted"],
  ["tour_booked", "Tour booked"],
  ["enrolled", "Enrolled"],
  ["waitlist", "Waitlist"],
  ["closed", "Closed"],
];
const statusLabel = Object.fromEntries(STATUSES);
const programName = Object.fromEntries([...programs.map((p) => [p.id, p.name]), ["unsure", "Not sure"]]);
const TOKEN_KEY = "hollyhood_admin_token";

function fmtDate(d) {
  return d ? new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";
}

export default function AdminPage() {
  const [token, setToken] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [authError, setAuthError] = useState("");
  const [gsiReady, setGsiReady] = useState(false);
  const buttonRef = useRef(null);

  // Restore an existing session.
  useEffect(() => {
    let saved = null;
    try {
      saved = sessionStorage.getItem(TOKEN_KEY);
    } catch {}
    if (!saved) return;
    api("/api/admin/me", { token: saved })
      .then(({ admin }) => {
        setToken(saved);
        setAdmin(admin);
      })
      .catch(() => {
        try {
          sessionStorage.removeItem(TOKEN_KEY);
        } catch {}
      });
  }, []);

  const signOut = useCallback(() => {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
    } catch {}
    setToken(null);
    setAdmin(null);
  }, []);

  // Render the Google button once the script has loaded and we're signed out.
  useEffect(() => {
    if (!gsiReady || token || !buttonRef.current) return;
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) {
      setAuthError("NEXT_PUBLIC_GOOGLE_CLIENT_ID is not set.");
      return;
    }
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: async ({ credential }) => {
        setAuthError("");
        try {
          const res = await api("/api/auth/google", { method: "POST", body: { credential } });
          try {
            sessionStorage.setItem(TOKEN_KEY, res.token);
          } catch {}
          setToken(res.token);
          setAdmin(res.admin);
        } catch (err) {
          setAuthError(err.message);
        }
      },
    });
    window.google.accounts.id.renderButton(buttonRef.current, { theme: "outline", size: "large", shape: "pill" });
  }, [gsiReady, token]);

  return (
    <div className="admin">
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={() => setGsiReady(true)} />
      <header className="admin-bar">
        <Link href="/" className="brand-sm">
          {site.shortName} <span>CRM</span>
        </Link>
        {admin && (
          <div className="admin-user">
            <span>{admin.name || admin.email}</span>
            <button className="btn btn-ghost btn-sm" onClick={signOut}>
              Sign out
            </button>
          </div>
        )}
      </header>

      {token ? (
        <Dashboard token={token} onAuthError={signOut} />
      ) : (
        <div className="admin-login card">
          <h1>Staff sign-in</h1>
          <p>Sign in with an approved Google account to manage enquiries.</p>
          <div ref={buttonRef} />
          {authError && <p className="form-error">{authError}</p>}
        </div>
      )}
    </div>
  );
}

function Dashboard({ token, onAuthError }) {
  const [stats, setStats] = useState(null);
  const [list, setList] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ status: "", program: "", q: "", page: 1 });
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const call = useCallback(
    async (path, opts) => {
      try {
        return await api(path, { token, ...opts });
      } catch (err) {
        if (err.status === 401) onAuthError();
        throw err;
      }
    },
    [token, onAuthError]
  );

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
    <div className="admin-body">
      <section className="stat-row">
        <button className={`stat ${filters.status === "" ? "on" : ""}`} onClick={() => setFilter("status", "")}>
          <span>All</span>
          <strong>{stats?.total ?? "–"}</strong>
        </button>
        {STATUSES.map(([key, label]) => (
          <button
            key={key}
            className={`stat stat-${key} ${filters.status === key ? "on" : ""}`}
            onClick={() => setFilter("status", key)}
          >
            <span>{label}</span>
            <strong>{stats?.byStatus?.[key] ?? "–"}</strong>
          </button>
        ))}
      </section>

      <section className="toolbar">
        <input
          type="search"
          placeholder="Search name, email, phone…"
          defaultValue={filters.q}
          onKeyDown={(e) => e.key === "Enter" && setFilter("q", e.currentTarget.value.trim())}
          onBlur={(e) => e.currentTarget.value.trim() !== filters.q && setFilter("q", e.currentTarget.value.trim())}
        />
        <select value={filters.program} onChange={(e) => setFilter("program", e.target.value)}>
          <option value="">All programmes</option>
          {Object.entries(programName).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <button className="btn btn-ghost btn-sm" onClick={load}>
          Refresh
        </button>
      </section>

      {error && <p className="form-error">{error}</p>}

      <div className="crm-layout">
        <div className="table-wrap">
          <table className="crm-table">
            <thead>
              <tr>
                <th>Received</th>
                <th>Parent</th>
                <th>Child</th>
                <th>Programme</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((item) => (
                <tr
                  key={item._id}
                  className={selected?._id === item._id ? "selected" : ""}
                  onClick={() => setSelected(item)}
                >
                  <td>{fmtDate(item.createdAt)}</td>
                  <td>
                    <strong>{item.parentName}</strong>
                    <br />
                    <small>{item.email}</small>
                  </td>
                  <td>{item.type === "contact" ? <em>Contact message</em> : item.childName || "—"}</td>
                  <td>{item.type === "contact" ? "—" : programName[item.program]}</td>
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
              <button
                className="btn btn-ghost btn-sm"
                disabled={list.page <= 1}
                onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
              >
                ← Prev
              </button>
              <span>
                Page {list.page} of {list.pages}
              </span>
              <button
                className="btn btn-ghost btn-sm"
                disabled={list.page >= list.pages}
                onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
              >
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
          />
        )}
      </div>
    </div>
  );
}

function EnquiryDetail({ item, onClose, onStatus, onNote, onDelete }) {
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
    <aside className="detail card">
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
        <dd>{item.phone ? <a href={`tel:${item.phone}`}>{item.phone}</a> : "—"}</dd>
        {item.type === "enrolment" && (
          <>
            <dt>Child</dt>
            <dd>{item.childName || "—"}</dd>
            <dt>Date of birth</dt>
            <dd>{fmtDate(item.childDob)}</dd>
            <dt>Programme</dt>
            <dd>{programName[item.program]}</dd>
            <dt>Start date</dt>
            <dd>{fmtDate(item.startDate)}</dd>
          </>
        )}
        <dt>Received</dt>
        <dd>{new Date(item.createdAt).toLocaleString()}</dd>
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

      <h3>Notes</h3>
      <ul className="notes">
        {(item.notes || []).map((n) => (
          <li key={n._id}>
            <p>{n.text}</p>
            <small>
              {n.author} · {new Date(n.createdAt).toLocaleString()}
            </small>
          </li>
        ))}
        {!item.notes?.length && <li className="empty">No notes yet.</li>}
      </ul>
      <form onSubmit={submitNote} className="note-form">
        <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note (call log, tour date…)" />
        {err && <p className="form-error">{err}</p>}
        <button className="btn btn-primary btn-sm" disabled={saving || !note.trim()}>
          {saving ? "Saving…" : "Add note"}
        </button>
      </form>

      <button className="link-danger" onClick={onDelete}>
        Delete enquiry
      </button>
    </aside>
  );
}
