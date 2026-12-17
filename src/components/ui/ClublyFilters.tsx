"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * The Clubly filters (Days, Categories, Extras), rebuilt from the Figma prototype and played on their own: in each
 * panel a pointer runs down the list at the same speed, the row under it lights up, and it ticks a few boxes on the
 * way. Long lists scroll to keep up. Each panel loops on its own once it reaches the bottom.
 *
 * Everything is laid out at the Figma frame's own size (304 × 456 per panel) and scaled to fit the column.
 */

type Filter = { title: string; items: [string, number][]; /** rows the pointer ticks */ picks: number[] };

const FILTERS: Filter[] = [
  {
    title: "Days",
    items: [["Sunday", 1], ["Monday", 6], ["Tuesday", 4], ["Wednesday", 8], ["Thursday", 7], ["Friday", 11], ["Saturday", 2]],
    picks: [3, 5],
  },
  {
    title: "Categories",
    items: [
      ["Community Service", 3], ["Competition", 4], ["Cultural", 3], ["Fundraiser", 2], ["Professional", 9], ["Performance", 2],
      ["Presentation", 3], ["Recruitment", 7], ["Social", 11], ["Speaker Session", 1], ["Workshop", 8], ["Other", 0],
    ],
    picks: [2, 4, 8, 10],
  },
  {
    title: "Extras",
    items: [["Free Food", 2], ["Free Merchandise", 2], ["Raffle", 2], ["Rides Provided", 2]],
    picks: [0, 3],
  },
];

// Figma sizes, in px at the frame's own scale.
const PANEL_W = 304;
const PANEL_H = 456;
const PAD = 12;
const HEAD_H = 49.78;
const ROW_H = 54.756;
const VIEW_H = 434 - HEAD_H; // the list's visible height: exactly 7 rows
const CHECK_X = PAD + 280 - ROW_H / 2; // centre of the checkbox column

// Motion. Every panel uses the same numbers, so they all move at the same speed.
const SPEED = 60; // px per second down the list
const CLICK_PAUSE = 0.75; // s the pointer stops on a row it ticks
const CLICK_AT = 0.3; // s into that stop when the box gets ticked
const END_HOLD = 1.4; // s at the bottom before starting over
const RESET = 0.7; // s to scroll back up and clear the ticks

const TEXT = "#505078";
const MUTED = "#8E8EB4";
const BORDER = "#CBC9F5";
const BG = "#F5F5F9";
const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';

/** Where the pointer is at time `t` (s) in one pass down a list: its y inside the list, and which rows are ticked. */
function at(f: Filter, t: number) {
  const n = f.items.length;
  let y = ROW_H / 2;
  let clock = 0;
  const checked = new Set<number>();
  let pressing = false;
  for (let i = 0; i < n; i++) {
    const centre = (i + 0.5) * ROW_H;
    const travel = (centre - y) / SPEED;
    if (t < clock + travel) return { y: y + (t - clock) * SPEED, checked, pressing, done: false };
    clock += travel;
    y = centre;
    if (f.picks.includes(i)) {
      if (t < clock + CLICK_PAUSE) {
        const into = t - clock;
        if (into >= CLICK_AT) checked.add(i);
        return { y, checked, pressing: into >= CLICK_AT - 0.12 && into < CLICK_AT + 0.08, done: false };
      }
      clock += CLICK_PAUSE;
      checked.add(i);
    }
  }
  return { y, checked, pressing, done: t >= clock + END_HOLD, end: clock + END_HOLD };
}

function passLength(f: Filter) {
  const n = f.items.length;
  return ((n - 1) * ROW_H) / SPEED + f.picks.length * CLICK_PAUSE + END_HOLD;
}

function Checkbox({ checked }: { checked: boolean }) {
  return (
    <span
      className="relative flex items-center justify-center transition-colors duration-200"
      style={{
        width: 29.867,
        height: 29.867,
        borderRadius: 4.978,
        border: `1.244px solid ${checked ? "transparent" : BORDER}`,
        background: checked ? "linear-gradient(135deg, #6057F3 0%, #9348FE 100%)" : "transparent",
      }}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 18 18"
        fill="none"
        className="transition-opacity duration-200"
        style={{ opacity: checked ? 1 : 0 }}
        aria-hidden
      >
        <path d="M4 9.5l3.2 3.2L14 5.8" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/** A plain arrow pointer. */
function Pointer({ pressing }: { pressing: boolean }) {
  return (
    <svg
      width="22"
      height="30"
      viewBox="0 0 22 30"
      className="transition-transform duration-100"
      style={{ transform: `scale(${pressing ? 0.82 : 1})`, transformOrigin: "3px 2px", filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.25))" }}
      aria-hidden
    >
      <path d="M2 2v22l6-5.5 4 9 4-1.8-4-8.8h8.5L2 2z" fill="#111" stroke="white" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

/** How long after the visitor leaves a panel before its demo starts again. */
const RESUME_AFTER = 3000; // ms

const HOVER_BG = "linear-gradient(90deg, #DEDEF7 0%, #E4DBF5 100%)";

/**
 * One filter panel. It plays the demo until a visitor points at it, taps it or tabs into it; then the pointer goes
 * away and the list is theirs to scroll and tick. A few seconds after they leave, the demo starts over.
 */
function Panel({ f, time, onUse }: { f: Filter; time: number; /** called the first time a visitor takes it over */ onUse: () => void }) {
  const n = f.items.length;
  const listH = n * ROW_H;
  const maxScroll = Math.max(0, listH - VIEW_H);
  const pass = passLength(f);
  const cycle = pass + RESET;

  const [live, setLive] = useState(false); // the visitor is using it
  const [mine, setMine] = useState<Set<number>>(new Set()); // what they ticked
  const [over, setOver] = useState(-1); // the row under their mouse
  const start = useRef(0); // the demo's clock restarts from here after a visit
  const resume = useRef<ReturnType<typeof setTimeout>>();
  const list = useRef<HTMLDivElement>(null);

  const local = (((time - start.current) % cycle) + cycle) % cycle;
  const resetting = local >= pass;
  const demo = resetting ? { y: ROW_H / 2, checked: new Set<number>(), pressing: false } : at(f, local);
  // Scroll once the pointer passes 60% of the way down the list's window.
  const autoScroll = Math.min(maxScroll, Math.max(0, demo.y - VIEW_H * 0.6));
  const autoHover = resetting ? -1 : Math.min(n - 1, Math.floor(demo.y / ROW_H));

  // Hand over: keep what the demo had ticked and where it had scrolled to.
  const takeOver = () => {
    clearTimeout(resume.current);
    if (live) return;
    setMine(new Set(demo.checked));
    setLive(true);
    onUse();
  };
  const leave = () => {
    clearTimeout(resume.current);
    resume.current = setTimeout(() => {
      setLive(false);
      setOver(-1);
      start.current = timeRef.current; // start the demo from the top
    }, RESUME_AFTER);
  };
  const timeRef = useRef(time);
  timeRef.current = time;
  useEffect(() => () => clearTimeout(resume.current), []);

  // When the visitor takes over, the list becomes a real scrolling list, starting where the demo left it.
  const handoffScroll = useRef(0);
  if (!live) handoffScroll.current = autoScroll;
  useLayoutEffect(() => {
    if (live && list.current) list.current.scrollTop = handoffScroll.current;
  }, [live]);

  const toggle = (i: number) =>
    setMine((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  const checked = live ? mine : demo.checked;
  const hovered = live ? over : autoHover;

  return (
    <div
      role="group"
      aria-label={`${f.title} filter`}
      className="relative overflow-hidden"
      style={{ width: PANEL_W, height: PANEL_H, background: BG, padding: PAD, fontFamily: FONT }}
      onPointerEnter={takeOver}
      onPointerLeave={leave}
      onFocus={takeOver}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) leave();
      }}
    >
      <div className="flex items-center justify-between" style={{ height: HEAD_H, paddingLeft: 9.956 }}>
        <span style={{ fontSize: 17.422, fontWeight: 500, color: TEXT }}>{f.title}</span>
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed-size icon from the Figma file */}
        <img src="/images/clubly-filters/chevron-up.svg" alt="" width={49.7778} height={49.7778} />
      </div>
      <div
        ref={list}
        className={`relative ${live ? "overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" : "overflow-hidden"}`}
        style={{ height: VIEW_H }}
      >
        <div
          style={
            live
              ? undefined
              : {
                  transform: `translateY(${-autoScroll}px)`,
                  transition: resetting ? `transform ${RESET}s cubic-bezier(0.22, 1, 0.36, 1)` : "none",
                }
          }
        >
          {f.items.map(([label, count], i) => (
            <button
              key={label}
              type="button"
              role="checkbox"
              aria-checked={checked.has(i)}
              tabIndex={0}
              onClick={() => toggle(i)}
              onMouseEnter={() => setOver(i)}
              onMouseLeave={() => setOver((o) => (o === i ? -1 : o))}
              className="flex w-full cursor-pointer items-center justify-between text-left outline-none transition-[background-color,background-image] duration-300 focus-visible:ring-2 focus-visible:ring-[#9348FE]"
              style={{
                height: ROW_H,
                paddingLeft: 9.956,
                borderRadius: 9.956,
                backgroundImage: hovered === i ? HOVER_BG : "none",
              }}
            >
              <span style={{ fontSize: 17.422, lineHeight: 1.5, color: TEXT, whiteSpace: "nowrap" }}>
                {label} <span style={{ color: MUTED }}>({count})</span>
              </span>
              <span className="flex shrink-0 items-center justify-center" style={{ width: ROW_H, height: ROW_H }}>
                <Checkbox checked={checked.has(i)} />
              </span>
            </button>
          ))}
        </div>
      </div>
      {/* The demo's pointer, over the checkbox column. Its tip sits on the row it's hovering. */}
      <div
        className="pointer-events-none absolute left-0 top-0"
        style={{
          transform: `translate(${CHECK_X - 2}px, ${PAD + HEAD_H + demo.y - autoScroll - 2}px)`,
          opacity: resetting || live ? 0 : 1,
          transition: "opacity 0.3s",
        }}
      >
        <Pointer pressing={!live && demo.pressing} />
      </div>
    </div>
  );
}

export default function ClublyFilters() {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.6);
  const [time, setTime] = useState(0);
  const [used, setUsed] = useState(false); // fades the hint once someone has tried the filters

  // Fit the three Figma-size panels to the column.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = e.contentRect.width;
      const gap = 24;
      setScale(Math.min(1, (w - gap * 2) / (PANEL_W * 3)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Run the clock only while the panels are on screen, and not at all for visitors who prefer less motion.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) {
      setTime(3.2); // a moment with a box ticked in each panel
      return;
    }
    let raf = 0;
    let last = 0;
    let running = false;
    const tick = (now: number) => {
      // Cap a step at 0.25s so a long pause (a hidden tab, a slow frame) does not jump the demo ahead.
      if (last) setTime((t) => t + Math.min(0.25, (now - last) / 1000));
      last = now;
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) {
        running = true;
        last = 0;
        raf = requestAnimationFrame(tick);
      } else if (!e.isIntersecting && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="bg-surface-200 p-6">
      <div
        ref={box}
        role="group"
        aria-label="Clubly's Days, Categories and Extras filters. Point at one to scroll it and tick filters yourself."
        className="flex w-full justify-between"
        style={{ height: PANEL_H * scale }}
      >
        {FILTERS.map((f) => (
          <div key={f.title} style={{ width: PANEL_W * scale, height: PANEL_H * scale }}>
            <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
              <Panel f={f} time={time} onUse={() => setUsed(true)} />
            </div>
          </div>
        ))}
      </div>
      {/* The hint, until a visitor has tried the filters. It keeps its space so nothing moves when it fades. */}
      <p
        aria-hidden={used}
        className="mt-4 text-center text-sm text-text-muted transition-opacity duration-500"
        style={{ opacity: used ? 0 : 1 }}
      >
        Try it: scroll the lists and tick a filter
      </p>
    </div>
  );
}
