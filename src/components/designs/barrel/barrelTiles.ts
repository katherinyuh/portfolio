/** One picture on the barrel wall. */
export type BarrelTile = {
  src: string;
  alt: string;
  /** "screen" tiles sit on white; "sketch" tiles (sketches, wireframes, sticky notes) on the beige paper tone. */
  type: "screen" | "sketch";
  /** Width / height of the picture. Defaults to 4:3. */
  ratio?: number;
  /** Set this to fly the tile onto that case study's card when the wall clears. For a seamless landing, use the
   *  card's own cover picture as `src`. Tiles without one fade out. */
  caseStudySlug?: string;
};

/**
 * The wall's tiles, in the order they're placed: each one goes into whichever column is shortest so far,
 * starting from the middle column, so the first few land front and centre. Phones only show the first 8.
 *
 * The four case-study tiles use the real card covers. Everything in /images/barrel/ is a labeled
 * placeholder - swap `src` (and `ratio`) for your own process work.
 */
export const barrelTiles: BarrelTile[] = [
  { src: "/images/ibm-card-figma.png", alt: "IBM Z Open Editor case study cover", type: "screen", ratio: 1600 / 1197, caseStudySlug: "ibm" },
  { src: "/images/clubly-card-v2.webp", alt: "Clubly event discovery screens", type: "screen", ratio: 2000 / 1160, caseStudySlug: "clubly" },
  { src: "/images/laminar/insights.svg", alt: "Laminar insights dashboard", type: "screen", ratio: 2000 / 1160, caseStudySlug: "route-optimization" },
  // PLACEHOLDER: replace with real process work
  { src: "/images/barrel/onboarding-sketches.svg", alt: "Hand sketches of the Clubly onboarding flow", type: "sketch", ratio: 4 / 5 },
  // PLACEHOLDER
  { src: "/images/barrel/affinity-map.svg", alt: "Sticky-note affinity map from user interviews", type: "sketch", ratio: 1 },
  { src: "/images/benevolent-bandwidth-card.svg", alt: "Benevolent Bandwidth project cover", type: "screen", ratio: 1440 / 835, caseStudySlug: "benevolent-bandwidth" },
  // PLACEHOLDER
  { src: "/images/barrel/editor-wireframes.svg", alt: "Wireframes for the IBM editor panels", type: "sketch", ratio: 4 / 3 },
  // PLACEHOLDER
  { src: "/images/barrel/design-system.svg", alt: "Design system button and input components", type: "screen", ratio: 4 / 3 },
  // PLACEHOLDER
  { src: "/images/barrel/dashboard-napkin.svg", alt: "Napkin sketch of the Laminar dashboard", type: "sketch", ratio: 3 / 4 },
  // PLACEHOLDER
  { src: "/images/barrel/mobile-screens.svg", alt: "Clubly mobile screens", type: "screen", ratio: 5 / 4 },
  // PLACEHOLDER
  { src: "/images/barrel/user-flow.svg", alt: "User flow diagram", type: "sketch", ratio: 4 / 3 },
  // PLACEHOLDER
  { src: "/images/barrel/research-wall.svg", alt: "Research synthesis wall of sticky notes", type: "sketch", ratio: 5 / 4 },
  // PLACEHOLDER
  { src: "/images/barrel/journey-map.svg", alt: "Journey map sketch", type: "sketch", ratio: 5 / 4 },
];
