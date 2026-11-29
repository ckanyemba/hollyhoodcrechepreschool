"use client";

import { useMemo, useState } from "react";
import { useAdmin, useResource, RecordForm, Modal, SectionHead, Notice, Stat, money, fmtDate, thisPeriod, periodLabel, programLabel } from "./ui";

const METHODS = [
  { value: "eft", label: "EFT" },
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "other", label: "Other" },
];

export default function Fees() {
  const { call } = useAdmin();
  const [period, setPeriod] = useState(thisPeriod());
  const learners = useResource("/api/admin/learners?status=active");
  const payments = useResource(`/api/admin/payments?period=${period}`);
  const [form, setForm] = useState(null);

  const paidBy = useMemo(() => {
    const out = {};
    (payments.data?.items || []).forEach((p) => {
      const id = p.learner?._id || p.learner;
      out[id] = (out[id] || 0) + p.amount;
    });
    return out;
  }, [payments.data]);

  const rows = (learners.data?.items || []).map((l) => ({ l, paid: paidBy[l._id] || 0, due: l.monthlyFee || 0 }));
  const expected = rows.reduce((s, r) => s + r.due, 0);
  const collected = (payments.data?.items || []).reduce((s, p) => s + p.amount, 0);
  const unpaid = rows.filter((r) => r.paid < r.due);

  async function save(values) {
    await call("/api/admin/payments", { method: "POST", body: values });
    setForm(null);
    payments.reload();
  }

  async function removePayment(p) {
    if (!window.confirm(`Delete this ${money(p.amount)} payment?`)) return;
    await call(`/api/admin/payments/${p._id}`, { method: "DELETE" });
    payments.reload();
  }

  const learnerOptions = (learners.data?.items || []).map((l) => ({ value: l._id, label: `${l.firstName} ${l.lastName} (${programLabel(l.program)})` }));

  return (
    <>
      <SectionHead title="Fees">
        <input type="month" value={period} onChange={(e) => setPeriod(e.target.value)} />
        <button className="btn btn-blue btn-sm" onClick={() => setForm({ period, method: "eft" })}>
          + Record payment
        </button>
      </SectionHead>

      <div className="stat-grid">
        <Stat label={`Expected for ${periodLabel(period)}`} value={money(expected)} sub="active learners' monthly fees" />
        <Stat label="Collected" value={money(collected)} sub={expected ? `${Math.round((collected / expected) * 100)}% collected` : null} tone={expected && collected >= expected ? "good" : undefined} />
        <Stat label="Still to pay" value={money(Math.max(0, expected - collected))} sub={`${unpaid.length} learner${unpaid.length === 1 ? "" : "s"}`} tone={unpaid.length ? "warning" : undefined} />
      </div>

      {(learners.error || payments.error) && <Notice tone="warning">{learners.error || payments.error}</Notice>}

      <div className="two-col">
        <section>
          <h2 className="h-sub">Who has paid</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Learner</th>
                  <th className="num">Due</th>
                  <th className="num">Paid</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows
                  .sort((a, b) => a.paid - a.due - (b.paid - b.due))
                  .map(({ l, paid, due }) => (
                    <tr key={l._id} className="no-click">
                      <td>
                        {l.firstName} {l.lastName}
                        <br />
                        <small>{programLabel(l.program)}</small>
                      </td>
                      <td className="num">{money(due)}</td>
                      <td className="num">
                        {paid >= due ? <span className="tag tag-good">✔ {money(paid)}</span> : paid > 0 ? <span className="tag tag-warn">{money(paid)}</span> : <span className="tag tag-bad">unpaid</span>}
                      </td>
                      <td className="num">
                        {paid < due && (
                          <button className="link-btn" onClick={() => setForm({ learner: l._id, amount: due - paid, period, method: "eft" })}>
                            Record
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                {!learners.loading && rows.length === 0 && (
                  <tr>
                    <td colSpan={4} className="empty">
                      No active learners.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="h-sub">Payments for {periodLabel(period)}</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Learner</th>
                  <th>Method</th>
                  <th className="num">Amount</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {(payments.data?.items || []).map((p) => (
                  <tr key={p._id} className="no-click">
                    <td>{fmtDate(p.paidOn)}</td>
                    <td>
                      {p.learner ? `${p.learner.firstName} ${p.learner.lastName}` : <em>Deleted learner</em>}
                      {p.reference && (
                        <>
                          <br />
                          <small>Ref: {p.reference}</small>
                        </>
                      )}
                    </td>
                    <td>{METHODS.find((m) => m.value === p.method)?.label}</td>
                    <td className="num">{money(p.amount)}</td>
                    <td className="num">
                      <button className="icon-btn small" onClick={() => removePayment(p)} aria-label="Delete payment">
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
                {!payments.loading && !payments.data?.items?.length && (
                  <tr>
                    <td colSpan={5} className="empty">
                      No payments recorded for this month.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {form && (
        <Modal title="Record payment" onClose={() => setForm(null)}>
          <RecordForm
            fields={[
              { name: "learner", label: "Learner", type: "select", options: learnerOptions, required: true, full: true },
              { name: "amount", label: "Amount", type: "number", min: 0, step: 10, required: true },
              { name: "period", label: "For month (YYYY-MM)", required: true },
              { name: "paidOn", label: "Date paid", type: "date", default: new Date().toISOString() },
              { name: "method", label: "Method", type: "select", options: METHODS, required: true },
              { name: "reference", label: "Reference / receipt no." },
              { name: "notes", label: "Notes", full: true },
            ]}
            initial={form}
            onSubmit={save}
            onCancel={() => setForm(null)}
            submitLabel="Save payment"
          />
        </Modal>
      )}
    </>
  );
}
