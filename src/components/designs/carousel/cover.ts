import type { Project } from "@/lib/data";
import { galleryOf } from "@/components/ui/ProjectCard";

type Picture = ReturnType<typeof galleryOf>[number];

// Carousel and Wheel show the whole VS Code window for IBM, inset in its frame, rather than the cropped Figma
// export the other layouts use.
const COVERS: Record<string, Picture> = {
  ibm: { src: "/images/ibm-card-v2.png", alt: "IBM Z Open Editor in VS Code", ratio: 1379 / 800 },
};

// The order Carousel and Wheel list the projects in, by slug; any not named here follow in their usual order.
const ORDER = ["ibm", "clubly", "route-optimization", "benevolent-bandwidth"];
const rank = (project: Project) => {
  const i = ORDER.indexOf(project.slug);
  return i === -1 ? ORDER.length : i;
};

/** The projects in the order Carousel and Wheel list them. */
export const inOrder = (projects: Project[]) => [...projects].sort((a, b) => rank(a) - rank(b));

/** The picture a project's card shows in the Carousel and Wheel layouts. */
export const coverOf = (project: Project): Picture => COVERS[project.slug] ?? galleryOf(project)[0];
