"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { siteConfig, type Project } from "@/lib/data";
import { coverOf, gradientOf, videoOf } from "./cover";
import { CompanyName } from "@/components/ui/CompanyName";
import { GodRays } from "./GodRays";

// ---- Size ----
// Cards share one height and take their width from their picture, so the strip reads as one even band.
const CARD_HEIGHT = "clamp(220px, min(44vh, 68vw), 440px)";
const GAP = 20; // px between cards
// A light blur over the cards at each side of the strip, strongest at the edge and fading out over this width.
const EDGE_BLUR_WIDTH = 100; // px
const EDGE_BLUR = 6; // px of blur at the very edge

// ---- The curve ----
// Cards sit on the inside of a cylinder around the viewer: the ones out at the sides swing in to face the
// middle and come a little closer. At rest the curve is gentle; moving the strip pulls it tighter, then it
// relaxes back once the strip settles.
const RADIUS_AT_REST = 1.1; // cylinder radius as a multiple of the window width - bigger is flatter
const RADIUS_MOVING = 0.55; // the tightest it gets while the strip is moving fast
const SPEED_FOR_FULL_BEND = 40; // px per frame of movement that bends it all the way
const PERSPECTIVE = 1400; // px

// ---- Movement ----
// Scrolling and dragging move the strip continuously, like scrolling a page - a hard flick runs on through as many
// cards as the trackpad's momentum carries it. Once you stop, it coasts on at the speed it was going and slows
// onto the next card in the direction it was moving, so it never jolts, stops short or turns back.
const FOLLOW_MS = 60; // how closely the strip trails scrolling (a time constant; smooths a mouse wheel's clicks)
const GLIDE = 6; // how firmly it's drawn onto a card once you let go (a critically damped spring, per second)
// Scrolling moves the strip this much of the distance scrolled. The cards are wide, so one to one, an ordinary
// swipe and its momentum would run through several of them.
const SCROLL_SCALE = 0.4;
const WHEEL_SETTLE_MS = 80; // a pause in scrolling this long counts as letting go
// Once a trackpad's momentum has slowed to this many px a scroll event, the strip takes over and glides onto a
// card itself, rather than coasting to a stop between cards and having to start up again to reach one.
const HANDOVER_PX = 15;
// A slow scroll, an arrow key or letting go of a drag instead snaps the strip onto its card: quick, and
// overshooting a little before it settles back, so it lands with a thunk.
// Only a scroll that keeps up more than SLOW_SPEED (px a second) for FLICK_EVENTS scroll events in a row counts
// as a flick and glides; anything gentler, including an ordinary swipe, snaps.
const SLOW_SPEED = 3500;
const FLICK_EVENTS = 3;
const SPEED_SMOOTHING_MS = 40; // speed is averaged over about this long, so one jumpy event can't make a flick
const SNAP_MS = 540;
const SNAP_EASE: [number, number, number, number] = [0.65, 0, 0.18, 1.3]; // a CSS cubic-bezier
const WHEEL_THRESHOLD = 30; // px of slow scrolling before it snaps
// A slow scroll that never pauses keeps snapping, but scrolling in the first WHEEL_REPEAT_MS after a snap is
// ignored and it then takes WHEEL_REPEAT_PX more - so the momentum a trackpad adds after an ordinary swipe
// doesn't carry it on another card.
const WHEEL_REPEAT_MS = 900;
const WHEEL_REPEAT_PX = 150;
const BACK_TOLERANCE = 0.15; // stopping only this far past a card (as a share of a card) drifts back to it
const DRAG_THRESHOLD = 5; // px moved before a press counts as a drag rather than a click
const MIN_TURN = 0.18; // a scroll or drag shorter than this share of a card springs back; longer moves at least one
const MIN_COPIES = 2;
const INTRO_RATIO = 16 / 10; // the intro card, ahead of the projects
const VIDEO_DELAY_MS = 300; // the middle card starts its recording once the strip has rested on it this long // the set of cards repeats at least this often, so the loop never shows a seam

// A project's card, or (with no project) the intro card ahead of them.
type Tile = { project?: Project; src: string; alt: string; ratio: number; cover?: boolean; position?: string };

const wrap = (x: number, length: number) => ((((x + length / 2) % length) + length) % length) - length / 2;
/** `n` wrapped into 0 … length - 1. */
const mod = (n: number, length: number) => ((n % length) + length) % length;

/** The easing curve of a CSS cubic-bezier(x1, y1, x2, y2), as a function of time from 0 to 1. */
function cubicBezier([x1, y1, x2, y2]: [number, number, number, number]) {
  const at = (a: number, b: number, t: number) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
  return (x: number) => {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      if (at(x1, x2, mid) < x) lo = mid;
      else hi = mid;
    }
    return at(y1, y2, (lo + hi) / 2);
  };
}
const snapEase = cubicBezier(SNAP_EASE);

/**
 * Carousel: one card per project (its cover picture) in a horizontal strip that loops forever. Scroll (either
 * direction) or drag to glide it along, or use the arrow keys to move a card at a time; it curves around you as it moves.
 * The project of the card in the middle is named underneath. Clicking any card opens its case study.
 */
export function ProjectCarousel({ projects }: { projects: Project[] }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const viewport = useRef<HTMLDivElement>(null);
  const cardEls = useRef<(HTMLDivElement | null)[]>([]);
  const [copies, setCopies] = useState(MIN_COPIES);
  // Which card is in the middle. It counts up or down without wrapping, so the strip always moves the short way.
  const [index, setIndex] = useState(0);
  // The card playing its recording: the one in the middle, once the strip has rested there for a moment, so a
  // flick through several cards doesn't start (and load) each one's video on the way past.
  const [playing, setPlaying] = useState<number | null>(null);
  useEffect(() => {
    setPlaying(null);
    if (reduceMotion) return;
    const timer = window.setTimeout(() => setPlaying(index), VIDEO_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [index, reduceMotion]);

  const set = useMemo<Tile[]>(
    () => [
      { src: "", alt: "", ratio: INTRO_RATIO },
      ...projects.map((project) => {
        const g = coverOf(project);
        return {
          project,
          src: g.src,
          alt: g.alt ?? project.title,
          ratio: g.ratio,
          cover: g.cover,
          position: g.position,
        };
      }),
    ],
    [projects]
  );
  const tiles = useMemo(() => Array.from({ length: copies }, () => set).flat(), [set, copies]);

  // Shared between the animation loop and the input handlers, so moving the strip never re-renders React.
  // `target` is where the strip is headed and `offset` where it's drawn, in px, with `velocity` in px a second.
  // While `scrolling` (a scroll or drag that started on card `gestureStart`) it trails `target`; otherwise it
  // glides onto card `goal` - or, with `snapStart` set, snaps there from `snapFrom`. `letGo` asks the loop to pick
  // that card, since only it knows the cards' widths.
  const motion = useRef({
    target: 0,
    offset: 0,
    velocity: 0,
    scrolling: false,
    dragging: false,
    letGo: false,
    gestureStart: 0,
    goal: 0,
    snapFrom: 0,
    snapStart: null as number | null,
    bend: 0,
  });
  const indexRef = useRef(0); // the card nearest the middle
  const drag = useRef({ down: false, startX: 0, startTarget: 0, moved: false });

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;

    let frame = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const m = motion.current;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const width = el.clientWidth;
      const widths = cardEls.current.slice(0, tiles.length).map((c) => c?.offsetWidth ?? 0);
      const setLength = widths.slice(0, set.length).reduce((sum, w) => sum + w + GAP, 0);
      // Too few copies to fill the window (plus a card each side) and the wrap would show - add more.
      if (setLength > 0 && setLength * copies < width + setLength * 0.5 + 2 * Math.max(...widths)) {
        setCopies((c) => c + 1);
      }
      const length = setLength * copies;

      // Where the strip has to be for each card to sit dead centre. Card `i` counts on past the end of the set
      // without wrapping, so the strip always moves the short way.
      const centres: number[] = [];
      let left = 0;
      widths.forEach((w) => {
        centres.push(left + w / 2 - widths[0] / 2); // the first card starts in the middle
        left += w + GAP;
      });
      const centreOf = (i: number) => Math.floor(i / set.length) * setLength + (centres[mod(i, set.length)] ?? 0);
      const pitch = setLength / set.length || 1; // an average card plus its gap
      // Where it would coast to on its own from here, so the card it settles on is one it reaches naturally. A drag
      // snaps to the card it was dragged to instead, however fast it was let go.
      const projected = m.letGo && !m.dragging ? m.offset + m.velocity / GLIDE : m.offset;
      const near = Math.floor(Math.min(m.offset, projected) / (setLength || 1)) * set.length;
      const candidates = Array.from({ length: 2 * set.length + 3 }, (_, k) => near - 1 + k);
      const nearest = candidates.reduce((a, b) =>
        Math.abs(centreOf(b) - m.offset) < Math.abs(centreOf(a) - m.offset) ? b : a
      );

      // Letting go of a scroll or drag: on to the next card the way it was moving, and at least one card on from
      // any real movement; a nudge too small to count drifts back.
      if (m.letGo) {
        const moved = m.target - centreOf(m.gestureStart);
        const way = Math.sign(m.velocity) || Math.sign(moved);
        // Still moving, it goes on to the first card past where it would coast to; at a standstill, just past a
        // card drifts back to it.
        const tolerance = Math.abs(m.velocity) < 50 ? BACK_TOLERANCE * pitch : 0;
        const ahead =
          way > 0
            ? candidates.find((i) => centreOf(i) >= projected - tolerance) ?? nearest
            : [...candidates].reverse().find((i) => centreOf(i) <= projected + tolerance) ?? nearest;
        m.goal =
          Math.abs(moved) < MIN_TURN * pitch
            ? m.gestureStart
            : ahead === m.gestureStart
              ? m.gestureStart + Math.sign(moved)
              : ahead;
        // A drag lets go with the same snap as a slow scroll; a scroll glides on.
        if (m.dragging) {
          m.snapFrom = m.offset;
          m.snapStart = now;
        }
        m.letGo = m.scrolling = m.dragging = false;
      }

      const prev = m.offset;
      if (m.scrolling) {
        m.offset = m.dragging ? m.target : m.offset + (m.target - m.offset) * (1 - Math.exp((-dt * 1000) / FOLLOW_MS));
        if (dt > 0) m.velocity += ((m.offset - prev) / dt - m.velocity) * 0.5;
      } else {
        m.target = centreOf(m.goal);
        if (reduceMotion) {
          m.offset = m.target;
          m.velocity = 0;
        } else if (m.snapStart !== null) {
          const t = Math.min(1, (now - m.snapStart) / SNAP_MS);
          m.offset = m.snapFrom + (m.target - m.snapFrom) * snapEase(t);
          if (dt > 0) m.velocity = (m.offset - prev) / dt;
          if (t === 1) {
            m.snapStart = null;
            m.velocity = 0;
          }
        } else if (m.offset !== m.target) {
          // Carry on at the speed it was going and slow onto the card, without passing it.
          const gap = m.target - m.offset;
          m.velocity += (GLIDE * GLIDE * gap - 2 * GLIDE * m.velocity) * dt;
          m.offset += m.velocity * dt;
          if (Math.sign(m.target - m.offset) !== Math.sign(gap) || (Math.abs(gap) < 0.1 && Math.abs(m.velocity) < 1)) {
            m.offset = m.target;
            m.velocity = 0;
          }
        }
      }
      indexRef.current = nearest;
      setIndex(nearest);

      const speed = Math.abs(m.offset - prev);
      m.bend += (Math.min(1, speed / SPEED_FOR_FULL_BEND) - m.bend) * 0.12;
      const radius =
        width * (reduceMotion ? Infinity : RADIUS_AT_REST + (RADIUS_MOVING - RADIUS_AT_REST) * m.bend);

      widths.forEach((w, k) => {
        const card = cardEls.current[k];
        if (!card) return;
        const x = wrap(centres[k] - m.offset, length);
        if (!isFinite(radius)) {
          card.style.transform = `translate3d(${x - w / 2}px, -50%, 0)`;
          return;
        }
        const angle = Math.max(-1.3, Math.min(1.3, x / radius));
        const screenX = radius * Math.sin(angle);
        const z = radius * (1 - Math.cos(angle));
        card.style.transform = `translate3d(${screenX - w / 2}px, -50%, ${z}px) rotateY(${-angle}rad)`;
      });

      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    let settleTimer = 0;
    let lastWheel = 0;
    let lastSize = 0;
    let handedOver = false;
    let slow = false; // this scroll is a slow one, snapping a card at a time
    let slowTotal = 0;
    let speed = 0; // how fast it's being scrolled, px a second
    let fastEvents = 0; // scroll events in a row above SLOW_SPEED
    let lastSnap = 0;

    // Trackpads scroll sideways, mouse wheels scroll down - either one moves the strip along.
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const m = motion.current;
      const now = performance.now();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const size = Math.abs(delta);
      const newGesture = now - lastWheel >= WHEEL_SETTLE_MS;
      const fading = !newGesture && size <= lastSize + 1; // the trackpad's momentum dying away
      // Judged by speed, not by the size of each event: trackpads send smaller, more frequent events on faster screens.
      // The first event of a scroll has nothing to measure against, so it starts from a standstill.
      if (newGesture) {
        speed = 0;
      } else {
        const gap = Math.max(4, now - lastWheel);
        speed += ((size / gap) * 1000 - speed) * Math.min(1, gap / SPEED_SMOOTHING_MS);
      }
      fastEvents = speed >= SLOW_SPEED ? fastEvents + 1 : 0;
      lastWheel = now;
      lastSize = size;
      if (handedOver && fading) return; // already gliding onto a card - let the rest of the momentum go
      handedOver = false;

      // A scroll that starts slowly snaps a card at a time, until it speeds up into a flick.
      if (newGesture) {
        slow = true;
        slowTotal = 0;
        lastSnap = 0;
      }
      if (fastEvents >= FLICK_EVENTS) slow = false;
      if (slow) {
        if (lastSnap !== 0 && now - lastSnap <= WHEEL_REPEAT_MS) return;
        slowTotal += delta;
        if (Math.abs(slowTotal) >= (lastSnap === 0 ? WHEEL_THRESHOLD : WHEEL_REPEAT_PX)) {
          snap(Math.sign(slowTotal));
          slowTotal = 0;
          lastSnap = now;
        }
        return;
      }

      startGesture();
      m.target += delta * SCROLL_SCALE;
      window.clearTimeout(settleTimer);
      if (fading && size < HANDOVER_PX) {
        m.letGo = handedOver = true;
      } else {
        settleTimer = window.setTimeout(() => (m.letGo = true), WHEEL_SETTLE_MS);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") snap(1);
      if (e.key === "ArrowLeft") snap(-1);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
    // go, snap and startGesture only touch refs, so the first render's copies stay correct.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tiles.length, set.length, copies, reduceMotion]);

  /** Moves `steps` whole cards along (negative is left) from the card it's on or headed for, gliding there. */
  const go = (steps: number) => {
    const m = motion.current;
    if (m.scrolling) m.goal = indexRef.current;
    m.scrolling = m.dragging = m.letGo = false;
    m.snapStart = null;
    m.goal += steps;
  };
  /** Snaps `steps` cards along, quickly and with a little overshoot, for a slow scroll or an arrow key. */
  const snap = (steps: number) => {
    go(steps);
    const m = motion.current;
    m.snapFrom = m.offset;
    m.snapStart = performance.now();
  };
  /** Starts a scroll or drag from the card the strip is resting on (or headed for). */
  const startGesture = () => {
    const m = motion.current;
    if (m.scrolling) return;
    m.scrolling = true;
    m.letGo = false;
    m.snapStart = null;
    m.gestureStart = m.goal;
    m.target = m.offset;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { down: true, startX: e.clientX, startTarget: 0, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.down) return;
    if (!d.moved && Math.abs(e.clientX - d.startX) > DRAG_THRESHOLD) {
      d.moved = true;
      viewport.current?.setPointerCapture(e.pointerId);
      startGesture();
      motion.current.dragging = true;
      d.startTarget = motion.current.target;
    }
    // The strip stays right under the pointer while dragging.
    if (d.moved) motion.current.target = d.startTarget - (e.clientX - d.startX);
  };
  const onPointerUp = () => {
    const d = drag.current;
    if (d.down && d.moved) motion.current.letGo = true;
    d.down = false;
  };

  const onCardClick = (project?: Project) => {
    if (drag.current.moved) return;
    // The intro card moves on to the first project.
    if (!project) snap(1);
    else if (!project.comingSoon) router.push(`/work/${project.slug}`);
  };

  const current = set[mod(index, set.length)]?.project;
  const projectNumber = current ? projects.indexOf(current) + 1 : 0;

  return (
    // The strip sits dead centre on the screen; the caption hangs below it rather than pushing it up.
    <section className="relative flex h-[100svh] flex-col justify-center overflow-hidden">
      <h1 className="sr-only">{siteConfig.name}: selected work</h1>
      <div
        ref={viewport}
        role="region"
        aria-label="Projects - scroll, drag, or use the arrow keys"
        className="relative w-full cursor-grab touch-pan-y select-none active:cursor-grabbing"
        style={{ height: `calc(${CARD_HEIGHT} * 1.5)`, perspective: `${PERSPECTIVE}px` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {(["left", "right"] as const).map((side) => (
          <EdgeBlur key={side} side={side} />
        ))}
        <div className="absolute left-1/2 top-1/2 [transform-style:preserve-3d]">
          {tiles.map((tile, k) => {
            const { project } = tile;
            const soon = !!project?.comingSoon;
            return (
              <div
                key={k}
                ref={(node) => {
                  cardEls.current[k] = node;
                }}
                role="link"
                aria-label={project ? project.title : "Introduction - see my work"}
                aria-disabled={soon}
                // The strip repeats its cards to loop; screen readers and the Tab key only get the first set.
                aria-hidden={k >= set.length || undefined}
                tabIndex={k < set.length ? 0 : -1}
                onFocus={(e) => {
                  // Tabbing to a card brings it to the middle (a mouse click goes straight to its case study).
                  if (!e.currentTarget.matches(":focus-visible")) return;
                  let steps = mod(k - motion.current.goal, set.length);
                  if (steps > set.length / 2) steps -= set.length;
                  if (steps !== 0) snap(steps);
                }}
                data-cursor-label={!project ? "See work" : soon ? "Coming soon" : "View"}
                onClick={() => onCardClick(project)}
                onKeyDown={(e) => e.key === "Enter" && onCardClick(project)}
                // The project's gradient shows around its picture (falling back to the plain frame without one).
                className={`absolute left-0 top-0 bg-slate-100 bg-[image:var(--card-gradient)] will-change-transform dark:bg-[image:var(--card-gradient-dark)] ${tile.cover || !project ? "" : "p-6"}`}
                style={{ height: CARD_HEIGHT, aspectRatio: `${tile.ratio}`, ...(project && gradientOf(project)) }}
              >
                {project ? (
                  <div className="relative h-full w-full">
                    <Image
                      src={tile.src}
                      alt={tile.alt}
                      fill
                      sizes="720px"
                      draggable={false}
                      className={`pointer-events-none ${tile.cover ? "object-cover" : "object-contain"}`}
                      style={tile.cover ? { objectPosition: tile.position } : undefined}
                    />
                    {/* Card `k` is the copy that's in the middle when the strip is on card `playing`. */}
                    {playing !== null && k === mod(playing, tiles.length) && videoOf(project) && (
                      <CardVideo src={videoOf(project)!} />
                    )}
                  </div>
                ) : (
                  <IntroCard still={!!reduceMotion} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {current && (
        <div
          aria-live="polite"
          className="absolute inset-x-0 flex flex-col items-center gap-2 px-6 text-center"
          style={{ top: `calc(50% + ${CARD_HEIGHT} / 2 + 24px)` }}
        >
          <div className="flex items-baseline gap-3 text-sm text-text-muted">
            <span className="font-mono tabular-nums">
              {String(projectNumber).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}
            </span>
            <span aria-hidden className="h-3 w-px self-center bg-surface-300" />
            <CompanyName project={current} />
            <span aria-hidden className="h-3 w-px self-center bg-surface-300" />
            <span className="font-mono">{current.year}</span>
          </div>
          <p className="text-base font-medium text-text-primary sm:whitespace-nowrap">{current.title}</p>
          <p className="max-w-xl text-base text-text-muted">{current.description}</p>
        </div>
      )}
    </section>
  );
}

const IBM_LOGO = "/images/logos/ibm-light.svg";

/** The intro card: the headline and the two lines about me, over slowly turning rays of colour. The type matches the
 * homepage hero's - only light, to read on the dark rays. */
function IntroCard({ still }: { still: boolean }) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-black text-white">
      <GodRays still={still} className="absolute inset-0 h-full w-full" />
      {/* A light black wash over the rays, to calm them down behind the text. */}
      <div aria-hidden className="absolute inset-0 bg-[#1E1E1E]/[0.24]" />
      <div className="relative flex h-full flex-col justify-center gap-3 px-6 sm:px-10">
        <p className="text-balance text-xl sm:text-2xl">{siteConfig.bio.replace(/\.$/, "")}</p>
        <div className="flex flex-col text-base leading-7 text-white/70">
          <p className="flex items-center gap-x-[0.3em]">
            Prev. product design intern @
            <span
              role="img"
              aria-label="IBM"
              className="block h-[1.05em] bg-white/70 [aspect-ratio:61/24]"
              style={{ maskImage: `url(${IBM_LOGO})`, WebkitMaskImage: `url(${IBM_LOGO})`, maskSize: "contain", WebkitMaskSize: "contain" }}
            />
          </p>
          <p>Fourth-year cognitive science @ UC Davis</p>
        </div>
      </div>
    </div>
  );
}

/** A card's recording: silent, looping, laid over its still picture and faded in once it can play. It sits on the
 * card's gradient, so where its shape differs from the still's, the still doesn't show around its edges. */
function CardVideo({ src }: { src: string }) {
  const [ready, setReady] = useState(false);
  return (
    <span
      className={`pointer-events-none absolute inset-0 bg-slate-100 bg-[image:var(--card-gradient)] transition-opacity duration-300 dark:bg-[image:var(--card-gradient-dark)] ${
        ready ? "opacity-100" : "opacity-0"
      }`}
    >
      <video
        src={src}
        autoPlay
        muted
        loop
        playsInline
        aria-hidden
        onCanPlay={() => setReady(true)}
        className="h-full w-full object-contain"
      />
    </span>
  );
}

/** One side's blur over the strip. */
function EdgeBlur({ side }: { side: "left" | "right" }) {
  const fade = `linear-gradient(to ${side === "left" ? "right" : "left"}, black, transparent)`;
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-y-0 z-10 ${side === "left" ? "left-0" : "right-0"}`}
      style={{
        width: EDGE_BLUR_WIDTH,
        backdropFilter: `blur(${EDGE_BLUR}px)`,
        WebkitBackdropFilter: `blur(${EDGE_BLUR}px)`,
        maskImage: fade,
        WebkitMaskImage: fade,
      }}
    />
  );
}
