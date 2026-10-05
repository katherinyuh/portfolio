type RGB = [number, number, number];

/**
 * Walks smoothly through the curated palette: linearly interpolates from one randomly-picked colour to the
 * next, landing exactly on the next one and picking a fresh target, forever - so neighbouring colours in a
 * single stroke always blend into each other instead of jumping.
 */
export class ColorWalker {
  private palette: RGB[];
  private speed: number;
  private from: RGB;
  private to: RGB;
  private t = 0;

  constructor(palette: RGB[], speed: number) {
    this.palette = palette;
    this.speed = speed;
    this.from = this.pick();
    this.to = this.pick(this.from);
  }

  private pick(avoid?: RGB): RGB {
    if (this.palette.length === 1) return this.palette[0];
    let next = this.palette[Math.floor(Math.random() * this.palette.length)];
    let guard = 0;
    while (next === avoid && guard++ < 5) next = this.palette[Math.floor(Math.random() * this.palette.length)];
    return next;
  }

  update(dt: number) {
    this.t += dt * this.speed;
    if (this.t >= 1) {
      this.t = 0;
      this.from = this.to;
      this.to = this.pick(this.from);
    }
  }

  current(): RGB {
    const [r1, g1, b1] = this.from;
    const [r2, g2, b2] = this.to;
    const e = this.t;
    return [r1 + (r2 - r1) * e, g1 + (g2 - g1) * e, b1 + (b2 - b1) * e];
  }
}
