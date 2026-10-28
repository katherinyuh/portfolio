/** Shared fullscreen-triangle vertex shader, used by both the flow-map update pass and the final composite pass. */
export const fullscreenVertex = /* glsl */ `
  attribute vec2 position;
  attribute vec2 uv;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

/**
 * Reads the previous frame's flow map, lets it decay, and adds a soft velocity blob at the cursor. Run as a
 * ping-pong pass (reads one render target, writes the other) so the trail can keep fading on its own between
 * pointer moves instead of just tracking the cursor directly.
 */
export const flowFragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uPrev;
  uniform vec2 uMouse;
  uniform vec2 uVelocity;
  uniform float uRadius;
  uniform float uAspect;
  uniform float uDissipation;
  uniform float uDt;
  uniform float uHasPointer;
  uniform float uSpeedGain;

  void main() {
    vec4 prev = texture2D(uPrev, vUv);
    vec2 vel = prev.rg * 2.0 - 1.0;
    float strength = prev.b;

    // Frame-rate independent decay: uDissipation is defined as "fraction kept per frame at 60fps".
    float decay = pow(uDissipation, uDt * 60.0);
    vel *= decay;
    strength *= decay;

    vec2 d = vUv - uMouse;
    d.x *= uAspect;
    float dist = length(d);
    float falloff = smoothstep(uRadius, 0.0, dist) * uHasPointer;

    // Gated by actual speed, not just proximity - a cursor that stops (or never fires pointerleave because
    // it's resting inside the bounds) must stop injecting new strength, or the trail never settles.
    float speed = length(uVelocity);
    float inject = falloff * clamp(speed * uSpeedGain, 0.0, 1.0);

    vel += uVelocity * falloff;
    strength = max(strength, inject);

    vec2 encoded = clamp(vel, vec2(-1.0), vec2(1.0)) * 0.5 + 0.5;
    gl_FragColor = vec4(encoded, clamp(strength, 0.0, 1.0), 1.0);
  }
`;

/**
 * Samples the flow map and uses it to displace the text texture: the tracked velocity pushes letters sideways
 * (and a little vertically), and a sine wave scaled by the flow's own strength rides on top to bend straight
 * strokes into S-curves instead of just sliding them. Pure displacement - no blur, no colour change.
 *
 * uText only ever holds a white-on-transparent coverage mask, not the real colour - so its contribution here
 * is always exactly uColor (the DOM text's own computed colour), with the mask's alpha the only thing that
 * varies. That keeps antialiased edges blending toward the page background the same way the real text already
 * does, instead of drifting toward a lighter or darker shade of the page colour whenever the canvas is shown.
 * uEmoji holds any emoji glyphs in their own native colour (canvas fillText ignores fillStyle for colour-font
 * glyphs, so they can't live in the mask) and is composited on top, same displaced uv, so it rides the same
 * distortion as the surrounding text without being recoloured by uColor.
 */
export const compositeFragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uText;
  uniform sampler2D uEmoji;
  uniform sampler2D uFlow;
  uniform vec3 uColor;
  uniform float uStrength;
  uniform float uWobble;
  uniform float uFreq;
  uniform float uTime;
  uniform vec2 uEdge;

  void main() {
    vec4 flow = texture2D(uFlow, vUv);
    vec2 vel = flow.rg * 2.0 - 1.0;
    float strength = flow.b;

    // Dead zone: the flow map is 8-bit, so its fade-out stalls a few steps above zero (each frame's decay
    // rounds back up) and its "zero" velocity isn't exactly 0.5 either. Left alone, that leftover sub-pixel
    // push means every letter the cursor has passed gets sampled slightly off its texels - smeared wider and
    // greyer, which reads as bold. Anything this small is below a visible bend anyway, so treat it as none
    // and let settled text sample pixel-for-pixel.
    vel *= smoothstep(0.06, 0.16, length(vel));
    strength *= smoothstep(0.04, 0.12, strength);

    vec2 offset = vel * uStrength;
    offset.y *= 0.35;
    offset.x += sin(vUv.y * uFreq + uTime * 2.0) * strength * uWobble;

    vec2 sampleUv = vUv - offset;
    // Remaps the mask's coverage so only [uEdge.x, uEdge.y] fades - (0, 1) leaves it untouched. Raising the
    // low end trims the soft fringe canvas text has (and that bilinear sampling of a displaced mask adds),
    // which otherwise reads as an outline next to the page's thinner, "antialiased" DOM text.
    float a = clamp((texture2D(uText, sampleUv).a - uEdge.x) / (uEdge.y - uEdge.x), 0.0, 1.0);
    vec4 emoji = texture2D(uEmoji, sampleUv);
    if (sampleUv.x < 0.0 || sampleUv.x > 1.0 || sampleUv.y < 0.0 || sampleUv.y > 1.0) {
      a = 0.0;
      emoji = vec4(0.0);
    }
    // Premultiplied output - the canvas's context is premultipliedAlpha: true, so the browser composites
    // this as colour-already-times-alpha. Writing straight (un-multiplied) colour here instead makes every
    // antialiased edge pixel far brighter than it should be, which reads as a white outline around each
    // letter. Emoji sit "over" the text: emoji colour, then the text's colour through whatever the emoji
    // doesn't cover.
    float textA = a * (1.0 - emoji.a);
    gl_FragColor = vec4(uColor * textA + emoji.rgb * emoji.a, textA + emoji.a);
  }
`;
