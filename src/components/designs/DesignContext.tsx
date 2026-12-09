"use client";

import { createContext, useCallback, useContext, useState } from "react";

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

const DesignContext = createContext<{ design: Design; setDesign: (d: Design) => void } | null>(null);

/** The site is locked to the Carousel. The other layouts stay in the code (and in `designs`) so they can be
 * brought back, but nothing reads ?layout= or the saved pick any more, so visitors can't reach them. */
export const ACTIVE_DESIGN: Design = "carousel";

export function DesignProvider({ children }: { children: React.ReactNode }) {
  const [design, setDesignState] = useState<Design>(ACTIVE_DESIGN);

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
