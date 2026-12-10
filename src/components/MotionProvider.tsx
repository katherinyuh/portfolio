"use client";

import { MotionConfig } from "framer-motion";

/** Every Framer Motion animation on the site follows the visitor's "Reduce motion" setting: movement and scaling
 * are skipped, and fades still play. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
