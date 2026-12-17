"use client";

import { useEffect, useState } from "react";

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
 * It fades in once the hero (which spans the margin) has scrolled away - from the element marked
 * `data-toc-start` - and out again when the end of the case study (`data-toc-end`) comes up, so it never sits on
 * top of the hero or the footer.
 */
export default function CaseStudyToc({ labels }: { labels: string[] }) {
  const [active, setActive] = useState(0);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const update = () => {
      const vh = window.innerHeight;
      const start = document.querySelector("[data-toc-start]");
      const end = document.querySelector("[data-toc-end]");
      const startTop = start ? start.getBoundingClientRect().top : 0;
      const endBottom = end ? end.getBoundingClientRect().bottom : Infinity;
      setShown(startTop < vh * 0.5 && endBottom > vh * 0.6);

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
      className="fixed left-12 top-1/2 z-30 hidden w-[180px] -translate-y-1/2 transition-opacity duration-300 min-[1200px]:block"
      style={{ opacity: shown ? 1 : 0, pointerEvents: shown ? "auto" : "none" }}
    >
      <ul>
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
              className={`block py-1 text-base leading-6 transition-colors duration-200 hover:text-text-primary ${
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
