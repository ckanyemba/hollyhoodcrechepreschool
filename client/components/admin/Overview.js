"use client";

import { useResource, money, fmtDate, programLabel, Stat, SectionHead, Notice } from "./ui";
import { BarChart, LineChart, CapacityBars, ChartCard } from "./charts";

const ICON = { good: "✔", warning: "⚠", info: "ℹ" };
const STATUS_LABEL = { new: "New", contacted: "Contacted", tour_booked: "Tour booked", enrolled: "Enrolled", waitlist: "Waitlist", closed: "Closed" };

export default function Overview({ go }) {
  const { data: a, loading, error, reload } = useResource("/api/admin/analytics");

  if (error) return <Notice tone="warning">{error}</Notice>;
  if (loading && !a) return <p className="muted">Crunching the numbers…</p>;
  const cur = a.currency;
  const m = (v) => money(v, cur);
  const short = (v) => (v >= 1000 ? `${cur}${Math.round(v / 1000)}k` : m(v));
  const fc = a.forecast;
  const hasData = a.totals.active > 0 || a.monthly.some((x) => x.enquiries > 0);

  return (
    <>
      <SectionHead title="Overview">
        <span className="muted small">Updated {new Date(a.generatedAt).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" })}</span>
        <button className="btn btn-ghost btn-sm" onClick={reload}>
          Refresh
        </button>
      </SectionHead>

      {!hasData && (
        <Notice>
          No data yet. Start by adding your <button className="link-btn" onClick={() => go("learners")}>learners</button> and{" "}
          <button className="link-btn" onClick={() => go("settings")}>class capacities</button>. Charts and forecasts fill in as you record
          fees and attendance.
        </Notice>
      )}

      <div className="stat-grid">
        <Stat label="Active learners" value={a.totals.active} sub={a.totals.capacity ? `${a.totals.utilisation}% of ${a.totals.capacity} places` : "Set capacity in Settings"} />
        <Stat label="Waiting list" value={a.totals.waitlist} />
        <Stat label="Fees collected this month" value={m(a.totals.collectedThisMonth)} sub={a.totals.expectedThisMonth ? `of ${m(a.totals.expectedThisMonth)} expected` : null} />
        <Stat label="Outstanding fees" value={m(a.totals.outstanding)} sub="last 4 months" tone={a.totals.outstanding > 0 ? "warning" : undefined} />
        <Stat label="Attendance (30 days)" value={a.totals.attendance30 != null ? `${a.totals.attendance30}%` : "—"} />
        <Stat label="New enquiries" value={a.totals.newEnquiries} tone={a.totals.newEnquiries > 0 ? "info" : undefined} sub={<button className="link-btn" onClick={() => go("enquiries")}>Open enquiries →</button>} />
      </div>

      {a.insights.length > 0 && (
        <section className="insights">
          <h2>Insights &amp; foresight</h2>
          <ul>
            {a.insights.map((i) => (
              <li key={i.text} className={`insight insight-${i.level}`}>
                <span aria-hidden="true">{ICON[i.level]}</span>
                <span>
                  <span className="sr-only">{i.level}: </span>
                  {i.text}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="chart-grid">
        <ChartCard
          title="Learners enrolled"
          subtitle={fc.active ? `Active learners at month end, with a 3-month forecast (trend ${fc.active.slope >= 0 ? "+" : ""}${fc.active.slope}/month)` : "Active learners at month end. Forecast appears after 3 months of data."}
          legend={fc.active ? [{ kind: "actual", label: "Actual" }, { kind: "forecast", label: "Forecast" }] : null}
          table={{
            columns: [{ key: "label", label: "Month" }, { key: "active", label: "Active" }, { key: "joined", label: "Joined" }, { key: "left", label: "Left" }],
            rows: a.monthly,
          }}
        >
          <BarChart
            data={a.monthly.map((x) => ({ label: x.label, value: x.active, extra: [`Joined ${x.joined} · Left ${x.left}`] }))}
            forecast={fc.active ? fc.months.map((x, i) => ({ label: x.label, value: fc.active.values[i] })) : []}
            unit=" learners"
          />
        </ChartCard>

        <ChartCard
          title="Fees collected"
          subtitle={fc.revenue ? "Payments recorded per month, with a 3-month projection" : "Payments recorded per month"}
          legend={fc.revenue ? [{ kind: "actual", label: "Collected" }, { kind: "forecast", label: "Projected" }] : null}
          table={{
            columns: [
              { key: "label", label: "Month" },
              { key: "collected", label: "Collected", format: m },
              { key: "expected", label: "Expected", format: m },
              { key: "rate", label: "Rate", format: (_, r) => (r.expected ? `${Math.round((r.collected / r.expected) * 100)}%` : "—") },
            ],
            rows: a.monthly,
          }}
        >
          <BarChart
            data={a.monthly.map((x) => ({ label: x.label, value: x.collected, extra: x.expected ? [`Expected ${m(x.expected)} (${Math.round((x.collected / x.expected) * 100)}%)`] : [] }))}
            forecast={fc.revenue ? fc.months.map((x, i) => ({ label: x.label, value: fc.revenue.values[i] })) : []}
            format={short}
          />
        </ChartCard>

        <ChartCard title="Class capacity" subtitle="Places filled per class, and when each class will fill at the current pace">
          <CapacityBars rows={a.programs.map((p) => ({ ...p, label: programLabel(p.id) }))} />
        </ChartCard>

        <ChartCard
          title="Attendance rate"
          subtitle="Share of learners marked present, per week (last 12 weeks)"
          table={{ columns: [{ key: "label", label: "Week of" }, { key: "rate", label: "Rate", format: (v) => (v == null ? "—" : `${v}%`) }, { key: "records", label: "Register entries" }], rows: a.weeks }}
        >
          <LineChart data={a.weeks.map((w) => ({ label: w.label, value: w.rate, extra: [`${w.records} register entries`] }))} />
        </ChartCard>

        <ChartCard
          title="Enquiries per month"
          subtitle="Website and walk-in enquiries"
          table={{ columns: [{ key: "label", label: "Month" }, { key: "enquiries", label: "Enquiries" }], rows: a.monthly }}
        >
          <BarChart data={a.monthly.map((x) => ({ label: x.label, value: x.enquiries }))} unit=" enquiries" />
        </ChartCard>

        <ChartCard title="Enrolment enquiry pipeline" subtitle="Where enrolment enquiries are right now">
          <ul className="funnel">
            {a.funnel.map((f) => {
              const max = Math.max(...a.funnel.map((x) => x.count), 1);
              return (
                <li key={f.status}>
                  <span>{STATUS_LABEL[f.status]}</span>
                  <div className="funnel-track">
                    <div className="funnel-fill" style={{ width: `${(f.count / max) * 100}%` }} />
                  </div>
                  <strong>{f.count}</strong>
                </li>
              );
            })}
          </ul>
        </ChartCard>
      </div>

      <div className="list-grid">
        <ListCard title="Fees owing" empty="Everyone is up to date. 🎉" items={a.arrears} action={<button className="link-btn" onClick={() => go("fees")}>Record payment →</button>}>
          {(x) => (
            <>
              <span>
                <strong>{x.learner.name}</strong> <small>{programLabel(x.learner.program)}</small>
              </span>
              <span>
                {m(x.owing)} <small>({x.months.length} mo)</small>
              </span>
            </>
          )}
        </ListCard>
        <ListCard title="Low attendance (30 days)" empty="No attendance concerns." items={a.lowAttendance}>
          {(x) => (
            <>
              <span>
                <strong>{x.learner.name}</strong> <small>{programLabel(x.learner.program)}</small>
              </span>
              <span>
                {x.rate}% <small>of {x.days} days</small>
              </span>
            </>
          )}
        </ListCard>
        <ListCard title="Moving up soon (next 6 months)" empty="No class changes due." items={a.transitions}>
          {(x) => (
            <>
              <span>
                <strong>{x.learner.name}</strong> <small>{programLabel(x.learner.program)} → {x.next ? programLabel(x.next) : "Grade R"}</small>
              </span>
              <span>{fmtDate(x.due)}</span>
            </>
          )}
        </ListCard>
        <ListCard title="🎂 Birthdays this month" empty="No birthdays this month." items={a.birthdays}>
          {(x) => (
            <>
              <strong>{x.name}</strong>
              <span>
                {x.day} · turns {x.turning}
              </span>
            </>
          )}
        </ListCard>
      </div>
    </>
  );
}

function ListCard({ title, items, empty, children, action }) {
  return (
    <section className="list-card">
      <header>
        <h3>{title}</h3>
        {action}
      </header>
      {items.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <ul>
          {items.slice(0, 8).map((x, i) => (
            <li key={i}>{children(x)}</li>
          ))}
          {items.length > 8 && <li className="muted">+{items.length - 8} more</li>}
        </ul>
      )}
    </section>
  );
}
