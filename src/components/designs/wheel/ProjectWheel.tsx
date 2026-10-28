"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { Project } from "@/lib/data";
import { coverOf } from "../carousel/cover";
import { CompanyName } from "@/components/ui/CompanyName";

// ---- The wheel ----
// Project names sit around a drum that turns toward you, like a picker wheel; the one facing you is selected.
// The projects repeat around it so the drum is always full, however few there are.
const TARGET_SLOTS = 20; // about this many names around the drum (rounded to whole passes through the projects)
const ROW_HEIGHT = 84; // px between names, measured flat on the drum's surface
const PERSPECTIVE = 900; // px
const FADE_PER_ROW = 0.18; // names lose this much opacity per row they're turned away from the middle
const MIN_OPACITY = 0.12;
// Only this many rows of the wheel show: the selected name and one either side, with the next ones just
// peeking in, so the repeats further round stay out of sight.
const VISIBLE_ROWS = 3.6;

// ---- Movement ----
// Scrolling and dragging move the wheel continuously, like scrolling a page - a hard flick runs on through as many
// names as the trackpad's momentum carries it. Once you stop, it coasts on at the speed it was going and slows
// onto the next name in the direction it was moving, so it never jolts, stops short or turns back.
const FOLLOW_MS = 60; // how closely the wheel trails scrolling (a time constant; smooths a mouse wheel's clicks)
const GLIDE = 9; // how firmly it's drawn onto a name once you let go (a critically damped spring, per second)
const WHEEL_PX_PER_ROW = ROW_HEIGHT; // scrolling moves the names as far as it would move a page
const WHEEL_SETTLE_MS = 80; // a pause in scrolling this long counts as letting go
const BACK_TOLERANCE = 0.15; // rows: stopping only just past a name drifts back to it rather than on to the next
const MIN_TURN = 0.25; // rows: a smaller nudge springs back; anything more turns at least one name
const DRAG_THRESHOLD = 5; // px moved before a press counts as a drag rather than a click

/** `n` wrapped into 0 … length - 1. */
const mod = (n: number, length: number) => ((n % length) + length) % length;

/**
 * Wheel: the projects' names on a wheel down the right, and the selected one's picture and summary on the
 * left. Scroll, drag the wheel up or down, or use the arrow keys to turn it a name at a time; it loops forever.
 * Clicking a name turns the wheel to it; clicking the selected one, or its picture, opens the case study.
 */
export function ProjectWheel({ projects }: { projects: Project[] }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  // Where the wheel is drawn, in rows. It counts up or down without wrapping, so the wheel always turns the short way.
  const [live, setLive] = useState(0);
  const [direction, setDirection] = useState(1); // which way it last turned, so the picture slides the same way
  // Where it's headed, where it's drawn and how fast that's moving (rows a second), updated every frame;
  // `scrolling` while a scroll or drag is under way, which started from the name at `gestureStart`.
  const spin = useRef({ target: 0, shown: 0, velocity: 0, scrolling: false, dragging: false, gestureStart: 0 });
  const drag = useRef({ down: false, startY: 0, moved: false });

  const slots = useMemo(() => {
    const passes = Math.max(1, Math.round(TARGET_SLOTS / projects.length));
    return Array.from({ length: passes }, () => projects).flat();
  }, [projects]);
  const step = 360 / slots.length; // degrees between names
  const radius = ROW_HEIGHT / (2 * Math.tan(Math.PI / slots.length));

  /** Turns the wheel by whole names (arrow keys, clicks), gliding there. */
  const turn = (steps: number) => {
    if (steps === 0) return;
    const m = spin.current;
    m.scrolling = false;
    m.target = Math.round(m.target) + steps;
    setDirection(Math.sign(steps));
  };
  /** Starts a scroll or drag from the name the wheel is resting on (or headed for). */
  const startGesture = () => {
    const m = spin.current;
    if (m.scrolling) return;
    m.scrolling = true;
    m.gestureStart = Math.round(m.target);
  };
  /** Lets go of a scroll or drag: on to the next name the way it was moving, and at least one name on from any
   * real movement; a nudge too small to count drifts back. */
  const settle = () => {
    const m = spin.current;
    const moved = m.target - m.gestureStart;
    const way = Math.sign(m.velocity) || Math.sign(moved);
    const ahead = way > 0 ? Math.ceil(m.target - BACK_TOLERANCE) : Math.floor(m.target + BACK_TOLERANCE);
    m.target =
      Math.abs(moved) < MIN_TURN
        ? m.gestureStart
        : ahead === m.gestureStart
          ? m.gestureStart + Math.sign(moved)
          : ahead;
    m.scrolling = m.dragging = false;
  };

  // Moves the drawn wheel every frame: trailing a scroll closely (or right under a dragging pointer), then once
  // you let go, carrying on at the same speed and slowing onto its name without passing it.
  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const m = spin.current;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (reduceMotion) {
        m.shown = m.target;
        m.velocity = 0;
      } else if (m.scrolling) {
        const prev = m.shown;
        m.shown = m.dragging ? m.target : m.shown + (m.target - m.shown) * (1 - Math.exp((-dt * 1000) / FOLLOW_MS));
        if (dt > 0) m.velocity += ((m.shown - prev) / dt - m.velocity) * 0.5;
      } else if (m.shown !== m.target) {
        const gap = m.target - m.shown;
        m.velocity += (GLIDE * GLIDE * gap - 2 * GLIDE * m.velocity) * dt;
        m.shown += m.velocity * dt;
        const passed = Math.sign(m.target - m.shown) !== Math.sign(gap);
        if (passed || (Math.abs(gap) < 0.0005 && Math.abs(m.velocity) < 0.01)) {
          m.shown = m.target;
          m.velocity = 0;
        }
      }
      setLive(m.shown);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [reduceMotion]);

  useEffect(() => {
    const el = section.current;
    if (!el) return;

    let settleTimer = 0;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      startGesture();
      spin.current.target += delta / WHEEL_PX_PER_ROW;
      setDirection(Math.sign(delta) || 1);
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(settle, WHEEL_SETTLE_MS);
    };
    const onKey = (e: KeyboardEvent) => {
      const steps = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!steps) return;
      e.preventDefault();
      turn(steps);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(settleTimer);
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
    // turn, startGesture and settle only touch refs, so the first render's copies stay correct.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { down: true, startY: e.clientY, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.down) return;
    if (!d.moved && Math.abs(e.clientY - d.startY) > DRAG_THRESHOLD) {
      d.moved = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      startGesture();
      spin.current.dragging = true;
    }
    if (d.moved) {
      // The wheel stays right under the pointer while dragging.
      const m = spin.current;
      m.target = m.gestureStart + (d.startY - e.clientY) / ROW_HEIGHT;
      setDirection(Math.sign(d.startY - e.clientY) || 1);
    }
  };
  const onPointerUp = () => {
    const d = drag.current;
    if (d.down && d.moved) settle();
    d.down = false;
  };

  const open = (project: Project) => {
    if (!project.comingSoon) router.push(`/work/${project.slug}`);
  };
  const onNameClick = (slot: number, project: Project) => {
    if (drag.current.moved) return;
    const offset = mod(slot - Math.round(spin.current.target) + slots.length / 2, slots.length) - slots.length / 2;
    if (offset === 0) open(project);
    else turn(offset);
  };

  const facing = Math.round(live); // the name nearest the middle, which the picture follows as it turns
  const current = slots[mod(facing, slots.length)];
  const cover = coverOf(current);
  const projectNumber = projects.indexOf(current) + 1;

  return (
    <section
      ref={section}
      className="grid h-[100svh] grid-rows-[1fr_auto] gap-8 overflow-hidden px-6 pb-20 pt-28 lg:grid-cols-[1.5fr_1fr] lg:grid-rows-1 lg:gap-16 lg:px-12 lg:pb-24 lg:pt-32"
    >
      {/* The selected project: its picture, then what it is. */}
      <div className="flex min-h-0 flex-col justify-center gap-6">
        <div className="relative min-h-0 flex-1">
          <AnimatePresence initial={false} custom={direction}>
            <motion.button
              key={current.id}
              type="button"
              custom={direction}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: direction * 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: direction * -40 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => open(current)}
              aria-label={current.comingSoon ? `${current.title} (coming soon)` : `Open ${current.title}`}
              data-cursor-label={current.comingSoon ? "Coming soon" : "View"}
              className={`absolute inset-0 flex items-center justify-center ${current.comingSoon ? "cursor-default" : ""}`}
            >
              <span
                className={`relative block max-h-full w-full bg-slate-100 ${cover.cover ? "" : "p-6"}`}
                style={{ aspectRatio: `${cover.ratio}` }}
              >
                <span className="relative block h-full w-full">
                  <Image
                    src={cover.src}
                    alt={cover.alt ?? current.title}
                    fill
                    priority
                    sizes="(min-width: 1024px) 60vw, 100vw"
                    className={cover.cover ? "object-cover" : "object-contain"}
                    style={cover.cover ? { objectPosition: cover.position } : undefined}
                  />
                </span>
              </span>
            </motion.button>
          </AnimatePresence>
        </div>
        <div aria-live="polite" className="flex max-w-xl flex-col gap-2">
          <div className="flex items-baseline gap-3 text-sm text-text-muted">
            <span className="font-mono tabular-nums">
              {String(projectNumber).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}
            </span>
            <span aria-hidden className="h-3 w-px self-center bg-surface-300" />
            <CompanyName project={current} />
            <span aria-hidden className="h-3 w-px self-center bg-surface-300" />
            <span className="font-mono">{current.year}</span>
          </div>
          <p className="text-lg font-medium text-text-primary">{current.title}</p>
          <p className="hidden text-base text-text-muted lg:block">{current.description}</p>
        </div>
      </div>

      {/* The wheel of names. */}
      <div
        role="listbox"
        aria-label="Projects - scroll, drag, or use the arrow keys"
        aria-activedescendant={`wheel-slot-${mod(facing, slots.length)}`}
        className="relative cursor-grab touch-none self-center overflow-hidden select-none active:cursor-grabbing"
        style={{
          height: ROW_HEIGHT * VISIBLE_ROWS,
          perspective: `${PERSPECTIVE}px`,
          // The rows above and below melt away at the window's edges rather than being cut off.
          maskImage: "linear-gradient(transparent, black 30%, black 70%, transparent)",
          WebkitMaskImage: "linear-gradient(transparent, black 30%, black 70%, transparent)",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {/* A hairline either side of the selected row, like the window of a picker. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 border-y border-surface-300"
          style={{ height: ROW_HEIGHT }}
        />
        <div
          className="absolute inset-x-0 top-1/2 [transform-style:preserve-3d]"
          style={{
            transform: `translateZ(${-radius}px) rotateX(${live * step}deg)`,
          }}
        >
          {slots.map((project, slot) => {
            const away = Math.abs(mod(slot - facing + slots.length / 2, slots.length) - slots.length / 2);
            // How far it's turned from the middle right now, in rows, so names fade smoothly as the wheel moves.
            const distance = Math.abs(mod(slot - live + slots.length / 2, slots.length) - slots.length / 2);
            const selected = away === 0;
            return (
              <div
                key={slot}
                id={`wheel-slot-${slot}`}
                role="option"
                aria-selected={selected}
                aria-hidden={away > 3}
                onClick={() => onNameClick(slot, project)}
                className="absolute inset-x-0 flex items-center justify-between gap-4 [backface-visibility:hidden]"
                style={{
                  height: ROW_HEIGHT,
                  top: -ROW_HEIGHT / 2,
                  transform: `rotateX(${-slot * step}deg) translateZ(${radius}px)`,
                  opacity: Math.max(MIN_OPACITY, 1 - distance * FADE_PER_ROW),
                }}
              >
                <span
                  className={`truncate text-3xl transition-colors duration-300 ${
                    selected ? "text-text-primary" : "text-text-muted"
                  }`}
                >
                  {project.company}
                </span>
                <span className="font-mono text-sm text-text-muted">{project.year}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
