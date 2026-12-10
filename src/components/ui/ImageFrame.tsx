"use client";

import Image from "next/image";
import { useZoomable } from "@/components/ui/MediaLightbox";

/** A single image in the beige media frame, at the full width of the frame. Click it and it pops out life-size.
 * An MP4 plays there instead, silent and looping, like an animated picture. */
export default function ImageFrame({
  src,
  alt,
  width,
  height,
  padding = "p-6",
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  padding?: string;
}) {
  const zoom = useZoomable();
  return (
    <div className={`bg-surface-200 rounded-none ${padding}`}>
      {src.endsWith(".mp4") ? (
        <video
          src={src}
          autoPlay
          loop
          muted
          playsInline
          {...zoom({ type: "video", src, alt })}
          className="block h-auto w-full cursor-zoom-in"
          style={{ aspectRatio: width / height }}
        />
      ) : (
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes="(min-width: 1024px) 70vw, 100vw"
          // a GIF goes out as it is, so it keeps animating at full size
          unoptimized={src.endsWith(".gif")}
          {...zoom({ type: "image", src, alt })}
          className="block h-auto w-full cursor-zoom-in"
        />
      )}
    </div>
  );
}
