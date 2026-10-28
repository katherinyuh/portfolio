/**
 * Every tunable in one place. The simulation values, colour timing and colour strength are copied from the
 * auracursor.framer.website reference's own source, so the trail behaves the same: one broad, soft,
 * continuous shape per stroke whose colours blend into each other. Change them only on purpose.
 */
export const FLUID_CONFIG = {
  SIM_RESOLUTION: 128,
  DYE_RESOLUTION: 1440,
  DENSITY_DISSIPATION: 3.5,
  VELOCITY_DISSIPATION: 2,
  PRESSURE: 0.1,
  PRESSURE_ITERATIONS: 20,
  CURL: 3,
  SPLAT_RADIUS: 0.2,
  SPLAT_FORCE: 6000,
  SHADING: true,
  /** How often the pointer's colour changes, per second (an accumulator fills at this rate; each time it fills
   * a fresh colour is picked). The fast changes are what blend one stroke into a single gradient. */
  COLOR_UPDATE_SPEED: 10,

  /** true = a random colour from FLUID_PALETTE on each colour change (the site's colours, the default);
   * false = a random, fully saturated rainbow hue instead (the reference's look - much brighter). */
  PALETTE: true,

  /** Every splat colour is scaled by this - 0.85 on a light page, 0.15 on a dark one (the reference's values). */
  COLOR_STRENGTH_LIGHT: 0.85,
  COLOR_STRENGTH_DARK: 0.15,

  /** "behind" sits under the main content (default); "front" sits above everything. */
  layer: "behind" as "behind" | "front",

  /** How long, in ms, with no pointer movement or click before the animation loop pauses - by then the dye
   * has fully dissipated (at DENSITY_DISSIPATION 3.5 it's under 0.1% after 2s), so pausing changes nothing visible. */
  IDLE_PAUSE_MS: 2000,

  /** Resting glow (site-specific, not in the reference): while the mouse sits still over the hero, a faint dot
   * of colour gently pulses right under the pointer. Moving the mouse takes over immediately. */
  AMBIENT_ENABLED: true,
  /** How long, in ms, the mouse has to be still before the resting glow starts. */
  AMBIENT_DELAY_MS: 1200,
  /** How long, in ms, the glow takes to fade up to full strength once it starts (so it never pops in). */
  AMBIENT_RAMP_MS: 1500,
  /** How many times per second the glow pulses (brightens and fades back). */
  AMBIENT_PULSES_PER_SECOND: 0.6,
  /** Size of the glow relative to a normal cursor splat - lower = a smaller, tighter dot. */
  AMBIENT_SIZE: 0.35,
  /** How much the glow dims at the low point of each pulse (0 = steady, 1 = fades out completely). */
  AMBIENT_PULSE_DEPTH: 0.7,
  /** How much colour the glow adds, relative to a mouse splat - the "fainter vs stronger" knob for it. */
  AMBIENT_DYE_MULTIPLIER: 0.012,
  /** How fast the resting dot moves around the colour wheel, in full turns per second. It can't use the
   * trail's 10-per-second random colours: piled up in one spot those average out to a muddy mix. */
  AMBIENT_HUE_TURNS_PER_SECOND: 0.08,
};

/**
 * The site's own colours (the default): its --red accent, a warm amber, a turquoise as red's complement for
 * some cool variety, and a light blush rose. Each colour change in a stroke picks one at random. Hex.
 */
export const FLUID_PALETTE: string[] = [
  "#B22222", // --red, the site's accent
  "#D18F2E", // amber
  "#38ADA3", // turquoise
  "#CC807A", // blush rose
];
