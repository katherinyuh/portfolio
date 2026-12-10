import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Analytics } from "@vercel/analytics/next";
import "@/styles/globals.css";
import { DesignProvider } from "@/components/designs/DesignContext";
import { SiteShell } from "@/components/designs/SiteShell";
import { MotionProvider } from "@/components/MotionProvider";
import { Footer } from "@/components/layout/Footer";
// import { IntroScreen } from "@/components/ui/IntroScreen";
import { OrbLoader } from "@/components/ui/OrbLoader";
import { orbLoaderScript } from "@/lib/orbLoader";
import { siteConfig } from "@/lib/data";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} — ${siteConfig.role}`,
    template: `%s — ${siteConfig.name}`,
  },
  description: siteConfig.description,
  authors: [{ name: siteConfig.name, url: siteConfig.url }],
  alternates: { canonical: "/" },
  // The link preview picture comes from app/opengraph-image.tsx; Next adds it to every page.
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    locale: "en_US",
    url: "/",
    title: `${siteConfig.name} — ${siteConfig.role}`,
    description: siteConfig.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} — ${siteConfig.role}`,
    description: siteConfig.description,
  },
};

// Lets the browser match its own UI (scrollbars, mobile address bar) to the visitor's theme.
export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#08090A" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Marked as the Carousel from the server render, so its pure-white background is there on first paint.
    <html lang="en" data-design="carousel" suppressHydrationWarning>
      <body className={`${GeistSans.variable} ${GeistMono.variable} font-sans`}>
        {/* Marks the page before it paints when the orb loading screen has already played this visit. */}
        <script dangerouslySetInnerHTML={{ __html: orbLoaderScript }} />
        {/* The loading screen: the footer's orbs, first. */}
        <OrbLoader />
        <MotionProvider>
        <DesignProvider>
          {/* Loading-screen grid switched off for now - uncomment to bring it back. */}
          {/* <IntroScreen /> */}
          {/* The page sits over the footer and has a screen's height of room under it, so the footer is
            uncovered rather than scrolled to. The Carousel's homepage is one screen with no footer, so it drops that room
            too; its other pages (About, case studies) mark the page with data-footer and keep it. */}
          <div className="relative z-10 mb-[100vh] min-h-screen bg-slate-50 [clip-path:inset(0)] [:root[data-design=carousel]:not([data-footer])_&]:mb-0">
            <SiteShell>{children}</SiteShell>
          </div>
          <Footer />
        </DesignProvider>
        </MotionProvider>
        <Analytics />
      </body>
    </html>
  );
}
