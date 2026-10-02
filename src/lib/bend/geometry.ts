import { Geometry } from "ogl";

type GL = WebGLRenderingContext | WebGL2RenderingContext;

// A flat grid, centered at the origin, spanning [-0.5, 0.5] on both axes. The bend happens in the vertex
// shader, so it needs enough subdivisions to curve smoothly rather than hinge at a handful of corners.
export function createPlaneGeometry(gl: GL, segments = 32) {
  const position = new Float32Array((segments + 1) * (segments + 1) * 3);
  const uv = new Float32Array((segments + 1) * (segments + 1) * 2);

  let vi = 0;
  let ui = 0;
  for (let y = 0; y <= segments; y++) {
    for (let x = 0; x <= segments; x++) {
      const u = x / segments;
      const v = y / segments;
      position[vi++] = u - 0.5;
      position[vi++] = v - 0.5;
      position[vi++] = 0;
      uv[ui++] = u;
      // Flipped relative to `v`: v=0 is the top of the plane (screen space), but OGL's default
      // flipY texture upload already re-flips image data, so this cancels that back out correctly.
      uv[ui++] = 1 - v;
    }
  }

  const index = new Uint16Array(segments * segments * 6);
  let ii = 0;
  for (let y = 0; y < segments; y++) {
    for (let x = 0; x < segments; x++) {
      const a = y * (segments + 1) + x;
      const b = a + 1;
      const c = a + segments + 1;
      const d = c + 1;
      index[ii++] = a;
      index[ii++] = c;
      index[ii++] = b;
      index[ii++] = b;
      index[ii++] = c;
      index[ii++] = d;
    }
  }

  return new Geometry(gl, {
    position: { size: 3, data: position },
    uv: { size: 2, data: uv },
    index: { data: index },
  });
}
