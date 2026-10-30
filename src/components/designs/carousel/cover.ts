import type { CSSProperties } from "react";
import type { Project } from "@/lib/data";
import { galleryOf } from "@/components/ui/ProjectCard";

type Picture = ReturnType<typeof galleryOf>[number];

// Carousel and Wheel show the first frame of a project's recording where it has one (the whole VS Code window for
// IBM, rather than the cropped Figma export the other layouts use), so when the Carousel fades the recording in
// over it, the two line up exactly in shape and colour.
const COVERS: Record<string, Picture> = {
  ibm: { src: "/images/ibm-z-open-editor-start.png", alt: "IBM Z Open Editor in VS Code", ratio: 3804 / 2350 },
  clubly: { src: "/images/clubly-video-start.png", alt: "Clubly's Events page, with the Create button", ratio: 1378 / 798 },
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

// A soft gradient behind each project's card in the Carousel, drawn from the project's own colours, with a deeper
// version for dark mode.
const GRADIENTS: Record<string, { light: string; dark: string }> = {
  ibm: {
    light: "linear-gradient(135deg, #DCE6FF 0%, #F1F4FF 100%)", // IBM blue
    dark: "linear-gradient(135deg, #14244A 0%, #1B1E2B 100%)",
  },
  clubly: {
    light: "linear-gradient(135deg, #E2E2F4 0%, #FCEBD3 100%)", // Clubly's periwinkle into its peach
    dark: "linear-gradient(135deg, #25253D 0%, #3A2C1E 100%)",
  },
  "route-optimization": {
    light: "linear-gradient(135deg, #DDF4E5 0%, #E4F2FF 100%)", // Laminar's green into its blue
    dark: "linear-gradient(135deg, #12301F 0%, #12253A 100%)",
  },
  "benevolent-bandwidth": {
    light: "linear-gradient(135deg, #D5F2E8 0%, #F5F3EE 100%)", // Benevolent Bandwidth's mint
    dark: "linear-gradient(135deg, #133029 0%, #22221F 100%)",
  },
};

/** CSS custom properties giving a project's card gradient (`--card-gradient` / `--card-gradient-dark`), if it has one. */
export const gradientOf = (project: Project) => {
  const g = GRADIENTS[project.slug];
  return g ? ({ "--card-gradient": g.light, "--card-gradient-dark": g.dark } as CSSProperties) : undefined;
};

// A short screen recording the Carousel loops on a project's card while it's in the middle, in place of its still.
const VIDEOS: Record<string, string> = {
  ibm: "/videos/ibm-z-open-editor.mp4",
  clubly: "/videos/clubly-hero.mp4", // the case study's opening recording: Create, the form filling in, the result
  "route-optimization": "/videos/laminar-warning-dropdown.mp4",
};

/** The recording a project's Carousel card plays, if it has one. */
export const videoOf = (project: Project): string | undefined => VIDEOS[project.slug];
