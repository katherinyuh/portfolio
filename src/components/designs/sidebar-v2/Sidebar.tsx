"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { navLinks, siteConfig } from "@/lib/data";
import { cn } from "@/lib/utils";
import { RollText } from "@/components/RollText";

// When the site was last built, in the visitor's own time zone. The time zone is only known in the browser, so it is
// filled in after the page loads.
const BUILT_AT = process.env.NEXT_PUBLIC_BUILD_TIME;
const formatLocal = (iso: string) =>
  (() => {
    const date = new Date(iso);
    const datePart = new Intl.DateTimeFormat("en-US", {
      month: "2-digit",
      day: "2-digit",
      year: "2-digit",
    }).format(date);
    const timePart = new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(date);
    return `${datePart} @ ${timePart}`;
  })();

/** Sidebar v2: the new sidebar layout being explored on the sidebarview2 branch. */
export function Sidebar() {
  const pathname = usePathname();
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  useEffect(() => {
    if (BUILT_AT) setLastUpdated(formatLocal(BUILT_AT));
  }, []);

  return (
    <aside className="z-40 flex flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-80">
      {/* Header */}
      <div className="shrink-0 px-6 pt-8 lg:pl-8 lg:pr-0">
        <Link href="/" className="text-base font-medium text-text-primary">
          {siteConfig.name}
        </Link>
      </div>

      <div className="relative flex flex-col gap-8 overflow-hidden px-6 py-8 lg:pl-8 lg:pr-0">
        {/* The colour that blooms outward from the centre as the sidebar reveals, in the site's own red. */}
        <motion.div
          aria-hidden
          initial={{ opacity: 0.35, scale: 0 }}
          animate={{ opacity: 0, scale: 2.6 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 bg-red blur-3xl"
          style={{ borderRadius: "50%" }}
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-5 text-base text-text-secondary"
        >
          <p>{siteConfig.bio}</p>
          <p>
            Currently a fourth-year at UC Davis studying Cognitive Science, and previously a product design intern at <span className="font-medium text-text-primary">IBM</span> on the Z DevOps team.
            Open to 2027 opportunities.
          </p>
        </motion.div>

        {/* Nav */}
        <nav className="flex flex-col gap-2">
          {navLinks.map((link, i) => {
            const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <motion.div
                key={link.href}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: 0.2 + i * 0.06 }}
              >
                <Link
                  href={link.href}
                  target={link.external ? "_blank" : undefined}
                  rel={link.external ? "noopener noreferrer" : undefined}
                  // Same tab interaction as Sidebar v3: the letters roll on hover, and the current page is red.
                  className={cn("nav-link", isActive && "!font-normal !text-red-700")}
                >
                  <RollText text={link.label} />
                </Link>
              </motion.div>
            );
          })}
        </nav>
      </div>

      {/* Pinned to the bottom of the sidebar */}
      {lastUpdated && (
        <p className="mt-auto px-6 pb-8 text-sm text-text-muted lg:pl-8 lg:pr-0">
          Last updated:
          <span className="block font-mono">{lastUpdated}</span>
        </p>
      )}
    </aside>
  );
}
