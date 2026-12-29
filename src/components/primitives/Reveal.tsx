"use client";

import { useEffect, useRef } from "react";
import type { ElementType, ReactNode } from "react";
import { MOTION, EASE } from "@/lib/motion";

type RevealProps = {
  children: ReactNode;
  as?: ElementType;
  delay?: number;
  className?: string;
};

/**
 * Fades an element in the first time it scrolls into view. The server sends
 * it visible, and nothing ever parks it at opacity 0: what is on screen when
 * the page opens is readable before (or without) any JavaScript, and a
 * section below the fold only animates at the moment it arrives.
 */
function useReveal(delay: number, stagger = false) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !MOTION.reveal.enabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;

    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      // Once: a reveal that fires again on the way back up feels cheap.
      io.disconnect();
      const order = stagger ? [...(el.parentElement?.children ?? [])].indexOf(el) : 0;
      el.animate(
        [
          { opacity: 0, transform: `translateY(${MOTION.reveal.distance}px)` },
          { opacity: 1, transform: "none" },
        ],
        {
          duration: MOTION.reveal.duration * 1000,
          delay: (delay + Math.min(order, MOTION.stagger.max) * MOTION.stagger.step) * 1000,
          easing: `cubic-bezier(${EASE.out.join(",")})`,
          fill: "backwards",
        },
      );
    });
    io.observe(el);
    return () => io.disconnect();
  }, [delay, stagger]);

  return ref;
}

/** Scroll reveal for a section. */
export function Reveal({ children, as: Component = "div", delay = 0, className }: RevealProps) {
  const ref = useReveal(delay);
  return (
    <Component ref={ref} className={className}>
      {children}
    </Component>
  );
}

/** Parent of `StaggerItem`s, which arrive one after the other. */
export function Stagger({ children, as: Component = "div", className }: Omit<RevealProps, "delay">) {
  return <Component className={className}>{children}</Component>;
}

/** Direct child of `Stagger`: its place among its siblings sets its delay. */
export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useReveal(0, true);
  return (
    <div ref={ref as React.RefObject<HTMLDivElement | null>} className={className}>
      {children}
    </div>
  );
}
