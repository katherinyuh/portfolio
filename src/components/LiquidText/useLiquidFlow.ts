"use client";

import { useEffect, useState, type RefObject } from "react";
import { Mesh, Program, Renderer, RenderTarget, Texture, Triangle } from "ogl";
import { compositeFragment, flowFragment, fullscreenVertex } from "./shaders";
import { LIQUID_CONFIG, type LiquidTuning } from "./config";

/**
 * Returns each visually-wrapped line of `el`'s own direct text, with its real rendered box - read from the
 * browser's actual layout via Range.getClientRects() rather than re-measured by hand, so the canvas-drawn
 * copy lines up with the real text exactly (same line breaks, same per-line position) instead of drifting a
 * few pixels and visibly "shifting" the moment the canvas swaps in.
 */
type RenderedLine = { text: string; rect: DOMRect; node: Text; start: number };

function getRenderedLines(el: HTMLElement): RenderedLine[] {
  const textNode = el.firstChild;
  if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return [];
  const full = textNode.textContent ?? "";
  if (!full) return [];

  const node = textNode as Text;
  const range = document.createRange();
  const lines: RenderedLine[] = [];
  let lineStart = 0;
  let lastRect: DOMRect | null = null;

  for (let i = 1; i <= full.length; i++) {
    range.setStart(textNode, lineStart);
    range.setEnd(textNode, i);
    const rects = range.getClientRects();
    const rect = rects[rects.length - 1];
    if (!rect) continue;
    if (lastRect && rect.top - lastRect.top > 1) {
      let end = i - 1;
      while (end > lineStart && full[end - 1] === " ") end--;
      lines.push({ text: full.slice(lineStart, end), rect: lastRect, node, start: lineStart });
      lineStart = end;
      while (full[lineStart] === " ") lineStart++;
    }
    lastRect = rect;
  }

  range.setStart(textNode, lineStart);
  range.setEnd(textNode, full.length);
  const finalRects = range.getClientRects();
  const finalRect = finalRects[finalRects.length - 1] ?? lastRect;
  if (finalRect) lines.push({ text: full.slice(lineStart), rect: finalRect, node, start: lineStart });
  return lines;
}

/** Computed `color` is always normalised to "rgb(r, g, b)" / "rgba(r, g, b, a)" - pull the three channels out. */
function parseColor(css: string): [number, number, number] {
  const m = css.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/);
  if (!m) return [0, 0, 0];
  return [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255];
}

// Matches one emoji "grapheme" (a pictograph plus any joiners/modifiers chained onto it, e.g. a ZWJ sequence
// or a skin-tone modifier) so a line can be split into plain-text runs and emoji runs.
const EMOJI_RUN = /\p{Extended_Pictographic}(?:\p{Emoji_Modifier}|️|‍\p{Extended_Pictographic})*/gu;

/** Splits a line into alternating { text, isEmoji } runs, in order, covering the whole string. */
function splitEmojiRuns(line: string): { text: string; isEmoji: boolean }[] {
  const runs: { text: string; isEmoji: boolean }[] = [];
  let last = 0;
  for (const m of line.matchAll(EMOJI_RUN)) {
    if (m.index! > last) runs.push({ text: line.slice(last, m.index), isEmoji: false });
    runs.push({ text: m[0], isEmoji: true });
    last = m.index! + m[0].length;
  }
  if (last < line.length) runs.push({ text: line.slice(last), isEmoji: false });
  return runs;
}

/**
 * Drives the liquid-distortion effect over a block of wrapping body text: builds a crisp, multi-line text
 * texture from the wrapper's own computed style (re-wrapping by hand with the same font so it matches the
 * real paragraph beneath it), tracks the pointer across `boundsRef` into a low-res flow map that fades on its
 * own (the trail), and composites the two into `canvasRef` every frame.
 *
 * The real text is the default, visible, selectable thing - returns `showCanvas` as true only while there's
 * actually something to show on top of it (the pointer is moving through it, or a trail is still settling),
 * and false the rest of the time, so the text is both static when untouched and selectable like normal text.
 * A held mouse button is treated as a selection drag, not a hover, and never triggers the canvas at all.
 */
export function useLiquidFlow(
  wrapperRef: RefObject<HTMLElement>,
  canvasRef: RefObject<HTMLCanvasElement>,
  boundsRef: RefObject<HTMLElement>,
  intro: string,
  details: string[],
  /** Per-instance overrides of LIQUID_CONFIG, for text bigger or wider than the hero copy it was tuned on. */
  tuning?: LiquidTuning
) {
  const [showCanvas, setShowCanvas] = useState(false);
  const tuningKey = JSON.stringify(tuning ?? {});

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvasEl = canvasRef.current;
    const boundsEl = boundsRef.current;
    if (!wrapper || !canvasEl || !boundsEl) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cfg = { ...LIQUID_CONFIG, ...tuning };

    let destroyed = false;
    let cleanupAll: () => void = () => {};

    (async () => {
      await document.fonts.ready;
      if (destroyed) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      let renderer: Renderer;
      try {
        renderer = new Renderer({ canvas: canvasEl, alpha: true, premultipliedAlpha: true, antialias: true, dpr });
      } catch {
        return; // no WebGL - the real text just stays visible and opaque
      }
      const gl = renderer.gl;
      gl.clearColor(0, 0, 0, 0);

      const triangle = new Triangle(gl);
      const textTexture = new Texture(gl, { generateMipmaps: false });
      // Emoji are drawn separately, in their own native colour, since canvas fillText ignores fillStyle for
      // colour-font glyphs - sampling them out of the (white-mask) text texture would mean either painting
      // them flat uColor (wrong) or treating the mask's own RGB as real colour again (reintroducing the
      // hover colour-shift bug the mask was built to fix). Composited back on top of the masked text below.
      const emojiTexture = new Texture(gl, { generateMipmaps: false });

      // ---- Flow map: a low-res ping-pong pair that fades on its own, independent of the canvas's own size. ----
      const makeTarget = () => new RenderTarget(gl, { width: cfg.flowMapSize, height: cfg.flowMapSize, depth: false, premultiplyAlpha: false });
      const targets = [makeTarget(), makeTarget()];

      const clearProgram = new Program(gl, {
        vertex: fullscreenVertex,
        fragment: /* glsl */ `precision highp float; void main() { gl_FragColor = vec4(0.5, 0.5, 0.0, 1.0); }`,
      });
      const clearMesh = new Mesh(gl, { geometry: triangle, program: clearProgram });
      renderer.render({ scene: clearMesh, target: targets[0] });
      renderer.render({ scene: clearMesh, target: targets[1] });

      const flowProgram = new Program(gl, {
        vertex: fullscreenVertex,
        fragment: flowFragment,
        uniforms: {
          uPrev: { value: targets[0].textures[0] },
          uMouse: { value: [0.5, 0.5] },
          uVelocity: { value: [0, 0] },
          uRadius: { value: 0.1 },
          uAspect: { value: 1 },
          uDissipation: { value: cfg.dissipation },
          uDt: { value: 1 / 60 },
          uHasPointer: { value: 0 },
          uSpeedGain: { value: cfg.speedGain },
        },
      });
      const flowMesh = new Mesh(gl, { geometry: triangle, program: flowProgram });

      const compositeProgram = new Program(gl, {
        vertex: fullscreenVertex,
        fragment: compositeFragment,
        uniforms: {
          uText: { value: textTexture },
          uEmoji: { value: emojiTexture },
          uFlow: { value: targets[1].textures[0] },
          uColor: { value: [0, 0, 0] },
          uStrength: { value: 0.01 },
          uWobble: { value: 0.008 },
          uFreq: { value: 20 },
          uTime: { value: 0 },
          uEdge: { value: cfg.edge },
        },
        transparent: true,
      });
      const compositeMesh = new Mesh(gl, { geometry: triangle, program: compositeProgram });

      // ---- Text texture: drawn at the real DOM text's own measured line positions (not re-wrapped by hand),
      // so the canvas copy lines up with the real paragraph beneath it exactly. Padded so bent letters have
      // somewhere to bend into. ----
      const buildTextTexture = () => {
        const rect = wrapper.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const cs = getComputedStyle(wrapper);
        const pad = cfg.padPx;

        const introEl = wrapper.children[0] as HTMLElement | undefined;
        const detailsEl = wrapper.children[1] as HTMLElement | undefined;
        if (!introEl || !detailsEl) return;
        const lines = getRenderedLines(introEl);
        for (const child of Array.from(detailsEl.children)) {
          lines.push(...getRenderedLines(child as HTMLElement));
        }
        if (lines.length === 0) return;

        // Snap the canvas onto the physical pixel grid. The paragraph is centred, so its box usually starts on
        // a half (or other fractional) pixel - left there, the browser resamples the whole canvas when it
        // composites it, which softens every glyph. Shifting the canvas back to the nearest device pixel (and
        // drawing the text forward by the same amount) keeps every glyph exactly where the DOM text has it,
        // and rounding the size up to whole device pixels keeps the buffer at exactly dpr x its CSS size.
        const originX = rect.left - pad;
        const originY = rect.top - pad;
        const shiftX = originX - Math.floor(originX * dpr) / dpr;
        const shiftY = originY - Math.floor(originY * dpr) / dpr;
        const w = Math.ceil((rect.width + pad * 2 + shiftX) * dpr) / dpr;
        const h = Math.ceil((rect.height + pad * 2 + shiftY) * dpr) / dpr;

        // OGL sets canvas.width = w * dpr with no rounding, and the browser truncates that to an integer -
        // read the buffer size back rather than re-deriving it, so the text texture is pixel-for-pixel the
        // same size as the canvas actually renders at. Even a 1px mismatch there forces every sample off its
        // texel centre, which blurs the whole canvas (and, since blur mixes dark glyphs with the light page
        // behind them, reads as the text going grey) the instant it's shown.
        renderer.setSize(w, h);
        const bufferW = canvasEl.width;
        const bufferH = canvasEl.height;

        const setupCtx = (canvas: HTMLCanvasElement) => {
          canvas.width = bufferW;
          canvas.height = bufferH;
          const c = canvas.getContext("2d")!;
          c.scale(bufferW / w, bufferH / h);
          c.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          if ("letterSpacing" in c) {
            try {
              (c as unknown as { letterSpacing: string }).letterSpacing = cs.letterSpacing;
            } catch {
              /* unsupported in this browser - falls back to the font's own default spacing */
            }
          }
          c.textBaseline = "alphabetic";
          c.textAlign = "left";
          return c;
        };

        const off = document.createElement("canvas");
        const ctx = setupCtx(off);
        // Painted as a plain white coverage mask, never the real colour - the composite shader reads only this
        // texture's alpha and applies `cs.color` itself via uColor, so the canvas's output colour always matches
        // the real DOM text exactly instead of drifting toward the page background through any anti-aliased
        // pixel that falls short of full opacity.
        ctx.fillStyle = "#fff";
        compositeProgram.uniforms.uColor.value = parseColor(cs.color);

        // Emoji are drawn on their own canvas, in their own native colour (fillStyle is irrelevant to them,
        // but harmless to set) - see the uEmoji comment above for why they can't just live in the mask.
        const offEmoji = document.createElement("canvas");
        const ctxEmoji = setupCtx(offEmoji);
        ctxEmoji.fillStyle = cs.color;

        // Canvas's own "middle" baseline centers on the FONT's em-box, which browsers don't use when they lay
        // out a line - they centre the font's ascent+descent within the taller CSS line box (the "leading"),
        // split evenly above and below. Matching that exactly (via the font's real ascent/descent, not the
        // font's self-reported "middle") is what keeps every line sitting at the same height as the real text.
        const fontMetrics = ctx.measureText("Hg");
        const fontAscent = fontMetrics.fontBoundingBoxAscent;
        const fontDescent = fontMetrics.fontBoundingBoxDescent;

        // Each run starts where the browser itself laid it out, not where the canvas's own measureText says
        // the previous run ends - canvas measures emoji wider than the DOM does (21px vs 18px at this size),
        // which would push everything after an emoji over and open a gap before the next character.
        const runRange = document.createRange();
        for (const line of lines) {
          const leading = line.rect.height - (fontAscent + fontDescent);
          const y = pad + shiftY + (line.rect.top - rect.top) + leading / 2 + fontAscent;
          let offset = 0;
          for (const run of splitEmojiRuns(line.text)) {
            runRange.setStart(line.node, line.start + offset);
            runRange.setEnd(line.node, line.start + offset + run.text.length);
            const x = pad + shiftX + (runRange.getBoundingClientRect().left - rect.left);
            (run.isEmoji ? ctxEmoji : ctx).fillText(run.text, x, y);
            offset += run.text.length;
          }
        }

        textTexture.image = off;
        textTexture.width = off.width;
        textTexture.height = off.height;
        textTexture.needsUpdate = true;

        emojiTexture.image = offEmoji;
        emojiTexture.width = offEmoji.width;
        emojiTexture.height = offEmoji.height;
        emojiTexture.needsUpdate = true;

        // The canvas extends `pad` past the real text's box on every side, so the two stay exactly aligned.
        canvasEl.style.left = `${-(pad + shiftX)}px`;
        canvasEl.style.top = `${-(pad + shiftY)}px`;

        // Re-expressed in actual pixels every rebuild, so the effect's scale stays correct across breakpoints
        // and the wobble completes the same number of waves per LINE regardless of how many lines there are.
        const avgLineHeight = lines.reduce((sum, l) => sum + l.rect.height, 0) / lines.length;
        // The flow shader measures distance in canvas-heights (x is multiplied by the aspect), so a radius divided
        // by the width only comes out at its stated px size on a squarish canvas - see LIQUID_CONFIG.radiusRelativeTo.
        flowProgram.uniforms.uRadius.value = cfg.radiusPx / (cfg.radiusRelativeTo === "height" ? h : w);
        compositeProgram.uniforms.uStrength.value = cfg.strengthPx / w;
        compositeProgram.uniforms.uWobble.value = cfg.wobblePx / w;
        compositeProgram.uniforms.uFreq.value = (h / avgLineHeight) * cfg.cyclesPerLine * Math.PI * 2;
      };

      let glReady = false; // guards against showing the canvas before buildTextTexture has drawn anything into it
      buildTextTexture();
      glReady = true;

      // ---- Pointer tracking, in the same uv space as the text texture: u/v both 0-1 across the canvas's own
      // box, v flipped (1 at the top) to match the fullscreen triangle's bottom-up convention, so the flow map
      // and the composite pass agree on which way is "up" without either needing to correct for the other. ----
      const pointer = { u: 0.5, v: 0.5, has: false };
      const velocity = { x: 0, y: 0 };
      let lastU = 0.5;
      let lastV = 0.5;
      let lastMoveAt = -Infinity; // no trail to settle until a real pointer move sets this

      const onMove = (e: PointerEvent) => {
        // A held button means this is a selection drag, not a hover - leave the real, selectable text alone
        // and don't let it start (or keep alive) a trail.
        if (e.buttons !== 0) return;
        const rect = canvasEl.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        pointer.u = (e.clientX - rect.left) / rect.width;
        pointer.v = 1 - (e.clientY - rect.top) / rect.height;
        pointer.has = true;
        lastMoveAt = performance.now();
        if (glReady) setShowCanvas(true);
        wake();
      };
      const onLeave = () => {
        pointer.has = false;
      };
      const onDown = () => {
        // Hide immediately on mousedown, even if a trail is still mid-fade, so a selection drag that starts
        // right after a hover never finds the real text hidden underneath.
        setShowCanvas(false);
      };
      boundsEl.addEventListener("pointermove", onMove, { passive: true });
      boundsEl.addEventListener("pointerleave", onLeave, { passive: true });
      boundsEl.addEventListener("pointerdown", onDown, { passive: true });

      // ---- Only animate while the text is on screen, and only while the trail actually has something left to
      // settle - the loop stops itself and `wake()` re-arms it on the next pointer move. Settling is judged
      // purely by time since the last real move, not by whether the pointer has "left" - a still cursor
      // resting inside the bounds (never firing another pointermove) must still let the trail finish and the
      // canvas hand back to the real text.
      let raf = 0;
      let running = false;
      let visible = false;
      let last = performance.now();

      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && performance.now() - lastMoveAt < cfg.settleMs) wake();
      });
      io.observe(canvasEl);

      function wake() {
        if (running) return;
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }

      function frame(now: number) {
        const dt = Math.min((now - last) / 1000, 1 / 30);
        last = now;

        velocity.x += (pointer.u - lastU - velocity.x) * cfg.velocityLerp;
        velocity.y += (pointer.v - lastV - velocity.y) * cfg.velocityLerp;
        lastU = pointer.u;
        lastV = pointer.v;
        const maxV = cfg.maxVelocity * dt * 60;
        const vx = Math.max(-maxV, Math.min(maxV, velocity.x));
        const vy = Math.max(-maxV, Math.min(maxV, velocity.y));

        flowProgram.uniforms.uPrev.value = targets[0].textures[0];
        flowProgram.uniforms.uMouse.value = [pointer.u, pointer.v];
        flowProgram.uniforms.uVelocity.value = [vx, vy];
        flowProgram.uniforms.uAspect.value = canvasEl!.clientWidth / Math.max(canvasEl!.clientHeight, 1);
        flowProgram.uniforms.uDt.value = dt;
        flowProgram.uniforms.uHasPointer.value = pointer.has ? 1 : 0;
        renderer.render({ scene: flowMesh, target: targets[1] });
        targets.reverse();

        compositeProgram.uniforms.uFlow.value = targets[0].textures[0];
        compositeProgram.uniforms.uTime.value = now / 1000;
        renderer.render({ scene: compositeMesh });

        const stillSettling = now - lastMoveAt < cfg.settleMs;
        if (visible && stillSettling) {
          raf = requestAnimationFrame(frame);
        } else {
          running = false;
          setShowCanvas(false);
        }
      }

      // ---- Resize: the real text box (breakpoints, font load settling) and the window. ----
      let resizeTimer: ReturnType<typeof setTimeout>;
      const onResize = () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(buildTextTexture, 150);
      };
      const ro = new ResizeObserver(onResize);
      ro.observe(wrapper);
      window.addEventListener("resize", onResize);

      // The mask texture only needs rebuilding on layout change, but uColor must also track a live theme
      // switch (no resize involved) so the canvas never shows a stale colour from before the switch.
      const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
      const onColorSchemeChange = () => {
        compositeProgram.uniforms.uColor.value = parseColor(getComputedStyle(wrapper).color);
      };
      colorScheme.addEventListener("change", onColorSchemeChange);

      cleanupAll = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        window.removeEventListener("resize", onResize);
        colorScheme.removeEventListener("change", onColorSchemeChange);
        boundsEl.removeEventListener("pointermove", onMove);
        boundsEl.removeEventListener("pointerleave", onLeave);
        boundsEl.removeEventListener("pointerdown", onDown);
        clearTimeout(resizeTimer);
        // Deliberately not forcing WEBGL_lose_context here - React's dev-mode double-invoke can fire this
        // cleanup while a second mount is already drawing to the same context.
      };
    })();

    return () => {
      destroyed = true;
      cleanupAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wrapperRef, canvasRef, boundsRef, intro, details, tuningKey]);

  return showCanvas;
}
