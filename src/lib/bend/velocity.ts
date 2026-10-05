// Scroll speed in px/s, signed (positive = scrolling down). Prefers Lenis's own velocity if a Lenis instance
// has made itself available on `window.lenis` (not installed in this project currently, but this keeps the
// bend reacting correctly to Lenis's own smoothed scroll instead of double-smoothing it if one gets added
// later) - otherwise falls back to a plain frame-to-frame scrollY delta.
export class ScrollVelocityTracker {
  private lastY = typeof window !== "undefined" ? window.scrollY : 0;
  private lastT = typeof performance !== "undefined" ? performance.now() : 0;

  sample(now: number): number {
    const lenis = (window as unknown as { lenis?: { velocity?: number } }).lenis;
    if (lenis && typeof lenis.velocity === "number") {
      // Lenis reports velocity as px moved on its own last internal update, which runs roughly once per
      // frame - scaling by 60 brings it in line with the plain px/s fallback below, close enough either way
      // since BEND_MAX_VELOCITY is tuned empirically against whichever path is actually active.
      this.lastY = window.scrollY;
      this.lastT = now;
      return lenis.velocity * 60;
    }

    const y = window.scrollY;
    const dt = Math.max((now - this.lastT) / 1000, 1 / 240);
    const velocity = (y - this.lastY) / dt;
    this.lastY = y;
    this.lastT = now;
    return velocity;
  }
}
