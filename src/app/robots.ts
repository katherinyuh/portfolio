import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/data";

export default function robots(): MetadataRoute.Robots {
  return {
    // Pages that should stay out of results (the resume hop, the bend demo) say so with noindex instead, which
    // crawlers can only see if they are allowed to fetch them.
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
