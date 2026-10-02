"use client";

import { useBendText } from "@/components/bend/useBendText";

// Wraps overlay text (a title, a tag, a paragraph) that sits on top of a bent image or panel, so it stretches
// to match. transform-origin stays centred, same as the plane's own bend.
export function BendText({
  as: Tag = "div",
  className,
  style,
  children,
}: {
  as?: "div" | "h2" | "h3" | "p" | "span";
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const ref = useBendText<HTMLDivElement>();
  // `span` is inline by default, which transforms unreliably across line boxes - inline-block fixes that.
  // Block-level tags (h2, h3, p, div) already transform correctly without it, and forcing inline-block on
  // them would let them sit side by side instead of stacking.
  const display = Tag === "span" ? "inline-block" : "block";
  return (
    <Tag ref={ref as never} className={className} style={{ display, transformOrigin: "center", ...style }}>
      {children}
    </Tag>
  );
}
