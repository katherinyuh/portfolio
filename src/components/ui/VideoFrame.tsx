"use client";

import { useZoomable } from "@/components/ui/MediaLightbox";

/** A single looping video in the beige media frame, at the full width of the frame, with 24px of frame all round (the
    same as the before/after switcher's). Click it and it pops out life-size. */
export default function VideoFrame({ src, alt, ratio }: { src: string; alt: string; ratio: number }) {
  const zoom = useZoomable();
  return (
    <div className="bg-surface-200 rounded-none p-6">
      <video
        src={src}
        autoPlay
        loop
        muted
        playsInline
        {...zoom({ type: "video", src, alt })}
        className="block w-full cursor-zoom-in"
        style={{ aspectRatio: ratio }}
      />
    </div>
  );
}
