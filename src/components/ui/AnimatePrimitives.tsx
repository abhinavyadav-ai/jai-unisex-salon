"use client";

import React from "react";
import { CheckCircle2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  Button as AnimateUIButton,
  type ButtonProps as AnimateUIButtonProps,
} from "@animate-ui/react/primitives/buttons/button";
import {
  CopyButton,
  CopyButtonIcon,
} from "@animate-ui/react/primitives/buttons/copy";
import { Fade, Fades } from "@animate-ui/react/primitives/effects/fade";
import { Effect, Effects } from "@animate-ui/react/primitives/effects/effect";
import { AutoHeight } from "@animate-ui/react/primitives/effects/auto-height";
import { CountingNumber } from "@animate-ui/react/primitives/texts/counting-number";
import { SlidingNumber } from "@animate-ui/react/primitives/texts/sliding-number";
import {
  blur,
  scale,
  spring,
  transition as motionTransition,
  useShouldReduceMotion,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";

/**
 * Pressable button built on Animate UI's `Button` primitive (`tapScale: 0.97`, no hover scale).
 */
export function AnimateButton({
  hoverScale = 1,
  tapScale = scale.press,
  transition,
  ...props
}: AnimateUIButtonProps) {
  const pressTransition = useTempoTransition(transition ?? spring.press);
  return (
    <AnimateUIButton
      hoverScale={hoverScale}
      tapScale={tapScale}
      transition={pressTransition}
      {...props}
    />
  );
}

/**
 * Tactile clickable card/surface using Animate UI `scale.choice` (0.985) and `spring.press`.
 */
export function AnimateChoiceCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduce = useShouldReduceMotion();
  const pressTransition = useTempoTransition(spring.press);

  return (
    <motion.div
      whileTap={reduce ? undefined : { transform: `scale(${scale.choice})` }}
      transition={pressTransition}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Edge toast pill powered by Animate UI `spring.toast`, `scale.toast`, `blur.surface`, and `transition.dismiss`.
 */
export function AnimateToast({
  message,
  className = "",
}: {
  message: string | null;
  className?: string;
}) {
  const reduce = useShouldReduceMotion();
  const enterTransition = useTempoTransition(spring.toast);
  const exitTransition = useTempoTransition(motionTransition.dismiss);

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          key={message}
          role="status"
          aria-live="polite"
          initial={
            reduce
              ? { opacity: 0 }
              : {
                  opacity: 0,
                  filter: blur.surface,
                  transform: `translateY(-10px) scale(${scale.toast})`,
                }
          }
          animate={
            reduce
              ? { opacity: 1 }
              : { opacity: 1, filter: "blur(0px)", transform: "translateY(0) scale(1)" }
          }
          exit={
            reduce
              ? { opacity: 0, transition: exitTransition }
              : {
                  opacity: 0,
                  filter: blur.surface,
                  transform: `translateY(-8px) scale(${scale.toast})`,
                  transition: exitTransition,
                }
          }
          transition={enterTransition}
          className={`fixed top-5 left-1/2 -translate-x-1/2 z-[60] bg-[#141414] text-white px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2 text-xs font-semibold max-w-[390px] ${className}`}
        >
          <CheckCircle2 className="w-4 h-4 text-[#F96D24] shrink-0" />
          <span className="truncate">{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export {
  AutoHeight as AnimateAutoHeight,
  CopyButton,
  CopyButtonIcon,
  CountingNumber as AnimateCount,
  Effect as AnimateEffect,
  Effects as AnimateEffects,
  Fade as AnimateFade,
  Fades as AnimateFades,
  SlidingNumber,
};
