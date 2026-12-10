/** Shared motion values, so the site's animations feel like one family. */

/** Strong ease-out: quick start, soft landing. For things entering the screen or reacting to a click. */
export const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/** Durations in seconds. Leaving is a little quicker than arriving, so closing never feels slow. */
export const DURATION = {
  enter: 0.2,
  exit: 0.15,
  /** Gentle page-load fades, e.g. the About page's sections. */
  reveal: 0.4,
} as const;
