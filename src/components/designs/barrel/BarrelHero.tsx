"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { projects, siteConfig } from "@/lib/data";
import { galleryOf } from "@/components/ui/ProjectCard";
import { cn } from "@/lib/utils";
import { barrelTiles, type BarrelTile } from "./barrelTiles";

// ---- Scroll timing ----
// `p` is how far the visitor is through the hero's scroll track: 0 at the top of the page, 1 once they've
// scrolled TRACK_VH of a screen. Each phase below runs over its own slice of that 0 → 1.
const TRACK_VH = 100; // one screen of scrolling clears the wall, so the first case study is right there after it
const FLATTEN: Phase = [0, 0.45]; // the cylinder unbends to a flat wall, and the tilt and drift settle to rest
const FADE: Phase = [0.06, 0.4]; // process tiles fade and drop away (each starts a little after the last)
const FLY: Phase = [0.45, 1]; // case-study tiles travel from the flat wall onto their cards
const HANDOFF: Phase = [0.94, 1]; // each tile fades out over its card, so the real card takes over seamlessly
// The wall's background fades, uncovering the sidebar and the page. It waits until the tiles are nearly on their
// cards, since the real cards show through it and would otherwise appear twice.
const BACKDROP: Phase = [0.7, 0.97];
const TEXT_OUT: Phase = [0.42, 0.62]; // the name and intro fade before the tiles cross them; the sidebar repeats them

// ---- The wall's shape, for wide screens and for phones ----
type WallShape = {
  columns: number;
  tiles: number; // how many tiles from barrelTiles to use
  colWidth: number; // a column's width, as a fraction of the window width
  gap: number; // px between tiles, both across and down
  radius: number; // the cylinder's radius, as a multiple of the window width - smaller curves more
  perspective: number; // the viewer's distance from the screen, as a multiple of the window width
  tilt: [number, number]; // most the cursor can turn the wall, in degrees: [around the vertical axis, around the horizontal]
};
const DESKTOP: WallShape = { columns: 5, tiles: 13, colWidth: 0.24, gap: 40, radius: 1.1, perspective: 1.1, tilt: [5, 3] };
const PHONE: WallShape = { columns: 3, tiles: 8, colWidth: 0.56, gap: 14, radius: 1.4, perspective: 1.4, tilt: [0, 0] };

// Columns drift up and down on their own, alternating direction, this far and this slowly.
const DRIFT_PX = 28;
const DRIFT_PERIOD_S = 18;
// Scrolling sideways (trackpad, shift + wheel, or a sideways swipe on a phone) spins the wall around the cylinder.
// It stops listening once the wall starts clearing, so a stray sideways nudge can't throw tiles off course.
const PAN_UNTIL = 0.3;
// If the wall can't hold ~40fps once it's settled in, it's swapped for the flat version.
const SLOW_FRAME_MS = 25;

type Phase = [number, number];
type Mode = "pending" | "barrel" | "flat";
/** A tile with its place on the wall worked out. `arc` is how far along the curved wall its column sits from the
 *  middle (px, measured around the curve); `y` is its centre's height relative to the middle of the screen. */
type Placed = { tile: BarrelTile; col: number; arc: number; y: number; w: number; h: number };

/** Whether a case study's card draws its cover edge to edge (no 16px beige inset), so its tile can match. */
const coverIsEdgeToEdge = (slug: string) => {
  const project = projects.find((p) => p.slug === slug);
  return !!project && !!galleryOf(project)[0].cover;
};

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
/** Where `p` is within a phase, from 0 (not started) to 1 (finished). */
const progressIn = (p: number, [start, end]: Phase) => clamp01((p - start) / (end - start));
/** Slow in, slow out. */
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Lays tiles into columns like a masonry grid: each goes into the shortest column so far, and ties go to the
 * column nearest the middle - so the first tiles in barrelTiles land front and centre.
 */
function buildWall(tiles: BarrelTile[], shape: WallShape, windowWidth: number): Placed[] {
  const w = shape.colWidth * windowWidth;
  const middle = Math.floor(shape.columns / 2);
  const byCloseness = Array.from({ length: shape.columns }, (_, i) => i).sort(
    (a, b) => Math.abs(a - middle) - Math.abs(b - middle)
  );
  const heights: number[] = Array(shape.columns).fill(0);
  const stacked = tiles.map((tile) => {
    const col = byCloseness.reduce((best, c) => (heights[c] < heights[best] ? c : best), byCloseness[0]);
    const h = w / (tile.ratio ?? 4 / 3);
    const top = heights[col];
    heights[col] += h + shape.gap;
    return { tile, col, top, h };
  });
  return stacked.map(({ tile, col, top, h }) => {
    const columnHeight = heights[col] - shape.gap;
    // Every other column sits a little lower, so the rows never line up into a plain grid.
    const stagger = (Math.abs(col - middle) % 2) * w * 0.22;
    return { tile, col, arc: (col - middle) * (w + shape.gap), y: top + h / 2 - columnHeight / 2 + stagger, w, h };
  });
}

/** The picture area a case study's card draws its cover into (the first thing inside the card). */
const findCard = (slug: string) =>
  (document.querySelector(`[data-project-card="${slug}"]`)?.firstElementChild as HTMLElement | null) ?? null;

/**
 * The screen before Sidebar v2's homepage: a wall of large tiles bent around the inside of a cylinder, with my
 * name and intro over it. It drifts on its own and turns a little with the cursor; scrolling one screen flattens
 * it, drops the process tiles away, and flies each case-study tile onto its card in the list below.
 *
 * How it sits on the page: an empty, one-screen-tall spacer in the page's flow gives the scroll track, and the
 * wall itself is pinned over the whole window (sidebar included) while that spacer scrolls past underneath it.
 * By the time the spacer has gone by, the cards have scrolled up to their usual place - which is where the
 * tiles land - and the wall hides itself.
 *
 * Reduced motion, or a device that can't keep it smooth, gets a flat, still grid that simply scrolls away.
 */
export function BarrelHero() {
  const reduceMotion = useReducedMotion();
  const [mode, setMode] = useState<Mode>("pending");
  const [shape, setShape] = useState<WallShape>(DESKTOP);

  const spacerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const tileRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Pick the version once we know the visitor's settings and screen.
  useEffect(() => {
    if (reduceMotion) return setMode("flat");
    const pickShape = () => setShape(window.innerWidth < 768 ? PHONE : DESKTOP);
    pickShape();
    setMode("barrel");
    window.addEventListener("resize", pickShape);
    return () => window.removeEventListener("resize", pickShape);
  }, [reduceMotion]);

  const tiles = barrelTiles.slice(0, shape.tiles);

  useEffect(() => {
    if (mode !== "barrel") return;
    const overlay = overlayRef.current!;
    const scene = sceneRef.current!;

    let wall = buildWall(tiles, shape, window.innerWidth);
    const onResize = () => (wall = buildWall(tiles, shape, window.innerWidth));
    window.addEventListener("resize", onResize);

    // The cursor's position, from -1 to 1 across the window, and the tilt easing toward it.
    const canTilt = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const pointer = { x: 0, y: 0 };
    const tilt = { x: 0, y: 0 };
    const onPointer = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    if (canTilt) window.addEventListener("pointermove", onPointer);

    // How far the wall has been spun sideways (px around the curve): where it's headed, and where it is now,
    // easing after it the same way the tilt does.
    const pan = { target: 0, current: 0 };
    const progress = () => clamp01(window.scrollY / (spacerRef.current?.offsetHeight || window.innerHeight));
    const onWheel = (e: WheelEvent) => {
      // Only mostly-sideways scrolls spin the wall; up and down still scroll the page as normal.
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || progress() > PAN_UNTIL) return;
      // Scrolling right moves the wall left, like any sideways-scrolling strip. Also stops the browser treating
      // the swipe as "go back a page".
      e.preventDefault();
      pan.target -= e.deltaX;
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    // A sideways swipe on a phone drags the wall along with the finger.
    let touchX: number | null = null;
    let touchY = 0;
    const onTouchStart = (e: TouchEvent) => {
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchX === null || progress() > PAN_UNTIL) return;
      const dx = e.touches[0].clientX - touchX;
      const dy = e.touches[0].clientY - touchY;
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
      if (Math.abs(dx) > Math.abs(dy)) pan.target += dx;
    };
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    const root = document.documentElement;
    const previousOverscroll = root.style.overscrollBehaviorX;
    root.style.overscrollBehaviorX = "none";

    // Tiles only fly to cards on wide screens, where the sidebar is pinned and the cards are right below the
    // wall. On phones the sidebar sits above the cards, so their tiles fade out like the rest.
    const flies = window.innerWidth >= 1024;
    const cards: (HTMLElement | null)[] = wall.map(() => null);

    const start = performance.now();
    let last = start;
    let slowFrames = 0;
    let timedFrames = 0;
    let raf = 0;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const t = (now - start) / 1000;

      // Watch the frame rate from 0.8s to 2s in (after images have decoded) and give up on the 3D if it's slow.
      if (t > 0.8 && t < 2) {
        timedFrames++;
        if (dt * 1000 > SLOW_FRAME_MS) slowFrames++;
      } else if (t >= 2 && timedFrames > 0) {
        if (slowFrames / timedFrames > 0.5) return setMode("flat");
        timedFrames = 0;
      }

      const p = progress();

      // Fully scrolled past: hide the wall so the page underneath can be used.
      overlay.style.visibility = p >= 1 ? "hidden" : "visible";
      overlay.style.pointerEvents = p < 0.9 ? "auto" : "none";
      if (p >= 1) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // How bent the wall is: 1 is the full cylinder, 0 is flat. Tilt and drift fade out with it.
      const bend = 1 - ease(progressIn(p, FLATTEN));

      // Ease the tilt toward the cursor - about a third of a second to catch up, whatever the frame rate - and
      // turn the whole wall by it. Moving right turns the wall to look right; moving down tips it to look down.
      const follow = 1 - Math.exp(-dt / 0.35);
      tilt.x = lerp(tilt.x, canTilt ? -pointer.y * shape.tilt[1] : 0, follow);
      tilt.y = lerp(tilt.y, canTilt ? pointer.x * shape.tilt[0] : 0, follow);
      scene.style.transform = `rotateX(${tilt.x * bend}deg) rotateY(${tilt.y * bend}deg)`;
      overlay.style.perspective = `${shape.perspective * vw}px`;

      backdropRef.current!.style.opacity = String(1 - ease(progressIn(p, BACKDROP)));
      textRef.current!.style.opacity = String(1 - ease(progressIn(p, TEXT_OUT)));
      // The soft wash behind the text strengthens as the wall flattens, so the text reads clearly once it's clear.
      scrimRef.current!.style.opacity = String(lerp(0.75, 1, 1 - bend));

      const radius = shape.radius * vw;
      pan.current = lerp(pan.current, pan.target, 1 - Math.exp(-dt / 0.25));
      // The wall loops: once a column is spun past one end it comes back round at the other, so there's always
      // a full wall in view. The full loop is all the columns side by side; columns only jump while they're
      // past the edge of the screen.
      const loop = shape.columns * (shape.colWidth * vw + shape.gap);
      wall.forEach((placed, i) => {
        const el = tileRefs.current[i];
        if (!el) return;
        const arc = (((placed.arc + pan.current + loop / 2) % loop) + loop) % loop - loop / 2;

        // ---- Where the tile sits on the curved wall ----
        // Picture looking down on the cylinder from above, with us standing inside it near the front. A column
        // `arc` px along the wall from the middle sits at an angle of arc / radius around the cylinder's axis.
        // Its position across the screen is then radius × sin(angle), and it comes radius × (1 − cos(angle))
        // toward us - which is why the outer columns look bigger and bend inward. It's also turned by that same
        // angle, so it faces the middle. `bend` scales the angle down (and the radius up) to unbend the wall
        // smoothly: at 0 the angle is 0 and every tile is just `arc` px across, flat on the screen.
        let x = arc;
        let z = 0;
        let angle = 0;
        if (bend > 0.001) {
          const r = radius / bend;
          angle = arc / r;
          x = r * Math.sin(angle);
          z = r * (1 - Math.cos(angle));
        }

        // Slow drift, odd columns opposite to even ones, and the load-in: tiles rise into place one column at
        // a time, middle first.
        const direction = placed.col % 2 ? 1 : -1;
        const drift = Math.sin((t / DRIFT_PERIOD_S) * Math.PI * 2) * DRIFT_PX * direction * bend;
        const middle = Math.floor(shape.columns / 2);
        const enter = ease(clamp01((t - 0.1 - Math.abs(placed.col - middle) * 0.12) / 0.9));

        let w = placed.w;
        let h = placed.h;
        let left = vw / 2 + x - w / 2;
        let top = vh / 2 + placed.y + drift + (1 - enter) * 40 - h / 2;
        let opacity = enter;

        const slug = placed.tile.caseStudySlug;
        if (!cards[i] || !cards[i]!.isConnected) cards[i] = flies && slug ? findCard(slug) : null;
        const card = cards[i];

        if (card) {
          // ---- Flying onto its card ----
          // The card keeps moving up the screen as the page scrolls, so its spot is re-read every frame; the
          // tile slides from its place on the (by now flat) wall toward it, arriving exactly as p reaches 1.
          const f = ease(progressIn(p, FLY));
          if (f > 0) {
            const rect = card.getBoundingClientRect();
            left = lerp(left, rect.left, f);
            top = lerp(top, rect.top, f);
            w = lerp(w, rect.width, f);
            h = lerp(h, rect.height, f);
          }
          opacity *= 1 - progressIn(p, HANDOFF);
        } else {
          // ---- Fading and dropping away ----
          // Each tile starts a touch after the one before, so they leave in a loose ripple, not all at once.
          const delay = (i % 6) * 0.03;
          const f = ease(progressIn(p, [FADE[0] + delay, FADE[1] + delay]));
          top += f * 140;
          opacity *= 1 - f;
        }

        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
        el.style.opacity = String(opacity);
        // Moved into place, then turned to face the middle of the cylinder (CSS reads these right to left).
        el.style.transform = `translate3d(${left}px, ${top}px, ${z}px) rotateY(${-angle}rad)`;
      });
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      root.style.overscrollBehaviorX = previousOverscroll;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, shape]);

  if (mode === "flat") return <FlatHero />;

  return (
    <>
      {/* The scroll track: an empty screen's height that scrolls by while the wall stays pinned over it. */}
      <div ref={spacerRef} aria-hidden style={{ height: `${TRACK_VH}vh` }} />

      <section
        ref={overlayRef}
        aria-label="Intro"
        className="fixed inset-0 z-[60] overflow-hidden"
        style={{ perspectiveOrigin: "50% 50%" }}
      >
        <div ref={backdropRef} className="absolute inset-0 bg-slate-50" />

        <div ref={sceneRef} className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
          {mode === "barrel" &&
            tiles.map((tile, i) => (
              <div
                key={tile.src}
                ref={(el) => {
                  tileRefs.current[i] = el;
                }}
                className={cn(
                  "absolute left-0 top-0 overflow-hidden opacity-0 shadow-[0_24px_48px_-24px_rgb(var(--text-primary)/0.25)]",
                  // Sketches sit on the beige paper tone; screens on white. Case-study tiles copy their card's
                  // beige frame and 16px inset so the landing is seamless.
                  tile.type === "sketch" || tile.caseStudySlug ? "bg-surface-200" : "bg-card",
                  tile.caseStudySlug && !coverIsEdgeToEdge(tile.caseStudySlug) && "p-4"
                )}
                style={{ willChange: "transform, opacity" }}
              >
                <div className="relative h-full w-full">
                  <Image
                    src={tile.src}
                    alt={tile.alt}
                    fill
                    sizes={shape === PHONE ? "56vw" : "24vw"}
                    // The middle column is on screen first; the rest can wait.
                    loading={i < 3 ? "eager" : "lazy"}
                    unoptimized={tile.src.endsWith(".svg")}
                    className={tile.caseStudySlug ? "object-contain" : "object-cover"}
                  />
                </div>
              </div>
            ))}
        </div>

        <div ref={textRef} className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6">
          <div className="relative flex max-w-xl flex-col items-center gap-4 text-center">
            {/* A soft wash of the page colour behind the words, so they stay legible over the pictures. */}
            <div
              ref={scrimRef}
              aria-hidden
              className="absolute -inset-x-24 -inset-y-20 -z-10 bg-[radial-gradient(closest-side,rgb(var(--slate-50)/0.92),rgb(var(--slate-50)/0.6)_60%,transparent)]"
            />
            <h1 className="animate-fade-up text-5xl font-medium text-text-primary">{siteConfig.name}</h1>
            <p className="animate-fade-up text-lg text-text-secondary">{siteConfig.bio}</p>
          </div>
        </div>
      </section>
    </>
  );
}

/** The still version: my name and intro above a flat grid of the same tiles, scrolling away like any section. */
function FlatHero() {
  return (
    // Above the pinned sidebar while it's on screen, so the intro reads as its own first screen.
    <section aria-label="Intro" className="relative z-50 min-h-screen bg-slate-50 px-6 py-16 lg:px-16">
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 text-center">
        <h1 className="text-5xl font-medium text-text-primary">{siteConfig.name}</h1>
        <p className="text-lg text-text-secondary">{siteConfig.bio}</p>
      </div>
      <div className="mx-auto mt-12 max-w-6xl columns-2 gap-6 lg:columns-3">
        {barrelTiles.slice(0, PHONE.tiles).map((tile) => (
          <div
            key={tile.src}
            className={cn(
              "relative mb-6 break-inside-avoid overflow-hidden",
              tile.type === "sketch" || tile.caseStudySlug ? "bg-surface-200" : "bg-card"
            )}
            style={{ aspectRatio: tile.ratio ?? 4 / 3 }}
          >
            <Image
              src={tile.src}
              alt={tile.alt}
              fill
              sizes="(min-width: 1024px) 33vw, 50vw"
              unoptimized={tile.src.endsWith(".svg")}
              className="object-cover"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
