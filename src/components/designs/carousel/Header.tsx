"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navLinks, siteConfig } from "@/lib/data";
import { cn } from "@/lib/utils";
import { RollText } from "@/components/RollText";
import { useDesign } from "../DesignContext";

/** Sent when the name is clicked on the Carousel's homepage, for the strip to come back round to the intro card. */
export const CAROUSEL_TO_INTRO = "carousel:to-intro";

/** Carousel: name on the left, then the bio and a line each on IBM and UC Davis, the section links on the right.
 * It sits at the top of the page and scrolls away with it; Wheel, which borrows it, keeps it pinned to the top. */
export function Header() {
  const pathname = usePathname();
  const { design } = useDesign();
  // Resume is left out of the links for now.
  const links = navLinks.filter((link) => link.label !== "Resume");
  // Carousel's intro card says all this, so its header keeps just the name and the links.
  const carousel = design === "carousel";
  // The Carousel's homepage glows edge to edge, so its header lets the glow show through.
  const clear = carousel && pathname === "/";

  // The Carousel's homepage scrolls through its opening under the header, so there it stays pinned; while the intro
  // card fills the screen behind it (the carousel marks the page), it goes light to read on the dark rays.
  const over = "[:root[data-carousel-over]_&]:!text-white";

  // It spans the whole window (w-screen), scrollbar included, so the links sit the same distance from the window's
  // edge whether or not the page has a scrollbar: the homepage has none, About and the case studies do.
  // On the Carousel's other pages (case studies, About) it stays pinned as the page scrolls, over a soft blur of
  // whatever passes beneath, built like the homepage strip's edges.
  const pinned = carousel && !clear;

  return (
    <header className={`fixed ${carousel ? "" : "lg:grid-cols-[1fr_1.4fr_1.2fr_1fr] bg-slate-50"} left-0 top-0 z-40 grid w-screen grid-cols-2 gap-6 pb-3 text-sm text-text-muted ${
        // The Carousel's spacing matches the live site's: 15px from the edges on phones and tablets, 30px from 810px.
        carousel
          ? "px-[15px] pt-[15px] min-[810px]:px-[30px] min-[810px]:pb-4 min-[810px]:pt-[30px]"
          : "px-6 pt-6 lg:px-12 lg:pb-4 lg:pt-8"
      }`}>
      {pinned && <HeaderBlur short={pathname.startsWith("/work/")} />}
      <div>
        <Link
          href="/"
          // Already on the Carousel's homepage, the name brings the strip back round to the intro card.
          onClick={(e) => {
            if (!clear) return;
            e.preventDefault();
            window.dispatchEvent(new Event(CAROUSEL_TO_INTRO));
          }}
          className={cn("group block w-fit text-text-primary transition-colors duration-200", clear && over)}
        >
          {siteConfig.name}
        </Link>
      </div>
      {!carousel && (
        <>
          <p className="hidden max-w-sm lg:block">{siteConfig.bio}</p>
          {/* Spaced like the links on the right, so the rows line up across the bar. */}
          <div className="hidden flex-col gap-1 lg:flex">
            <p className="flex h-5 items-center">Prev. product design intern @ IBM</p>
            <p className="flex h-5 items-center">Fourth-year cognitive science @ UC Davis</p>
          </div>
        </>
      )}
      <nav className="flex flex-col items-end gap-1">
        {links.map((link) => {
          const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              target={link.external ? "_blank" : undefined}
              rel={link.external ? "noopener noreferrer" : undefined}
              // On the Carousel, the page you're on is picked out in red.
              className={cn(
                "nav-link h-5 text-sm",
                isActive && "active",
                isActive && carousel && "!text-red",
                clear && over
              )}
            >
              <RollText text={link.label} rollOut={false} />
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

// A progressive blur: eight layers, each blurring twice as much as the one below it, from barely-there at the bottom
// edge to very heavy at the top of the window. Each layer shows only in its own overlapping band, so the blur deepens
// smoothly instead of in steps.
const HEADER_BLURS = [0.5, 1, 2, 4, 8, 16, 32, 64]; // px, from the layer nearest the bottom to the one at the very top
const BAND = 100 / HEADER_BLURS.length; // each band's height, as a share of the blur's height (12.5%)

/** The blur behind the pinned header: a 140px band across the top of the window that blurs whatever scrolls up
 * under it, strongest at the very top and fading to nothing at its bottom edge. On a case study it's 132px, so it
 * clears the top of "Back to works" and the title. */
function HeaderBlur({ short = false }: { short?: boolean }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 -z-10 ${short ? "h-[132px]" : "h-[140px]"}`}>
      {HEADER_BLURS.map((blur, k) => {
        // Measured up from the bottom edge: fades in over one band, holds for two, fades out over the next. The
        // heaviest layer, at the top, holds to the very edge.
        const start = k * BAND;
        const mask =
          k === HEADER_BLURS.length - 1
            ? `linear-gradient(to top, transparent ${start}%, black ${start + BAND}%)`
            : `linear-gradient(to top, transparent ${start}%, black ${start + BAND}%, black ${start + 2 * BAND}%, transparent ${start + 3 * BAND}%)`;
        return (
          <div
            key={blur}
            className="absolute inset-0"
            style={{
              backdropFilter: `blur(${blur}px)`,
              WebkitBackdropFilter: `blur(${blur}px)`,
              maskImage: mask,
              WebkitMaskImage: mask,
            }}
          />
        );
      })}
    </div>
  );
}

// When the site was last built, in the visitor's own time zone. The time zone is only known in the browser, so it is
// filled in after the page loads.
const BUILT_AT = process.env.NEXT_PUBLIC_BUILD_TIME;
const formatLocal = (iso: string) => {
  const date = new Date(iso);
  const datePart = new Intl.DateTimeFormat("en-US", { month: "2-digit", day: "2-digit", year: "2-digit" }).format(date);
  const timePart = new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(date);
  return `${datePart} @ ${timePart}`;
};

/** Carousel: when the site was last updated, in the bottom right of the homepage's first screen. */
export function Footer() {
  const { design } = useDesign();
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  useEffect(() => {
    if (BUILT_AT) setLastUpdated(formatLocal(BUILT_AT));
  }, []);

  return (
    <footer
      className={`pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-end font-mono text-xs uppercase text-text-muted ${
        // Lined up with the header's edges.
        design === "carousel" ? "p-[15px] min-[810px]:p-[30px]" : "px-6 py-6 lg:px-12 lg:py-8"
      }`}
    >
      {/* While the intro card fills the screen, a note at the bottom centre says there's work further down; it fades
          once you start scrolling (the carousel marks the page while the card covers it). */}
      <span
        className="pointer-events-none fixed inset-x-0 bottom-[48px] text-center text-white/70 opacity-0 transition-opacity duration-300 min-[810px]:bottom-[30px] [:root[data-carousel-over]_&]:opacity-100"
      >
        Scroll to view work
      </span>
      {lastUpdated && <span className="tabular-nums">Last updated: {lastUpdated}</span>}
    </footer>
  );
}
