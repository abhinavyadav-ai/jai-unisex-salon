"use client";

import React, { useEffect } from "react";
import Lenis from "lenis";
import { AnimateUIProvider } from "@animate-ui/react/provider";
import { ReducedMotionConfig } from "@animate-ui/react/utils/motion";

/**
 * Global client motion provider wiring Lenis smooth scrolling
 * and Animate UI (`AnimateUIProvider` + `ReducedMotionConfig`).
 */
export function AppMotionProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | null = null;
    let rafId = 0;

    const startLenis = () => {
      if (lenis || mediaQuery.matches) return;
      lenis = new Lenis({
        smoothWheel: true,
        anchors: true,
        lerp: 0.1,
      });

      const raf = (time: number) => {
        if (!lenis) return;
        lenis.raf(time);
        rafId = window.requestAnimationFrame(raf);
      };
      rafId = window.requestAnimationFrame(raf);
    };

    const stopLenis = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (lenis) {
        lenis.destroy();
        lenis = null;
      }
    };

    const handleChange = () => {
      if (mediaQuery.matches) {
        stopLenis();
      } else {
        startLenis();
      }
    };

    startLenis();
    mediaQuery.addEventListener("change", handleChange);

    return () => {
      mediaQuery.removeEventListener("change", handleChange);
      stopLenis();
    };
  }, []);

  return (
    <AnimateUIProvider reducedMotion="user">
      <ReducedMotionConfig>{children}</ReducedMotionConfig>
    </AnimateUIProvider>
  );
}
