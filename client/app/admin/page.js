"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Script from "next/script";
import Link from "next/link";
import { api } from "@/lib/api";
import Logo from "@/components/Logo";
import { AdminContext } from "@/components/admin/ui";
import Overview from "@/components/admin/Overview";
import Learners from "@/components/admin/Learners";
import Attendance from "@/components/admin/Attendance";
import Fees from "@/components/admin/Fees";
import Staff from "@/components/admin/Staff";
import Enquiries from "@/components/admin/Enquiries";
import Gallery from "@/components/admin/Gallery";
import Settings from "@/components/admin/Settings";

const TOKEN_KEY = "hollywoodstar_admin_token";
const SECTIONS = [
  { id: "overview", label: "Overview", icon: "📊" },
  { id: "learners", label: "Learners", icon: "🧒" },
  { id: "attendance", label: "Register", icon: "✅" },
  { id: "fees", label: "Fees", icon: "💰" },
  { id: "enquiries", label: "Enquiries", icon: "✉️" },
  { id: "staff", label: "Staff", icon: "👩‍🏫" },
  { id: "gallery", label: "Gallery", icon: "🖼️" },
  { id: "settings", label: "Settings", icon: "⚙️" },
];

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

export default function AdminPage() {
  const [token, setToken] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);
  const [authError, setAuthError] = useState("");
  const [gsiReady, setGsiReady] = useState(false);
  const buttonRef = useRef(null);

  useEffect(() => {
    const saved = storage.get();
    if (!saved) return setChecking(false);
    api("/api/admin/me", { token: saved })
      .then(({ admin }) => {
        setToken(saved);
        setAdmin(admin);
      })
      .catch(() => storage.clear())
      .finally(() => setChecking(false));
  }, []);

  const signOut = useCallback(() => {
    storage.clear();
    setToken(null);
    setAdmin(null);
  }, []);

  useEffect(() => {
    if (!gsiReady || token || checking || !buttonRef.current) return;
    let cancelled = false;
    // The Google client ID comes from the API server's GOOGLE_CLIENT_ID, so the client has no env var for it.
    api("/api/auth/config")
      .then(({ googleClientId }) => {
        if (cancelled || !buttonRef.current) return;
        if (!googleClientId) return setAuthError("Google sign-in is not configured on the server (GOOGLE_CLIENT_ID).");
        initGoogle(googleClientId);
      })
      .catch(() => !cancelled && setAuthError("Can't reach the server. Please try again shortly."));
    return () => {
      cancelled = true;
    };
  }, [gsiReady, token, checking]);

  function initGoogle(clientId) {
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: async ({ credential }) => {
        setAuthError("");
        try {
          const res = await api("/api/auth/google", { method: "POST", body: { credential } });
          storage.set(res.token);
          setToken(res.token);
          setAdmin(res.admin);
        } catch (err) {
          setAuthError(err.message);
        }
      },
    });
    window.google.accounts.id.renderButton(buttonRef.current, { theme: "outline", size: "large", shape: "pill" });
  }

  return (
    <>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={() => setGsiReady(true)} />
      {token ? (
        <Dashboard token={token} admin={admin} signOut={signOut} />
      ) : (
        <div className="admin-login-page">
          <div className="admin-login">
            <Logo size={120} priority />
            <h1>Staff sign-in</h1>
            <p>Sign in with an approved Google account to manage Hollywood Star.</p>
            {checking ? <p className="muted">Checking session…</p> : <div ref={buttonRef} />}
            {authError && <p className="form-error">{authError}</p>}
            <Link href="/">← Back to website</Link>
          </div>
        </div>
      )}
    </>
  );
}

function Dashboard({ token, admin, signOut }) {
  const [section, setSection] = useState("overview");
  const [navOpen, setNavOpen] = useState(false);
  const [prefill, setPrefill] = useState(null);

  // Keep the section in the URL hash so refresh/back work.
  useEffect(() => {
    const read = () => {
      const h = window.location.hash.slice(1);
      if (SECTIONS.some((s) => s.id === h)) setSection(h);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const go = useCallback((id) => {
    window.location.hash = id;
    setSection(id);
    setNavOpen(false);
    window.scrollTo(0, 0);
  }, []);

  const call = useCallback(
    async (path, opts) => {
      try {
        return await api(path, { token, ...opts });
      } catch (err) {
        if (err.status === 401) signOut();
        throw err;
      }
    },
    [token, signOut]
  );
  const ctx = useMemo(() => ({ call, admin }), [call, admin]);

  return (
    <AdminContext.Provider value={ctx}>
      <div className="admin-shell">
        <aside className={`sidebar ${navOpen ? "open" : ""}`}>
          <div className="sidebar-brand">
            <Logo size={44} />
            <span>
              Hollywood Star
              <small>Admin</small>
            </span>
          </div>
          <nav>
            {SECTIONS.map((s) => (
              <button key={s.id} className={section === s.id ? "active" : ""} onClick={() => go(s.id)}>
                <span aria-hidden="true">{s.icon}</span> {s.label}
              </button>
            ))}
          </nav>
          <div className="sidebar-foot">
            <span title={admin?.email}>{admin?.name || admin?.email}</span>
            <button className="link-btn" onClick={signOut}>
              Sign out
            </button>
            <Link href="/" target="_blank">
              View website ↗
            </Link>
          </div>
        </aside>

        <div className="admin-main">
          <div className="admin-topbar">
            <button className="menu-btn" onClick={() => setNavOpen((o) => !o)} aria-expanded={navOpen}>
              ☰ Menu
            </button>
            <strong>{SECTIONS.find((s) => s.id === section)?.label}</strong>
          </div>
          <div className="admin-content">
            {section === "overview" && <Overview go={go} />}
            {section === "learners" && <Learners prefill={prefill} clearPrefill={() => setPrefill(null)} />}
            {section === "attendance" && <Attendance />}
            {section === "fees" && <Fees />}
            {section === "enquiries" && (
              <Enquiries
                onEnrol={(data) => {
                  setPrefill(data);
                  go("learners");
                }}
              />
            )}
            {section === "staff" && <Staff />}
            {section === "gallery" && <Gallery />}
            {section === "settings" && <Settings />}
          </div>
        </div>
        {navOpen && <div className="sidebar-backdrop" onClick={() => setNavOpen(false)} />}
      </div>
    </AdminContext.Provider>
  );
}
