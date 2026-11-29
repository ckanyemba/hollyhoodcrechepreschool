"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { classGroups } from "@/lib/site";
import { useSite } from "@/components/SiteProvider";

export const AdminContext = createContext(null);

// Authenticated API call; signs the user out on 401.
export function useAdmin() {
  return useContext(AdminContext);
}

// Load data from an admin endpoint with loading/error state and a reload function.
export function useResource(path) {
  const { call } = useAdmin();
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const load = useCallback(async () => {
    if (!path) return;
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      setState({ data: await call(path), loading: false, error: "" });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: err.message }));
    }
  }, [call, path]);
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load, setData: (fn) => setState((s) => ({ ...s, data: typeof fn === "function" ? fn(s.data) : fn })) };
}

// Class options with the current (editable) class names, e.g. "Twinkle Stars (Babies)".
export function useProgramOptions() {
  const { programs } = useSite();
  return programs.map((p) => ({ value: p.id, label: `${p.name} (${p.group})` }));
}
export const programLabel = (id) => classGroups.find((p) => p.id === id)?.group || (id === "unsure" ? "Not sure" : id || "—");

export const money = (n, cur = "R") => `${cur}${Math.round(n || 0).toLocaleString("en-ZA")}`;
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" }) : "—");
export const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");
export const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const thisPeriod = () => todayStr().slice(0, 7);
export const periodLabel = (p) => {
  const [y, m] = p.split("-");
  return new Date(+y, +m - 1, 1).toLocaleDateString("en-ZA", { month: "long", year: "numeric" });
};
export function ageText(dob) {
  if (!dob) return "—";
  const d = new Date(dob);
  const now = new Date();
  let months = (now.getFullYear() - d.getFullYear()) * 12 + now.getMonth() - d.getMonth() - (now.getDate() < d.getDate() ? 1 : 0);
  if (months < 24) return `${months} mo`;
  return `${Math.floor(months / 12)} yr ${months % 12} mo`;
}

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className={`modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// Generic form built from a field list. Fields: { name, label, type, options, required, full }
export function RecordForm({ fields, initial = {}, onSubmit, onCancel, submitLabel = "Save", extra }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(fields.map((f) => [f.name, f.type === "date" ? toInputDate(initial[f.name] ?? f.default) : f.type === "checkbox" ? Boolean(initial[f.name] ?? f.default) : initial[f.name] ?? f.default ?? ""]))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const out = { ...values };
      fields.forEach((f) => {
        if (f.type === "number" && out[f.name] !== "") out[f.name] = Number(out[f.name]);
      });
      await onSubmit(out);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form className="admin-form" onSubmit={submit}>
      <div className="form-grid">
        {fields.map((f) => (
          <label key={f.name} className={f.full ? "full" : f.type === "checkbox" ? "check" : ""}>
            {f.type !== "checkbox" && (
              <span>
                {f.label}
                {f.required && " *"}
              </span>
            )}
            {f.type === "select" ? (
              <select value={values[f.name]} required={f.required} onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}>
                {!f.required && <option value="">—</option>}
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : f.type === "textarea" ? (
              <textarea rows={3} value={values[f.name]} onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} />
            ) : f.type === "checkbox" ? (
              <>
                <input type="checkbox" checked={values[f.name]} onChange={(e) => setValues({ ...values, [f.name]: e.target.checked })} />
                <span>{f.label}</span>
              </>
            ) : (
              <input
                type={f.type || "text"}
                value={values[f.name]}
                required={f.required}
                min={f.min}
                step={f.step}
                onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
              />
            )}
          </label>
        ))}
      </div>
      {extra}
      {error && <p className="form-error">{error}</p>}
      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button className="btn btn-blue btn-sm" disabled={saving}>
          {saving ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

export function Stat({ label, value, sub, tone }) {
  return (
    <div className={`stat-tile ${tone ? `tone-${tone}` : ""}`}>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {sub && <span className="stat-sub">{sub}</span>}
    </div>
  );
}

export function SectionHead({ title, children }) {
  return (
    <div className="admin-section-head">
      <h1>{title}</h1>
      <div className="admin-actions">{children}</div>
    </div>
  );
}

export function Notice({ children, tone = "info" }) {
  return <p className={`notice notice-${tone}`}>{children}</p>;
}
