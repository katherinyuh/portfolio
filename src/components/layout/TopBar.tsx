"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { projects } from "@/lib/data";

function Breadcrumb() {
  const pathname = usePathname();
  const crumb = "text-text-muted transition-colors hover:text-text-primary";

  if (pathname === "/about") return null;

  if (pathname.startsWith("/work/")) {
    const project = projects.find((p) => p.slug === pathname.split("/")[2]);
    return (
      <>
        <Link href="/" className={crumb}>
          Work
        </Link>
        <span className="text-text-muted">/</span>
        <span className="text-text-primary">{project?.company ?? "Case study"}</span>
      </>
    );
  }

  return null;
}

export function TopBar() {
  return (
    <header className="sticky top-0 z-30 flex h-12 items-center bg-slate-50 px-6 text-sm lg:px-12">
      <nav className="flex items-center gap-2" aria-label="Breadcrumb">
        <Breadcrumb />
      </nav>
    </header>
  );
}
