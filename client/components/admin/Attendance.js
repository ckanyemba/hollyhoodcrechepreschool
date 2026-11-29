"use client";

import { useEffect, useState } from "react";
import { useAdmin, useResource, SectionHead, Notice, programLabel, todayStr } from "./ui";
import { classGroups } from "@/lib/site";

export default function Attendance() {
  const { call } = useAdmin();
  const [date, setDate] = useState(todayStr());
  const [program, setProgram] = useState("");
  const learners = useResource("/api/admin/learners?status=active");
  const saved = useResource(`/api/admin/attendance?date=${date}`);
  const [marks, setMarks] = useState({});
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (saved.data) setMarks(saved.data.records || {});
  }, [saved.data]);

  const list = (learners.data?.items || []).filter((l) => !program || l.program === program);
  const marked = list.filter((l) => marks[l._id] !== undefined);
  const present = list.filter((l) => marks[l._id] === true).length;

  async function save() {
    setStatus("saving");
    try {
      await call("/api/admin/attendance", { method: "PUT", body: { date, records: marks } });
      setStatus("saved");
    } catch (err) {
      setStatus(err.message);
    }
  }

  const setAll = (value) => setMarks((m) => ({ ...m, ...Object.fromEntries(list.map((l) => [l._id, value])) }));
  const toggle = (id, value) => {
    setMarks((m) => ({ ...m, [id]: value }));
    setStatus("");
  };

  return (
    <>
      <SectionHead title="Daily register">
        <input type="date" value={date} max={todayStr()} onChange={(e) => (setDate(e.target.value), setStatus(""))} />
      </SectionHead>

      <div className="toolbar">
        <select value={program} onChange={(e) => setProgram(e.target.value)}>
          <option value="">All classes</option>
          {classGroups.map((p) => (
            <option key={p.id} value={p.id}>
              {p.group}
            </option>
          ))}
        </select>
        <button className="btn btn-ghost btn-sm" onClick={() => setAll(true)}>
          Mark all present
        </button>
        <span className="muted small">
          {present} present · {marked.length - present} absent · {list.length - marked.length} not marked
        </span>
      </div>

      {learners.error && <Notice tone="warning">{learners.error}</Notice>}
      {!learners.loading && list.length === 0 && <Notice>No active learners yet. Add learners first.</Notice>}

      <ul className="register">
        {list.map((l) => (
          <li key={l._id} className={marks[l._id] === true ? "is-present" : marks[l._id] === false ? "is-absent" : ""}>
            <span>
              <strong>
                {l.firstName} {l.lastName}
              </strong>
              <small>{programLabel(l.program)}</small>
            </span>
            <div className="seg">
              <button aria-pressed={marks[l._id] === true} onClick={() => toggle(l._id, true)}>
                ✔ Present
              </button>
              <button aria-pressed={marks[l._id] === false} onClick={() => toggle(l._id, false)}>
                ✖ Absent
              </button>
            </div>
          </li>
        ))}
      </ul>

      {list.length > 0 && (
        <div className="sticky-save">
          <button className="btn btn-blue" onClick={save} disabled={status === "saving"}>
            {status === "saving" ? "Saving…" : "Save register"}
          </button>
          {status === "saved" && <span className="ok">✔ Saved for {date}</span>}
          {status && !["saving", "saved"].includes(status) && <span className="form-error">{status}</span>}
        </div>
      )}
    </>
  );
}
