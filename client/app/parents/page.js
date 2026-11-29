"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";
import { api } from "@/lib/api";
import { useSite } from "@/components/SiteProvider";
import { ageText, fmtDate, money, periodLabel, programLabel } from "@/components/admin/ui";

const TOKEN_KEY = "hollywoodstar_parent_token";
const storage = {
  get: () => {
    try {
      return sessionStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (v) => {
    try {
      sessionStorage.setItem(TOKEN_KEY, v);
    } catch {}
  },
  clear: () => {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
    } catch {}
  },
};

export default function ParentsPage() {
  const { site } = useSite();
  const [token, setToken] = useState(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");
  const [gsiReady, setGsiReady] = useState(false);
  const buttonRef = useRef(null);

  useEffect(() => {
    setToken(storage.get());
    setChecking(false);
  }, []);

  const signOut = useCallback((message = "") => {
    storage.clear();
    setToken(null);
    setError(typeof message === "string" ? message : "");
  }, []);

  useEffect(() => {
    if (!gsiReady || token || checking) return;
    let cancelled = false;
    api("/api/auth/config")
      .then(({ googleClientId }) => {
        if (cancelled || !buttonRef.current) return;
        if (!googleClientId) return setError("Sign-in isn't set up yet. Please contact the school.");
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: async ({ credential }) => {
            setError("");
            try {
              const res = await api("/api/auth/parent/google", { method: "POST", body: { credential } });
              storage.set(res.token);
              setToken(res.token);
            } catch (err) {
              setError(err.message);
            }
          },
        });
        window.google.accounts.id.renderButton(buttonRef.current, { theme: "outline", size: "large", shape: "pill" });
      })
      .catch(() => !cancelled && setError("Can't reach the server. Please try again shortly."));
    return () => {
      cancelled = true;
    };
  }, [gsiReady, token, checking]);

  return (
    <>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={() => setGsiReady(true)} />
      {token ? (
        <Portal token={token} signOut={signOut} />
      ) : (
        <section className="section">
          <div className="container parent-login card">
            <h1>Parent portal</h1>
            <p>
              See your child&apos;s attendance and fees, keep your details up to date and read school notices. Sign in with the
              Google account whose email address you gave the school.
            </p>
            {checking ? <p>Loading…</p> : <div ref={buttonRef} />}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <p className="small">
              Trouble signing in? Call us on <a href={`tel:${site.phoneIntl}`}>{site.phone}</a>.
            </p>
          </div>
        </section>
      )}
    </>
  );
}

// Load a parent endpoint; signs out if the session has ended.
function useParentData(path, token, signOut) {
  const [state, setState] = useState({ data: null, error: "" });
  useEffect(() => {
    let cancelled = false;
    setState({ data: null, error: "" });
    if (!path) return;
    api(path, { token })
      .then((data) => !cancelled && setState({ data, error: "" }))
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401) return signOut(err.message);
        setState({ data: null, error: err.message });
      });
    return () => {
      cancelled = true;
    };
  }, [path, token, signOut]);
  return state;
}

const TABS = [
  ["attendance", "Attendance"],
  ["fees", "Fees"],
  ["details", "My details"],
];

function Portal({ token, signOut }) {
  const me = useParentData("/api/parent/me", token, signOut);
  const notices = useParentData("/api/parent/notices", token, signOut);
  const [children, setChildren] = useState([]);
  const [childId, setChildId] = useState("");
  const [tab, setTab] = useState("attendance");

  useEffect(() => {
    if (!me.data) return;
    setChildren(me.data.children);
    setChildId(me.data.children[0]?._id || "");
  }, [me.data]);

  const child = children.find((c) => c._id === childId);

  if (me.error) return <p className="container section form-error">{me.error}</p>;
  if (!child) return <p className="container section">Loading your family…</p>;

  return (
    <section className="section portal">
      <div className="container">
        <div className="portal-head">
          <div>
            <h1>Hello{me.data.parent.name ? `, ${me.data.parent.name.split(" ")[0]}` : ""}</h1>
            <p className="small">Signed in as {me.data.parent.email}</p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => signOut()}>
            Sign out
          </button>
        </div>

        <section className="card notices" aria-label="School notices">
          <h2>📣 School notices</h2>
          {notices.error && <p className="form-error">{notices.error}</p>}
          {notices.data?.items.length === 0 && <p>No notices at the moment.</p>}
          {notices.data?.items.map((n) => (
            <article key={n._id}>
              <h3>{n.title}</h3>
              <small>
                {fmtDate(n.createdAt)}
                {n.audience !== "all" && ` · ${programLabel(n.audience)} class`}
              </small>
              <p>{n.body}</p>
            </article>
          ))}
        </section>

        {children.length > 1 && (
          <div className="child-switch" role="group" aria-label="Choose child">
            {children.map((c) => (
              <button key={c._id} aria-pressed={c._id === childId} onClick={() => setChildId(c._id)}>
                {c.firstName}
              </button>
            ))}
          </div>
        )}

        <div className="card">
          <h2>
            {child.firstName} {child.lastName}
          </h2>
          <p className="small">
            {programLabel(child.program)} · {ageText(child.dob)} ·{" "}
            {child.status === "waitlist" ? "On the waiting list" : `Started ${fmtDate(child.enrolledOn)}`}
          </p>

          <div className="tabs" role="tablist">
            {TABS.map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>

          {tab === "attendance" && <Attendance key={childId} childId={childId} token={token} signOut={signOut} />}
          {tab === "fees" && <Fees key={childId} childId={childId} token={token} signOut={signOut} />}
          {tab === "details" && (
            <Details
              key={childId}
              child={child}
              token={token}
              signOut={signOut}
              onSaved={(updated) => setChildren((list) => list.map((c) => (c._id === updated._id ? updated : c)))}
            />
          )}
        </div>
      </div>
    </section>
  );
}

function Attendance({ childId, token, signOut }) {
  const { data, error } = useParentData(`/api/parent/children/${childId}/attendance`, token, signOut);
  if (error) return <p className="form-error">{error}</p>;
  if (!data) return <p>Loading…</p>;
  if (!data.total) return <p>No register entries in the last 90 days.</p>;
  return (
    <>
      <p className="big-figure">
        {data.rate}% <span>present ({data.present} of {data.total} days, last 90 days)</span>
      </p>
      <ul className="att-list">
        {data.records.slice(0, 30).map((r) => (
          <li key={r.date} className={r.present ? "in" : "out"}>
            <span>{new Date(`${r.date}T12:00:00`).toLocaleDateString("en-ZA", { weekday: "short", day: "numeric", month: "short" })}</span>
            <strong>{r.present ? "✔ Present" : "✖ Absent"}</strong>
          </li>
        ))}
      </ul>
    </>
  );
}

function Fees({ childId, token, signOut }) {
  const { data, error } = useParentData(`/api/parent/children/${childId}/fees`, token, signOut);
  if (error) return <p className="form-error">{error}</p>;
  if (!data) return <p>Loading…</p>;
  const m = (v) => money(v, data.currency);
  return (
    <>
      <p className="big-figure">
        {data.owing > 0 ? m(data.owing) : "Up to date"}{" "}
        <span>{data.owing > 0 ? `outstanding for ${data.months.map(periodLabel).join(", ")}` : "nothing outstanding"}</span>
      </p>
      <p className="small">
        Monthly fee: {m(data.monthlyFee)}. Payments can take a few days to be recorded; please contact the school if something looks
        wrong.
      </p>
      {data.payments.length === 0 ? (
        <p>No payments recorded yet.</p>
      ) : (
        <div className="table-scroll">
          <table className="pay-table">
            <thead>
              <tr>
                <th>For</th>
                <th>Paid on</th>
                <th>Method</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {data.payments.map((p) => (
                <tr key={p._id}>
                  <td>{periodLabel(p.period)}</td>
                  <td>{fmtDate(p.paidOn)}</td>
                  <td>{p.method?.toUpperCase()}</td>
                  <td>{m(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Details({ child, token, signOut, onSaved }) {
  const [values, setValues] = useState({ guardianPhone: child.guardianPhone, address: child.address, medicalNotes: child.medicalNotes });
  const [status, setStatus] = useState("");
  const set = (k) => (e) => {
    setValues({ ...values, [k]: e.target.value });
    setStatus("");
  };

  async function save(e) {
    e.preventDefault();
    setStatus("saving");
    try {
      onSaved(await api(`/api/parent/children/${child._id}`, { token, method: "PATCH", body: values }));
      setStatus("saved");
    } catch (err) {
      if (err.status === 401) return signOut(err.message);
      setStatus(err.message);
    }
  }

  return (
    <form className="form" onSubmit={save}>
      <label>
        Your phone number
        <input type="tel" maxLength={40} value={values.guardianPhone} onChange={set("guardianPhone")} />
      </label>
      <label>
        Home address
        <input maxLength={300} value={values.address} onChange={set("address")} />
      </label>
      <label>
        Allergies and medical notes
        <textarea rows={4} maxLength={2000} value={values.medicalNotes} onChange={set("medicalNotes")} />
      </label>
      <p className="small">For anything urgent, such as a new allergy, please also tell your child&apos;s teacher directly.</p>
      {status === "saved" && <p className="saved">✔ Saved. The school will see your update.</p>}
      {status && !["saving", "saved"].includes(status) && <p className="form-error">{status}</p>}
      <button className="btn btn-blue" disabled={status === "saving"}>
        {status === "saving" ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
