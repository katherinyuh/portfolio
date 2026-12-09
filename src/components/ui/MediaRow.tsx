"use client";

import Image from "next/image";
import type { MediaRowItem } from "@/lib/data";
import { useZoomable } from "@/components/ui/MediaLightbox";

/** Same-size media (looping videos or images), 24px apart. Side by side in one row by default, or stacked one above the
    other with `stacked`. Click any one and it pops out life-size. `tightY`: 24px top and bottom at every width,
    instead of growing to 40px on sm screens and up. */
export default function MediaRow({ items, stacked, tightY }: { items: MediaRowItem[]; stacked?: boolean; tightY?: boolean }) {
  const zoom = useZoomable();
  return (
    <div
      // Side by side, the items share one row in equal columns (up to 270px each), shrinking to fit rather than
      // wrapping onto a second line; on phones they stack.
      className={`${
        stacked ? "flex flex-col" : "grid grid-cols-1 justify-items-center sm:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
      } items-center justify-center gap-6 bg-surface-200 rounded-none px-6 sm:px-10 ${tightY ? "py-6" : "py-6 sm:py-10"}`}
      style={stacked ? undefined : { ["--n" as string]: items.length }}
    >
      {items.map((item) => {
        const frame = `${stacked ? "w-full" : "w-full max-w-[270px]"} cursor-zoom-in`;
        return item.kind === "video" ? (
          <video
            key={item.src}
            src={item.src}
            autoPlay
            loop
            muted
            playsInline
            {...zoom({ type: "video", src: item.src, alt: item.alt })}
            className={`block ${frame}`}
            style={{ aspectRatio: item.ratio }}
          />
        ) : (
          <Image
            key={item.src}
            src={item.src}
            alt={item.alt}
            width={item.width}
            height={item.height}
            {...zoom({ type: "image", src: item.src, alt: item.alt })}
            className={`block h-auto ${frame}`}
            style={{ aspectRatio: item.ratio }}
          />
        );
      })}
    </div>
  );
}
