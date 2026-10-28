"use client";

import { useEffect, useRef, type RefObject } from "react";
import { FLUID_CONFIG, FLUID_PALETTE } from "./config";
import { FluidSimulation } from "./FluidSimulation";
import { hsvToRgb, newColor } from "./palette";

type FluidCursorProps = {
  /** The element the pointer has to be over for the effect to react - the trail itself can drift past it. */
  boundsRef: RefObject<HTMLElement>;
  /** "behind" (default) sits under the page's content; "front" sits above everything. */
  layer?: "behind" | "front";
};

type RGB = [number, number, number];

/**
 * A fluid trail that follows the cursor: Pavel Dobryakov's WebGL Fluid Simulation (MIT - see shaders.ts),
 * driven exactly the way auracursor.framer.website drives it. Mouse events only record where the pointer is;
 * each animation frame then adds ONE splat at that spot, pushed by how far the pointer moved, in a colour
 * that changes about every 0.1s - so a stroke comes out as one broad, continuous shape whose colours blend.
 *
 * Renders nothing under `prefers-reduced-motion` or without WebGL. The canvas covers the whole viewport,
 * behind the page's content, but dye is only added while the pointer is over `boundsRef`.
 */
export function FluidCursor({ boundsRef, layer = FLUID_CONFIG.layer }: FluidCursorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const bounds = boundsRef.current;
    const canvas = canvasRef.current;
    if (!bounds || !canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // The canvas's buffer is its CSS size times the full device pixel ratio (no cap), as in the reference.
    const scaleByPixelRatio = (v: number) => Math.floor(v * (window.devicePixelRatio || 1));
    const sizeCanvas = () => {
      const w = Math.max(1, scaleByPixelRatio(canvas.clientWidth));
      const h = Math.max(1, scaleByPixelRatio(canvas.clientHeight));
      if (canvas.width === w && canvas.height === h) return false;
      canvas.width = w;
      canvas.height = h;
      return true;
    };
    sizeCanvas();

    let sim: FluidSimulation;
    try {
      sim = new FluidSimulation(canvas, FLUID_CONFIG.DYE_RESOLUTION);
    } catch {
      return; // no WebGL - render nothing
    }

    // The site is always light for now, so the ink always uses its light-background strength.
    const pickColor = () => newColor(FLUID_CONFIG.PALETTE ? FLUID_PALETTE : null, FLUID_CONFIG.COLOR_STRENGTH_LIGHT);

    // The reference's pointer record. Mouse events only update it; the frame loop reads it.
    const pointer = {
      texcoordX: 0,
      texcoordY: 0,
      prevTexcoordX: 0,
      prevTexcoordY: 0,
      deltaX: 0,
      deltaY: 0,
      moved: false,
      color: null as RGB | null,
      /** Over the hero right now - leaving stops new dye, and re-entering starts a fresh stroke (no streak). */
      inside: false,
      clientX: 0,
      clientY: 0,
    };
    let burstQueued = false;
    let lastActivityAt = performance.now();

    const isOverBounds = (clientX: number, clientY: number) => {
      const rect = bounds.getBoundingClientRect();
      return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
    };

    const aspect = () => canvas.width / canvas.height;
    const correctDeltaX = (d: number) => (aspect() < 1 ? d * aspect() : d);
    const correctDeltaY = (d: number) => (aspect() > 1 ? d / aspect() : d);

    // Puts the pointer at this spot with no movement - its next move is measured from here.
    const placePointer = (clientX: number, clientY: number) => {
      pointer.texcoordX = scaleByPixelRatio(clientX) / canvas.width;
      pointer.texcoordY = 1 - scaleByPixelRatio(clientY) / canvas.height;
      pointer.prevTexcoordX = pointer.texcoordX;
      pointer.prevTexcoordY = pointer.texcoordY;
      pointer.deltaX = 0;
      pointer.deltaY = 0;
      pointer.moved = false;
      pointer.clientX = clientX;
      pointer.clientY = clientY;
    };

    const onMove = (clientX: number, clientY: number) => {
      if (!isOverBounds(clientX, clientY)) {
        pointer.inside = false;
        pointer.moved = false;
        return;
      }
      lastActivityAt = performance.now();
      if (!pointer.inside) {
        pointer.inside = true;
        placePointer(clientX, clientY);
        if (!pointer.color) pointer.color = pickColor(); // colour picked on the first move
        wake();
        return;
      }
      pointer.prevTexcoordX = pointer.texcoordX;
      pointer.prevTexcoordY = pointer.texcoordY;
      pointer.texcoordX = scaleByPixelRatio(clientX) / canvas.width;
      pointer.texcoordY = 1 - scaleByPixelRatio(clientY) / canvas.height;
      pointer.deltaX = correctDeltaX(pointer.texcoordX - pointer.prevTexcoordX);
      pointer.deltaY = correctDeltaY(pointer.texcoordY - pointer.prevTexcoordY);
      pointer.moved = Math.abs(pointer.deltaX) > 0 || Math.abs(pointer.deltaY) > 0;
      pointer.clientX = clientX;
      pointer.clientY = clientY;
      wake();
    };

    const onDown = (clientX: number, clientY: number) => {
      if (!isOverBounds(clientX, clientY)) return;
      pointer.inside = true;
      placePointer(clientX, clientY);
      pointer.color = pickColor();
      burstQueued = true;
      lastActivityAt = performance.now();
      wake();
    };

    const onMouseMove = (e: MouseEvent) => onMove(e.clientX, e.clientY);
    const onMouseDown = (e: MouseEvent) => onDown(e.clientX, e.clientY);
    const onMouseLeave = () => {
      pointer.inside = false;
      pointer.moved = false;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) onDown(e.touches[0].clientX, e.touches[0].clientY);
    };

    // Listening on window (not the hero) so the hero's own children - or anything layered over it, like the
    // fixed top bar - can't swallow events; isOverBounds is what confines the effect to the hero.
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mousedown", onMouseDown, { passive: true });
    document.documentElement.addEventListener("mouseleave", onMouseLeave, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });

    // As in the reference, a resize only sets a flag - the next frame resizes the canvas and its buffers.
    let resizePending = false;
    const ro = new ResizeObserver(() => {
      resizePending = true;
      wake();
    });
    ro.observe(canvas);

    const onVisibilityChange = () => {
      if (!document.hidden) wake();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    // The resting glow only runs while the hero is on screen.
    let heroVisible = true;
    const io = new IntersectionObserver(([entry]) => {
      heroVisible = entry.isIntersecting;
      if (heroVisible) wake();
    });
    io.observe(bounds);

    const restingPointer = () =>
      FLUID_CONFIG.AMBIENT_ENABLED && heroVisible && pointer.inside && isOverBounds(pointer.clientX, pointer.clientY);

    let raf = 0;
    let running = false;
    let last = performance.now();
    let colorUpdateTimer = 0;
    let ambientPhase = 0;

    function wake() {
      if (running || document.hidden) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function frame(now: number) {
      const dt = Math.min((now - last) / 1000, 1 / 60);
      last = now;

      if (resizePending) {
        resizePending = false;
        if (sizeCanvas()) sim.resize();
      }

      // A fresh colour each time the accumulator fills - about every 0.1s at COLOR_UPDATE_SPEED 10.
      colorUpdateTimer += dt * FLUID_CONFIG.COLOR_UPDATE_SPEED;
      if (colorUpdateTimer >= 1) {
        colorUpdateTimer %= 1;
        if (pointer.color) pointer.color = pickColor();
      }

      if (burstQueued) {
        burstQueued = false;
        const c = pickColor();
        sim.splat(pointer.texcoordX, pointer.texcoordY, 10 * (Math.random() - 0.5), 30 * (Math.random() - 0.5), [c[0] * 10, c[1] * 10, c[2] * 10]);
      }

      // Exactly one splat per frame, at the pointer's current spot, pushed by its latest movement.
      if (pointer.moved && pointer.color) {
        pointer.moved = false;
        sim.splat(
          pointer.texcoordX,
          pointer.texcoordY,
          pointer.deltaX * FLUID_CONFIG.SPLAT_FORCE,
          pointer.deltaY * FLUID_CONFIG.SPLAT_FORCE,
          pointer.color,
        );
      }

      const stillFor = now - lastActivityAt;
      const resting = restingPointer();
      if (resting && stillFor > FLUID_CONFIG.AMBIENT_DELAY_MS) {
        ambientPhase += dt * FLUID_CONFIG.AMBIENT_PULSES_PER_SECOND * Math.PI * 2;
        const pulse = 1 - FLUID_CONFIG.AMBIENT_PULSE_DEPTH * (0.5 - 0.5 * Math.cos(ambientPhase));
        const ramp = Math.min(1, (stillFor - FLUID_CONFIG.AMBIENT_DELAY_MS) / FLUID_CONFIG.AMBIENT_RAMP_MS);
        const base = hsvToRgb(((now / 1000) * FLUID_CONFIG.AMBIENT_HUE_TURNS_PER_SECOND) % 1);
        // Scaled by frame time (relative to 60fps) so the glow settles at the same faintness on any refresh
        // rate - it adds dye every frame, so a fixed amount per frame would read twice as strong at 120Hz.
        const k = FLUID_CONFIG.COLOR_STRENGTH_LIGHT * FLUID_CONFIG.AMBIENT_DYE_MULTIPLIER * ramp * pulse * dt * 60;
        // No push - the dye just sits and spreads where it's added, so it reads as a still dot, not a swirl.
        sim.splat(pointer.texcoordX, pointer.texcoordY, 0, 0, [base[0] * k, base[1] * k, base[2] * k], FLUID_CONFIG.AMBIENT_SIZE);
      } else {
        ambientPhase = 0;
      }

      sim.step(dt);
      sim.render();

      // Keeps running while there's a resting pointer over the hero; otherwise pauses once the last trail has
      // faded (nothing visible changes from then on).
      const idle = stillFor > FLUID_CONFIG.IDLE_PAUSE_MS && !resting;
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
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mousedown", onMouseDown);
      document.documentElement.removeEventListener("mouseleave", onMouseLeave);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchstart", onTouchStart);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      ro.disconnect();
      io.disconnect();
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
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        // "behind": -1 keeps it above the page's own background but under everything else, including the
        // project cards' WebGL canvas, so a trail drifting down past the hero slides under the cards.
        zIndex: layer === "front" ? 50 : -1,
      }}
    />
  );
}
