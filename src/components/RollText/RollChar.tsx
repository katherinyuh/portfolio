"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { motion, useAnimationControls } from "framer-motion";

type RollCharProps = {
  char: ReactNode;
  index: number;
  total: number;
  cycle: number;
  direction: "enter" | "leave";
  stagger: number;
  duration: number;
  ease: number[] | string;
  reduceMotion: boolean;
  style?: React.CSSProperties;
};

/**
 * One rolling window: two stacked copies of the same character, the window itself clipping to a single
 * line's height. A cycle moves the stack up by exactly its own half-height (= one window-height) and then,
 * the instant it arrives, snaps back to 0 - invisible since both copies are identical, but it means the next
 * cycle always has a clean 0 to animate from instead of accumulating.
 */
export function RollChar({ char, index, total, cycle, direction, stagger, duration, ease, reduceMotion, style }: RollCharProps) {
  const controls = useAnimationControls();
  const mounted = useRef(false);
  // Cleared synchronously on unmount, in the same commit that stops `controls` - a passive effect's cleanup can
  // run a tick later, after the stopped animation's promise has already resolved and tried to snap back.
  const alive = useRef(false);
  useLayoutEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return; // never animate on first mount - only on a real enter/leave/focus/blur
    }
    if (reduceMotion) return;

    const delayIndex = direction === "enter" ? index : total - 1 - index;
    let cancelled = false;
    controls.start({ y: "-50%", transition: { duration, ease, delay: delayIndex * stagger } }).then(() => {
      if (!cancelled && alive.current) controls.set({ y: "0%" });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cycle]);

  return (
    <span style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", height: "1.2em", lineHeight: "1.2em", ...style }}>
      <motion.span animate={controls} initial={{ y: "0%" }} style={{ display: "block" }}>
        <span style={{ display: "block", height: "1.2em", lineHeight: "1.2em" }}>{char}</span>
        <span style={{ display: "block", height: "1.2em", lineHeight: "1.2em" }}>{char}</span>
      </motion.span>
    </span>
  );
}
