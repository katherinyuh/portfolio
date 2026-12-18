import type { CSSProperties } from "react";
import type { Project } from "@/lib/data";
import { galleryOf } from "@/components/ui/ProjectCard";

type Picture = ReturnType<typeof galleryOf>[number];

// Carousel and Wheel show the first frame of a project's recording where it has one (the whole VS Code window for
// IBM, rather than the cropped Figma export the other layouts use), so when the Carousel fades the recording in
// over it, the two line up exactly in shape and colour.
const COVERS: Record<string, Picture> = {
  // The walkthrough video has its own background round the window, so it fills the card edge to edge.
  ibm: { src: "/images/ibm-walkthrough-v8-start.png", alt: "IBM Z Open Editor in VS Code", ratio: 1600 / 928, cover: true },
  clubly: { src: "/images/clubly-card-v7-start.png", alt: "Clubly's Events page, with the Create button", ratio: 1600 / 928, cover: true },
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
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 ${rgb[0]} 0 0 0 0 ${rgb[1]} 0 0 0 0 ${rgb[2]} 0 0 0 -1.1 .4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
const GRAIN_LIGHT = grain("111");
const GRAIN_DARK = grain("000");

// A soft gradient behind each project's card in the Carousel, drawn from the project's own colours, with a deeper
// version for dark mode (Insights and Benevolent Bandwidth keep their light colours).
const GRADIENTS: Record<string, { light: string; dark: string }> = {
  ibm: {
    light: "linear-gradient(135deg, #DCE6FF 0%, #F1F4FF 100%)", // IBM blue
    dark: "linear-gradient(135deg, #14244A 0%, #1B1E2B 100%)",
  },
  clubly: {
    // A grainy blur in Clubly's periwinkle and peach: pale at the top, a soft orange band across the middle, and
    // periwinkle pooling in the bottom-left corner
    light: [
      GRAIN_LIGHT,
      "radial-gradient(70% 65% at 88% 8%, #FDF3EB 0%, rgb(253 243 235 / 0) 100%)",
      "radial-gradient(55% 50% at 96% 92%, #FBE6D4 0%, rgb(251 230 212 / 0) 100%)",
      "radial-gradient(65% 35% at 18% 34%, #E3DFF8 0%, rgb(227 223 248 / 0) 100%)",
      "radial-gradient(100% 40% at 35% 55%, #F7CDAB 0%, rgb(247 205 171 / 0) 100%)",
      "radial-gradient(80% 70% at 10% 100%, #9488DA 0%, rgb(148 136 218 / 0) 100%)",
      "linear-gradient(165deg, #EEEAF9 0%, #DDD7F4 30%, #F4D4BB 52%, #C6BDEE 76%, #ABA0E2 100%)",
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
    dark: "linear-gradient(135deg, #DDF4E5 0%, #E4F2FF 100%)", // the same as light: it keeps its pale colours in dark mode
  },
  "benevolent-bandwidth": {
    light: "linear-gradient(135deg, #F5F3EE 0%, #D5F2E8 100%)", // warm cream into Benevolent Bandwidth's mint
    dark: "linear-gradient(135deg, #F5F3EE 0%, #D5F2E8 100%)", // the same as light: it keeps its pale colours in dark mode
  },
};

/** CSS custom properties giving a project's card gradient (`--card-gradient` / `--card-gradient-dark`), if it has one. */
export const gradientOf = (project: Project) => {
  const g = GRADIENTS[project.slug];
  return g ? ({ "--card-gradient": g.light, "--card-gradient-dark": g.dark } as CSSProperties) : undefined;
};

// A short screen recording the Carousel loops on a project's card while it's in the middle, in place of its still.
const VIDEOS: Record<string, string> = {
  ibm: "/videos/ibm-walkthrough-v9.mp4", // the walkthrough with an intro (IBM logo on the mock-up's lavender gradient, then VS Code slides up) and an outro back to the logo
  clubly: "/videos/clubly-card-v9.mp4",
  "route-optimization": "/videos/laminar-warning-dropdown.mp4",
};

/** The recording a project's Carousel card plays, if it has one (a video, or a GIF shown as an image). */
export const videoOf = (project: Project): string | undefined => VIDEOS[project.slug];

/** Whether a project's recording is a GIF, which is shown with an image tag rather than a video player. */
export const isGif = (src: string) => src.endsWith(".gif");
