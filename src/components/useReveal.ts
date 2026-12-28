"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

// Keep targets mounted and interactive. In particular, Back must restore the
// exact coordinates of the previous entry, even during a transition.
export function useReveal<T extends HTMLElement>(kind: "catalog" | "entry" | "section", key: string | boolean) {
  const scope = useRef<T>(null);
  const previous = useRef(key);
  useGSAP(() => {
    const root = scope.current;
    const changed = previous.current !== key;
    previous.current = key;
    if (!root || (!changed && kind !== "entry")) return;

    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      if (kind === "catalog") {
        const active = root.querySelectorAll('[aria-pressed="true"], [aria-current="page"]');
        gsap.from(active, { opacity: .5, y: 3, duration: .18, clearProps: "opacity,transform" });
        // Animate only the visible groups, never hundreds of individual rows.
        const groups = Array.from(root.querySelectorAll(".catalog-list > section")).filter(el => {
          const rect = el.getBoundingClientRect();
          return rect.bottom > 0 && rect.top < innerHeight;
        });
        if (groups.length) gsap.from(groups, {
          opacity: .45, duration: .22, stagger: .035, ease: "power2.out", clearProps: "opacity",
        });
      } else {
        gsap.from(root, {
          opacity: .35, duration: .2, ease: "power2.out", clearProps: "opacity",
        });
      }
    });
    return () => media.revert();
  }, { scope, dependencies: [key, kind], revertOnUpdate: true });
  return scope;
}
