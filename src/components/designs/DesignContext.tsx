"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

/** The layouts the site can be rendered in, so they can be compared side by side while building. "current" is
 * the top bar + hero layout; "sidebar" is the original sidebar layout from the layout-redesign branch; and
 * "sidebar-v2" and "sidebar-v3" are new takes on it; "carousel" is a looping sideways strip of project cards;
 * and "wheel" is a picker wheel of project names beside the selected project's picture. */
export const designs = [
  { id: "current", label: "Current" },
  { id: "sidebar", label: "Sidebar" },
  { id: "sidebar-v2", label: "Sidebar v2" },
  { id: "sidebar-v3", label: "Sidebar v3" },
  { id: "carousel", label: "Carousel" },
  { id: "wheel", label: "Wheel" },
] as const;
export type Design = (typeof designs)[number]["id"];

const STORAGE_KEY = "portfolio-design";
const isDesign = (value: string | null): value is Design => designs.some((d) => d.id === value);

const DesignContext = createContext<{ design: Design; setDesign: (d: Design) => void } | null>(null);

export function DesignProvider({ children }: { children: React.ReactNode }) {
  const [design, setDesignState] = useState<Design>("current");

  // A ?layout= in the URL wins (so a link opens straight into a design), then the last one picked.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("layout");
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch {}
    if (isDesign(fromUrl)) setDesignState(fromUrl);
    else if (isDesign(stored)) setDesignState(stored);
  }, []);

  const setDesign = useCallback((d: Design) => {
    setDesignState(d);
    try {
      localStorage.setItem(STORAGE_KEY, d);
    } catch {}
    const url = new URL(window.location.href);
    url.searchParams.set("layout", d);
    window.history.replaceState(null, "", url);
  }, []);

  return <DesignContext.Provider value={{ design, setDesign }}>{children}</DesignContext.Provider>;
}

export function useDesign() {
  const ctx = useContext(DesignContext);
  if (!ctx) throw new Error("useDesign must be used inside <DesignProvider>");
  return ctx;
}
