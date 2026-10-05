"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { siteConfig } from "@/lib/data";
import { RollText } from "@/components/RollText";

// WebGL only, so they have no server-rendered form - LiquidText itself always renders the real text underneath
// for SEO/screen readers and falls back to it outright when WebGL or reduced-motion applies; FluidCursor
// simply renders nothing in that case.
const LiquidText = dynamic(() => import("@/components/LiquidText").then((m) => m.LiquidText), { ssr: false });
const FluidCursor = dynamic(() => import("@/components/FluidCursor").then((m) => m.FluidCursor), { ssr: false });

const BIO_DETAILS = [
  "Previously a product design intern at IBM.",
  "Fourth-year at UC Davis studying Cognitive Science.",
  "Open to 2027 opportunities.",
];

/**
 * The top-of-homepage intro for the experimental layout: the bio, vertically centered in its own box, over a
 * soft fluid-ink trail that follows the cursor - confined to this section only. Fills the whole remaining
 * viewport, so nothing from the project grid below shows until the visitor scrolls (or taps "View projects").
 */
export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);

  const scrollToProjects = () => {
    document.getElementById("projects")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    // `main` already pads every page down by the (fixed, not sticky) top bar's own height - the hero cancels
    // that with a matching negative margin so its box reaches all the way up to the real top of the viewport.
    // That's what lets the transparent top bar show the hero's own background (the fluid trail) instead of
    // just the page's flat colour showing through unchanged. Its bottom edge is unaffected: pulling the top up
    // by the bar's height while adding that same height back (h-screen vs. the old 100vh-topbar) leaves the
    // bottom exactly where it was.
    <section ref={sectionRef} className="relative -mt-[var(--topbar-height)] h-screen w-full overflow-hidden">
      <FluidCursor boundsRef={sectionRef} />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 top-[var(--topbar-height)] z-10 flex items-center justify-center px-6">
        <div className="pointer-events-auto">
          <LiquidText intro={siteConfig.bio} details={BIO_DETAILS} className="max-w-sm text-center text-lg text-text-secondary" />
        </div>
      </div>
      <button
        type="button"
        onClick={scrollToProjects}
        className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 px-5 py-2.5 text-sm text-text-secondary transition-colors hover:text-red-700"
      >
        <RollText text="View projects" />
      </button>
    </section>
  );
}
