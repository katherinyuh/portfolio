"use client";

import { Project } from "@/lib/data";
import { ProjectGridCard } from "@/components/ui/ProjectGridCard";

// The IBM case study leads the grid; every other project keeps the order it's listed in below.
export function ProjectList({ projects }: { projects: Project[] }) {
  const ordered = [...projects].sort((a, b) => (a.slug === "ibm" ? -1 : b.slug === "ibm" ? 1 : 0));

  return (
    // Columns, not a grid: each card keeps its own height instead of every row matching its tallest card, so
    // the two columns cascade independently, like a masonry wall.
    <div className="columns-1 gap-x-8 px-6 py-8 sm:columns-2 lg:px-12">
      {ordered.map((project, i) => (
        <div key={project.id} className="mb-12 break-inside-avoid">
          <ProjectGridCard project={project} index={i} />
        </div>
      ))}
    </div>
  );
}
