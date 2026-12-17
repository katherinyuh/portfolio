"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { useZoomable } from "@/components/ui/MediaLightbox";

export interface Annotation {
  /** Where the number sits on the picture, as % of its width and height (its centre). */
  x: number;
  y: number;
  text: string;
}

/** The number badge, used both on the picture and beside each explanation. */
function Badge({ n, active, className = "" }: { n: number; active: boolean; className?: string }) {
  return (
    <span
      className={`flex h-7 w-7 shrink-0 items-center justify-center bg-red-700 font-sans text-sm font-medium text-white transition-transform duration-200 sm:h-8 sm:w-8 ${
        active ? "scale-125" : ""
      } ${className}`}
    >
      {n}
    </span>
  );
}

/**
 * A design with numbered markers on it, and the explanation for each number underneath. Hovering a number or
 * its explanation picks out the other.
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
              className="absolute -translate-x-1/2 -translate-y-1/2"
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
            <span className="pt-0.5 text-base leading-7 text-text-secondary sm:pt-1">{a.text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
