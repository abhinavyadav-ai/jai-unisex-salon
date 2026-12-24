"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  blur,
  transition as motionTransition,
  useShouldReduceMotion,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";
import { WelcomeFlow } from "@/components/WelcomeFlow";
import type { SalonConfigDTO } from "@/modules/config/service";

/**
 * Full-screen Welcome overlay rendered on `/` when `!hasSession`,
 * keeping SSR `200 OK` HTML intact underneath for crawlers with zero redirects.
 */
export function WelcomeGate({
  hasSession,
  config,
  children,
}: {
  hasSession: boolean;
  config: SalonConfigDTO;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [dismissed, setDismissed] = useState(false);
  const reduce = useShouldReduceMotion();
  const exitTransition = useTempoTransition(motionTransition.dismiss);

  const showGate = !hasSession && !dismissed;

  return (
    <>
      {children}

      <AnimatePresence>
        {showGate && (
          <motion.div
            key="welcome-gate-overlay"
            data-lenis-prevent
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={
              reduce
                ? { opacity: 0, transition: exitTransition }
                : {
                    opacity: 0,
                    filter: blur.surface,
                    transition: exitTransition,
                  }
            }
            className="fixed inset-0 z-50 bg-[#141414] flex justify-center overflow-y-auto"
          >
            <div className="w-full max-w-[430px] mx-auto min-h-screen shadow-2xl relative">
              <WelcomeFlow
                config={config}
                hasActiveSession={false}
                headlineAs="p"
                onComplete={() => {
                  setDismissed(true);
                  router.refresh();
                }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
