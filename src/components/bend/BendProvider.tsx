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

export function useBendContext() {
  return useContext(BendContext);
}

/**
 * Mounts one fixed, full-screen WebGL canvas behind the page and gives descendants a way to register a DOM
 * element to be drawn as a bent plane instead. Nothing renders here itself - `useBend` (via BendImage /
 * BendPanel) is what registers elements once this is up and running.
 */
export function BendProvider({ children }: { children: React.ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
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
    if (!canvas) return;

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

    const resize = () => renderer.setSize(window.innerWidth, window.innerHeight);
    resize();
    window.addEventListener("resize", resize);

    let hidden = document.hidden;
    const onVisibility = () => {
      hidden = document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);

    const velocityTracker = new ScrollVelocityTracker();
    let bend = 0;
    let lastFrameTime = performance.now();

    let raf = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (hidden) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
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

      // The grid's own content width (not the page's outer padding) - at bend = 1 the grid's outer edges are
      // tuned to land exactly on the window edges. Measured fresh every frame, which is also what keeps this
      // correct across resizes without a dedicated listener.
      const gridEl = document.querySelector<HTMLElement>("[data-bend-bounds]");
      const gridWidth = gridEl?.getBoundingClientRect().width || w;
      const uMaxStrength = gridWidth > 0 ? w / gridWidth - 1 : 0;

      tuningRef.current.bendStart = BEND_START_REST + (BEND_START_MAX_FORCE - BEND_START_REST) * bend;
      tuningRef.current.strength = uMaxStrength * bend;

      const { bendStart, strength } = tuningRef.current;
      entriesRef.current.forEach(({ el, mesh }) => {
        const rect = el.getBoundingClientRect();
        const u = mesh.program.uniforms;
        (u.uResolution.value as number[])[0] = w;
        (u.uResolution.value as number[])[1] = h;
        (u.uRectSize.value as number[])[0] = rect.width;
        (u.uRectSize.value as number[])[1] = rect.height;
        (u.uRectCenter.value as number[])[0] = rect.left + rect.width / 2;
        (u.uRectCenter.value as number[])[1] = rect.top + rect.height / 2;
        u.uCenterX.value = centerX;
        u.uBendStart.value = bendStart;
        u.uStrength.value = strength;
      });

      renderer.render({ scene: sceneRef.current!, frustumCull: false });
    };
    raf = requestAnimationFrame(loop);
    setEnabled(true);

    return () => {
      cancelAnimationFrame(raf);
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
        uRectSize: { value: [1, 1] },
        uRectCenter: { value: [0, 0] },
        uCenterX: { value: window.innerWidth / 2 },
        uBendStart: { value: BEND_START },
        uStrength: { value: BEND_STRENGTH },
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
        uRectSize: { value: [1, 1] },
        uRectCenter: { value: [0, 0] },
        uCenterX: { value: window.innerWidth / 2 },
        uBendStart: { value: BEND_START },
        uStrength: { value: BEND_STRENGTH },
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
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-0" />
      {children}
    </BendContext.Provider>
  );
}

// Defaults every tunable in one place so the demo page can read the same numbers it's adjusting.
export { BEND_RADIUS, BEND_START, BEND_STRENGTH };
