"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navLinks, siteConfig } from "@/lib/data";
import { cn } from "@/lib/utils";
import { RollText } from "@/components/RollText";

/** Sidebar v3: just the name and the section links, stacked, pinned beside the page as it scrolls. Same
 * rolling links as the top bar, with the current section in red. */
export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="z-40 px-6 pt-12 lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:px-0 lg:pl-16 lg:pt-20">
      <nav className="flex flex-col gap-2 text-base leading-6">
        <Link href="/" className="w-fit text-text-primary">
          {siteConfig.name}
        </Link>
        {navLinks.map((link) => {
          const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              target={link.external ? "_blank" : undefined}
              rel={link.external ? "noopener noreferrer" : undefined}
              className={cn("nav-link", isActive && "!font-normal !text-red-700")}
            >
              <RollText text={link.label} />
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
