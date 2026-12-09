import type { Metadata } from "next";
import { projects, siteConfig } from "@/lib/data";

// The case study page is a client component, so each project's title and description are set here.
export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const project = projects.find((p) => p.slug === params.slug);
  if (!project) return {};

  const title = `${project.title} (${project.company})`;
  const url = `/work/${project.slug}`;
  // Setting openGraph here replaces the site-wide one, so the shared preview picture is named again.
  const images = [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${siteConfig.name}, ${siteConfig.role}` }];
  return {
    title,
    description: project.description,
    alternates: { canonical: url },
    openGraph: { type: "article", title: `${title} — ${siteConfig.name}`, description: project.description, url, images },
    twitter: { card: "summary_large_image", title: `${title} — ${siteConfig.name}`, description: project.description, images },
    // A project without its case study yet only shows placeholder text, so keep it out of search results.
    robots: project.comingSoon ? { index: false } : undefined,
  };
}

export default function WorkLayout({ children }: { children: React.ReactNode }) {
  return children;
}
