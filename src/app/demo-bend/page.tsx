"use client";

import { useState } from "react";
import { BendProvider, useBendContext, BEND_START, BEND_STRENGTH } from "@/components/bend/BendProvider";
import { BendImage } from "@/components/bend/BendImage";
import { BendText } from "@/components/bend/BendText";

const CARDS = [
  { src: "/images/ibm-card-v2-right.png", title: "Modern VS Code tooling for IBM Z mainframe development", tag: "Product · 2026" },
  { src: "/images/laminar-card-v2.png", title: "Industrial analytics dashboard redesign", tag: "Product · 2025" },
  { src: "/images/clubly-card-v2.webp", title: "University event discovery and management platform", tag: "Design · 2025" },
  { src: "/images/benevolent-bandwidth-card.svg", title: "Open-source delivery route optimization", tag: "Open source · 2026" },
];

function Controls() {
  const ctx = useBendContext();
  const [bendStart, setBendStart] = useState(BEND_START);
  const [strength, setStrength] = useState(BEND_STRENGTH);

  return (
    <>
      {/* A fixed guide marking exactly where the bend band starts, so it's obvious where to look. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 z-10 border-t border-dashed border-red/60"
        style={{ top: `${bendStart * 100}%` }}
      >
        <span className="absolute right-6 top-1 font-mono text-xs text-red">bend starts here ↓</span>
      </div>

      <div className="fixed right-6 top-6 z-20 w-64 space-y-4 rounded bg-white/95 p-4 text-sm text-black shadow-lg backdrop-blur">
        <p className="font-mono text-xs text-black/50">
          {ctx === null ? "Loading…" : ctx.enabled ? "WebGL bend active" : "Reduced motion / no WebGL — flat fallback"}
        </p>
        <label className="block">
          <span className="mb-1 flex justify-between">
            <span>bendStart</span>
            <span className="font-mono">{bendStart.toFixed(2)}</span>
          </span>
          <input
            type="range"
            min={0.4}
            max={0.95}
            step={0.01}
            value={bendStart}
            onChange={(e) => {
              const v = Number(e.target.value);
              setBendStart(v);
              ctx?.setTuning({ bendStart: v });
            }}
            className="w-full"
          />
        </label>
        <label className="block">
          <span className="mb-1 flex justify-between">
            <span>strength</span>
            <span className="font-mono">{strength.toFixed(3)}</span>
          </span>
          <input
            type="range"
            min={0}
            max={0.2}
            step={0.005}
            value={strength}
            onChange={(e) => {
              const v = Number(e.target.value);
              setStrength(v);
              ctx?.setTuning({ strength: v });
            }}
            className="w-full"
          />
        </label>
        <p className="text-xs text-black/50">
          Scroll so a card sits below the dashed line — that's the only part of the window where the bend
          shows.
        </p>
      </div>
    </>
  );
}

export default function DemoBendPage() {
  return (
    <BendProvider>
      <Controls />
      <div className="relative z-10 mx-auto max-w-5xl px-6 py-16">
        <h1 className="text-3xl font-serif font-medium text-text-primary">Bend effect sandbox</h1>
        <p className="mt-2 max-w-lg text-text-muted">
          A 2-column image grid. Scroll slowly and watch the dashed line on the right — only whatever is
          below it, inside the bottom band of the browser window, bends outward.
        </p>

        <div className="mt-24 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2">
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
