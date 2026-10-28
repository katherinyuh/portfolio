"use client";

import { useRef, type RefObject } from "react";
import { useLiquidFlow } from "./useLiquidFlow";
import type { LiquidTuning } from "./config";

type LiquidTextProps = {
  /** First line/paragraph - wraps independently, with a small gap before `details`. */
  intro: string;
  /** Each entry starts on its own line (like a forced break) and wraps independently if it's too long. */
  details: string[];
  /** Classes for the real text underneath - same font, size and colour it would have without the effect. */
  className?: string;
  /** Element whose pointer movement drives the effect - defaults to this block's own wrapper. */
  boundsRef?: RefObject<HTMLElement>;
  /** Overrides of LIQUID_CONFIG for this instance, e.g. for a big headline rather than body copy. */
  tuning?: LiquidTuning;
};

/**
 * The real text is what's shown and selectable by default - same font, size, colour, same layout size, static
 * until touched. A canvas sits exactly on top of it and only fades in (the real text fading out under it, so
 * the two are never both visible at once) while the pointer is actually moving through the text or a trail
 * is still settling; the moment that's done, it hands back to the real, selectable text. A held mouse button
 * (a selection drag) never triggers it at all - see useLiquidFlow.
 */
export function LiquidText({ intro, details, className, boundsRef, tuning }: LiquidTextProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const showCanvas = useLiquidFlow(wrapperRef, canvasRef, boundsRef ?? wrapperRef, intro, details, tuning);
  // Short enough that the real text and the canvas copy are never both substantially visible at once - a
  // longer crossfade let their two renderers' slightly different antialiasing stack up into a visible
  // fringe/ghosting wherever something colourful (the fluid trail) showed through the gap between them.
  const fade = { opacity: showCanvas ? 0 : 1, transition: "opacity 60ms linear" };

  return (
    <div ref={wrapperRef} className={className} style={{ position: "relative" }}>
      <span style={{ display: "block", ...fade }}>{intro}</span>
      {/* Always rendered (useLiquidFlow reads it), but only spaced when there's something in it. */}
      <div className={details.length ? "mt-3" : undefined} style={fade}>
        {details.map((line, i) => (
          <span key={i} style={{ display: "block" }}>
            {line}
          </span>
        ))}
      </div>
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute left-0 top-0"
        style={{ opacity: showCanvas ? 1 : 0, transition: "opacity 60ms linear" }}
      />
    </div>
  );
}
