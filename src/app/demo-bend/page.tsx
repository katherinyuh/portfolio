"use client";

import { BendProvider, useBendContext } from "@/components/bend/BendProvider";
import { BendImage } from "@/components/bend/BendImage";
import { BendText } from "@/components/bend/BendText";

const CARDS = [
  { src: "/images/ibm-card-v2-right.png", title: "Modern VS Code tooling for IBM Z mainframe development", tag: "Product · 2026" },
  { src: "/images/laminar-card-v2.png", title: "Industrial analytics dashboard redesign", tag: "Product · 2025" },
  { src: "/images/clubly-card-v2.webp", title: "University event discovery and management platform", tag: "Design · 2025" },
  { src: "/images/benevolent-bandwidth-card.svg", title: "Open-source delivery route optimization", tag: "Open source · 2026" },
];

function Status() {
  const ctx = useBendContext();
  return (
    <div className="fixed right-6 top-6 z-20 w-64 rounded bg-white/95 p-4 text-sm text-black shadow-lg backdrop-blur">
      <p className="font-mono text-xs text-black/50">
        {ctx === null ? "Loading…" : ctx.enabled ? "WebGL bend active" : "Reduced motion / no WebGL — flat fallback"}
      </p>
      <p className="mt-2 text-xs text-black/50">
        Bend amount now follows scroll speed. Scroll gently for a small flare near the bottom of the window;
        flick hard for the grid&apos;s edges to reach the window edges, with the curve starting higher up. Tune
        BEND_MAX_VELOCITY, BEND_ATTACK and BEND_RELEASE in lib/bend/constants.ts against what you see.
      </p>
    </div>
  );
}

export default function DemoBendPage() {
  return (
    <BendProvider>
      <Status />
      <div className="relative z-10 mx-auto max-w-5xl px-6 py-16">
        <h1 className="text-3xl font-serif font-medium text-text-primary">Bend effect sandbox</h1>
        <p className="mt-2 max-w-lg text-text-muted">
          A 2-column image grid, bending the same way the real project cards do. Scroll gently, then flick
          hard, to see the difference.
        </p>

        <div data-bend-bounds className="mt-24 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2">
          {CARDS.map((card) => (
            <article key={card.title}>
              <BendImage src={card.src} alt={card.title} radius={8} className="aspect-[4/3] w-full overflow-hidden" />
              <div className="mt-3">
                <BendText as="span" className="text-xs uppercase tracking-wide text-text-muted">
                  {card.tag}
                </BendText>
                <BendText as="h3" className="mt-1 block text-lg font-serif font-medium text-text-primary">
                  {card.title}
                </BendText>
              </div>
            </article>
          ))}
        </div>

        {/* Just enough trailing room that the last row of cards can still sit inside the bend band at max
            scroll, instead of a big empty gap that scrolls them back out above the viewport. */}
        <div className="h-[20vh]" />
      </div>
    </BendProvider>
  );
}
