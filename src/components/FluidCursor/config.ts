/**
 * Every tunable in one place. Simulation defaults match the fluidcursorv2.framer.website reference; the
 * palette and uOpacity were chosen to suit this portfolio specifically (see below).
 */
export const FLUID_CONFIG = {
  SIM_RESOLUTION: 128,
  DYE_RESOLUTION: 1024,
  DYE_RESOLUTION_MOBILE: 512,
  DENSITY_DISSIPATION: 3.5,
  VELOCITY_DISSIPATION: 2,
  PRESSURE: 0.1,
  PRESSURE_ITERATIONS: 20,
  CURL: 3,
  SPLAT_RADIUS: 0.2,
  SPLAT_FORCE: 6000,
  SHADING: true,

  /** How many palette-widths a colour travels per second - a full step to the next colour takes ~1/this seconds. */
  COLOR_UPDATE_SPEED: 1.1,

  /** How much bigger a click/tap burst's velocity and dye are than an ordinary drag splat. Keep
   * DYE_INTENSITY * CLICK_DYE_MULTIPLIER * (palette's brightest channel, ~0.98) comfortably under 1 - go much
   * past that and the pressure solve goes unstable (NaN spreads through the whole sim via the Jacobi
   * iterations, which then reads back as nothing everywhere, not just an overbright splat). */
  CLICK_FORCE_MULTIPLIER: 6,
  CLICK_DYE_MULTIPLIER: 1.8,

  /** Global opacity of the whole effect over the page - the knob to reach for first when tuning "subtle" vs "dramatic". */
  uOpacity: 0.75,

  /** How saturated the injected dye is before the sim's own additive accumulation builds it up further. At
   * lower values a single pass of the cursor barely clears ~10-15% alpha, which over an off-white page reads
   * as pale grey rather than as colour - this needs to be high enough that even one pass is clearly tinted. */
  DYE_INTENSITY: 0.45,

  /** "behind" sits under the main content (default); "front" sits above everything, below nothing. */
  layer: "behind" as "behind" | "front",

  /** 'normal' alpha-blends the ink over the page; 'multiply' instead darkens whatever is underneath it. */
  blendMode: "normal" as "normal" | "multiply",

  /** Caps devicePixelRatio for the simulation canvas - the fluid doesn't need true retina density to look good. */
  MAX_DPR: 1.5,

  /** How long, in ms, with no pointer movement or click before the RAF loop pauses (the dye has fully dissipated by then at the dissipation values above). */
  IDLE_PAUSE_MS: 2000,
};

/**
 * Cool pastels, deliberately apart from the site's red accent rather than echoing it - a calm contrast against
 * the warm off-white page. Ordered so the colour walk moves between neighbouring hues (lavender -> periwinkle
 * -> sky -> mint). Each is kept clearly saturated: muted tones read as grey once the sim's own dilution (see
 * DYE_INTENSITY) thins them out. RGB, 0-1.
 */
export const FLUID_PALETTE: [number, number, number][] = [
  [0.655, 0.545, 0.98], // lavender #A78BFA
  [0.486, 0.549, 0.973], // periwinkle #7C8CF8
  [0.357, 0.71, 0.941], // sky blue #5BB5F0
  [0.373, 0.831, 0.753], // mint #5FD4C0
];
