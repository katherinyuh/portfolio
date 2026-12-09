"use client";

import { notFound } from "next/navigation";
import Image from "next/image";
import { projects, type CaseStudyBlock } from "@/lib/data";
import BeforeAfterSwitcher from "@/components/ui/BeforeAfterSwitcher";
import PhotoGallery from "@/components/ui/PhotoGallery";
import ImageFrame from "@/components/ui/ImageFrame";
import CardRow from "@/components/ui/CardRow";
import VideoFrame from "@/components/ui/VideoFrame";
import MediaRow from "@/components/ui/MediaRow";
import MentalModels from "@/components/ui/MentalModels";
import { LightboxProvider, useZoomable } from "@/components/ui/MediaLightbox";
import CountUpNumber from "@/components/ui/CountUpNumber";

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

  if (!project) notFound();

  return (
    // Everything (title, text and pictures) sits in one column of a fixed width, so the pictures line up with the
    // edges of the text.
    <div className="w-full px-4 py-10 md:px-16">
      <div className="mx-auto w-full max-w-[53rem]">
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

      {/* Hero image (placeholder until the project has one) */}
      <div
        className={
          project.hero
            ? `relative ${GAP_TEXT_MEDIA} w-full bg-surface-200`
            : `relative w-full aspect-video bg-surface-200 ${GAP_TEXT_MEDIA} flex items-center justify-center overflow-hidden`
        }
        style={
          project.hero
            ? { aspectRatio: project.heroRatio ?? project.thumbnailRatio ?? 16 / 9 }
            : undefined
        }
      >
        {project.heroVideo ? (
          <video
            src={project.heroVideo.src}
            autoPlay
            loop
            muted
            playsInline
            {...zoom({ type: "video", src: project.heroVideo!.src, alt: project.title })}
            className="absolute block cursor-zoom-in"
            style={{
              left: `${project.heroVideo.box.x}%`,
              top: `${project.heroVideo.box.y}%`,
              width: `${project.heroVideo.box.w}%`,
              height: `${project.heroVideo.box.h}%`,
            }}
          />
        ) : project.hero ? (
          <Image
            src={project.hero}
            alt={project.title}
            fill
            sizes="(min-width: 1024px) 848px, 100vw"
            {...zoom({ type: "image", src: project.hero!, alt: project.title })}
            className="object-contain cursor-zoom-in"
          />
        ) : (
          <p className="text-xs text-text-muted">Add your hero image here</p>
        )}
      </div>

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
        ) : block.type === "video" ? (
          <div
            key={i}
            className={`${gap} w-full`}
          >
            <VideoFrame src={block.src} alt={block.alt} ratio={block.ratio} tightY={block.tightY} />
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
            />
          </div>
        ) : (
          // A section with a label or heading opens in two columns on wider screens, like a magazine spread: the
          // label and heading on the left, the writing beside them on the right. Plain text, with neither, keeps to
          // a comfortable reading width at the column's left edge.
          <section
            key={i}
            className={
              block.label || block.heading
                ? `${gap} grid gap-3 md:grid-cols-2 md:gap-x-10`
                : `${gap} max-w-prose`
            }
          >
            {(block.label || block.heading) && (
              <div>
                {block.label && (
                  <p className="text-xs font-sans text-text-muted uppercase tracking-wider mb-4">
                    {block.label}
                  </p>
                )}
                {block.heading && (
                  <h3
                    className="text-xl font-medium leading-snug text-text-primary"
                  >
                    {block.heading}
                  </h3>
                )}
              </div>
            )}
            <div>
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
                    className={`text-base text-text-secondary ${project.caseStudy ? "" : "italic"} ${j > 0 ? "mt-3" : ""}`}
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
            </div>
          </section>
        );
      })}
      </div>
    </div>
  );
}
