"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

/** The id a case study section gets from its eyebrow label, so the table of contents can link to it. */
export const sectionId = (label: string) =>
  "section-" +
  label
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * Table of contents for a case study: its eyebrow labels, fixed in the left margin on wide screens. The section
 * being read is dark, the rest muted; click one to jump to it.
 *
 * It sits at the top of the left column, level with the title, under the "Back to works" link (which moves here
 * from above the title on these screens), and stays there as you scroll. It fades out when the end of the case
 * study (`data-toc-end`) comes up, so it never sits on top of the footer.
 */
export default function CaseStudyToc({ labels, slug }: { labels: string[]; slug: string }) {
  const [active, setActive] = useState(0);
  const [shown, setShown] = useState(true);

  useEffect(() => {
    const update = () => {
      const vh = window.innerHeight;
      const end = document.querySelector("[data-toc-end]");
      const endBottom = end ? end.getBoundingClientRect().bottom : Infinity;
      setShown(endBottom > vh * 0.6);

      // The current section is the last one whose top has passed 35% of the way down the screen.
      let current = 0;
      labels.forEach((label, i) => {
        const el = document.getElementById(sectionId(label));
        if (el && el.getBoundingClientRect().top <= vh * 0.35) current = i;
      });
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [labels]);

  if (labels.length < 2) return null;

  return (
    <nav
      aria-label="On this page"
      className="fixed left-12 top-[114px] z-30 hidden w-[180px] transition-opacity duration-300 min-[1200px]:block"
      style={{ opacity: shown ? 1 : 0, pointerEvents: shown ? "auto" : "none" }}
    >
      {/* Back to this project's card in the homepage carousel. */}
      <Link
        href={`/?project=${slug}`}
        className="mb-6 inline-flex items-center gap-1 text-sm text-text-muted transition-colors hover:text-text-primary"
      >
        <span aria-hidden>←</span> Back to works
      </Link>
      <ul className="font-mono">
        {labels.map((label, i) => (
          <li key={label}>
            <a
              href={`#${sectionId(label)}`}
              aria-current={i === active ? "true" : undefined}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(sectionId(label))?.scrollIntoView({ behavior: "smooth", block: "start" });
                history.replaceState(null, "", `#${sectionId(label)}`);
              }}
              className={`block py-2 text-base leading-6 transition-colors duration-200 hover:text-text-primary ${
                i === active ? "text-text-primary" : "text-text-muted"
              }`}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
