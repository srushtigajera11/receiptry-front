"use client";

// Decorative backgrounds built on Originkit's Mosaic Lens (a WebGL shader,
// components/originkit/ui/mosaic-lens.tsx, used as installed). The documents
// are the point of the app, so the effect is kept quiet:
//  - light "paper" mode in the brand orange and amber (the component switches to
//    it on its own when the background colour is light)
//  - slow, and under a veil or a fade so it never competes with content
//  - inside the app only a short band behind the page heading, without the
//    pointer lens (the mouse is always over someone's work there)
//  - a still frame when the OS asks for reduced motion
// It's purely decorative: hidden from screen readers and ignores the pointer.

import { useSyncExternalStore } from "react";
import MosaicLens from "@/components/originkit/ui/mosaic-lens";

const PAPER = "#F3EBDF"; // = --canvas
const ORANGE = "#C2410C";
const AMBER = "#F59E0B";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function useReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(REDUCED_MOTION);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => true, // server render: no animation until the browser says otherwise
  );
}

/** Behind the sign-in / sign-up form: the whole page, under a white veil. */
export function AuthBackdrop() {
  const still = useReducedMotion();
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <MosaicLens
        background={PAPER}
        color1={ORANGE}
        color2={AMBER}
        speed={still ? 0 : 22}
        size={140}
        tileSize={12}
        hover={still ? 0 : 60}
        reach={220}
        style={{ minWidth: 0, minHeight: 0 }}
      />
      {/* The veil keeps the form the strongest thing on the page */}
      <div className="absolute inset-0 bg-[#f3ebdf]/55" />
    </div>
  );
}

/**
 * Inside the app: a soft, blurred glow. The shader runs in a band behind the
 * page heading, blurred into light (no visible tiles), and two still, blurred
 * warm patches sit further down so the canvas isn't flat. Everything is
 * clipped to the content column and stays behind the solid white cards.
 */
export function HeaderBand() {
  const still = useReducedMotion();
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* Moving light behind the heading, blurred and faded out downwards */}
      <div
        className="absolute inset-x-0 -top-10 h-80 opacity-60"
        style={{
          filter: "blur(28px) saturate(1.1)",
          maskImage: "linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.55) 50%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.55) 50%, transparent 100%)",
        }}
      >
        <MosaicLens
          background={PAPER}
          color1={ORANGE}
          color2={AMBER}
          speed={still ? 0 : 14}
          size={170}
          tileSize={10}
          hover={0}
          style={{ minWidth: 0, minHeight: 0 }}
        />
      </div>
      {/* Still, blurred warm patches down the page, one across the middle so
          the space between the cards isn't washed out */}
      <div className="absolute left-[15%] top-[28%] h-[30rem] w-[60%] rounded-full bg-orange-200/40 blur-3xl" />
      <div className="absolute -right-32 top-[45%] size-[32rem] rounded-full bg-amber-200/50 blur-3xl" />
      <div className="absolute -left-40 top-[72%] size-[28rem] rounded-full bg-orange-300/30 blur-3xl" />
    </div>
  );
}
