import type { CSSProperties } from "react";
import type { Project } from "@/lib/data";
import { galleryOf } from "@/components/ui/ProjectCard";

type Picture = ReturnType<typeof galleryOf>[number];

// Carousel and Wheel show the first frame of a project's recording where it has one (the whole VS Code window for
// IBM, rather than the cropped Figma export the other layouts use), so when the Carousel fades the recording in
// over it, the two line up exactly in shape and colour.
const COVERS: Record<string, Picture> = {
  ibm: { src: "/images/ibm-z-open-editor-start.png", alt: "IBM Z Open Editor in VS Code", ratio: 3804 / 2350 },
  clubly: { src: "/images/clubly-card-start.png", alt: "Clubly's Events page, with the Create button", ratio: 1378 / 798 },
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

// A fine film grain to lay over a gradient: a tile of noise as see-through specks, light ones for light mode and dark
// ones for dark mode.
const grain = (rgb: string) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 ${rgb[0]} 0 0 0 0 ${rgb[1]} 0 0 0 0 ${rgb[2]} 0 0 0 -1.1 .52'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
const GRAIN_LIGHT = grain("111");
const GRAIN_DARK = grain("000");

// A soft gradient behind each project's card in the Carousel, drawn from the project's own colours, with a deeper
// version for dark mode.
const GRADIENTS: Record<string, { light: string; dark: string }> = {
  ibm: {
    light: "linear-gradient(135deg, #DCE6FF 0%, #F1F4FF 100%)", // IBM blue
    dark: "linear-gradient(135deg, #14244A 0%, #1B1E2B 100%)",
  },
  clubly: {
    // A grainy blur in Clubly's periwinkle and peach: pale at the top, an orange band across the middle, and deep
    // periwinkle pooling in the bottom-left corner
    light: [
      GRAIN_LIGHT,
      "radial-gradient(60% 55% at 88% 8%, #FBEDE2 0%, rgb(251 237 226 / 0) 100%)",
      "radial-gradient(45% 38% at 96% 92%, #F9DCC4 0%, rgb(249 220 196 / 0) 100%)",
      "radial-gradient(55% 22% at 18% 34%, #D7D2F4 0%, rgb(215 210 244 / 0) 100%)",
      "radial-gradient(90% 26% at 35% 55%, #EFA676 0%, rgb(239 166 118 / 0) 100%)",
      "radial-gradient(65% 55% at 10% 100%, #3F318F 0%, rgb(63 49 143 / 0) 100%)",
      "linear-gradient(165deg, #E7E2F6 0%, #CFC7EF 30%, #E9B48C 52%, #8F80D2 74%, #5C4DB3 100%)",
    ].join(", "),
    dark: [
      GRAIN_DARK,
      "radial-gradient(60% 55% at 88% 8%, #3A2E4E 0%, rgb(58 46 78 / 0) 100%)",
      "radial-gradient(90% 26% at 35% 55%, #6A3E24 0%, rgb(106 62 36 / 0) 100%)",
      "radial-gradient(65% 55% at 10% 100%, #140F33 0%, rgb(20 15 51 / 0) 100%)",
      "linear-gradient(165deg, #2A2540 0%, #2C2550 35%, #4A3020 55%, #251E4A 78%, #15112E 100%)",
    ].join(", "),
  },
  "route-optimization": {
    light: "linear-gradient(135deg, #DDF4E5 0%, #E4F2FF 100%)", // Laminar's green into its blue
    dark: "linear-gradient(135deg, #12301F 0%, #12253A 100%)",
  },
  "benevolent-bandwidth": {
    light: "linear-gradient(135deg, #F5F3EE 0%, #D5F2E8 100%)", // warm cream into Benevolent Bandwidth's mint
    dark: "linear-gradient(135deg, #22221F 0%, #133029 100%)",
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
  clubly: "/videos/clubly-card.mp4",
  "route-optimization": "/videos/laminar-warning-dropdown.mp4",
};

/** The recording a project's Carousel card plays, if it has one. */
export const videoOf = (project: Project): string | undefined => VIDEOS[project.slug];
