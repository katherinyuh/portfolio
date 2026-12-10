"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type Ref } from "react";
import type { BeforeNote } from "@/lib/data";
import { useZoomable } from "@/components/ui/MediaLightbox";

// Thumbs-up / thumbs-down icons, exactly as supplied (like-m.svg, dislike-m.svg): 24px, filled.
const NOTE_ICON = {
  up: {
    color: "#84CC16",
    path: "M11 3H8.65287L7.65287 9H3.5V21H20.5V9H14.5V6.5C14.5 4.567 12.933 3 11 3ZM9.5 19H18.5V11H12.5V6.5C12.5 5.67157 11.8284 5 11 5H10.3471L9.5 10.0828V19ZM7.5 19V11H5.5V19H7.5Z",
  },
  down: {
    color: "#EF4444",
    path: "M13 21H15.3471L16.3471 15L20.5 15L20.5 3L3.5 3L3.5 15H9.5V17.5C9.5 19.433 11.067 21 13 21ZM14.5 5L5.5 5L5.5 13H11.5L11.5 17.5C11.5 18.3284 12.1716 19 13 19H13.6529L14.5 13.9172L14.5 5ZM16.5 5L16.5 13H18.5L18.5 5L16.5 5Z",
  },
} as const;

function NoteIcon({ kind }: { kind: BeforeNote["icon"] }) {
  const { color, path } = NOTE_ICON[kind];
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className="h-6 w-6 shrink-0">
      <path fillRule="evenodd" clipRule="evenodd" d={path} fill={color} />
    </svg>
  );
}

interface BeforeAfterSwitcherProps {
  /** Leave an image out until it is added: the beige frame shows on its own. */
  beforeImage?: string;
  afterImage?: string;
  /** A looping video in place of the image. */
  beforeVideo?: string;
  afterVideo?: string;
  beforeLabel?: string;
  afterLabel?: string;
  caption?: string;
  /** Width / height of each version, so each frame is sized to its picture's real shape. */
  beforeRatio?: number;
  afterRatio?: number;
  /** Pros / cons shown with the Initial version only. */
  beforeNotes?: BeforeNote[];
  /** Inside the Initial version's frame. "right": beside the image, 24px away, on screens 1280px wide or more (below it on narrower ones). "below": 24px under the image. */
  beforeNotesPosition?: "right" | "below";
  /** Make the Current version's picture box as tall as the Initial version's; the picture sits centred in it. */
  matchHeights?: boolean;
  /** Fixed height in px for the Initial version's picture; its width follows its shape. */
  beforeHeight?: number;
}

type Zoom = ReturnType<typeof useZoomable>;

/** One version's picture (or looping video), filling a box of its own shape. */
function Media({ image, video, alt, ratio, zoom, className = "w-full", height, fixedHeight, boxRef }: { image?: string; video?: string; alt: string; ratio: number; zoom: Zoom; className?: string; height?: number; fixedHeight?: number; boxRef?: Ref<HTMLDivElement> }) {
  // fixedHeight: that height, as wide as the picture's shape makes it. height: that height across the full width.
  const style: CSSProperties = fixedHeight ? { height: fixedHeight, aspectRatio: ratio, maxWidth: "100%" } : height ? { height } : { aspectRatio: ratio };
  return (
    <div ref={boxRef} className={`relative min-h-0 min-w-0 shrink ${className}`} style={style}>
      {video ? (
        <video
          src={video}
          autoPlay
          loop
          muted
          playsInline
          {...zoom({ type: "video", src: video, alt })}
          className="absolute inset-0 h-full w-full cursor-zoom-in object-contain"
        />
      ) : (
        image && (
          <Image
            src={image}
            alt={alt}
            fill
            sizes="(min-width: 1024px) 70vw, 100vw"
            {...zoom({ type: "image", src: image, alt })}
            className="cursor-zoom-in object-contain"
          />
        )
      )}
    </div>
  );
}

/** The Initial and Current versions of a design, one above the other, each labelled and in its own beige frame.
    The Initial version's pros and cons sit inside its frame. Click either picture and it pops out life-size. */
export default function BeforeAfterSwitcher({
  beforeImage,
  afterImage,
  beforeVideo,
  afterVideo,
  beforeLabel = "Initial version",
  afterLabel = "Current version",
  caption,
  beforeRatio = 16 / 9,
  afterRatio = 16 / 9,
  beforeNotes,
  beforeNotesPosition = "below",
  matchHeights = false,
  beforeHeight,
}: BeforeAfterSwitcherProps) {
  const zoom = useZoomable();
  // With matchHeights, follow the Initial picture's rendered height (it changes with the screen width).
  const beforeBox = useRef<HTMLDivElement>(null);
  const [measuredHeight, setMeasuredHeight] = useState<number>();
  useEffect(() => {
    const el = beforeBox.current;
    if (!matchHeights || !el) return;
    const ro = new ResizeObserver(() => setMeasuredHeight(el.getBoundingClientRect().height));
    ro.observe(el);
    return () => ro.disconnect();
  }, [matchHeights]);
  const hasNotes = !!beforeNotes && beforeNotes.length > 0;
  const notesRight = hasNotes && beforeNotesPosition === "right";

  return (
    <div className="mb-12 flex w-full flex-col gap-8">
      <figure>
        <figcaption className="mb-3 text-sm text-text-muted">{beforeLabel}</figcaption>
        <div className={`flex flex-col gap-6 bg-surface-200 p-6 ${notesRight ? "xl:flex-row xl:items-center" : ""}`}>
          <Media
            image={beforeImage}
            video={beforeVideo}
            alt={beforeLabel}
            ratio={beforeRatio}
            zoom={zoom}
            boxRef={beforeBox}
            fixedHeight={beforeHeight}
            className={beforeHeight ? "shrink-0" : notesRight ? "w-full xl:w-auto xl:flex-1" : "w-full"}
          />
          {hasNotes && (
            <ul className="space-y-1 xl:w-max xl:shrink-0 xl:self-start">
              {beforeNotes.map((note) => (
                <li key={note.text} className="flex items-start gap-2 text-base text-text-secondary">
                  <NoteIcon kind={note.icon} />
                  <span>{note.text}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </figure>

      <figure>
        <figcaption className="mb-3 text-sm text-text-muted">{afterLabel}</figcaption>
        <div className="bg-surface-200 p-6">
          <Media image={afterImage} video={afterVideo} alt={afterLabel} ratio={afterRatio} zoom={zoom} height={matchHeights ? measuredHeight : undefined} />
        </div>
      </figure>

      {caption && <p className="-mt-5 text-xs text-text-muted">{caption}</p>}
    </div>
  );
}
