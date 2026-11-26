"use client";

import { useRef, useState } from "react";
import { useAdmin, useResource, SectionHead, Notice } from "./ui";
import { imageUrl, videoPoster } from "@/lib/media";

const CATEGORIES = ["Everyday", "Outings", "Celebrations", "Classroom", "Concerts", "Videos"];

export default function Gallery() {
  const { call } = useAdmin();
  const { data, loading, error, reload, setData } = useResource("/api/admin/media");
  const [uploads, setUploads] = useState([]);
  const [filter, setFilter] = useState("all");
  const [category, setCategory] = useState("Everyday");
  const fileRef = useRef(null);

  async function upload(files) {
    const list = Array.from(files);
    setUploads(list.map((f) => ({ name: f.name, status: "waiting" })));
    for (const [i, file] of list.entries()) {
      const mark = (status) => setUploads((u) => u.map((x, j) => (j === i ? { ...x, status } : x)));
      try {
        mark("uploading");
        const sig = await call("/api/admin/media/sign", { method: "POST" });
        const form = new FormData();
        form.append("file", file);
        form.append("api_key", sig.apiKey);
        form.append("timestamp", sig.timestamp);
        form.append("signature", sig.signature);
        form.append("folder", sig.folder);
        const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/auto/upload`, { method: "POST", body: form });
        const out = await res.json();
        if (!res.ok) throw new Error(out.error?.message || "Upload failed");
        await call("/api/admin/media", { method: "POST", body: { publicId: out.public_id, resourceType: out.resource_type, category: out.resource_type === "video" ? "Videos" : category } });
        mark("done");
      } catch (err) {
        mark(`failed: ${err.message}`);
      }
    }
    if (fileRef.current) fileRef.current.value = "";
    reload();
  }

  async function update(m, patch) {
    setData((d) => ({ ...d, items: d.items.map((x) => (x._id === m._id ? { ...x, ...patch } : x)) }));
    try {
      await call(`/api/admin/media/${m._id}`, { method: "PATCH", body: patch });
    } catch (err) {
      window.alert(err.message);
      reload();
    }
  }

  async function remove(m) {
    if (!window.confirm("Delete this from the gallery AND from Cloudinary? This cannot be undone.")) return;
    try {
      await call(`/api/admin/media/${m._id}`, { method: "DELETE" });
      setData((d) => ({ ...d, items: d.items.filter((x) => x._id !== m._id) }));
    } catch (err) {
      window.alert(err.message);
    }
  }

  const items = (data?.items || []).filter((m) =>
    filter === "all" ? true : filter === "hidden" ? !m.visible : filter === "featured" ? m.featured : m.resourceType === filter
  );
  const busy = uploads.some((u) => u.status === "uploading" || u.status === "waiting");

  return (
    <>
      <SectionHead title="Gallery">
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category for new uploads">
          {CATEGORIES.filter((c) => c !== "Videos").map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <label className={`btn btn-blue btn-sm ${!data?.cloudinary || busy ? "disabled" : ""}`}>
          {busy ? "Uploading…" : "+ Upload photos / videos"}
          <input ref={fileRef} type="file" accept="image/*,video/*" multiple hidden disabled={!data?.cloudinary || busy} onChange={(e) => e.target.files.length && upload(e.target.files)} />
        </label>
      </SectionHead>

      {data && !data.cloudinary && <Notice tone="warning">Cloudinary isn&apos;t configured on the server yet. Add the CLOUDINARY_* settings to enable uploads.</Notice>}
      {error && <Notice tone="warning">{error}</Notice>}

      {uploads.length > 0 && (
        <ul className="upload-list">
          {uploads.map((u, i) => (
            <li key={i} className={u.status.startsWith("failed") ? "bad" : u.status === "done" ? "good" : ""}>
              {u.name}: {u.status}
            </li>
          ))}
        </ul>
      )}

      <div className="toolbar">
        {[
          ["all", "All"],
          ["image", "Photos"],
          ["video", "Videos"],
          ["featured", "Featured on home page"],
          ["hidden", "Hidden"],
        ].map(([k, l]) => (
          <button key={k} className={`chip ${filter === k ? "on" : ""}`} onClick={() => setFilter(k)}>
            {l}
          </button>
        ))}
        <span className="muted small">{items.length} items</span>
      </div>

      {!loading && items.length === 0 && <Notice>Nothing here yet.</Notice>}

      <ul className="admin-media">
        {items.map((m) => (
          <li key={m._id} className={m.visible ? "" : "is-hidden"}>
            <a href={m.url} target="_blank" rel="noopener noreferrer" className="thumb">
              <img src={m.resourceType === "video" ? videoPoster(m.url, 300, 300) : imageUrl(m.url, 300, 300)} alt={m.caption || ""} loading="lazy" />
              {m.resourceType === "video" && <span className="play">▶</span>}
            </a>
            <input
              className="caption"
              defaultValue={m.caption || ""}
              placeholder="Add a caption…"
              onBlur={(e) => e.target.value !== (m.caption || "") && update(m, { caption: e.target.value })}
            />
            <select value={m.category || "Everyday"} onChange={(e) => update(m, { category: e.target.value })} aria-label="Category">
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <div className="media-actions">
              <label>
                <input type="checkbox" checked={m.visible} onChange={(e) => update(m, { visible: e.target.checked })} /> On website
              </label>
              <label>
                <input type="checkbox" checked={m.featured} onChange={(e) => update(m, { featured: e.target.checked })} /> ⭐ Featured
              </label>
              <button className="icon-btn small" onClick={() => remove(m)} aria-label="Delete">
                🗑
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
