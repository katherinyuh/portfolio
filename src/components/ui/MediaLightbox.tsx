"use client";

import { createContext, useContext, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { DURATION, EASE_OUT } from "@/lib/motion";

export type LightboxMedia = { type: "image" | "video"; src: string; alt: string };

const LightboxContext = createContext<(media: LightboxMedia) => void>(() => {});

/** Anywhere under this can call useLightbox() to pop an image or video out over the page, life-size. Click the
    dimmed background, or press Escape, to close it. One instance holds whichever piece of media is popped out. */
export function LightboxProvider({ children }: { children: ReactNode }) {
  const [media, setMedia] = useState<LightboxMedia | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const closeButton = useRef<HTMLButtonElement>(null);

  // Escape closes it, and the page behind it doesn't scroll while it's open. Keyboard focus moves onto its close
  // button, stays inside it while it's open, and goes back to whatever opened it when it closes.
  useEffect(() => {
    if (!media) return;
    const opener = document.activeElement as HTMLElement | null;
    closeButton.current?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setMedia(null);
      if (e.key === "Tab") {
        const dialog = closeButton.current?.closest("[role=dialog]");
        const stops = dialog ? [...dialog.querySelectorAll<HTMLElement>("button, video[controls]")] : [];
        if (stops.length === 0) return;
        const first = stops[0];
        const last = stops[stops.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus({ preventScroll: true });
    };
  }, [media]);

  return (
    <LightboxContext.Provider value={setMedia}>
      {children}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {media && (
              <motion.div
                key="lightbox"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: DURATION.exit, ease: EASE_OUT } }}
                transition={{ duration: DURATION.enter, ease: EASE_OUT }}
                role="dialog"
                aria-modal="true"
                aria-label={media.alt}
                className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/85 p-6 sm:p-12"
                onClick={() => setMedia(null)}
              >
                <button
                  ref={closeButton}
                  type="button"
                  aria-label="Close"
                  onClick={() => setMedia(null)}
                  className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center text-2xl leading-none text-white/80 transition-colors hover:text-white sm:right-6 sm:top-6"
                >
                  <span aria-hidden>&times;</span>
                </button>
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96, transition: { duration: DURATION.exit, ease: EASE_OUT } }}
                  transition={{ duration: DURATION.enter, ease: EASE_OUT }}
                  className="relative max-h-full max-w-full"
                  // The media itself doesn't close the view, only the dimmed background around it does.
                  onClick={(e) => e.stopPropagation()}
                >
                  {media.type === "video" ? (
                    <video
                      src={media.src}
                      aria-label={media.alt}
                      autoPlay
                      loop
                      muted
                      playsInline
                      controls
                      className="block max-h-[85vh] max-w-[90vw]"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={media.src} alt={media.alt} className="block max-h-[85vh] max-w-[90vw] object-contain" />
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </LightboxContext.Provider>
  );
}

/** Call with `{ type, src, alt }` to pop that image or video out over the page. */
export function useLightbox() {
  return useContext(LightboxContext);
}

/** Props that let an image or video open in the lightbox from the keyboard as well as the mouse: it becomes a Tab
    stop, and Enter or Space opens it. Spread them onto the element in place of its own onClick. */
export function useZoomable() {
  const open = useLightbox();
  return (media: LightboxMedia) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-label": `Enlarge: ${media.alt}`,
    "aria-haspopup": "dialog" as const,
    onClick: () => open(media),
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      open(media);
    },
  });
}
