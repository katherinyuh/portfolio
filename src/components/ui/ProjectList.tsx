"use client";

import { Project } from "@/lib/data";
import { ProjectGridCard } from "@/components/ui/ProjectGridCard";

// The IBM case study leads the grid, then Laminar and Clubly swap places; everything else keeps the order
// it's listed in below.
export function ProjectList({ projects }: { projects: Project[] }) {
  const ordered = [...projects].sort((a, b) => (a.slug === "ibm" ? -1 : b.slug === "ibm" ? 1 : 0));
  const laminarIndex = ordered.findIndex((p) => p.company === "Laminar");
  const clublyIndex = ordered.findIndex((p) => p.slug === "clubly");
  if (laminarIndex !== -1 && clublyIndex !== -1) {
    [ordered[laminarIndex], ordered[clublyIndex]] = [ordered[clublyIndex], ordered[laminarIndex]];
  }

  // Each column stacks independently (rather than a single CSS grid sharing row tracks across both columns),
  // so a taller card in one column never throws off the other column's own 48px rhythm.
  const column1 = ordered.filter((_, i) => i % 2 === 0);
  const column2 = ordered.filter((_, i) => i % 2 === 1);

  return (
    <div id="projects" className="mx-auto w-full px-16 py-16">
      <div className="flex flex-col gap-12 sm:hidden">
        {ordered.map((project, i) => (
          <ProjectGridCard key={project.id} project={project} index={i} />
        ))}
      </div>
      {/* data-bend-bounds: BendProvider measures this element's own width (the cards' content width, not
          the page's outer px-16 padding) to work out how far the grid's edges are from the window's own
          edges - what a bend of 1 needs to stretch by to land exactly on them. */}
      <div data-bend-bounds className="hidden w-full gap-x-12 sm:grid sm:grid-cols-2">
        <div className="flex flex-col gap-12">
          {column1.map((project, i) => (
            <ProjectGridCard key={project.id} project={project} index={i * 2} />
          ))}
        </div>
        <div className="flex flex-col gap-12">
          {column2.map((project, i) => (
            <ProjectGridCard key={project.id} project={project} index={i * 2 + 1} />
          ))}
        </div>
      </div>
    </div>
  );
}
