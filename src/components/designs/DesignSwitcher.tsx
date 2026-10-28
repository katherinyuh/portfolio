"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { designs, useDesign } from "./DesignContext";

/** A small floating toggle for flipping between layouts. Only shown on the dev server, or anywhere the URL
 * carries a ?layout= (so a preview deploy can be compared too) - visitors never see it. */
export function DesignSwitcher() {
  const { design, setDesign } = useDesign();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(
      process.env.NODE_ENV === "development" || new URLSearchParams(window.location.search).has("layout")
    );
  }, []);

  if (!visible) return null;

  return (
    <div
      role="group"
      aria-label="Layout"
      className="fixed bottom-4 left-4 z-[100001] flex items-center gap-1 bg-text-primary p-1 text-xs shadow-lg"
    >
      {designs.map((d) => (
        <button
          key={d.id}
          type="button"
          onClick={() => setDesign(d.id)}
          aria-pressed={design === d.id}
          className={cn(
            "whitespace-nowrap px-3 py-1.5 transition-colors",
            design === d.id ? "bg-slate-50 text-text-primary" : "text-slate-50/70 hover:text-slate-50"
          )}
        >
          {d.label}
        </button>
      ))}
    </div>
  );
}
