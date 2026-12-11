"use client";

import { useRef } from "react";
import Image from "next/image";
import { useZoomable } from "@/components/ui/MediaLightbox";

export interface MentalModelReference {
  src: string;
  alt: string;
  /** Pixel size of the picture itself. */
  width: number;
  height: number;
  /** How wide it is shown on desktop, in px. */
  displayWidth: number;
  /** Which side of the video it sits on. */
  side: "left" | "right";
}

/** One platform picture, beside the video. It stays in place as you scroll. */
function Floater({ item }: { item: MentalModelReference }) {
  const zoom = useZoomable();
  return (
    <div className="relative z-0 max-w-full shrink-0">
      <Image
        src={item.src}
        alt={item.alt}
        width={item.width}
        height={item.height}
        sizes={`${item.displayWidth}px`}
        {...zoom({ type: "image", src: item.src, alt: item.alt })}
        style={{ width: item.displayWidth }}
        className="block h-auto max-w-full cursor-zoom-in"
      />
    </div>
  );
}

/**
 * "Familiar mental models": the finished design in motion (the video) in the middle, with the platforms it
 * borrowed from around it. They stay in view as you scroll.
 */
export default function MentalModels({
  video,
  videoRatio = 16 / 9,
  references = [],
}: {
  video?: string;
  videoRatio?: number;
  references?: MentalModelReference[];
}) {
  const frame = useRef<HTMLDivElement>(null);
  const zoom = useZoomable();

  const column = (side: "left" | "right") => (
    <div className="flex flex-row flex-wrap items-center justify-center gap-6 md:flex-col md:flex-nowrap">
      {references.map((r) => (r.side === side ? <Floater key={r.src} item={r} /> : null))}
    </div>
  );

  return (
    <div className="w-full">
      <div ref={frame} className="relative overflow-hidden bg-surface-200 p-6 rounded-none sm:p-10">
        <div className="flex flex-col items-center justify-center gap-6 md:flex-row md:gap-8">
          {column("left")}
          {video && (
            <video
              src={video}
              autoPlay
              loop
              muted
              playsInline
              {...zoom({
                type: "video",
                src: video,
                alt: "The Clubly events page: switching between Published and Drafts, with Edit, Registration and Delete on each card",
              })}
              className="relative z-10 block w-full cursor-zoom-in max-md:order-first md:w-[440px] md:min-w-0 md:shrink"
              style={{ aspectRatio: videoRatio }}
            />
          )}
          {column("right")}
        </div>
      </div>
    </div>
  );
}
