"use client";

import { createContext, useContext } from "react";
import { buildSite } from "@/lib/site";

const SiteContext = createContext(buildSite());

// Makes the live website text available to client components (header, footer, forms, admin).
export function SiteProvider({ value, children }) {
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

// Returns { site, programs }.
export function useSite() {
  return useContext(SiteContext);
}
