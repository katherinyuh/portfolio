"use client";

import { useEffect, useRef } from "react";
import { useBendContext } from "@/components/bend/BendProvider";
import { BEND_RADIUS } from "@/lib/bend/constants";

/**
 * A flat colour block that bends the same way a photo does - for full-width sections like a dark "About"
 * card, where there's no image, just a background colour and some text sitting on top of it.
 */
export function BendPanel({
  color,
  radius = BEND_RADIUS,
  className,
  style,
  children,
}: {
  /** RGB as 0-1 floats, e.g. [0.07, 0.07, 0.08] for near-black. */
  color: [number, number, number];
  radius?: number;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const ctx = useBendContext();
  const enabled = ctx?.enabled ?? false;

  useEffect(() => {
    if (!ctx?.enabled || !ref.current) return;
    return ctx.registerPanel(ref.current, color, radius);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx, ctx?.enabled, color[0], color[1], color[2], radius]);

  const rgb = color.map((c) => Math.round(c * 255)).join(", ");

  return (
    <div
      ref={ref}
      data-bend
      className={className}
      style={{
        ...style,
        backgroundColor: enabled ? "transparent" : `rgb(${rgb})`,
        borderRadius: radius,
      }}
    >
      {children}
    </div>
  );
}
