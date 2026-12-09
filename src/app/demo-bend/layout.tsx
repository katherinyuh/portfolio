import type { Metadata } from "next";

// A test page for the card-bend effect: reachable by its address, but kept out of search results.
export const metadata: Metadata = { title: "Bend demo", robots: { index: false, follow: false } };

export default function DemoBendLayout({ children }: { children: React.ReactNode }) {
  return children;
}
