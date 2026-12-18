"use client";

import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { coverOf, gradientOf, isGif, videoOf } from "@/components/designs/carousel/cover";
import { projects, type CaseStudyBlock } from "@/lib/data";
import BeforeAfterSwitcher from "@/components/ui/BeforeAfterSwitcher";
import PhotoGallery from "@/components/ui/PhotoGallery";
import ImageFrame from "@/components/ui/ImageFrame";
import CardRow from "@/components/ui/CardRow";
import PersonaCards from "@/components/ui/PersonaCards";
import VideoFrame from "@/components/ui/VideoFrame";
import MediaRow from "@/components/ui/MediaRow";
import MentalModels from "@/components/ui/MentalModels";
import AnnotatedImage from "@/components/ui/AnnotatedImage";
import ClublyFilters from "@/components/ui/ClublyFilters";
import { LightboxProvider, useZoomable } from "@/components/ui/MediaLightbox";
import CountUpNumber from "@/components/ui/CountUpNumber";
import CaseStudyToc, { sectionId } from "@/components/ui/CaseStudyToc";
import { useMemo } from "react";

const fallbackCaseStudy: CaseStudyBlock[] = [
  { type: "text", label: "Overview", content: "What was the problem? Who were you designing for?" },
  { type: "text", label: "Research", content: "What did you learn? Interview insights, survey data, heuristic findings…" },
  { type: "text", label: "Process", content: "How did you explore the problem space? Wireframes, flows, iterations…" },
  { type: "text", label: "Solution", content: "What did you ship? Key design decisions and rationale…" },
  { type: "text", label: "Outcomes", content: "What changed? Metrics, feedback, learnings…" },
];

// Spacing between the parts of a case study, all in rem, mobile first and larger on desktop (md and up):
//   text ↔ pictures   1.25rem → 2rem
//   between sections  3.5rem  → 6rem   (a section starts at a text block with a label)
//   a big headline to a button, 1rem → 1.5rem; the button to the picture below it is the text-to-picture gap
const GAP_TEXT_MEDIA = "mb-5 md:mb-8";
// Padding round the hero picture on its gradient: 6% of the hero's width on every side, except where a project
// needs its own. Laminar's Insights mockup (1280 × 832) sits 3% from the top and bottom (the same as Clubly's window
// in its recording) and 10% from each side, which makes its hero exactly the shape of IBM's (1600 × 928).
// (Its gallery entry says 2000 × 1160, the cards' shape, so the hero takes the mockup's own shape here instead.)
const HERO_OVERRIDES: Record<string, { padding: string; ratio?: number }> = {
  "route-optimization": { padding: "px-[10%] py-[3%]", ratio: 1280 / 832 },
};
const GAP_SECTION = "mb-14 md:mb-24";

// The gap under a block, from what comes next.
function gapAfter(block: CaseStudyBlock, next?: CaseStudyBlock) {
  if (!next) return GAP_SECTION; // the end of the page
  if (next.type === "text" && next.label) return GAP_SECTION; // a new section
  return GAP_TEXT_MEDIA; // text and pictures (or pictures and pictures) within a section
}

// This would normally fetch from a CMS or MDX files
// For now it shows a structured template per project
export default function CaseStudyPage({
  params,
}: {
  params: { slug: string };
}) {
  return (
    <LightboxProvider>
      <CaseStudyContent params={params} />
    </LightboxProvider>
  );
}

// Click any picture or video in the case study and it pops out over the page, life-size; click the dimmed
// background (or press Escape) to close it again. Split out from the page so it can call useLightbox(), which
// only works inside the LightboxProvider above.
function CaseStudyContent({ params }: { params: { slug: string } }) {
  const project = projects.find((p) => p.slug === params.slug);
  const zoom = useZoomable();
  // The eyebrow labels, for the table of contents in the left margin.
  const tocLabels = useMemo(
    () =>
      (project?.caseStudy ?? fallbackCaseStudy).flatMap((b) => (b.type === "text" && b.label ? [b.label] : [])),
    [project]
  );

  if (!project) notFound();
  // The hero shows what the project's card on the homepage shows.
  const cover = coverOf(project);
  const video = videoOf(project);

  return (
    // Everything (title, text and pictures) sits in one column of a fixed width, so the pictures line up with the
    // edges of the text. The hero mockup alone breaks out of it (the wrapper clips the sliver a scrollbar would
    // otherwise push past the edge).
    <div className="w-full overflow-x-clip px-4 pb-10 md:px-16">
      <CaseStudyToc labels={tocLabels} slug={project.slug} />
      <div className="mx-auto w-full max-w-[680px]" data-toc-end>
      {/* Back to the projects on the homepage */}
      <Link
        href={`/?project=${project.slug}`}
        className="mb-6 inline-flex items-center gap-1 text-sm text-text-muted transition-colors hover:text-text-primary min-[1200px]:hidden"
      >
        <span aria-hidden>←</span> Back to works
      </Link>

      {/* Header */}
      <div
        className={project.liveUrl ? "mb-4 md:mb-6" : GAP_TEXT_MEDIA}
      >
        <h1 className="text-2xl font-serif font-medium text-text-primary leading-snug">
          {project.title}
        </h1>
      </div>

      {/* Live site link */}
      {project.liveUrl && (
        <div
          className={GAP_TEXT_MEDIA}
        >
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-none bg-slate-950 px-2 py-1 text-base text-slate-50 transition-colors hover:bg-slate-800"
          >
            View our live website
          </a>
        </div>
      )}

      {/* Hero: the same picture and looping recording as the project's card on the homepage, on the card's gradient.
          Wider than the column: on bigger screens it stops 136px from each edge, clear of the name and the nav in the
          pinned header (never narrower than the column); on phones it runs the full width of the screen. From 1200px
          up it stays in the column, clear of the table of contents in the left margin. Inside, the picture sits
          the same distance (6% of the hero's width) from every edge of the gradient. */}
      <div
        className={`relative ${GAP_TEXT_MEDIA} [--hw:100vw] min-[810px]:[--hw:max(100%,calc(100vw-272px))] min-[1200px]:[--hw:100%] mx-[calc((100%-var(--hw))/2)] w-[var(--hw)] bg-slate-100 bg-[image:var(--card-gradient)] dark:bg-[image:var(--card-gradient-dark)] ${cover.cover ? "" : HERO_OVERRIDES[project.slug]?.padding ?? "p-[6%]"}`}
        style={gradientOf(project)}
      >
        <div className="relative w-full" style={{ aspectRatio: HERO_OVERRIDES[project.slug]?.ratio ?? cover.ratio }}>
          {video && isGif(video) ? (
            // eslint-disable-next-line @next/next/no-img-element -- a GIF has to stay as it is to animate
            <img
              src={video}
              alt={cover.alt ?? project.title}
              {...zoom({ type: "image", src: video, alt: cover.alt ?? project.title })}
              className="absolute inset-0 block h-full w-full cursor-zoom-in object-contain"
            />
          ) : video ? (
            <video
              src={video}
              poster={cover.src}
              autoPlay
              loop
              muted
              playsInline
              {...zoom({ type: "video", src: video, alt: project.title })}
              className="absolute inset-0 block h-full w-full cursor-zoom-in object-contain"
            />
          ) : (
            <Image
              src={cover.src}
              alt={cover.alt ?? project.title}
              fill
              sizes="100vw"
              {...zoom({ type: "image", src: cover.src, alt: cover.alt ?? project.title })}
              className={`cursor-zoom-in ${cover.cover ? "object-cover" : "object-contain"}`}
              style={cover.cover ? { objectPosition: cover.position } : undefined}
            />
          )}
        </div>
      </div>

      {/* Timeline, role, team and (when set) outcomes, side by side under the mockup (stacked on phones).
          With outcomes there are four, so they sit two by two. */}
      <dl
        data-toc-start
        className={`grid grid-cols-1 gap-6 ${project.outcomes?.length ? "sm:grid-cols-2" : "sm:grid-cols-3"} ${GAP_TEXT_MEDIA}`}
      >
        {[
          { label: "Timeline", lines: project.timeline ? [project.timeline] : [] },
          { label: "Role", lines: ["Product Designer"] },
          { label: "Team", lines: project.team ?? [] },
          { label: "Outcomes", lines: project.outcomes ?? [] },
        ]
          .filter((item) => item.lines.length > 0)
          .map((item) => (
            <div key={item.label}>
              <dt className="mb-2 text-xs font-sans uppercase tracking-wider text-text-muted">{item.label}</dt>
              {item.lines.map((line) => (
                <dd key={line} className="text-base leading-7 text-text-primary">
                  {line}
                </dd>
              ))}
            </div>
          ))}
      </dl>

      {/* Case study sections */}
      {(project.caseStudy ?? fallbackCaseStudy).map((block, i, blocks) => {
        const gap = gapAfter(block, blocks[i + 1]);
        return block.type === "image" ? (
          <div
            key={i}
            className={`w-full aspect-video bg-surface-200 ${gap} flex items-center justify-center`}
          >
            <p className="text-xs text-text-muted">{block.caption}</p>
          </div>
        ) : block.type === "mentalModels" ? (
          <div
            key={i}
            className={`${gap} w-full`}
          >
            <MentalModels
              video={block.video}
              videoRatio={block.videoRatio}
              references={block.references}
            />
          </div>
        ) : block.type === "clublyFilters" ? (
          <div key={i} className={`${gap} w-full`}>
            <ClublyFilters />
          </div>
        ) : block.type === "annotatedImage" ? (
          <div key={i} className={`${gap} w-full`}>
            <AnnotatedImage
              src={block.src}
              alt={block.alt}
              width={block.width}
              height={block.height}
              title={block.title}
              annotations={block.annotations}
            />
          </div>
        ) : block.type === "photoGallery" ? (
          <div
            key={i}
            className={`${gap} w-full`}
          >
            <PhotoGallery items={block.items} />
          </div>
        ) : block.type === "closing" ? (
          <div key={i} className={`${gap} w-full`}>
            <p
              className="text-2xl font-serif font-medium leading-snug text-text-primary"
            >
              {block.text}
            </p>
          </div>
        ) : block.type === "imageFrame" ? (
          <div
            key={i}
            className={`${gap} w-full`}
          >
            <ImageFrame src={block.src} alt={block.alt} width={block.width} height={block.height} padding={block.padding} />
          </div>
        ) : block.type === "cards" ? (
          // The cards animate themselves when scrolled into view, so this wrapper stays still.
          <div key={i} className={`${gap} w-full`}>
            <CardRow items={block.items} />
          </div>
        ) : block.type === "personas" ? (
          <div key={i} className={`${gap} w-full`}>
            <PersonaCards items={block.items} />
          </div>
        ) : block.type === "video" ? (
          <div
            key={i}
            className={`${gap} w-full`}
          >
            <VideoFrame src={block.src} alt={block.alt} ratio={block.ratio} windowCorners={block.windowCorners} zoom={block.zoom} />
          </div>
        ) : block.type === "mediaRow" ? (
          <div
            key={i}
            className={`${gap} w-full`}
          >
            <MediaRow items={block.items} stacked={block.stacked} tightY={block.tightY} />
          </div>
        ) : block.type === "beforeAfter" ? (
          <div
            key={i}
            className={`${gap} w-full`}
          >
            <BeforeAfterSwitcher
              beforeImage={block.beforeImage}
              afterImage={block.afterImage}
              beforeVideo={block.beforeVideo}
              afterVideo={block.afterVideo}
              beforeLabel={block.beforeLabel}
              afterLabel={block.afterLabel}
              caption={block.caption}
              beforeRatio={block.beforeRatio}
              beforeNotes={block.beforeNotes}
              beforeNotesPosition={block.beforeNotesPosition}
              afterRatio={block.afterRatio}
              matchHeights={block.matchHeights}
              beforeHeight={block.beforeHeight}
            />
          </div>
        ) : (
          // Label, heading and writing stacked, the full width of the column, so the text lines up with the pictures.
          <section
            key={i}
            id={block.label ? sectionId(block.label) : undefined}
            className={`${gap} scroll-mt-[calc(var(--topbar-height)+2rem)] ${block.callout ? "bg-red-muted p-5 rounded-none" : ""}`}
          >
            {block.label && (
              <p className="text-xs font-sans text-text-muted uppercase tracking-wider mb-4">
                {block.label}
              </p>
            )}
            {block.heading && (
              <h3
                className={`text-xl font-medium leading-snug ${block.callout ? "text-red" : "text-text-primary"} ${block.content ? "mb-3" : ""}`}
              >
                {block.heading}
              </h3>
            )}
            {(Array.isArray(block.content) ? block.content : block.content ? [block.content] : []).map((paragraph, j) => {
              // A short line that is bold from start to end, with no full stop, is a sub-heading for the paragraph
              // after it. (A bold sentence that ends in a full stop is just a bold paragraph.)
              const subheading = (t: string) => /^\*\*[^*]+\*\*$/.test(t) && !/[.!?]\*\*$/.test(t);
              const isSubheading = subheading(paragraph);
              const heading = paragraph.slice(2, -2);
              return isSubheading ? (
                <h4 key={j} className={`text-base font-medium text-text-primary ${j > 0 ? "mt-3" : ""}`}>
                  {/\d/.test(heading) ? <CountUpNumber text={heading} /> : heading}
                </h4>
              ) : (
                <p
                  key={j}
                  className={`text-base ${block.callout ? "text-red" : "text-text-secondary"} ${project.caseStudy ? "" : "italic"} ${j > 0 ? "mt-3" : ""}`}
                >
                  {paragraph.split("**").map((part, k) =>
                    k % 2 === 1 ? (
                      <strong key={k} className="font-semibold dark:text-text-primary">
                        {/\d/.test(part) ? <CountUpNumber text={part} /> : part}
                      </strong>
                    ) : (
                      part
                    )
                  )}
                </p>
              );
            })}
          </section>
        );
      })}
      </div>
    </div>
  );
}
