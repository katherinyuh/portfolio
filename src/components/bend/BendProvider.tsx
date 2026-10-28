"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Geometry, Mesh, Program, Renderer, Texture, Transform } from "ogl";
import { createPlaneGeometry } from "@/lib/bend/geometry";
import { bendFragmentImage, bendFragmentPanel, bendVertex } from "@/lib/bend/shaders";
import {
  BEND_ATTACK,
  BEND_FORCE_CURVE_POWER,
  BEND_MAX_VELOCITY,
  BEND_RADIUS,
  BEND_RELEASE,
  BEND_START,
  BEND_START_MAX_FORCE,
  BEND_START_REST,
  BEND_STRENGTH,
} from "@/lib/bend/constants";
import { ScrollVelocityTracker } from "@/lib/bend/velocity";

interface Entry {
  el: HTMLElement;
  mesh: Mesh;
}

export interface BendTuning {
  bendStart: number;
  strength: number;
}

export interface BendImageOptions {
  radius?: number;
  /** "cover" crops to fill the rect; "contain" fits the whole image inside it, like the rest of the site's cards. */
  fit?: "cover" | "contain";
  /** Normalised [x, y] in 0-1, same idea as CSS object-position - where the image anchors when it doesn't fill the rect. */
  position?: [number, number];
  /** RGB as 0-1 floats - the card's own background colour, painted into any letterboxed margin. */
  letterboxColor?: [number, number, number];
  /** Px inset, in each axis, between the plane's edge and where the image is allowed to draw - the margin a CSS padding would have made. */
  padding?: [number, number];
}

interface BendContextValue {
  enabled: boolean;
  registerImage: (el: HTMLElement, src: string, options?: BendImageOptions) => () => void;
  registerPanel: (el: HTMLElement, color: [number, number, number], radius: number) => () => void;
  setTuning: (tuning: Partial<BendTuning>) => void;
  getTuning: () => BendTuning;
}

const BendContext = createContext<BendContextValue | null>(null);

/** Extra canvas drawn above and below the window, as a fraction of its height - room for the page to scroll
 * ahead of the next redraw without the pictures running off the canvas's edge. */
const OVERSCAN = 0.5;

export function useBendContext() {
  return useContext(BendContext);
}

/**
 * Mounts one fixed, full-screen WebGL canvas behind the page and gives descendants a way to register a DOM
 * element to be drawn as a bent plane instead. Nothing renders here itself - `useBend` (via BendImage /
 * BendPanel) is what registers elements once this is up and running.
 */
export function BendProvider({
  children,
  spread = "edges",
}: {
  children: React.ReactNode;
  /** How far the grid stretches at full bend: "edges" pulls each side out to its own window edge (uneven
   * when the grid is off-centre, e.g. beside a sidebar); "even" stretches both sides by the same amount,
   * until the side nearer its window edge reaches it. The same for a centred grid. */
  spread?: "edges" | "even";
}) {
  const spreadRef = useRef(spread);
  spreadRef.current = spread;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const sceneRef = useRef<Transform | null>(null);
  const geometryRef = useRef<Geometry | null>(null);
  const entriesRef = useRef<Map<string, Entry>>(new Map());
  const idRef = useRef(0);
  const tuningRef = useRef<BendTuning>({ bendStart: BEND_START, strength: BEND_STRENGTH });
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    const layer = layerRef.current;
    if (!canvas || !layer) return;

    let renderer: Renderer;
    try {
      renderer = new Renderer({
        canvas,
        alpha: true,
        antialias: true,
        dpr: Math.min(window.devicePixelRatio || 1, 2),
      });
    } catch {
      return;
    }
    const gl = renderer.gl;
    if (!gl) return;
    gl.clearColor(0, 0, 0, 0);

    rendererRef.current = renderer;
    sceneRef.current = new Transform();
    geometryRef.current = createPlaneGeometry(gl, 32);

    // Width without the scrollbar, so the canvas never makes the page scroll sideways.
    const viewportWidth = () => document.documentElement.clientWidth;
    // Puts the canvas over the window (plus overscan) - see the loop below for why it isn't simply fixed.
    // Also run on setup and resize, so it never sits at its default spot (overhanging the page sideways)
    // while no frame has run yet, e.g. in a background tab.
    const place = (overscan: number) => {
      const layerRect = layer.getBoundingClientRect();
      canvas.style.transform = `translate3d(${-layerRect.left}px, ${-layerRect.top - overscan}px, 0)`;
    };
    const resize = () => {
      const overscan = Math.round(window.innerHeight * OVERSCAN);
      renderer.setSize(viewportWidth(), window.innerHeight + overscan * 2);
      place(overscan);
    };
    resize();
    window.addEventListener("resize", resize);

    let hidden = document.hidden;
    const onVisibility = () => {
      hidden = document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);

    const velocityTracker = new ScrollVelocityTracker();
    let bend = 0;
    let wasBending = false;
    let lastFrameTime = performance.now();

    let raf = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (hidden) return;
      const w = viewportWidth();
      const h = window.innerHeight;
      const overscan = Math.round(h * OVERSCAN);

      // The canvas scrolls with the page (it isn't fixed), re-placed here so its top sits `overscan` above the
      // window - in the same frame as every rect below is measured. The browser scrolls the page on its own
      // thread, often a frame or more ahead of this loop; a fixed canvas would then show each picture where
      // its card *was* (up to ~100px off on a hard flick, overlapping the next card). Scrolling with the
      // page, the drawn pictures move with their cards in the meantime, and the overscan keeps them on canvas.
      place(overscan);
      const centerX = w / 2;
      const dt = Math.min((now - lastFrameTime) / 1000, 1 / 15);
      lastFrameTime = now;

      // Speed -> 0-1 force (eased so medium scrolls already read as a noticeable bend) -> a smoothed `bend`
      // that chases force with separate attack/release rates, so it builds up quickly but relaxes gently
      // once scrolling stops, instead of snapping frame to frame on uneven wheel input.
      const velocity = velocityTracker.sample(now);
      const rawForce = Math.min(Math.abs(velocity) / BEND_MAX_VELOCITY, 1);
      const force = 1 - Math.pow(1 - rawForce, BEND_FORCE_CURVE_POWER);
      const rate = Math.min(1, (force > bend ? BEND_ATTACK : BEND_RELEASE) * dt * 60);
      bend += (force - bend) * rate;
      if (bend < 0.0005) bend = 0;
      // Hover videos are real page elements layered over the canvas, so they can't bend - hidden (via
      // globals.css) while the bend is visible, rather than staying flat over a bent card behind them.
      const bending = bend > 0.02;
      if (bending !== wasBending) {
        document.documentElement.toggleAttribute("data-bending", bending);
        wasBending = bending;
      }

      // The grid's own content width (not the page's outer padding) - at bend = 1 the grid's outer edges are
      // tuned to land exactly on the window edges. Measured fresh every frame, which is also what keeps this
      // correct across resizes without a dedicated listener.
      const gridEl = document.querySelector<HTMLElement>("[data-bend-bounds]");
      const gridRect = gridEl?.getBoundingClientRect();
      const boundsLeft = gridRect && gridRect.width > 0 ? gridRect.left : 0;
      const boundsRight = gridRect && gridRect.width > 0 ? gridRect.right : w;
      const gridWidth = boundsRight - boundsLeft;
      // Only used by useBendText now (DOM text scaled about its own centre); the planes themselves map the
      // grid's span onto the window via uBounds/uAmount, which also handles an off-centre grid.
      const uMaxStrength = gridWidth > 0 ? w / gridWidth - 1 : 0;
      let targetLeft = 0;
      let targetRight = w;
      if (spreadRef.current === "even") {
        const mid = (boundsLeft + boundsRight) / 2;
        const half = Math.max(gridWidth / 2, Math.min(mid, w - mid));
        targetLeft = mid - half;
        targetRight = mid + half;
      }

      tuningRef.current.bendStart = BEND_START_REST + (BEND_START_MAX_FORCE - BEND_START_REST) * bend;
      tuningRef.current.strength = uMaxStrength * bend;

      const { bendStart, strength } = tuningRef.current;
      entriesRef.current.forEach(({ el, mesh }) => {
        const rect = el.getBoundingClientRect();
        const u = mesh.program.uniforms;
        (u.uResolution.value as number[])[0] = w;
        (u.uResolution.value as number[])[1] = h;
        (u.uCanvasSize.value as number[])[0] = w;
        (u.uCanvasSize.value as number[])[1] = h + overscan * 2;
        u.uOverscan.value = overscan;
        (u.uRectSize.value as number[])[0] = rect.width;
        (u.uRectSize.value as number[])[1] = rect.height;
        (u.uRectCenter.value as number[])[0] = rect.left + rect.width / 2;
        (u.uRectCenter.value as number[])[1] = rect.top + rect.height / 2;
        u.uCenterX.value = centerX;
        u.uBendStart.value = bendStart;
        u.uStrength.value = strength;
        (u.uBounds.value as number[])[0] = boundsLeft;
        (u.uBounds.value as number[])[1] = boundsRight;
        (u.uTarget.value as number[])[0] = targetLeft;
        (u.uTarget.value as number[])[1] = targetRight;
        u.uAmount.value = bend;
      });

      renderer.render({ scene: sceneRef.current!, frustumCull: false });
    };
    raf = requestAnimationFrame(loop);
    setEnabled(true);

    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.removeAttribute("data-bending");
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      // Deliberately not forcing WEBGL_lose_context here: React (in dev/StrictMode) can invoke this
      // effect's cleanup and setup back-to-back on the same mount, and killing the context on that first
      // cleanup leaves every Program compiled afterward silently broken (getShaderInfoLog returns null).
      // The canvas and its context are reclaimed normally once the element itself is unmounted.
    };
  }, []);

  const registerImage = useCallback((el: HTMLElement, src: string, options?: BendImageOptions) => {
    const renderer = rendererRef.current;
    const geometry = geometryRef.current;
    const scene = sceneRef.current;
    if (!renderer || !geometry || !scene) return () => {};
    const gl = renderer.gl;

    const texture = new Texture(gl, { generateMipmaps: false });
    const program = new Program(gl, {
      vertex: bendVertex,
      fragment: bendFragmentImage,
      transparent: true,
      cullFace: false,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tMap: { value: texture },
        uResolution: { value: [window.innerWidth, window.innerHeight] },
        uCanvasSize: { value: [window.innerWidth, window.innerHeight] },
        uOverscan: { value: 0 },
        uRectSize: { value: [1, 1] },
        uRectCenter: { value: [0, 0] },
        uCenterX: { value: window.innerWidth / 2 },
        uBendStart: { value: BEND_START },
        uStrength: { value: BEND_STRENGTH },
        uBounds: { value: [0, window.innerWidth] },
        uTarget: { value: [0, window.innerWidth] },
        uAmount: { value: 0 },
        uImageSize: { value: [1, 1] },
        uRadius: { value: options?.radius ?? 0 },
        uOpacity: { value: 1 },
        uFit: { value: options?.fit === "cover" ? 0 : 1 },
        uPosition: { value: options?.position ?? [0.5, 0.5] },
        uLetterboxColor: { value: options?.letterboxColor ?? [1, 1, 1] },
        uPadding: { value: options?.padding ?? [0, 0] },
      },
    });

    const image = new Image();
    image.crossOrigin = "anonymous";
    const onLoad = () => {
      texture.image = image;
      (program.uniforms.uImageSize.value as number[])[0] = image.naturalWidth;
      (program.uniforms.uImageSize.value as number[])[1] = image.naturalHeight;
    };
    image.addEventListener("load", onLoad);
    image.src = src;
    if (image.complete && image.naturalWidth) onLoad();

    const mesh = new Mesh(gl, { geometry, program });
    mesh.setParent(scene);

    const id = `img-${idRef.current++}`;
    entriesRef.current.set(id, { el, mesh });

    return () => {
      image.removeEventListener("load", onLoad);
      mesh.setParent(null);
      entriesRef.current.delete(id);
    };
  }, []);

  const registerPanel = useCallback((el: HTMLElement, color: [number, number, number], radius: number) => {
    const renderer = rendererRef.current;
    const geometry = geometryRef.current;
    const scene = sceneRef.current;
    if (!renderer || !geometry || !scene) return () => {};
    const gl = renderer.gl;

    const program = new Program(gl, {
      vertex: bendVertex,
      fragment: bendFragmentPanel,
      transparent: true,
      cullFace: false,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uColor: { value: color },
        uResolution: { value: [window.innerWidth, window.innerHeight] },
        uCanvasSize: { value: [window.innerWidth, window.innerHeight] },
        uOverscan: { value: 0 },
        uRectSize: { value: [1, 1] },
        uRectCenter: { value: [0, 0] },
        uCenterX: { value: window.innerWidth / 2 },
        uBendStart: { value: BEND_START },
        uStrength: { value: BEND_STRENGTH },
        uBounds: { value: [0, window.innerWidth] },
        uTarget: { value: [0, window.innerWidth] },
        uAmount: { value: 0 },
        uRadius: { value: radius },
        uOpacity: { value: 1 },
      },
    });

    const mesh = new Mesh(gl, { geometry, program });
    mesh.setParent(scene);

    const id = `panel-${idRef.current++}`;
    entriesRef.current.set(id, { el, mesh });

    return () => {
      mesh.setParent(null);
      entriesRef.current.delete(id);
    };
  }, []);

  // setTuning is a manual escape hatch - note it only sticks for a single frame, since the loop above
  // recomputes bendStart/strength from scroll speed every frame regardless.
  const setTuning = useCallback((tuning: Partial<BendTuning>) => {
    Object.assign(tuningRef.current, tuning);
  }, []);
  const getTuning = useCallback(() => ({ ...tuningRef.current }), []);

  const value = useMemo<BendContextValue>(
    () => ({ enabled, registerImage, registerPanel, setTuning, getTuning }),
    [enabled, registerImage, registerPanel, setTuning, getTuning]
  );

  return (
    <BendContext.Provider value={value}>
      {/* The layer spans this provider's content; the canvas inside is moved every frame to cover the window
          plus its overscan. overflow-y: clip stops that overscan from adding scroll height at the page's top or
          bottom, while x stays visible so cards can still bend out past this box toward the window's edges. */}
      <div className="relative">
        <div ref={layerRef} aria-hidden className="pointer-events-none absolute inset-0 z-0" style={{ overflowX: "visible", overflowY: "clip" }}>
          <canvas ref={canvasRef} className="absolute left-0 top-0 will-change-transform" />
        </div>
        {children}
      </div>
    </BendContext.Provider>
  );
}

// Defaults every tunable in one place so the demo page can read the same numbers it's adjusting.
export { BEND_RADIUS, BEND_START, BEND_STRENGTH };
