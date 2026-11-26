// Server components only. Fetches the website text saved in Admin → Settings and merges it over
// the built-in defaults. Falls back to the defaults if the API can't be reached.
import { cache } from "react";
import { buildSite } from "@/lib/site";

const API_URL = (process.env.API_URL || "http://localhost:4000").replace(/\/$/, "");

export const getSiteContent = cache(async () => {
  try {
    // Re-checked at most once a minute, so admin edits appear on the site within about a minute.
    const res = await fetch(`${API_URL}/api/site`, { next: { revalidate: 60, tags: ["site"] } });
    if (!res.ok) return buildSite();
    const { site } = await res.json();
    return buildSite(site);
  } catch {
    return buildSite();
  }
});
