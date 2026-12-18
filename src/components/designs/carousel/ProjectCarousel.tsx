"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "framer-motion";
import { siteConfig, type Project } from "@/lib/data";
import { coverOf, gradientOf, isGif, videoOf } from "./cover";
import { GodRays } from "./GodRays";
import { CardBend, type Placement } from "./CardBend";
import { paintCard, prepareCard } from "./cardArt";
import { CAROUSEL_TO_INTRO } from "./Header";

// ---- Size ----
// Cards share one height and take their width from their picture, so the strip reads as one even band. The height is
// set on the stage (CARD_HEIGHT_CLASSES) so phones can have their own. Both are capped by the screen's height, so a
// short screen still fits the card and its caption between the header and the footer line.
const CARD_HEIGHT = "var(--card-h)";
const CARD_HEIGHT_CLASSES =
  "[--card-h:clamp(264px,min(calc(min(44vh,68vw)_+_124px),calc(100svh_-_346px)),564px)] max-sm:[--card-h:clamp(224px,min(calc(68vw_+_44px),calc(100svh_-_401px)),484px)]";
const GAP = 20; // px between cards
const LIFT_WITH_CAPTION = true; // true centres the cards and their caption together; false centres the cards alone
// Depth of field: the strip is in focus in the middle and goes softer towards each side, like a camera focused on
// the middle card. Each side is covered by the same progressive blur as the pinned header's (see Header.tsx): eight
// layers, each blurring twice as much as the last, each showing only in its own overlapping band, so the softening
// deepens smoothly and the cards' colours bleed out into the glow at the very edge.
// It ramps up quickly at first, so the side cards' edges soften as soon as they leave the middle, and tops out at a
// modest blur, so a pale card softens rather than smearing a bright haze up the page.
const FOCUS_BLURS = [2, 4, 6, 9, 12, 16, 20, 24]; // px, from the layer nearest the middle to the one at the very edge
// How far the blur reaches past the cards' top and bottom, and how much of that it takes to fade in: a long, gentle
// fade, so its top and bottom edges don't show against the dark page.
const FOCUS_OVERHANG = 112; // px
const FOCUS_FADE = 104; // px
// The fade in and out at the top and bottom follows an S-curve rather than a straight ramp, so there's no visible
// line where it starts or where it reaches full strength (most noticeable in dark mode).
const FOCUS_FADE_STEPS = [0, 0.1, 0.35, 0.65, 0.9, 1]; // the blur's strength at even steps through the fade
const FOCUS_FADE_MASK = (() => {
  const n = FOCUS_FADE_STEPS.length - 1;
  const stop = (a: number, at: string) => `rgb(0 0 0 / ${a}) ${at}`;
  const top = FOCUS_FADE_STEPS.map((a, i) => stop(a, `${(FOCUS_FADE * i) / n}px`));
  const bottom = [...FOCUS_FADE_STEPS].reverse().map((a, i) => stop(a, `calc(100% - ${FOCUS_FADE - (FOCUS_FADE * i) / n}px)`));
  return `linear-gradient(${[...top, ...bottom].join(", ")})`;
})();
// In dark mode the sides also fade into the page's own dark background, like a vignette: it runs the full height of
// the screen, so it has no top or bottom edge, and deepens towards the screen's edge, eased so there's no line where
// it starts. Light mode keeps the blur alone.
const FOCUS_FADE_TO_BG = (side: "left" | "right") =>
  `linear-gradient(to ${side}, rgb(var(--surface-50) / 0) 0%, rgb(var(--surface-50) / 0.2) 25%, rgb(var(--surface-50) / 0.55) 50%, rgb(var(--surface-50) / 0.85) 75%, rgb(var(--surface-50)) 100%)`;
const FOCUS_BAND = 100 / FOCUS_BLURS.length; // each band's width, as a share of the blur's width (12.5%)
// How far in from each side the blur reaches: the room beside a middle card (taken as 16:10), so it stops at the
// middle card's edge, less FOCUS_TRIM so the blur takes up less of the side. A phone's middle card fills the
// screen, leaving only a thin edge.
const FOCUS_TRIM = 60; // px
const FOCUS_WIDTH = `max(24px, calc((100% - ${CARD_HEIGHT} * 1.6) / 2 - ${FOCUS_TRIM}px))`;
// Ambient glow: a heavily blurred wash of the middle card's colours, filling the page behind the strip and caption,
// fading over to the next card's as the strip moves on.
const GLOW_BLUR = 90; // px
const GLOW_FADE_MS = 700;
// How strongly each kind of glow shows, in light and dark mode. Kept light enough that the page's smallest grey text
// (the footer, the caption's details) still reads at 4.5:1 or better on the glow's deepest colour. In dark mode every
// project glow uses the pale (light-mode) colours, screened onto the near-black page, so it lifts the page with real
// colour instead of staying almost black; a little of a pale colour goes a long way there. The intro card has no glow
// in dark mode: the page stays plain black behind its rays.
const GLOW_OPACITY = {
  light: { intro: 0, gradient: 0.55, picture: 0.4 },
  dark: { intro: 0, gradient: 0.16, picture: 0.13 },
};
// Clubly's pastels are so pale that at the usual strength the page behind them looks washed out, so in light mode
// its glow shows stronger.
const GLOW_LIGHT_BY_PROJECT: Record<string, number> = { clubly: 0.85 };
// In dark mode IBM's glow uses a deeper version of its blue (in light mode it keeps its own pale card gradient).
const GLOW_DARK_TINT: Record<string, string> = { ibm: "linear-gradient(135deg, #B8C9F5 0%, #D6DDF7 100%)" };
// Behind the intro card the page is plain white, the same as the About page: the intro has no glow (opacity 0).
const INTRO_GLOW_LIGHT = "rgb(var(--surface-200))"; // the About page's photo-frame beige

// ---- The curve ----
// Cards sit on the inside of a cylinder around the viewer: the ones out at the sides swing in to face the
// middle and come a little closer. At rest the curve is gentle; moving the strip pulls it tighter, then it
// relaxes back once the strip settles. Turned off, the cards lie flat in a straight row.
const CURVED = false;
const RADIUS_AT_REST = 1.1; // cylinder radius as a multiple of the window width - bigger is flatter
const RADIUS_MOVING = 0.55; // the tightest it gets while the strip is moving fast
const SPEED_FOR_FULL_BEND = 40; // px per frame of movement that bends it all the way
const PERSPECTIVE = 1400; // px
// Moving, the cards bend like paper - their middles dragged ahead of their corners (see CardBend). Paused for now;
// turn it back on to bring the bend back.
const BENDING = false;

// ---- Movement ----
// Scrolling moves the strip exactly as far as the trackpad or mouse says - the system's own speed, acceleration and
// momentum, with nothing added - and it stops wherever the scroll does, between cards or not. On a touch screen a swipe
// moves it under the finger; let go, it coasts on and slows to a stop. A mouse can't drag it: it scrolls, and a click
// opens a card. The arrow keys glide a card at a time.
const GLIDE = 6; // how firmly the arrow keys draw it onto a card (a critically damped spring, per second)
const COAST = 3.5; // how quickly a flung strip slows to a stop, per second
const WHEEL_SETTLE_MS = 80; // a pause in scrolling this long counts as letting go
const DRAG_THRESHOLD = 5; // px moved before a press counts as a drag rather than a click
const MIN_COPIES = 2; // the set of cards repeats at least this often, so the loop never shows a seam
const INTRO_RATIO = 16 / 10; // the intro card, ahead of the projects
const CLEAR_SLACK = 12; // px: however wide the card, it counts as out of the blur this close to dead centre
const VIDEO_DELAY_MS = 300; // the middle card starts its recording once the strip has rested on it this long

// ---- Opening ----
// The page opens with the intro card filling the whole screen, edge to edge with square corners, its text spaced
// like the hero on hellokatliu.com, in a wide centred column. Scrolling down (the page's own scroll) shrinks it into
// its place in the strip, the cards either side sliding in with it. That happens once: from then on the intro card
// stays in the strip, scrolling back up doesn't open it again, and every scroll moves the strip sideways, looping
// forever. It stays that way until the page is loaded again. Visitors who prefer less motion start on the strip.
const OPENING_SCROLL = 1; // screens of scroll to shrink the intro card into the strip
const HEADER_CLEARANCE = 40; // px: once the intro card reaches higher than this (about the middle of the header's first line), the header goes light to read on it
// Eased, so it lets go of the screen's edges gently and settles softly into the strip.
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// A project's card, or (with no project) the intro card ahead of them.
type Tile = {
  project?: Project;
  src: string;
  alt: string;
  ratio: number;
  cover?: boolean;
  position?: string;
};

const wrap = (x: number, length: number) => ((((x + length / 2) % length) + length) % length) - length / 2;
/** `n` wrapped into 0 … length - 1. */
const mod = (n: number, length: number) => ((n % length) + length) % length;

// Whether the intro card has already shrunk into the strip on this visit, so coming back to the homepage from a case
// study finds the strip as it was left rather than opening again. The full-screen opening is switched off for now:
// the homepage starts on the strip and loads in instead (see IntroCard). Set this to false to bring the opening back.
let openedThisVisit = true;

/**
 * Carousel: one card per project (its cover picture) in a horizontal strip that loops forever. Scroll (either
 * direction) or swipe on a touch screen to glide it along, or use the arrow keys to move a card at a time.
 * The project of the card in the middle is named underneath. Clicking any card opens its case study.
 */
export function ProjectCarousel({ projects }: { projects: Project[] }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const viewport = useRef<HTMLDivElement>(null);
  const cardEls = useRef<(HTMLDivElement | null)[]>([]);
  const stripRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const [copies, setCopies] = useState(MIN_COPIES);
  // Which card is in the middle. It counts up or down without wrapping, so the strip always moves the short way.
  const [index, setIndex] = useState(0);
  // The card playing its recording: the one in the middle, once the strip has rested there for a moment, so a
  // flick through several cards doesn't start (and load) each one's video on the way past.
  const [playing, setPlaying] = useState<number | null>(null);
  // Whether the middle card has come out from under the side blur (see the loop). Its recording waits for that, so it
  // doesn't start while the card is still soft at one edge; once started, it keeps playing until another card is in
  // the middle.
  const [clear, setClear] = useState(false);
  const clearRef = useRef(false);
  useEffect(() => setPlaying(null), [index]);
  useEffect(() => {
    if (reduceMotion || !clear) return;
    const timer = window.setTimeout(() => setPlaying(index), VIDEO_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [index, clear, reduceMotion]);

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
  // `offset` is where the strip is drawn, in px, with `velocity` in px a second. How it moves depends on `mode`:
  // "follow" sits on `target` (a scroll or drag in progress), "coast" carries on after a fling and slows to a stop,
  // "glide" eases onto card `goal` (the arrow keys, Tab, a click on the intro card), and "rest" stays put.
  const motion = useRef({
    target: 0,
    offset: 0,
    velocity: 0,
    mode: "rest" as "rest" | "follow" | "coast" | "glide",
    dragging: false,
    goal: 0,
    bend: 0,
    stageTop: 0, // the stage's top, in page px
    openRun: 0, // px of page scroll in the opening
  });
  const indexRef = useRef(0); // the card nearest the middle
  // The intro card has shrunk into the strip for good, so the strip now scrolls on its own. Visitors who prefer less
  // motion start that way.
  const [opened, setOpened] = useState(() => openedThisVisit);
  const openedRef = useRef(openedThisVisit);
  // How far through the opening the page is scrolled: 0 is the intro card filling the screen, 1 is it in the strip.
  const opening = useRef(reduceMotion || openedThisVisit ? 1 : 0);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef({ down: false, startX: 0, startTarget: 0, moved: false });

  useEffect(() => {
    const el = viewport.current;
    const strip = stripRef.current;
    if (!el) return;

    // Back from a case study ("/?project=<slug>"): start with that project's card in the middle, the intro card already
    // in the strip. The query is dropped from the address once the card is there, so a reload starts the homepage over.
    const wanted = new URLSearchParams(window.location.search).get("project");
    let snapTo = wanted ? set.findIndex((tile) => tile.project?.slug === wanted) : -1;

    // The paper bend (left out for visitors who prefer less motion), drawn on a canvas over the strip. The cards
    // only bend sideways, so it needn't be any taller than they are.
    const bend = reduceMotion || !BENDING ? null : new CardBend(el);
    const arts: HTMLCanvasElement[] = [];
    const artScale = Math.min(window.devicePixelRatio, 2);
    let painting = 0;
    const paintAll = async () => {
      if (!bend) return;
      const run = ++painting;
      bend.resize(el.clientWidth, el.clientHeight, PERSPECTIVE);
      const cards = cardEls.current.slice(0, set.length);
      await Promise.all(cards.map((card) => card && prepareCard(card)));
      if (run !== painting) return; // a newer repaint has started
      cards.forEach((card, item) => {
        if (!card) return;
        arts[item] = paintCard(card, artScale, arts[item]);
        bend.setArt(item, arts[item]);
      });
    };
    if (bend) {
      bend.canvas.className = "pointer-events-none absolute left-0 top-1/2 z-[5] -translate-y-1/2";
      paintAll();
    }
    // Pictured again when the cards change size, or the theme changes their colours.
    let repaintTimer = 0;
    const repaint = () => {
      window.clearTimeout(repaintTimer);
      repaintTimer = window.setTimeout(paintAll, 150);
    };
    const sizer = new ResizeObserver(repaint);
    sizer.observe(el);
    const themer = new MutationObserver(repaint);
    themer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const root = document.documentElement;
    // The intro card has reached its place in the strip: from here on it stays there. The page drops the opening's
    // scroll (the strip is pinned, so nothing on screen moves) and scrolling moves the strip instead.
    const finishOpening = () => {
      openedRef.current = true;
      openedThisVisit = true;
      opening.current = 1;
      const m = motion.current;
      Object.assign(m, { offset: 0, target: 0, velocity: 0, goal: 0, mode: "rest" });
      root.style.scrollSnapType = "";
      if (stage.current) stage.current.style.height = "100svh";
      window.scrollTo(0, m.stageTop);
      setOpened(true);
    };
    if (snapTo > 0 && !openedRef.current) {
      const top = stage.current?.getBoundingClientRect().top;
      if (top !== undefined) motion.current.stageTop = top + window.scrollY;
      finishOpening();
    }

    let frame = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const m = motion.current;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const free = reduceMotion || openedRef.current;

      const width = el.clientWidth;
      // How far through the opening: the stage is the opening's scroll plus a screen, and the strip is pinned in it.
      const box = stage.current?.getBoundingClientRect();
      const screenW = stage.current?.clientWidth ?? width;
      const screenH = window.innerHeight;
      if (box) m.stageTop = box.top + window.scrollY;
      let through = 1;
      if (!free) {
        m.openRun = box ? box.height - screenH : 0;
        through = !box || m.openRun <= 0 ? 1 : Math.min(1, Math.max(0, -box.top) / m.openRun);
        if (through >= 1) finishOpening();
      }
      opening.current = through;
      const grow = 1 - easeInOut(through); // 1 fills the screen, 0 is its place in the strip
      // Read before any card is moved, so the page isn't laid out again mid-frame. The intro card is counted at its
      // size in the strip, however big it's drawn, so the strip itself doesn't move while it shrinks.
      const cardHeight = cardEls.current[1]?.offsetHeight ?? cardEls.current[0]?.offsetHeight ?? 0;
      const widths = cardEls.current
        .slice(0, tiles.length)
        .map((c, k) => (mod(k, set.length) === 0 ? cardHeight * INTRO_RATIO : c?.offsetWidth ?? 0));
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

      if (snapTo > 0 && cardHeight > 0) {
        const at = centreOf(snapTo);
        Object.assign(m, { offset: at, target: at, velocity: 0, goal: snapTo, mode: "rest" });
        snapTo = -1;
        window.history.replaceState(window.history.state, "", window.location.pathname);
      }

      const prev = m.offset;
      if (!free) {
        // The opening: the intro card holds the middle while it shrinks.
        Object.assign(m, { offset: 0, target: 0, velocity: 0, goal: 0, mode: "rest" });
      } else if (m.mode === "follow") {
        // Scrolling or dragging: right where the trackpad, wheel or pointer puts it, with the system's own momentum.
        m.offset = m.target;
        if (dt > 0) m.velocity += ((m.offset - prev) / dt - m.velocity) * 0.5;
      } else if (m.mode === "coast") {
        // Flung: carries on at the speed it was going and slows to a stop wherever that is.
        m.velocity *= Math.exp(-COAST * dt);
        m.offset += m.velocity * dt;
        if (Math.abs(m.velocity) < 5) {
          m.velocity = 0;
          m.mode = "rest";
        }
      } else if (m.mode === "glide") {
        m.target = centreOf(m.goal);
        if (reduceMotion) {
          m.offset = m.target;
          m.velocity = 0;
          m.mode = "rest";
        } else {
          // Carry on at the speed it was going and slow onto the card, without passing it.
          const gap = m.target - m.offset;
          m.velocity += (GLIDE * GLIDE * gap - 2 * GLIDE * m.velocity) * dt;
          m.offset += m.velocity * dt;
          if (Math.sign(m.target - m.offset) !== Math.sign(gap) || (Math.abs(gap) < 0.1 && Math.abs(m.velocity) < 1)) {
            m.offset = m.target;
            m.velocity = 0;
            m.mode = "rest";
          }
        }
      }

      // The card nearest the middle names the caption and glows behind the strip.
      const near = Math.floor(m.offset / (setLength || 1)) * set.length;
      const nearest = Array.from({ length: set.length + 2 }, (_, k) => near - 1 + k).reduce((a, b) =>
        Math.abs(centreOf(b) - m.offset) < Math.abs(centreOf(a) - m.offset) ? b : a
      );
      const middle = m.mode === "glide" ? m.goal : nearest;
      indexRef.current = middle;
      setIndex(middle);

      // Out of the blur: the middle card's edges sit no deeper into the side blur than its two faintest bands (0.5
      // and 1px), which a 16:10 card resting in the middle already reaches. Measured as how far the card may be off
      // centre; a card too wide for that must be all but dead centre.
      const blurW = Math.max(24, (width - cardHeight * 1.6) / 2 - FOCUS_TRIM); // FOCUS_WIDTH, in px
      const slack = Math.max(CLEAR_SLACK, width / 2 - blurW * (1 - 2 / FOCUS_BLURS.length) - (widths[mod(nearest, set.length)] ?? 0) / 2);
      const isClear = free && grow === 0 && Math.abs(centreOf(nearest) - m.offset) <= slack;
      if (isClear !== clearRef.current) {
        clearRef.current = isClear;
        setClear(isClear);
      }

      // The cards and the caption under them are centred on the screen as one group: the strip lifts by half of
      // what the caption adds below the cards (its 24px gap and the tallest caption, so it doesn't shift between
      // projects). With LIFT_WITH_CAPTION off, the cards sit dead centre instead, the caption hanging below. The lift
      // stays off while the intro card is opening so it still fills the screen.
      const captionH = captionRef.current?.offsetHeight ?? 0;
      el.parentElement?.style.setProperty("--lift", `${LIFT_WITH_CAPTION ? ((captionH + 24) / 2) * (1 - grow) : 0}px`);

      const speed = Math.abs(m.offset - prev);
      m.bend += (Math.min(1, speed / SPEED_FOR_FULL_BEND) - m.bend) * 0.12;
      const radius =
        width * (reduceMotion || !CURVED ? Infinity : RADIUS_AT_REST + (RADIUS_MOVING - RADIUS_AT_REST) * m.bend);

      // The intro card in the middle is drawn at its opening size: the whole screen, shrinking to its place. The
      // cards either side are pushed out by however much bigger it is, so they slide in as it shrinks.
      const big = mod(nearest, tiles.length);
      const bigW = widths[big] + (screenW - widths[big]) * grow;
      const bigH = cardHeight + (screenH - cardHeight) * grow;
      // (On a phone the card is wider than the screen at rest, so it narrows a little as it opens - never pulling
      // its neighbours in, though.)
      const introOpening = grow > 0 && mod(big, set.length) === 0;
      const extra = introOpening ? Math.max(0, (bigW - widths[big]) / 2) : 0;
      root.toggleAttribute("data-carousel-over", introOpening && (screenH - bigH) / 2 < HEADER_CLEARANCE);
      el.style.setProperty("--focus-opacity", String(1 - grow));

      const placements: Placement[] = [];
      widths.forEach((w, k) => {
        const card = cardEls.current[k];
        if (!card) return;
        let x = wrap(centres[k] - m.offset, length);
        if (mod(k, set.length) === 0) {
          // An intro card is sized by hand: the middle one at its opening size, the rest back at their own.
          const opened = k === big && introOpening;
          card.style.width = opened ? `${bigW}px` : "";
          card.style.height = opened ? `${bigH}px` : CARD_HEIGHT;
          // The intro's spacing and type ease between its opened and resting looks along with its size.
          card.style.setProperty("--grow", opened ? String(grow) : "0");
          // The opened hero's line break after "knowledge," only fits once the card is mostly open.
          card.toggleAttribute("data-open", opened && grow > 0.5);
          if (opened) w = bigW;
        }
        if (k !== big && extra > 0) x += Math.sign(x) * extra;
        const angle = isFinite(radius) ? Math.max(-1.3, Math.min(1.3, x / radius)) : 0;
        const screenX = isFinite(radius) ? radius * Math.sin(angle) : x;
        const z = isFinite(radius) ? radius * (1 - Math.cos(angle)) : 0;
        card.style.transform = isFinite(radius)
          ? `translate3d(${screenX - w / 2}px, -50%, ${z}px) rotateY(${-angle}rad)`
          : `translate3d(${x - w / 2}px, -50%, 0)`;
        placements.push({
          item: mod(k, set.length),
          x: screenX,
          z,
          angle,
          width: w,
          height: cardHeight,
        });
      });

      // Moving, the cards bend like paper: bent copies are drawn over the strip and the real cards hidden until
      // they've eased back flat. The copies are pictures of the cards, so the moving parts - the intro card's rays
      // and a playing recording - are pictured again as they take over.
      if (bend && strip) {
        const { active, started } = bend.step(dt, dt > 0 ? (m.offset - prev) / pitch / (dt * 60) : 0);
        if (started) {
          const live = (k: number) => cardEls.current[k]?.querySelector("canvas, video");
          const nearestOf = (item: number) =>
            placements
              .map((p, k) => ({ k, p }))
              .filter(({ p }) => p.item === item)
              .sort((a, b) => Math.abs(a.p.x) - Math.abs(b.p.x))[0]?.k;
          new Set(set.map((_, item) => nearestOf(item))).forEach((k) => {
            if (k === undefined || !live(k)) return;
            const item = mod(k, set.length);
            arts[item] = paintCard(cardEls.current[k]!, artScale, arts[item]);
            bend.setArt(item, arts[item]);
          });
        }
        if (active) bend.draw(placements);
        strip.style.visibility = active ? "hidden" : "";
      }

      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    let settleTimer = 0;

    // During the opening, scrolling down moves the page (and so shrinks the intro card), and a sideways trackpad swipe
    // does the same. Once it's done, any scroll - down, up or sideways, anywhere on the page - moves the strip along,
    // as far as the trackpad or wheel says, round and round without end.
    const onWheel = (e: WheelEvent) => {
      const m = motion.current;
      const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1; // lines or pages to px
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const delta = (sideways ? e.deltaX : e.deltaY) * scale;
      if (!reduceMotion && !openedRef.current) {
        if (!sideways) return;
        e.preventDefault();
        window.scrollBy(0, delta);
        return;
      }
      if (e.ctrlKey) return; // a pinch to zoom
      e.preventDefault();
      if (m.mode !== "follow") m.target = m.offset;
      m.mode = "follow";
      m.target += delta;
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        if (m.mode === "follow" && !m.dragging) {
          m.mode = "rest";
          m.velocity = 0;
        }
      }, WHEEL_SETTLE_MS);
    };
    const onKey = (e: KeyboardEvent) => {
      if (opening.current < 1) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    // The name in the header: back round to the intro card, the short way - or, still opening, back to the top.
    const onToIntro = () => {
      if (!reduceMotion && !openedRef.current) return window.scrollTo({ top: 0, behavior: "smooth" });
      const from = motion.current.mode === "glide" ? motion.current.goal : indexRef.current;
      let steps = mod(-from, set.length);
      if (steps > set.length / 2) steps -= set.length;
      if (steps !== 0) go(steps);
      else Object.assign(motion.current, { goal: from, mode: "glide" }); // between cards: settle onto it
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener(CAROUSEL_TO_INTRO, onToIntro);
    // During the opening, the page rests at the very top or with the intro card in the strip when a scroll ends near
    // either.
    if (!reduceMotion && !openedRef.current) root.style.scrollSnapType = "y proximity";
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
      window.clearTimeout(repaintTimer);
      painting++;
      sizer.disconnect();
      themer.disconnect();
      bend?.dispose();
      if (strip) strip.style.visibility = "";
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(CAROUSEL_TO_INTRO, onToIntro);
      root.removeAttribute("data-carousel-over");
      root.style.scrollSnapType = "";
    };
    // go only touches refs, so the first render's copies stay correct.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tiles.length, set.length, copies, reduceMotion]);

  /** During the opening: scrolls the page on to where the intro card has shrunk into the strip. */
  const scrollToStrip = () => {
    const m = motion.current;
    window.scrollTo({ top: m.stageTop + m.openRun, behavior: "smooth" });
  };
  /** Moves `steps` whole cards along (negative is left) from the card it's on or headed for, gliding there. */
  const go = (steps: number) => {
    const m = motion.current;
    if (!reduceMotion && !openedRef.current) return;
    m.goal = (m.mode === "glide" ? m.goal : indexRef.current) + steps;
    m.mode = "glide";
    m.dragging = false;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "touch") return; // only a finger drags the strip; a mouse scrolls it and clicks cards
    drag.current = { down: true, startX: e.clientX, startTarget: 0, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.down) return;
    if (!d.moved && opening.current < 1) return; // the strip holds still until the opening is done
    const m = motion.current;
    if (!d.moved && Math.abs(e.clientX - d.startX) > DRAG_THRESHOLD) {
      d.moved = true;
      viewport.current?.setPointerCapture(e.pointerId);
      m.mode = "follow";
      m.dragging = true;
      m.velocity = 0;
      d.startTarget = m.offset + (e.clientX - d.startX); // so it doesn't jump by the threshold
    }
    // The strip stays right under the pointer while dragging.
    if (d.moved) m.target = d.startTarget - (e.clientX - d.startX);
  };
  const onPointerUp = () => {
    const d = drag.current;
    if (d.down && d.moved) {
      // Let go, it coasts on at the speed it was going and slows to a stop.
      const m = motion.current;
      m.dragging = false;
      m.mode = reduceMotion ? "rest" : "coast";
      if (reduceMotion) m.velocity = 0;
    }
    d.down = false;
  };

  const onCardClick = (project?: Project) => {
    if (drag.current.moved) return;
    // The intro card moves on to the first project - or, still filling the screen, scrolls on to the strip.
    if (!project && opening.current < 1) scrollToStrip();
    else if (!project) go(1);
    else if (!project.comingSoon) router.push(`/work/${project.slug}`);
  };

  const current = set[mod(index, set.length)]?.project;

  return (
    // The stage: a screen plus the opening's scroll and a run per project, with the strip pinned to the screen while
    // the page scrolls through it. A project's card and the caption below it are centred on the screen together.
    <div
      ref={stage}
      className={`relative ${CARD_HEIGHT_CLASSES}`}
      style={{
        height: reduceMotion || opened ? "100svh" : `calc(100svh + ${OPENING_SCROLL} * 100vh)`,
      }}
    >
    {/* Where the page comes to rest during the opening: the very top, and the intro card in its place in the strip. */}
    {!reduceMotion &&
      !opened &&
      [0, 1].map((k) => (
        <div
          key={k}
          aria-hidden
          className="pointer-events-none absolute inset-x-0 h-px [scroll-snap-align:start]"
          style={{ top: `calc(${OPENING_SCROLL * k} * 100vh)` }}
        />
      ))}
    <section
      className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden"
      style={{ "--intro-bg-delay": `${INTRO_BG_DELAY}s` } as CSSProperties}
    >
      <h1 className="sr-only">{siteConfig.name}: selected work</h1>
      {/* The ambient glow: each card's, stacked, with only the middle card's showing. A project glows in its card's own
          gradient - its colours, and never grey behind the text the way a dark screenshot would be - or, without one,
          a brightened blur of its picture. */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {set.map((tile, item) => {
          const gradient = tile.project && gradientOf(tile.project);
          return (
            <div
              key={item}
              // Over the whole page and past its edges, so the blur thins out off screen rather than at the edges.
              className="absolute -inset-[15%] transition-opacity ease-out will-change-[opacity] [opacity:var(--glow)] dark:mix-blend-screen dark:[opacity:var(--glow-dark)]"
              style={(() => {
                // The pale gradients and pictures are saturated to show; the intro's beige is kept exact, to match
                // the About page's.
                const kind = !tile.project ? "intro" : gradient ? "gradient" : "picture";
                const on = item === mod(index, set.length);
                return {
                  filter: `blur(${GLOW_BLUR}px) saturate(${tile.project ? 1.8 : 1})`,
                  transitionDuration: `${GLOW_FADE_MS}ms`,
                  "--glow": on ? (tile.project && GLOW_LIGHT_BY_PROJECT[tile.project.slug]) || GLOW_OPACITY.light[kind] : 0,
                  "--glow-dark": on ? GLOW_OPACITY.dark[kind] : 0,
                } as CSSProperties;
              })()}
            >
              {!tile.project ? (
                <div className="absolute inset-0" style={{ background: INTRO_GLOW_LIGHT }} />
              ) : gradient ? (
                <div
                  className="intro-in absolute inset-0 bg-[image:var(--card-gradient)] [--intro-delay:var(--intro-bg-delay)] dark:bg-[image:var(--glow-tint,var(--card-gradient))]"
                  style={
                    GLOW_DARK_TINT[tile.project.slug]
                      ? ({ ...gradient, "--glow-tint": GLOW_DARK_TINT[tile.project.slug] } as CSSProperties)
                      : gradient
                  }
                />
              ) : (
                <Image
                  src={tile.src}
                  alt=""
                  fill
                  sizes="600px"
                  draggable={false}
                  className="intro-in object-cover brightness-[1.35] [--intro-delay:var(--intro-bg-delay)]"
                />
              )}
            </div>
          );
        })}
      </div>
      <div
        ref={viewport}
        role="region"
        aria-label="Projects - scroll or use the arrow keys"
        // Once the strip scrolls on its own, a swipe in any direction on a phone is a drag of the strip.
        className={`relative w-full select-none ${reduceMotion || opened ? "touch-none" : "touch-pan-y"}`}
        // Curved, the cards out at the sides come forward and grow, so the strip leaves room above and below them.
        style={{
          height: CURVED ? `calc(${CARD_HEIGHT} * 1.5)` : CARD_HEIGHT,
          perspective: `${PERSPECTIVE}px`,
          top: "calc(-1 * var(--lift, 0px))",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {(["left", "right"] as const).map((side) => (
          <FocusBlur key={side} side={side} />
        ))}
        <div ref={stripRef} className="absolute left-1/2 top-1/2 [transform-style:preserve-3d]">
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
                  if (opening.current < 1) return scrollToStrip();
                  let steps = mod(k - indexRef.current, set.length);
                  if (steps > set.length / 2) steps -= set.length;
                  if (steps !== 0) go(steps);
                }}
                data-cursor-label={!project ? "See work" : soon ? "Coming soon" : "View"}
                onClick={() => onCardClick(project)}
                onKeyDown={(e) => e.key === "Enter" && onCardClick(project)}
                // The project's gradient shows around its picture (falling back to the plain frame without one).
                className={`absolute left-0 top-0 ${project ? "intro-in [--intro-delay:var(--intro-bg-delay)]" : ""} ${soon ? "" : "cursor-pointer"} bg-slate-100 bg-[image:var(--card-gradient)] will-change-transform dark:bg-[image:var(--card-gradient-dark)] ${tile.cover || !project ? "" : "p-6"} ${project ? "" : "overflow-hidden !bg-transparent !bg-none"}`}
                style={{
                  height: CARD_HEIGHT,
                  aspectRatio: `${tile.ratio}`,
                  ...(project && gradientOf(project)),
                  // The intro card opens filling the screen, before the strip's first frame places it.
                  ...(k === 0 && !reduceMotion && !opened
                    ? {
                        width: "100%",
                        height: "100svh",
                        transform: "translate3d(-50%, -50%, 0)",
                      }
                    : {}),
                }}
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
                      <CardVideo src={videoOf(project)!} padded={!tile.cover} />
                    )}
                    {/* A project with no case study yet says so in a tag 16px in from the card's top and right edges
                        (this box sits inside the card's 24px padding when the picture is padded, hence -8px there). */}
                    {soon && (
                      <span
                        className={`pointer-events-none absolute z-10 whitespace-nowrap bg-text-primary/90 px-3.5 py-1 text-base text-white backdrop-blur-sm ${tile.cover ? "right-[16px] top-[16px]" : "right-[-8px] top-[-8px]"}`}
                      >
                        Coming soon
                      </span>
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

      {/* Every project's caption sits in the same spot under the cards and only the current one shows. It's part of
          the card: clicking it opens the case study too (the card itself is the stop for the Tab key). */}
      <div
        ref={captionRef}
        aria-live="polite"
        className="absolute inset-x-0 grid px-6 text-center"
        style={{ top: `calc(50% - var(--lift, 0px) + ${CARD_HEIGHT} / 2 + 24px)` }}
      >
        {projects.map((project) => (
          <Link
            key={project.slug}
            href={project.comingSoon ? "" : `/work/${project.slug}`}
            tabIndex={-1}
            aria-disabled={project.comingSoon}
            onClick={(e) => project.comingSoon && e.preventDefault()}
            data-cursor-label={project.comingSoon ? "Coming soon" : "View"}
            className={`col-start-1 row-start-1 mx-auto flex flex-col items-center gap-2 ${project === current ? "" : "invisible"}`}
          >
            <p className="text-base font-medium text-text-primary sm:whitespace-nowrap">{project.title}</p>
            <p className="mx-auto max-w-xl text-base text-text-secondary">{project.description}</p>
          </Link>
        ))}
      </div>
    </section>
    </div>
  );
}

const IBM_LOGO = "/images/logos/ibm-light.svg";

/** The intro card: the headline and the two lines about me, over slowly turning rays of colour. The type matches the
 * homepage hero's - only light, to read on the dark rays. */
// The intro card's load-in: the headline is revealed left to right, each letter fading up out of a soft blur just after
// the one before, so a short blurred edge sweeps across it; then the two lines under it fade in one after the other, then the card's background loads in along with the glow and the other cards (see globals.css).
const INTRO_TITLE = siteConfig.bio.replace(/\.$/, "");
const TYPE_START = 0.15; // s, when the first letter starts to appear
const TYPE_STEP = 0.03; // s between letters
const LETTER_IN = 0.5; // s each letter takes to come in (see .intro-letter in globals.css)
const TYPED_BY = TYPE_START + Array.from(INTRO_TITLE).length * TYPE_STEP + LETTER_IN; // s, when the last letter is in
const SUBTITLE_DELAYS = [TYPED_BY - 0.2, TYPED_BY + 0.1]; // s
const INTRO_BG_DELAY = TYPED_BY + 0.5; // s
/** How long the intro card's load-in takes, start to finish, in ms. */
const INTRO_IN_MS = (INTRO_BG_DELAY + 1.3) * 1000;

/** Text revealed letter by letter on load: each letter its own span, coming in in turn from letter `from` on. */
function typed(text: string, from: number) {
  let n = from;
  // Each word is kept whole, so a line never breaks between two of its letters.
  return text.split(" ").flatMap((word, w) => {
    const letters = Array.from(word).map((ch, i) => (
      <span key={i} className="intro-letter" style={{ "--intro-delay": `${TYPE_START + (n + i) * TYPE_STEP}s` } as CSSProperties}>
        {ch}
      </span>
    ));
    n += letters.length + 1; // the letters and the space after them
    const span = (
      <span key={w} className="whitespace-nowrap">
        {letters}
      </span>
    );
    return w === 0 ? [span] : [" ", span];
  });
}

function IntroCard({ still }: { still: boolean }) {
  // The load-in plays once per page load; afterwards the page is marked so the intro card shows straight away.
  useEffect(() => {
    const t = window.setTimeout(() => document.documentElement.setAttribute("data-intro-seen", ""), INTRO_IN_MS);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div className="relative h-full w-full overflow-hidden text-white">
      {/* Loading in: the headline first, then each line under it, straight on the page; then the card's rays and
          their wash behind them, along with the glow and the other cards. */}
      <div className="intro-in absolute inset-0 [--intro-delay:var(--intro-bg-delay)]">
        {/* The card's background (the rays and their wash) at 90%, so a touch of the page shows through. */}
        <div className="absolute inset-0 bg-black opacity-90">
          <GodRays still={still} className="absolute inset-0 h-full w-full" />
          {/* A light black wash over the rays, to calm them down behind the text. */}
          <div aria-hidden className="absolute inset-0 bg-[#1E1E1E]/[0.24]" />
        </div>
      </div>
      {/* Spacing and type go from the card's resting look to the live site's hero as the card opens (`--grow` from 0
          to 1, set by the strip): opened, the headline is 41.6px, and the text sits where it does on the live site -
          22-30px in on a phone or tablet, and in a wide centred column on a wider screen. A phone's card grows wider than the screen as it settles,
          so its text is kept at least 22px inside the screen's edges. Percentages are of the card's width. */}
      <div
        className="relative flex h-full flex-col justify-center gap-3 [--full-pad:max(calc(14.7px_+_2.04%),calc((100%_-_100vw)/2_+_22px))] [--rest-pad:max(24px,calc((100%_-_100vw)/2_+_22px))] sm:[--rest-pad:max(40px,calc((100%_-_100vw)/2_+_22px))] min-[810px]:[--full-pad:calc(34.4px+9%)]"
        style={{ paddingInline: "calc(var(--rest-pad) + (var(--full-pad) - var(--rest-pad)) * var(--grow, 0))" }}
      >
        {/* On wide screens (1180px and up) it breaks after "knowledge," so "and an endless love for 🍚" starts the
            second line, as on the live site's hero. The opened size there scales with the window (32px up to 41.6px)
            so the first line, about 27.6 times the type size across, always fits between the side margins. Narrower,
            it stays 41.6px and wraps evenly. */}
        <p
          className="text-balance text-black dark:text-white [--full-fs:41.6px] [--rest-fs:24px] [--rest-lh:1.333] sm:[--rest-fs:30px] sm:[--rest-lh:1.3] min-[1180px]:[text-wrap:wrap] min-[1180px]:[--full-fs:clamp(32px,calc((82vw_-_68.8px)/28),41.6px)]"
          style={{
            fontSize: "calc(var(--rest-fs) + (var(--full-fs) - var(--rest-fs)) * var(--grow, 0))",
            lineHeight: "calc(var(--rest-lh) + (1.2 - var(--rest-lh)) * var(--grow, 0))",
          }}
        >
          <span className="sr-only">{INTRO_TITLE}</span>
          <span aria-hidden>
            {(() => {
              const [lead, rest] = INTRO_TITLE.split(/, (?=and )/);
              return rest ? (
                <>
                  {typed(`${lead},`, 0)}
                  <br className="hidden min-[1180px]:[[data-open]_&]:inline" /> {typed(rest, lead.length + 2)}
                </>
              ) : (
                typed(lead, 0)
              );
            })()}
          </span>
        </p>
        {/* 16px throughout, the hero's size: it stays the same as the card shrinks into the strip. */}
        <div className="flex flex-col text-base leading-7 text-slate-950 dark:text-white/70">
          <p className="intro-fade flex items-center gap-x-[0.3em]" style={{ "--intro-delay": `${SUBTITLE_DELAYS[0]}s` } as CSSProperties}>
            Prev. product design intern @
            <span
              role="img"
              aria-label="IBM"
              className="block h-[1.05em] bg-slate-950 [aspect-ratio:61/24] dark:bg-white/70"
              style={{ maskImage: `url(${IBM_LOGO})`, WebkitMaskImage: `url(${IBM_LOGO})`, maskSize: "contain", WebkitMaskSize: "contain" }}
            />
          </p>
          <p className="intro-fade" style={{ "--intro-delay": `${SUBTITLE_DELAYS[1]}s` } as CSSProperties}>
            Fourth-year cognitive science @ UC Davis
          </p>
        </div>
      </div>
    </div>
  );
}

/** A card's recording: silent, looping, laid over its still picture and faded in once it can play. It sits on the
 * card's gradient, so where its shape differs from the still's, the still doesn't show around its edges. On a card with
 * padding round its picture it reaches out over the padding too, so its gradient lines up with the card's own rather than
 * starting again a little way in (which showed as a line). */
function CardVideo({ src, padded }: { src: string; padded: boolean }) {
  const [ready, setReady] = useState(false);
  return (
    <span
      className={`pointer-events-none absolute ${padded ? "-inset-6 p-6" : "inset-0"} bg-slate-100 bg-[image:var(--card-gradient)] transition-opacity duration-300 dark:bg-[image:var(--card-gradient-dark)] ${
        ready ? "opacity-100" : "opacity-0"
      }`}
    >
      {isGif(src) ? (
        // eslint-disable-next-line @next/next/no-img-element -- a GIF has to stay as it is to animate
        <img src={src} alt="" aria-hidden onLoad={() => setReady(true)} className="h-full w-full object-contain" />
      ) : (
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
      )}
    </span>
  );
}

/** One side's depth-of-field blur over the strip. */
function FocusBlur({ side }: { side: "left" | "right" }) {
  return (
    <div
      aria-hidden
      // Reaching a little past the cards' top and bottom, so their edges soften too rather than staying sharp.
      className={`pointer-events-none absolute z-10 ${side === "left" ? "left-0" : "right-0"}`}
      // Off while the intro card fills the screen, so its edges aren't blurred; it comes in as the strip does.
      style={{ top: -FOCUS_OVERHANG, bottom: -FOCUS_OVERHANG, width: FOCUS_WIDTH, opacity: "var(--focus-opacity, 1)" }}
    >
      <div
        className="absolute inset-x-0 -inset-y-[100vh] hidden dark:block"
        style={{ background: FOCUS_FADE_TO_BG(side) }}
      />
      {FOCUS_BLURS.map((blur, k) => {
        // Measured out from the middle: fades in over one band, holds for two, fades out over the next. The heaviest
        // layer, at the very edge, holds to the edge.
        const start = k * FOCUS_BAND;
        const across =
          k === FOCUS_BLURS.length - 1
            ? `linear-gradient(to ${side}, transparent ${start}%, black ${start + FOCUS_BAND}%)`
            : `linear-gradient(to ${side}, transparent ${start}%, black ${start + FOCUS_BAND}%, black ${start + 2 * FOCUS_BAND}%, transparent ${start + 3 * FOCUS_BAND}%)`;
        // ...and fades out at the top and bottom too, so it never ends in an edge across the glow behind.
        const mask = `${across}, ${FOCUS_FADE_MASK}`;
        return (
          <div
            key={blur}
            className="absolute inset-0"
            style={{
              backdropFilter: `blur(${blur}px)`,
              WebkitBackdropFilter: `blur(${blur}px)`,
              maskImage: mask,
              WebkitMaskImage: mask,
              maskComposite: "intersect",
              WebkitMaskComposite: "source-in",
            }}
          />
        );
      })}
    </div>
  );
}
