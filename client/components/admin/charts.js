"use client";

import { useState } from "react";

// Small dependency-free SVG charts. Colours come from CSS variables in admin.css:
// --series-1 (actuals, brand blue) and --series-forecast (gold, always shown with value labels).

const W = 640;

function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return Math.ceil(v / p / (v / p > 5 ? 2 : 1)) * p * (v / p > 5 ? 2 : 1);
}

function Tooltip({ tip }) {
  if (!tip) return null;
  return (
    <div className="chart-tip" style={{ left: `${(tip.x / W) * 100}%`, top: tip.y }}>
      <strong>{tip.title}</strong>
      {tip.lines.map((l) => (
        <span key={l}>{l}</span>
      ))}
    </div>
  );
}

function TableView({ rows, columns }) {
  return (
    <table className="chart-table">
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.key}>{c.label}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {columns.map((c) => (
              <td key={c.key}>{c.format ? c.format(r[c.key], r) : r[c.key]}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ChartCard({ title, subtitle, legend, children, table }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className="chart-card">
      <header>
        <div>
          <h3>{title}</h3>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {table && (
          <button className="link-btn" onClick={() => setAsTable((v) => !v)}>
            {asTable ? "Show chart" : "Show table"}
          </button>
        )}
      </header>
      {legend && !asTable && (
        <ul className="legend">
          {legend.map((l) => (
            <li key={l.label}>
              <i className={`key key-${l.kind}`} />
              {l.label}
            </li>
          ))}
        </ul>
      )}
      {asTable ? <TableView {...table} /> : children}
    </section>
  );
}

// Vertical bars for monthly values; optional forecast bars (gold, hatched, labelled).
export function BarChart({ data, forecast = [], format = (v) => v, height = 220, unit = "" }) {
  const [tip, setTip] = useState(null);
  const all = [...data.map((d) => ({ ...d, kind: "actual" })), ...forecast.map((d) => ({ ...d, kind: "forecast" }))];
  const max = niceMax(Math.max(...all.map((d) => d.value), 0));
  const padL = 48;
  const padB = 26;
  const plotH = height - padB - 8;
  const step = (W - padL) / Math.max(all.length, 1);
  const bw = Math.min(36, step - 6);
  const y = (v) => 8 + plotH - (v / max) * plotH;
  const ticks = [0, 0.5, 1].map((t) => t * max);

  return (
    <div className="chart-wrap" onMouseLeave={() => setTip(null)}>
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label="Bar chart">
        <defs>
          <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="var(--series-forecast)" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--surface)" strokeWidth="2" />
          </pattern>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W} y1={y(t)} y2={y(t)} className="grid" />
            <text x={padL - 6} y={y(t) + 4} textAnchor="end" className="axis">
              {format(t)}
            </text>
          </g>
        ))}
        {all.map((d, i) => {
          const x = padL + i * step + (step - bw) / 2;
          const h = Math.max(0, y(0) - y(d.value));
          const r = Math.min(4, h / 2);
          return (
            <g key={`${d.label}-${i}`}>
              {h > 0 && (
                <path
                  d={`M${x},${y(0)} V${y(d.value) + r} Q${x},${y(d.value)} ${x + r},${y(d.value)} H${x + bw - r} Q${x + bw},${y(d.value)} ${x + bw},${y(d.value) + r} V${y(0)} Z`}
                  fill={d.kind === "forecast" ? "url(#hatch)" : "var(--series-1)"}
                  opacity={tip && tip.i !== i ? 0.55 : 1}
                />
              )}
              {d.kind === "forecast" && (
                <text x={x + bw / 2} y={y(d.value) - 6} textAnchor="middle" className="value-label">
                  {format(d.value)}
                </text>
              )}
              <text x={x + bw / 2} y={height - 8} textAnchor="middle" className="axis">
                {d.label}
              </text>
              <rect
                x={padL + i * step}
                y={0}
                width={step}
                height={height - padB}
                fill="transparent"
                onMouseEnter={() =>
                  setTip({ i, x: padL + i * step + step / 2, y: Math.max(0, y(d.value) - 10), title: `${d.label}${d.kind === "forecast" ? " (forecast)" : ""}`, lines: [`${format(d.value)}${unit}`, ...(d.extra || [])] })
                }
              />
            </g>
          );
        })}
      </svg>
      <Tooltip tip={tip} />
    </div>
  );
}

// Line chart for a rate (0–100%), gaps where there's no data.
export function LineChart({ data, height = 200, format = (v) => `${v}%`, max = 100 }) {
  const [tip, setTip] = useState(null);
  const padL = 40;
  const padB = 26;
  const plotH = height - padB - 10;
  const step = (W - padL - 10) / Math.max(data.length - 1, 1);
  const x = (i) => padL + i * step;
  const y = (v) => 10 + plotH - (v / max) * plotH;
  const segments = [];
  let cur = [];
  data.forEach((d, i) => {
    if (d.value == null) {
      if (cur.length) segments.push(cur);
      cur = [];
    } else cur.push([x(i), y(d.value)]);
  });
  if (cur.length) segments.push(cur);

  return (
    <div className="chart-wrap" onMouseLeave={() => setTip(null)}>
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label="Line chart">
        {[0, 50, 100].map((t) => (
          <g key={t}>
            <line x1={padL} x2={W} y1={y(t)} y2={y(t)} className="grid" />
            <text x={padL - 6} y={y(t) + 4} textAnchor="end" className="axis">
              {format(t)}
            </text>
          </g>
        ))}
        {segments.map((s, i) => (
          <polyline key={i} points={s.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--series-1)" strokeWidth="2" strokeLinejoin="round" />
        ))}
        {tip && <line x1={x(tip.i)} x2={x(tip.i)} y1={10} y2={10 + plotH} className="crosshair" />}
        {data.map((d, i) => (
          <g key={i}>
            {d.value != null && <circle cx={x(i)} cy={y(d.value)} r={tip?.i === i ? 5 : 3.5} fill="var(--series-1)" stroke="var(--surface)" strokeWidth="2" />}
            {(i % 2 === 0 || data.length <= 8) && (
              <text x={x(i)} y={height - 8} textAnchor="middle" className="axis">
                {d.label}
              </text>
            )}
            <rect
              x={x(i) - step / 2}
              y={0}
              width={step}
              height={height}
              fill="transparent"
              onMouseEnter={() => setTip({ i, x: x(i), y: d.value != null ? y(d.value) - 12 : 20, title: `Week of ${d.label}`, lines: [d.value != null ? format(d.value) : "No register taken", ...(d.extra || [])] })}
            />
          </g>
        ))}
      </svg>
      <Tooltip tip={tip} />
    </div>
  );
}

// Horizontal capacity meters per class.
export function CapacityBars({ rows }) {
  return (
    <ul className="capacity">
      {rows.map((r) => {
        const pct = r.capacity ? Math.min(100, (r.active / r.capacity) * 100) : 0;
        const full = r.capacity && r.active >= r.capacity;
        return (
          <li key={r.id}>
            <div className="cap-head">
              <span>{r.label}</span>
              <span>
                <strong>{r.active}</strong> / {r.capacity || "—"} {full ? "⚠ full" : r.capacity ? `· ${r.capacity - r.active} spaces` : ""}
              </span>
            </div>
            <div className="cap-track" title={`${r.active} of ${r.capacity} places filled`}>
              <div className={`cap-fill ${full ? "full" : ""}`} style={{ width: `${pct}%` }} />
            </div>
            <div className="cap-foot">
              {r.waitlist > 0 && <span>{r.waitlist} waiting</span>}
              {r.monthsToFull > 0 && <span>Full in ~{r.monthsToFull} mo at current pace</span>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
