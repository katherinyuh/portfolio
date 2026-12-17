"use client";

import { useZoomable } from "@/components/ui/MediaLightbox";

/** A single looping video in the beige media frame, at the full width of the frame, with 24px of frame all round (the
    same as the before/after switcher's). Click it and it pops out life-size. */
// The home page card mock-ups' window corners: about 9px on a 1338px-wide window, so 0.69% of the window's width.
const WINDOW_RADIUS = "0.69cqw";

export default function VideoFrame({ src, alt, ratio, windowCorners }: { src: string; alt: string; ratio: number; windowCorners?: boolean }) {
  const zoom = useZoomable();
  return (
    <div className="bg-surface-200 rounded-none p-6">
      <div style={windowCorners ? { containerType: "inline-size" } : undefined}>
      <video
        src={src}
        autoPlay
        loop
        muted
        playsInline
        {...zoom({ type: "video", src, alt })}
        className="block w-full cursor-zoom-in"
        style={{ aspectRatio: ratio, borderRadius: windowCorners ? WINDOW_RADIUS : undefined }}
      />
      </div>
    </div>
  );
}
