// The vertex shader is shared by every bent plane (photos and flat colour panels alike). It positions the
// plane directly in screen pixels - no camera matrices - then pushes vertices in the bottom band of the
// viewport outward from the screen's horizontal centre. `t` is 0 at the top of the window and 1 at the
// bottom; the bend only grows inside the last (1 - uBendStart) of that range, eased in with smoothstep^2 so
// it starts at zero and accelerates rather than kicking in abruptly.
export const bendVertex = /* glsl */ `
  attribute vec3 position;
  attribute vec2 uv;

  uniform vec2 uResolution;
  // The canvas is taller than the window (it overscans uOverscan px above and below it - see BendProvider),
  // so clip space is worked out against the canvas's own size, while the bend still uses window coordinates.
  uniform vec2 uCanvasSize;
  uniform float uOverscan;
  uniform vec2 uRectSize;
  uniform vec2 uRectCenter;
  uniform float uCenterX;
  uniform float uBendStart;
  uniform float uStrength;
  uniform vec2 uBounds;
  uniform vec2 uTarget;
  uniform float uAmount;

  varying vec2 vUv;
  varying float vK;

  float bendEase(float edge0, float edge1, float x) {
    float t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
    float s = t * t * (3.0 - 2.0 * t);
    return s * s;
  }

  void main() {
    vUv = uv;

    vec2 worldPos = uRectCenter + position.xy * uRectSize;

    float t = worldPos.y / uResolution.y;
    float k = bendEase(uBendStart, 1.0, t);
    vK = k;
    // Stretches the grid's own span [uBounds.x, uBounds.y] toward [uTarget.x, uTarget.y]: at full force
    // (uAmount * k = 1) the grid's edges land exactly on the target's. BendProvider picks the target - the
    // window's edges, or a span centred on the grid (an even stretch on both sides) - see its spread prop.
    float mapped = uTarget.x + (worldPos.x - uBounds.x) / max(uBounds.y - uBounds.x, 1.0) * (uTarget.y - uTarget.x);
    worldPos.x = mix(worldPos.x, mapped, uAmount * k);
    // Safety clamp so no vertex can ever overshoot past the window edges, regardless of tuning.
    worldPos.x = clamp(worldPos.x, 0.0, uResolution.x);

    vec2 clip = ((worldPos + vec2(0.0, uOverscan)) / uCanvasSize) * 2.0 - 1.0;
    clip.y *= -1.0;
    gl_Position = vec4(clip, 0.0, 1.0);
  }
`;

// Rounded-rectangle SDF, antialiased over ~1px - used by both fragment shaders below to clip the plane to
// a rounded card shape without needing a separate mask texture.
const roundedBoxSDF = /* glsl */ `
  float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
`;

export const bendFragmentImage = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  varying float vK;

  uniform sampler2D tMap;
  uniform vec2 uRectSize;
  uniform vec2 uImageSize;
  uniform float uRadius;
  uniform float uOpacity;
  // 0 = object-fit: cover (crop to fill), 1 = object-fit: contain (letterbox, like the rest of the site's cards)
  uniform float uFit;
  uniform vec2 uPosition;
  // Inset, in px, between the plane's own edge and where the image is allowed to draw - this is what used
  // to be the card's own CSS padding. The plane now owns that margin itself instead of relying on a DOM
  // background sitting in front of the canvas (which would just hide the canvas everywhere, not only there).
  uniform vec2 uPadding;
  // The card's own background colour, painted into the padding margin and any contain-mode letterbox - this
  // plane draws fully opaque so nothing needs to show through from behind it.
  uniform vec3 uLetterboxColor;

  ${roundedBoxSDF}

  void main() {
    vec2 rectPx = vUv * uRectSize;
    vec2 innerSize = max(uRectSize - 2.0 * uPadding, vec2(1.0));
    vec2 innerPx = rectPx - uPadding;

    vec2 s = innerSize / uImageSize;
    float scale = mix(max(s.x, s.y), min(s.x, s.y), uFit);
    vec2 scaledImage = uImageSize * scale;
    vec2 offset = (scaledImage - innerSize) * uPosition;
    vec2 uv = (innerPx + offset) / scaledImage;
    vec4 tex = texture2D(tMap, uv);

    // In contain mode the image doesn't fill the inner box, so anything the uv samples outside [0,1] is
    // letterboxing; being inside the padding margin itself is always out of bounds, regardless of fit -
    // paint the card's background colour there instead of a stretched edge pixel.
    vec2 fitInBounds = step(vec2(0.0), uv) * step(uv, vec2(1.0));
    vec2 paddingInBounds = step(vec2(0.0), innerPx) * step(innerPx, innerSize);
    float inBounds = mix(1.0, fitInBounds.x * fitInBounds.y, uFit) * paddingInBounds.x * paddingInBounds.y;

    vec2 p = (vUv - 0.5) * uRectSize;
    float d = sdRoundBox(p, uRectSize * 0.5, uRadius);
    float edge = 1.0 / uRectSize.y;
    float mask = 1.0 - smoothstep(-edge, edge, d);

    // A faint darkening as the card curls away, like it's catching less light at the bend.
    vec3 imageColor = tex.rgb * (1.0 - vK * 0.12);
    vec3 color = mix(uLetterboxColor, imageColor, inBounds * tex.a);
    gl_FragColor = vec4(color, mask * uOpacity);
  }
`;

export const bendFragmentPanel = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  varying float vK;

  uniform vec3 uColor;
  uniform vec2 uRectSize;
  uniform float uRadius;
  uniform float uOpacity;

  ${roundedBoxSDF}

  void main() {
    vec2 p = (vUv - 0.5) * uRectSize;
    float d = sdRoundBox(p, uRectSize * 0.5, uRadius);
    float edge = 1.0 / uRectSize.y;
    float mask = 1.0 - smoothstep(-edge, edge, d);

    vec3 color = uColor * (1.0 - vK * 0.12);
    gl_FragColor = vec4(color, mask * uOpacity);
  }
`;
