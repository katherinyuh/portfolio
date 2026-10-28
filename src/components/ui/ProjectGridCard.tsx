"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Project } from "@/lib/data";
import { CardVideo } from "@/components/ui/CardVideo";
import { CompanyName } from "@/components/ui/CompanyName";
import { galleryOf } from "@/components/ui/ProjectCard";
import { BendImage } from "@/components/bend/BendImage";

/**
 * One project in the two-column grid: the company logo and year, the title, its subtitle, then the picture
 * below all of it. Click anywhere on the card to open the case study; the picture plays the project's demo clip
 * while it's hovered.
 */
export function ProjectGridCard({
  project,
  index,
  coverRatio,
}: {
  project: Project;
  index: number;
  /** Overrides the cover picture's own shape (width / height), e.g. to line its height up with another card's. */
  coverRatio?: number;
}) {
  const router = useRouter();
  const soon = !!project.comingSoon;
  const cover = galleryOf(project)[0];
  const hasClip = !!project.video && !soon;

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
      className={`group ${soon ? "" : "cursor-pointer"}`}
      // lets the barrel hero find this card's picture to land its tile on
      data-project-card={project.slug}
      // the mouse circle turns into these words over the card
      data-cursor-label={soon ? "Coming soon" : "View"}
      onClick={soon ? undefined : () => router.push(`/work/${project.slug}`)}
    >
      <BendImage
        src={cover.src}
        alt={cover.alt ?? project.title}
        radius={0}
        // A reshaped frame shows the whole picture inside it rather than cropping it to the new shape.
        fit={cover.cover && !coverRatio ? "cover" : "contain"}
        position={cover.position}
        padding={cover.cover ? 0 : 16}
        className="relative w-full overflow-hidden"
        style={{ aspectRatio: `${coverRatio ?? cover.ratio}` }}
        imgClassName={hasClip ? "transition-opacity duration-200 group-hover:opacity-0" : undefined}
      >
        {hasClip && <CardVideo src={project.video!} label={project.title} />}
      </BendImage>

      <div className="mb-2 mt-4 flex items-center gap-3 text-base text-text-muted">
        <CompanyName project={project} />
        <span aria-hidden className="h-4 w-px bg-surface-300" />
        <span className="font-mono">{project.year}</span>
      </div>
      <h3
        className={`text-lg font-serif font-medium leading-snug text-text-primary ${
          soon ? "" : "transition-colors group-hover:text-red"
        }`}
      >
        {soon ? (
          project.title
        ) : (
          <Link href={`/work/${project.slug}`} onClick={(e) => e.stopPropagation()}>
            {project.title}
          </Link>
        )}
      </h3>
      <p className="mt-2 text-base leading-relaxed text-text-muted">{project.description}</p>
    </motion.article>
  );
}
