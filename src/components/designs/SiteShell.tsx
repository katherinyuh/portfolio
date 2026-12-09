"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { TopBar } from "@/components/layout/TopBar";
// import { BarrelHero } from "./barrel/BarrelHero";
import { useDesign } from "./DesignContext";
import { Sidebar as LegacySidebar } from "./sidebar/Sidebar";
import { TopBar as LegacyTopBar } from "./sidebar/TopBar";
import { ViewProvider } from "./sidebar/ViewContext";
import { Sidebar as SidebarV2 } from "./sidebar-v2/Sidebar";
import { Sidebar as SidebarV3 } from "./sidebar-v3/Sidebar";
import { Footer as CarouselFooter, Header as CarouselHeader } from "./carousel/Header";

/** The page chrome (nav bars, sidebars) around every page, swapped out per design. */
export function SiteShell({ children }: { children: React.ReactNode }) {
  const { design } = useDesign();
  const pathname = usePathname();

  // Carousel sits on pure white rather than the usual off-white in light mode. The page background is drawn by the
  // layout, outside this shell, so the document is marked with the design and globals.css swaps the colour token.
  useEffect(() => {
    if (design !== "carousel") return;
    const root = document.documentElement;
    root.dataset.design = design;
    return () => {
      delete root.dataset.design;
    };
  }, [design]);

  // The orb footer shows under the Carousel's About and case study pages, but not its one-screen homepage.
  useEffect(() => {
    if (design !== "carousel" || pathname === "/") return;
    const root = document.documentElement;
    root.dataset.footer = "";
    return () => {
      delete root.dataset.footer;
    };
  }, [design, pathname]);

  if (design === "sidebar") {
    return (
      <ViewProvider>
        <LegacySidebar />
        <div className="lg:ml-[320px]">
          <LegacyTopBar />
          <main className="min-h-[calc(100vh-3rem)]">{children}</main>
        </div>
      </ViewProvider>
    );
  }

  if (design === "sidebar-v2") {
    return (
      <>
        {/* Barrel wall switched off for now - uncomment (and its import) to bring it back before the sidebar. */}
        {/* {pathname === "/" && <BarrelHero />} */}
        <SidebarV2 />
        <main className="min-h-screen lg:ml-80">{children}</main>
      </>
    );
  }

  if (design === "sidebar-v3") {
    return (
      <div className="lg:flex">
        <SidebarV3 />
        <main className="min-h-screen min-w-0 flex-1">{children}</main>
      </div>
    );
  }

  if (design === "carousel" || design === "wheel") {
    // Wheel borrows the carousel's header and clock. The homepage is one screen, so it runs up under the header;
    // other pages start below it.
    return (
      <>
        {/* The first Tab stop: hidden until focused, it lets keyboard users jump past the header to the page. */}
        <a
          href="#main"
          className="sr-only z-50 bg-slate-50 px-3 py-2 text-sm text-text-primary focus:not-sr-only focus:fixed focus:left-[15px] focus:top-[15px] min-[810px]:focus:left-[30px] min-[810px]:focus:top-[30px]"
        >
          Skip to content
        </a>
        <CarouselHeader />
        <main id="main" tabIndex={-1} className={`outline-none ${pathname === "/" ? "relative" : "min-h-screen pt-28"}`}>
          {children}
          {pathname === "/" && <CarouselFooter />}
        </main>
      </>
    );
  }

  return (
    <>
      <TopBar />
      {/* TopBar is fixed (not sticky) so it reserves no flow space - every page pads its own content down
          by the same amount instead, except the hero, which deliberately bleeds up underneath it so a
          transparent bar there shows the hero's own background instead of just the page's flat colour. */}
      <main className="min-h-screen pt-[var(--topbar-height)]">{children}</main>
    </>
  );
}
