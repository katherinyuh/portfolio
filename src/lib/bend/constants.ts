// Shared between the WebGL shader and the JS text-transform math, so the DOM text and the bent image agree.
// bendStart/strength below are no longer fixed - BendProvider now derives them every frame from scroll speed
// (see velocity.ts) and writes the result into the same tuning object useBendText already reads each frame.
// These two stay only as the "at rest" values and as the demo page's typed defaults.
export const BEND_START = 0.75;
export const BEND_STRENGTH = 0;
export const BEND_CURVE_POWER = 2.0;
export const BEND_RADIUS = 8;

/** Scroll speed (px/s, absolute) that reaches full bend force. Tune so a normal hard flick on a trackpad and a fast mouse wheel both reach ~1. */
export const BEND_MAX_VELOCITY = 3000;
/** Power applied to the 0-1 force curve (force = 1 - (1-raw)^power) - higher means medium scrolls already read as a noticeable bend. */
export const BEND_FORCE_CURVE_POWER = 2;
/** How fast the smoothed `bend` value rises toward a higher force, per 60fps frame - builds up in ~80-120ms. */
export const BEND_ATTACK = 0.25;
/** How fast `bend` falls back toward a lower force (usually 0) once scrolling stops, per 60fps frame - relaxes in ~0.4-0.6s. */
export const BEND_RELEASE = 0.08;
/** uBendStart at bend = 0 (rest) - doesn't visibly matter since strength is also 0 there, but keeps the uniform sane. */
export const BEND_START_REST = 0.75;
/** uBendStart at bend = 1 (max flick) - the curve starts higher up the window the harder the flick. */
export const BEND_START_MAX_FORCE = 0.5;
