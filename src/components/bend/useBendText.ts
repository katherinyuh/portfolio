"use client";

import { useEffect, useRef } from "react";
import { bendScaleX } from "@/lib/bend/scale";
import { useBendContext } from "@/components/bend/BendProvider";

// Stretches a DOM text element sideways by the same amount the WebGL plane bends at that element's current
// screen position, so overlay text (titles, tags, body copy) rides along with the image or panel under it.
export function useBendText<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const ctx = useBendContext();

  useEffect(() => {
    if (!ctx?.enabled || !ref.current) return;
    const el = ref.current;
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const rect = el.getBoundingClientRect();
      const centerY = rect.top + rect.height / 2;
      const tuning = ctx.getTuning();
      const scale = bendScaleX(centerY, window.innerHeight, tuning.bendStart, tuning.strength);
      el.style.transform = `scaleX(${scale})`;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      el.style.transform = "";
    };
  }, [ctx]);

  return ref;
}
