"use client";

import { useEffect, useRef } from "react";
import { useZoomable } from "@/components/ui/MediaLightbox";
import type { VideoZoom } from "@/lib/data";

// The home page card mock-ups' window corners: about 9px on a 1338px-wide window, so 0.69% of the window's width.
const WINDOW_RADIUS = "0.69cqw";
// How long the camera takes to move in or out, in seconds.
const ZOOM_EASE = 0.7;

const smooth = (t: number) => t * t * (3 - 2 * t);

/** A single looping video in the beige media frame, at the full width of the frame, with 24px of frame all round (the
    same as the before/after switcher's). Click it and it pops out life-size.
    `zoom` moves in on one part of the video between two moments of it, then back out, every loop. */
export default function VideoFrame({
  src,
  alt,
  ratio,
  windowCorners,
  zoom: zoomIn,
}: {
  src: string;
  alt: string;
  ratio: number;
  windowCorners?: boolean;
  zoom?: VideoZoom;
}) {
  const zoom = useZoomable();
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !zoomIn) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { from, to, x, y, scale } = zoomIn;
    // The visible box starts at (x, y) and is 1/scale of the video wide and tall; this is the origin that gives it.
    video.style.transformOrigin = `${(x / (1 - 1 / scale)) * 100}% ${(y / (1 - 1 / scale)) * 100}%`;
    let frame = 0;
    const tick = () => {
      const t = video.currentTime;
      const amount =
        t < from ? 0 : t < from + ZOOM_EASE ? smooth((t - from) / ZOOM_EASE) : t < to ? 1 : t < to + ZOOM_EASE ? 1 - smooth((t - to) / ZOOM_EASE) : 0;
      video.style.transform = `scale(${1 + (scale - 1) * amount})`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [zoomIn]);

  return (
    <div className="bg-surface-200 rounded-none p-6">
      {/* A size container, so the corner radius can be a share of the video's width. */}
      <div style={windowCorners ? { containerType: "inline-size" } : undefined}>
      <div
        className={zoomIn ? "overflow-hidden" : undefined}
        style={{
          borderRadius: windowCorners ? WINDOW_RADIUS : undefined,
          // Safari only clips a scaled child to rounded corners when the parent is its own layer.
          ...(zoomIn ? { isolation: "isolate" as const } : {}),
        }}
      >
        <video
          ref={videoRef}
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
    </div>
  );
}
