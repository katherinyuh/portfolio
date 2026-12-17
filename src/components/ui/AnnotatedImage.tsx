"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useZoomable } from "@/components/ui/MediaLightbox";

/** A screenshot of the platform a design choice borrowed from, shown when its number is hovered. */
export interface AnnotationReference {
  src: string;
  alt: string;
  /** Pixel size of the picture itself. */
  width: number;
  height: number;
  /** How wide it is shown in the hover card, in px. */
  displayWidth: number;
}

export interface Annotation {
  /** Where the number sits on the picture, as % of its width and height (its centre). */
  x: number;
  y: number;
  text: string;
  /** Shown beside the number while it (or its explanation) is hovered. */
  references?: AnnotationReference[];
  /** Which side of the number the screenshots open on. Defaults to the side with more room. */
  cardSide?: "left" | "right";
}

/** The number badge, used both on the picture and beside each explanation. */
function Badge({ n, active, className = "" }: { n: number; active: boolean; className?: string }) {
  return (
    <span
      className={`flex h-6 w-6 shrink-0 items-center justify-center bg-red-700 font-sans text-sm font-medium text-white transition-transform duration-200 sm:h-7 sm:w-7 ${
        active ? "scale-125" : ""
      } ${className}`}
    >
      {n}
    </span>
  );
}

/** The platform screenshots for one number. Opens on the side of the number with more room. */
function ReferenceCard({ a }: { a: Annotation }) {
  const toLeft = a.cardSide ? a.cardSide === "left" : a.x > 50;
  const fromTop = a.y < 35;
  return (
    // The outer div places the card; the inner one animates (its transform would undo the centring).
    <div
      className={`pointer-events-none absolute z-30 hidden sm:block ${toLeft ? "right-full mr-3" : "left-full ml-3"} ${
        fromTop ? "top-0" : "top-1/2 -translate-y-1/2"
      }`}
    >
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className="flex gap-3 bg-card p-3 shadow-[0_8px_30px_rgba(0,0,0,0.16)]"
      style={{ transformOrigin: `${toLeft ? "right" : "left"} ${fromTop ? "top" : "center"}` }}
    >
      {a.references!.map((r) => (
        <Image
          key={r.src}
          src={r.src}
          alt={r.alt}
          width={r.width}
          height={r.height}
          sizes={`${r.displayWidth}px`}
          style={{ width: r.displayWidth }}
          className="block h-auto max-w-none"
        />
      ))}
    </motion.div>
    </div>
  );
}

/**
 * A design with numbered markers on it, and the explanation for each number underneath. Hovering a number or
 * its explanation picks out the other, and shows the platforms that number borrowed from.
 */
export default function AnnotatedImage({
  src,
  alt,
  width,
  height,
  title,
  annotations,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  title?: string;
  annotations: Annotation[];
}) {
  const zoom = useZoomable();
  const [active, setActive] = useState<number | null>(null);

  return (
    <div className="w-full">
      <div className="bg-surface-200 p-6 sm:p-10">
        <div className="relative">
          <Image
            src={src}
            alt={alt}
            width={width}
            height={height}
            sizes="(min-width: 1024px) 70vw, 100vw"
            {...zoom({ type: "image", src, alt })}
            className="block h-auto w-full cursor-zoom-in"
          />
          {annotations.map((a, i) => (
            // The outer div centres the badge on its spot; the inner one animates (its transform would undo the centring).
            <div
              key={i}
              className={`absolute -translate-x-1/2 -translate-y-1/2 ${active === i ? "z-20" : "z-10"}`}
              style={{ left: `${a.x}%`, top: `${a.y}%` }}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.6 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ duration: 0.35, delay: 0.15 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
              >
                <Badge n={i + 1} active={active === i} className="shadow-[0_2px_8px_rgba(0,0,0,0.18)] ring-2 ring-white" />
              </motion.div>
              <AnimatePresence>{active === i && a.references?.length ? <ReferenceCard a={a} /> : null}</AnimatePresence>
            </div>
          ))}
        </div>
      </div>

      {title && <p className="mt-6 text-lg font-medium text-text-primary">{title}</p>}
      <ol className={`grid grid-cols-1 gap-x-10 gap-y-4 sm:grid-cols-2 ${title ? "mt-4" : "mt-6"}`}>
        {annotations.map((a, i) => (
          <li
            key={i}
            className="flex items-start gap-3"
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
          >
            <Badge n={i + 1} active={active === i} />
            <span className="text-base leading-6 text-text-secondary sm:leading-7">{a.text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
