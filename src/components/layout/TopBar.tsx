"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navLinks, siteConfig } from "@/lib/data";
import { cn } from "@/lib/utils";
import { RollText } from "@/components/RollText";

/** The top nav for the experimental layout: name on the left, the three section links spread across the rest.
 * On the homepage it starts transparent over the hero (so the fluid-cursor effect isn't boxed in behind a
 * flat bar) and only picks up its background once the project grid has scrolled up to meet it; every other
 * page has no hero to be transparent over, so it just stays solid. */
export function TopBar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [solid, setSolid] = useState(!isHome);

  useEffect(() => {
    if (!isHome) {
      setSolid(true);
      return;
    }
    const topbarHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--topbar-height")) || 0;
    const check = () => {
      const projects = document.getElementById("projects");
      const top = projects?.getBoundingClientRect().top ?? Infinity;
      setSolid(top <= topbarHeight);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [isHome]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 flex h-[var(--topbar-height)] w-full items-center justify-between px-6 transition-colors duration-300 lg:px-12",
        solid ? "bg-slate-50" : "bg-transparent"
      )}
    >
      <Link href="/" className="text-base font-medium leading-none text-text-primary">
        {siteConfig.name}
      </Link>
      <nav className="flex items-center gap-10 text-base leading-none sm:gap-16 md:gap-24">
        {navLinks.map((link) => {
          const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              target={link.external ? "_blank" : undefined}
              rel={link.external ? "noopener noreferrer" : undefined}
              className={cn("nav-link", isActive && "active")}
            >
              <RollText text={link.label} />
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
