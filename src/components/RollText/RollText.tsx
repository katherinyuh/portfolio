"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import { RollChar } from "./RollChar";

type RollTextProps = {
  text: string;
  /** Rendered as one more rolling cell after the text, e.g. an arrow for "Back to top". */
  icon?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Seconds between each character's start, in reading order on hover-in, reversed on hover-out. */
  stagger?: number;
  /** Seconds each character's own roll takes. */
  duration?: number;
  ease?: number[] | string;
  /** Whether it rolls again when the hover (or focus) ends. On by default; off, it only rolls on the way in. */
  rollOut?: boolean;
};

const DEFAULT_STAGGER = 0.028;
const DEFAULT_DURATION = 0.3;
const DEFAULT_EASE: number[] = [0.65, 0, 0.35, 1];

/**
 * Hover (or keyboard-focus) a link built from this and every character - the text, spaces, and an optional
 * trailing icon - rolls up by one line-height and lands back on the same glyph, left-to-right on the way in,
 * right-to-left on the way out, so it still reads as the same word throughout, just rippling. Static text
 * when `prefers-reduced-motion` is on. Put this as the sole content of a Link/button; it listens on that
 * closest link/button ancestor, so hovering anywhere it renders (padding included, not just directly over a
 * glyph) or keyboard-focusing it triggers the roll.
 */
export function RollText({
  text,
  icon,
  className,
  style,
  stagger = DEFAULT_STAGGER,
  duration = DEFAULT_DURATION,
  ease = DEFAULT_EASE,
  rollOut = true,
}: RollTextProps) {
  const [cycle, setCycle] = useState(0);
  const [direction, setDirection] = useState<"enter" | "leave">("enter");
  const reduceMotion = useReducedMotion();
  const rootRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const target: HTMLElement = root.closest("a, button") ?? root;
    // Name the link or button itself too, which every screen reader picks up.
    if (target !== root && !target.hasAttribute("aria-label")) target.setAttribute("aria-label", text);
    const trigger = (dir: "enter" | "leave") => {
      setDirection(dir);
      setCycle((c) => c + 1);
    };
    const onEnter = () => trigger("enter");
    const onLeave = () => {
      if (rollOut) trigger("leave");
    };
    // Keyboard focus only - a mouse click also focuses a button, and that shouldn't play a second roll on
    // top of the hover one.
    const onFocus = () => {
      if (target.matches(":focus-visible")) trigger("enter");
    };
    const onBlur = (e: FocusEvent) => {
      if (!target.contains(e.relatedTarget as Node | null) && !target.matches(":hover")) onLeave();
    };
    target.addEventListener("pointerenter", onEnter);
    target.addEventListener("pointerleave", onLeave);
    target.addEventListener("focus", onFocus);
    target.addEventListener("blur", onBlur);
    return () => {
      target.removeEventListener("pointerenter", onEnter);
      target.removeEventListener("pointerleave", onLeave);
      target.removeEventListener("focus", onFocus);
      target.removeEventListener("blur", onBlur);
    };
  }, [rollOut, text]);

  const chars = Array.from(text).map((ch) => (ch === " " ? " " : ch));
  const total = chars.length + (icon ? 1 : 0);

  return (
    <span ref={rootRef} className={className} style={{ display: "inline-flex", alignItems: "center", ...style }}>
      {/* The rolling letters are hidden from screen readers, so the link or button is named by this text instead. */}
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" style={{ display: "inline-flex" }}>
        {chars.map((ch, i) => (
          <RollChar
            key={i}
            char={ch}
            index={i}
            total={total}
            cycle={cycle}
            direction={direction}
            stagger={stagger}
            duration={duration}
            ease={ease}
            reduceMotion={!!reduceMotion}
          />
        ))}
        {icon && (
          <RollChar
            char={icon}
            index={chars.length}
            total={total}
            cycle={cycle}
            direction={direction}
            stagger={stagger}
            duration={duration}
            ease={ease}
            reduceMotion={!!reduceMotion}
            style={{ marginLeft: "0.35em" }}
          />
        )}
      </span>
    </span>
  );
}
