"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navLinks, siteConfig } from "@/lib/data";
import { cn } from "@/lib/utils";
import { RollText } from "@/components/RollText";
import { useDesign } from "../DesignContext";

/** Carousel: name on the left, then the bio and a line each on IBM and UC Davis, the section links on the right.
 * It sits at the top of the page and scrolls away with it; Wheel, which borrows it, keeps it pinned to the top. */
export function Header() {
  const pathname = usePathname();
  const { design } = useDesign();
  // Resume is left out of the links for now.
  const links = navLinks.filter((link) => link.label !== "Resume");
  // Carousel's intro card says all this, so its header keeps just the name and the links.
  const carousel = design === "carousel";

  return (
    <header className={`${carousel ? "absolute" : "fixed lg:grid-cols-[1fr_1.4fr_1.2fr_1fr]"} inset-x-0 top-0 z-40 grid grid-cols-2 gap-6 bg-slate-50 px-6 pb-3 pt-6 text-sm text-text-muted lg:px-12 lg:pb-4 lg:pt-8`}>
      <div>
        <Link href="/" className="w-fit text-text-primary">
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
              className={cn("nav-link h-5 text-sm", isActive && "active")}
            >
              <RollText text={link.label} rollOut={false} />
            </Link>
          );
        })}
      </nav>
    </header>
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
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  useEffect(() => {
    if (BUILT_AT) setLastUpdated(formatLocal(BUILT_AT));
  }, []);

  return (
    <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-end px-6 py-6 font-mono text-xs uppercase text-text-muted lg:px-12 lg:py-8">
      {lastUpdated && <span className="tabular-nums">Last updated: {lastUpdated}</span>}
    </footer>
  );
}
