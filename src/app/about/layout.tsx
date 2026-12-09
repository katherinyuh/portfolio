import type { Metadata } from "next";
import { siteConfig } from "@/lib/data";

// The page itself is a client component, so its title and description live here.
const description = `More about ${siteConfig.name}, a product designer studying Cognitive Science at UC Davis.`;

export const metadata: Metadata = {
  title: "About",
  description,
  alternates: { canonical: "/about" },
  openGraph: { title: `About — ${siteConfig.name}`, description, url: "/about" },
  twitter: { card: "summary_large_image", title: `About — ${siteConfig.name}`, description },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
