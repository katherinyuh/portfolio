import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Analytics } from "@vercel/analytics/next";
import "@/styles/globals.css";
import { TopBar } from "@/components/layout/TopBar";
import { Footer } from "@/components/layout/Footer";
import { IntroScreen } from "@/components/ui/IntroScreen";
import { siteConfig } from "@/lib/data";

export const metadata: Metadata = {
  title: {
    default: siteConfig.name,
    template: `%s — ${siteConfig.name}`,
  },
  description: siteConfig.bio,
};

// Lets the browser match its own UI (scrollbars, mobile address bar) to the visitor's theme.
export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F4F5" },
    { media: "(prefers-color-scheme: dark)", color: "#08090A" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${GeistSans.variable} ${GeistMono.variable} font-sans`}>
        <IntroScreen />
        {/* The page sits over the footer and has a screen's height of room under it, so the footer is
          uncovered rather than scrolled to. */}
        <div className="relative z-10 mb-[100vh] min-h-screen bg-slate-50 [clip-path:inset(0)]">
          <TopBar />
          {/* TopBar is fixed (not sticky) so it reserves no flow space - every page pads its own content down
              by the same amount instead, except the hero, which deliberately bleeds up underneath it so a
              transparent bar there shows the hero's own background instead of just the page's flat colour. */}
          <main className="min-h-screen pt-[var(--topbar-height)]">{children}</main>
        </div>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
