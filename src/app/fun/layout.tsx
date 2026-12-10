import type { Metadata } from "next";
import { siteConfig } from "@/lib/data";

const description = `Side projects and hackathon work by ${siteConfig.name}.`;

export const metadata: Metadata = {
  title: "Fun",
  description,
  alternates: { canonical: "/fun" },
  openGraph: { title: `Fun — ${siteConfig.name}`, description, url: "/fun" },
  twitter: { card: "summary_large_image", title: `Fun — ${siteConfig.name}`, description },
};

export default function FunLayout({ children }: { children: React.ReactNode }) {
  return children;
}
