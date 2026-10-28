"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import type { LiquidTuning } from "@/components/LiquidText/config";

// WebGL only, so no server-rendered form - LiquidText always renders the real text underneath for SEO/screen
// readers, and falls back to it outright when WebGL or reduced-motion applies.
const LiquidText = dynamic(() => import("@/components/LiquidText").then((m) => m.LiquidText), { ssr: false });

const HEADLINE = "Product designer with B2B experience, technical knowledge, and an endless love for 🍚";
// Stable across renders - LiquidText rebuilds its whole WebGL setup whenever `details` changes identity.
const NO_DETAILS: string[] = [];
// The default tuning is for ~18px body copy in a narrow block; this headline is ~40px bold across ~1100px,
// so everything is sized up to match its letters, and the radius is measured as real px (see LIQUID_CONFIG).
const HEADLINE_TUNING: LiquidTuning = {
  radiusRelativeTo: "height",
  radiusPx: 90,
  strengthPx: 14,
  wobblePx: 7,
  speedGain: 60,
  padPx: 40,
  // Trims the soft fringe the canvas copy draws around each letter, so it doesn't look outlined (bolder)
  // next to the real headline while the effect is running.
  edge: [0.35, 0.9],
};
const IBM_LOGO = "/images/logos/ibm-light.svg";

/** The top of the Sidebar v3 homepage: a big headline that wobbles under the cursor (no fluid trail behind
 * it), with two quiet lines of background under it. */
export function Intro() {
  return (
    <section className="flex flex-col gap-3">
      {/* No details - the lines below carry an inline logo, which the canvas copy can't draw. */}
      <LiquidText intro={HEADLINE} details={NO_DETAILS} tuning={HEADLINE_TUNING} className="text-3xl text-text-primary" />
      <div className="flex flex-col text-base leading-7 text-text-muted">
        <p className="flex items-baseline gap-1">
          Prev. product design intern @
          <Link href="/work/ibm" aria-label="IBM" className="inline-flex self-center">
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
    </section>
  );
}
