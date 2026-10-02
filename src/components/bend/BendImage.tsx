"use client";

import { useEffect, useRef } from "react";
import { useBendContext } from "@/components/bend/BendProvider";
import { BEND_RADIUS } from "@/lib/bend/constants";

/**
 * A photo that bends with the rest of the page. The real `<img>` stays in the DOM for layout, links and
 * accessibility - it's just made invisible once the WebGL plane over it is ready, so clicks still land here.
 * Anything passed as `children` (e.g. a hover video) stays in the DOM too, layered above the canvas.
 */
export function BendImage({
  src,
  alt,
  radius = BEND_RADIUS,
  fit = "cover",
  position,
  padding = 0,
  letterboxVar = "--surface-200",
  className,
  style,
  imgClassName,
  children,
}: {
  src: string;
  alt: string;
  radius?: number;
  fit?: "cover" | "contain";
  /** CSS object-position syntax, e.g. "50% 30%" - only percentage pairs are understood (defaults to centred). */
  position?: string;
  /** Px margin, matching what used to be a CSS padding, between this element's edge and the image. The WebGL
   *  plane paints its own background into that margin, since a real DOM background here would sit in front of
   *  the canvas and hide it rather than only filling the margin. */
  padding?: number;
  /** CSS custom property (as "R G B", the format this site's tokens use) read for the letterbox/padding fill. */
  letterboxVar?: string;
  className?: string;
  style?: React.CSSProperties;
  imgClassName?: string;
  children?: React.ReactNode;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const ctx = useBendContext();
  const enabled = ctx?.enabled ?? false;
  const positionFraction = parsePosition(position);

  useEffect(() => {
    if (!ctx?.enabled || !wrapRef.current) return;
    const letterboxColor = readCssColorVar(letterboxVar);
    return ctx.registerImage(wrapRef.current, src, {
      radius,
      fit,
      position: positionFraction,
      letterboxColor,
      padding: [padding, padding],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx, ctx?.enabled, src, radius, fit, positionFraction[0], positionFraction[1], padding, letterboxVar]);

  return (
    <div
      ref={wrapRef}
      data-bend
      className={`${className ?? ""} ${enabled ? "" : "bg-surface-200"}`}
      style={{ position: "relative", ...style }}
    >
      {/* This inner box is what actually keeps the margin around a contained mockup in the DOM fallback -
          a `fill`-style image would otherwise ignore its parent's padding entirely. */}
      <div className="relative h-full w-full" style={{ padding }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          draggable={false}
          className={`pointer-events-none h-full w-full select-none ${fit === "cover" ? "object-cover" : "object-contain"} ${imgClassName ?? ""}`}
          style={{ opacity: enabled ? 0 : 1, objectPosition: position }}
        />
        {children}
      </div>
    </div>
  );
}

// Reads a "R G B" custom property (this site's token format, e.g. --surface-200: 242 237 230) straight off
// the root element, so the WebGL letterbox matches the real token - light or dark theme - without depending
// on some ancestor div actually painting that colour (which, once the canvas takes over, it deliberately
// stops doing, to avoid sitting in front of the canvas and hiding it).
function readCssColorVar(varName: string): [number, number, number] {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  const parts = raw.split(/\s+/).map(Number);
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    return [parts[0] / 255, parts[1] / 255, parts[2] / 255];
  }
  return [1, 1, 1];
}

// Only handles "X% Y%" (the one format this site's data actually uses) - anything else falls back to centred.
function parsePosition(position?: string): [number, number] {
  const match = position?.match(/^\s*(-?\d+(?:\.\d+)?)%\s+(-?\d+(?:\.\d+)?)%\s*$/);
  if (!match) return [0.5, 0.5];
  return [Number(match[1]) / 100, Number(match[2]) / 100];
}
