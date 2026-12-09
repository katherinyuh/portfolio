"use client";

import { useEffect, useState } from "react";
import { OrbDrop } from "./OrbDrop";
import { ORB_LOADER_KEY } from "@/lib/orbLoader";

/** How long after the last orb drops the screen lifts away, the most it waits however slow the orbs are, and how long the lift takes, in ms. */
const HOLD = 650;
const LONGEST = 3500;
const LIFT = 800;

/**
 * The loading screen: the footer's red screen with its photo orbs, shown first instead of last. The orbs drop in and pile
 * up, then the whole screen slides up off the page. It plays once a visit; the inline script in the layout marks the
 * page before it paints when it has already played (or the visitor prefers less motion), and the CSS hides it then.
 */
export function OrbLoader() {
  const [phase, setPhase] = useState<"drop" | "lift" | "done">("drop");

  useEffect(() => {
    if (document.documentElement.hasAttribute("data-loaded")) {
      setPhase("done");
      return;
    }
    try {
      sessionStorage.setItem(ORB_LOADER_KEY, "1");
    } catch {}
    const fallback = setTimeout(() => setPhase((p) => (p === "drop" ? "lift" : p)), LONGEST);
    return () => clearTimeout(fallback);
  }, []);

  // Once lifting, it is gone when the slide ends.
  useEffect(() => {
    if (phase !== "lift") return;
    const done = setTimeout(() => setPhase("done"), LIFT);
    return () => clearTimeout(done);
  }, [phase]);

  const onDropped = () => setTimeout(() => setPhase((p) => (p === "drop" ? "lift" : p)), HOLD);

  if (phase === "done") return null;

  return (
    <div
      aria-hidden
      className="fixed inset-0 z-[70] overflow-hidden bg-red [:root[data-loaded]_&]:hidden"
      style={{
        transform: phase === "lift" ? "translateY(-100%)" : "none",
        transition: `transform ${LIFT}ms cubic-bezier(0.76, 0, 0.24, 1)`,
      }}
    >
      <OrbDrop active density={1.6} onDropped={onDropped} />
    </div>
  );
}

