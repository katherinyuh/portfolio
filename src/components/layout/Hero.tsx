"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import Link from "next/link";
import type { LiquidTuning } from "@/components/LiquidText/config";
import { RollText } from "@/components/RollText";

// WebGL only, so they have no server-rendered form - LiquidText itself always renders the real text underneath
// for SEO/screen readers and falls back to it outright when WebGL or reduced-motion applies; FluidCursor
// simply renders nothing in that case.
const LiquidText = dynamic(() => import("@/components/LiquidText").then((m) => m.LiquidText), { ssr: false });
const FluidCursor = dynamic(() => import("@/components/FluidCursor").then((m) => m.FluidCursor), { ssr: false });

const HEADLINE = "Product designer with B2B experience, technical knowledge, and an endless love for 🍚";
// Stable across renders - LiquidText rebuilds its whole WebGL setup whenever `details` changes identity. The
// lines under the headline carry inline logos, which the canvas copy can't draw, so they sit outside it.
const NO_DETAILS: string[] = [];
// The default tuning is for small body copy in a narrow block; this headline is ~40px across ~1000px, so the
// effect is sized up to its letters, and the soft fringe the canvas copy draws is trimmed so the letters
// don't look outlined next to the real (antialiased) text.
const HEADLINE_TUNING: LiquidTuning = {
  radiusRelativeTo: "height",
  radiusPx: 90,
  strengthPx: 14,
  wobblePx: 7,
  speedGain: 60,
  padPx: 40,
  edge: [0.35, 0.9],
};
const IBM_LOGO = "/images/logos/ibm-light.svg";

/**
 * The top-of-homepage intro for the experimental layout: a large, left-aligned headline (wobbling under the
 * cursor) and two lines of background, vertically centered in their own box, over a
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
      <div className="pointer-events-none absolute inset-x-0 bottom-0 top-[var(--topbar-height)] z-10 flex items-center px-6">
        <div className="pointer-events-auto mx-auto flex w-full max-w-[68rem] flex-col gap-3">
          <LiquidText intro={HEADLINE} details={NO_DETAILS} tuning={HEADLINE_TUNING} className="text-3xl text-text-primary" />
          <div className="flex flex-col text-base leading-7 text-text-muted">
            <p className="flex flex-wrap items-center gap-x-1">
              Prev. product design intern @
              <Link href="/work/ibm" aria-label="IBM" className="inline-flex">
                {/* IBM blue, painted through the logo's own shape so it can take a brand colour the file doesn't have. */}
                <span
                  aria-hidden
                  className="block h-[1.05em] bg-[#0F62FE] [aspect-ratio:61/24]"
                  style={{ maskImage: `url(${IBM_LOGO})`, WebkitMaskImage: `url(${IBM_LOGO})`, maskSize: "contain", WebkitMaskSize: "contain" }}
                />
              </Link>
            </p>
            <p>Fourth-year cognitive science @ UC Davis</p>
          </div>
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
