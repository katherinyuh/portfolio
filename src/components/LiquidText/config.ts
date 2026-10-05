/**
 * Every knob for the liquid-distortion effect, gathered in one place so they're easy to retune by eye. Sized
 * in actual pixels (not fractions of the text box) since this runs over small, fixed-size body text rather
 * than a giant hero heading - a fraction-of-width value would barely move a 16px letter.
 */
export const LIQUID_CONFIG = {
  /** How far from the cursor the flow map still picks up velocity, in px. */
  radiusPx: 56,
  /** Max sideways displacement from the tracked velocity, in px. */
  strengthPx: 4,
  /** Extra sideways wave riding on top of the velocity displacement - this is what turns straight strokes into S-curves. */
  wobblePx: 3,
  /** How many wave cycles the wobble completes over one line's own height, so it scales with however many lines there are. */
  cyclesPerLine: 1.15,
  /** How much of the trail survives from one frame to the next, at 60fps (applied frame-rate-independently). */
  dissipation: 0.95,
  /** How quickly the tracked pointer velocity catches up to its instantaneous value each frame. */
  velocityLerp: 0.25,
  /** Clamp on tracked pointer velocity, in texture-widths per frame, before it's written into the flow map. */
  maxVelocity: 2.5,
  /** Maps tracked pointer speed to the wobble's strength channel - this is what makes a still cursor do almost nothing. */
  speedGain: 18,
  /** Resolution of the low-res ping-pong flow-map buffers. */
  flowMapSize: 128,
  /** Padding drawn around the text in the offscreen canvas, in px, so bent letters have room to bend into. */
  padPx: 18,
  /** How long, in ms, the render loop keeps running after the pointer goes idle, for the trail to fully settle. */
  settleMs: 1200,
};
