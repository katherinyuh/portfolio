type RGB = [number, number, number];

/** Fully saturated, full-brightness colour at hue `h` (0-1 around the colour wheel) - HSV with s = v = 1. */
export function hsvToRgb(h: number): RGB {
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const q = 1 - f;
  switch (((i % 6) + 6) % 6) {
    case 0: return [1, f, 0];
    case 1: return [q, 1, 0];
    case 2: return [0, 1, f];
    case 3: return [0, q, 1];
    case 4: return [f, 0, 1];
    default: return [1, 0, q];
  }
}

export function hexToRgb(hex: string): RGB {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  return [parseInt(h.slice(0, 2), 16) / 255 || 0, parseInt(h.slice(2, 4), 16) / 255 || 0, parseInt(h.slice(4, 6), 16) / 255 || 0];
}

/**
 * One new splat colour, as the reference picks it: a random entry from `palette` when given, otherwise a
 * random fully saturated rainbow hue - either way scaled by `strength` (0.85 on a light page).
 */
export function newColor(palette: string[] | null, strength: number): RGB {
  const base = palette && palette.length > 0 ? hexToRgb(palette[Math.floor(Math.random() * palette.length)]) : hsvToRgb(Math.random());
  return [base[0] * strength, base[1] * strength, base[2] * strength];
}
