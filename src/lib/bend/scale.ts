import { BEND_START, BEND_STRENGTH } from "@/lib/bend/constants";

function bendEase(edge0: number, edge1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  const s = t * t * (3 - 2 * t);
  return s * s;
}

// The same curve as the vertex shader's bendEase, so DOM text scaled by this in JS lines up with the
// WebGL plane it sits over.
export function bendScaleX(
  screenY: number,
  windowHeight: number,
  bendStart = BEND_START,
  strength = BEND_STRENGTH
) {
  const t = screenY / windowHeight;
  const k = bendEase(bendStart, 1, t);
  return 1 + strength * k;
}
