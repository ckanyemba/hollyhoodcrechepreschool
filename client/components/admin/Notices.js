"use client";

import { useState } from "react";
import { useAdmin, useResource, RecordForm, Modal, SectionHead, Notice, fmtDate, programLabel } from "./ui";
import { classGroups } from "@/lib/site";

const FIELDS = [
  { name: "title", label: "Title", required: true, full: true },
  { name: "body", label: "Message", type: "textarea", required: true, full: true },
  {
    name: "audience",
    label: "Who sees it",
    type: "select",
    required: true,
    default: "all",
    options: [{ value: "all", label: "All parents" }, ...classGroups.map((c) => ({ value: c.id, label: `${c.group} parents` }))],
  },
];

export default function Notices() {
  const { call } = useAdmin();
  const { data, loading, error, reload } = useResource("/api/admin/notices");
  const [editing, setEditing] = useState(null);

  async function save(values) {
    if (editing._id) await call(`/api/admin/notices/${editing._id}`, { method: "PATCH", body: values });
    else await call("/api/admin/notices", { method: "POST", body: values });
    setEditing(null);
    reload();
  }

  async function remove() {
    if (!window.confirm("Delete this notice? Parents will no longer see it.")) return;
    await call(`/api/admin/notices/${editing._id}`, { method: "DELETE" });
    setEditing(null);
    reload();
  }

  const items = data?.items || [];

  return (
    <>
      <SectionHead title="Parent notices">
        <button className="btn btn-blue btn-sm" onClick={() => setEditing({})}>
          + New notice
        </button>
      </SectionHead>
      <p className="muted">Notices appear in the parent portal as soon as you save them. They aren&apos;t emailed.</p>
      {error && <Notice tone="warning">{error}</Notice>}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Posted</th>
              <th>Notice</th>
              <th>Seen by</th>
            </tr>
          </thead>
          <tbody>
            {items.map((n) => (
              <tr key={n._id} onClick={() => setEditing(n)}>
                <td>{fmtDate(n.createdAt)}</td>
                <td>
                  <strong>{n.title}</strong>
                  <br />
                  <small>{n.body.length > 120 ? `${n.body.slice(0, 120)}…` : n.body}</small>
                </td>
                <td>{n.audience === "all" ? "All parents" : `${programLabel(n.audience)} parents`}</td>
              </tr>
            ))}
            {!loading && items.length === 0 && (
              <tr>
                <td colSpan={3} className="empty">
                  No notices yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <Modal title={editing._id ? "Edit notice" : "New notice"} onClose={() => setEditing(null)}>
          <RecordForm
            fields={FIELDS}
            initial={editing}
            onSubmit={save}
            onCancel={() => setEditing(null)}
            submitLabel={editing._id ? "Save" : "Post notice"}
            extra={
              editing._id && (
                <button type="button" className="link-danger" onClick={remove}>
                  Delete notice
                </button>
              )
            }
          />
        </Modal>
      )}
    </>
  );
}
