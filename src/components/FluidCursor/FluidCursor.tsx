"use client";

import { useEffect, useRef, type RefObject } from "react";
import { FLUID_CONFIG, FLUID_PALETTE } from "./config";
import { FluidSimulation } from "./FluidSimulation";
import { ColorWalker } from "./palette";

type FluidCursorProps = {
  /** The element the pointer has to be over for the effect to react - the trail itself can drift past it. */
  boundsRef: RefObject<HTMLElement>;
  /** "behind" (default) sits under this element's own text/images; "front" sits above everything in it. */
  layer?: "behind" | "front";
  /** "normal" alpha-blends the ink over the page; "multiply" instead darkens whatever is underneath it. */
  blendMode?: "normal" | "multiply";
};

/**
 * A soft, warm ink-in-water trail that follows the cursor, ported from Pavel Dobryakov's WebGL Fluid
 * Simulation (MIT) - see shaders.ts for the license notice and what was changed. Renders nothing under
 * `prefers-reduced-motion` or without WebGL. The canvas covers the whole viewport (fixed), so a trail is never
 * cut off at `boundsRef`'s edge when that section is only partly on screen - but new dye is only added while
 * the pointer is over `boundsRef` itself, so moving the mouse anywhere else on the page does nothing.
 */
export function FluidCursor({ boundsRef, layer = FLUID_CONFIG.layer, blendMode = FLUID_CONFIG.blendMode }: FluidCursorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const bounds = boundsRef.current;
    const canvas = canvasRef.current;
    if (!bounds || !canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const isMobile = /Mobi|Android/i.test(navigator.userAgent);
    const dyeResolution = isMobile ? FLUID_CONFIG.DYE_RESOLUTION_MOBILE : FLUID_CONFIG.DYE_RESOLUTION;

    let sim: FluidSimulation;
    try {
      sim = new FluidSimulation(canvas, dyeResolution);
    } catch {
      return; // no WebGL - render nothing
    }

    const dpr = Math.min(window.devicePixelRatio || 1, FLUID_CONFIG.MAX_DPR);
    const sizeCanvas = () => {
      const w = Math.max(1, Math.floor(window.innerWidth * dpr));
      const h = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        sim.resize();
      }
    };
    sizeCanvas();

    const colorWalker = new ColorWalker(FLUID_PALETTE, FLUID_CONFIG.COLOR_UPDATE_SPEED);

    const pointer = { x: 0.5, y: 0.5, hasPrev: false };
    let lastActivityAt = performance.now();
    const pendingSplats: { x: number; y: number; dx: number; dy: number; burst: boolean }[] = [];

    const toTexCoord = (clientX: number, clientY: number) => ({
      x: clientX / window.innerWidth,
      y: 1 - clientY / window.innerHeight,
    });

    const isOverBounds = (clientX: number, clientY: number) => {
      const rect = bounds.getBoundingClientRect();
      return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
    };

    const queueMove = (clientX: number, clientY: number) => {
      if (!isOverBounds(clientX, clientY)) {
        // Past the hero - stop adding dye, and forget the last point so re-entering doesn't draw one long
        // streak from wherever the pointer left.
        pointer.hasPrev = false;
        return;
      }
      const { x, y } = toTexCoord(clientX, clientY);
      if (pointer.hasPrev) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        if (Math.abs(dx) > 0.0001 || Math.abs(dy) > 0.0001) {
          pendingSplats.push({ x, y, dx, dy, burst: false });
          lastActivityAt = performance.now();
          wake();
        }
      }
      pointer.x = x;
      pointer.y = y;
      pointer.hasPrev = true;
    };

    const queueBurst = (clientX: number, clientY: number) => {
      if (!isOverBounds(clientX, clientY)) return;
      const { x, y } = toTexCoord(clientX, clientY);
      const angle = Math.random() * Math.PI * 2;
      pendingSplats.push({ x, y, dx: Math.cos(angle), dy: Math.sin(angle), burst: true });
      pointer.x = x;
      pointer.y = y;
      pointer.hasPrev = true;
      lastActivityAt = performance.now();
      wake();
    };

    const onMouseMove = (e: MouseEvent) => queueMove(e.clientX, e.clientY);
    const onMouseDown = (e: MouseEvent) => queueBurst(e.clientX, e.clientY);
    const onMouseLeave = () => {
      pointer.hasPrev = false;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) queueMove(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) queueBurst(e.touches[0].clientX, e.touches[0].clientY);
    };

    // Listening on window (not the bounds element) so the hero's own children - or anything layered over it,
    // like the fixed top bar - can't swallow events; isOverBounds above is what confines it to the hero.
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mousedown", onMouseDown, { passive: true });
    document.documentElement.addEventListener("mouseleave", onMouseLeave, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });

    let resizeTimer: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(sizeCanvas, 150);
    };
    window.addEventListener("resize", onResize);

    const onVisibilityChange = () => {
      if (!document.hidden) wake();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    let raf = 0;
    let running = false;
    let last = performance.now();

    function wake() {
      if (running || document.hidden) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function frame(now: number) {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;

      colorWalker.update(dt);

      for (const s of pendingSplats) {
        const forceMul = s.burst ? FLUID_CONFIG.CLICK_FORCE_MULTIPLIER : 1;
        const dyeMul = s.burst ? FLUID_CONFIG.CLICK_DYE_MULTIPLIER : 1;
        const color = colorWalker.current();
        // Clamped defensively: feeding the pressure solve values much above 1 makes it go unstable (NaN
        // spreads through the whole sim via the Jacobi iterations), which reads back as nothing everywhere,
        // not just an overbright splat - so no config change should be able to reintroduce that silently.
        const splatColor: [number, number, number] = [
          Math.min(color[0] * FLUID_CONFIG.DYE_INTENSITY * dyeMul, 1),
          Math.min(color[1] * FLUID_CONFIG.DYE_INTENSITY * dyeMul, 1),
          Math.min(color[2] * FLUID_CONFIG.DYE_INTENSITY * dyeMul, 1),
        ];
        sim.splat(s.x, s.y, s.dx * FLUID_CONFIG.SPLAT_FORCE * forceMul, s.dy * FLUID_CONFIG.SPLAT_FORCE * forceMul, splatColor);
        (window as unknown as Record<string, unknown>).__fluidLastSplat = { x: s.x, y: s.y, dx: s.dx, dy: s.dy, splatColor, burst: s.burst };
      }
      pendingSplats.length = 0;

      sim.step(dt);
      sim.render();

      const idle = now - lastActivityAt > FLUID_CONFIG.IDLE_PAUSE_MS;
      if (!document.hidden && !idle) {
        raf = requestAnimationFrame(frame);
      } else {
        running = false;
      }
    }

    wake();

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mousedown", onMouseDown);
      document.documentElement.removeEventListener("mouseleave", onMouseLeave);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      sim.dispose();
    };
  }, [boundsRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        // "behind": -1 keeps it above the page's own background but under everything else, including the
        // project cards' WebGL canvas, so a trail drifting down past the hero slides under the cards.
        zIndex: layer === "front" ? 50 : -1,
        mixBlendMode: blendMode === "multiply" ? "multiply" : "normal",
      }}
    />
  );
}
