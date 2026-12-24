"use client";

import React, { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  blur,
  transition as motionTransition,
  useShouldReduceMotion,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";
import { SALON_FAQS } from "@/lib/seoSchema";

export function SalonFaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const reduce = useShouldReduceMotion();
  const disclosureTransition = useTempoTransition(motionTransition.disclosure);

  return (
    <section
      id="faq"
      aria-label="Frequently Asked Questions"
      className="mt-6 space-y-3"
    >
      <div className="flex items-center gap-2">
        <HelpCircle className="w-4 h-4 text-[#F96D24]" />
        <h2 className="text-[17px] font-extrabold text-[#111111] tracking-tight">
          Frequently Asked Questions
        </h2>
      </div>

      <div className="space-y-2">
        {SALON_FAQS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={item.question}
              className="rounded-2xl bg-white border border-black/5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] overflow-hidden"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer"
              >
                <span className="text-[13px] font-bold text-[#111111] leading-snug">
                  {item.question}
                </span>
                <motion.span
                  aria-hidden="true"
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={disclosureTransition}
                  className="shrink-0 inline-flex"
                >
                  <ChevronDown className="w-4 h-4 text-[#F96D24]" />
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="content"
                    initial={
                      reduce
                        ? { opacity: 0 }
                        : { height: 0, opacity: 0, filter: blur.disclosure }
                    }
                    animate={
                      reduce
                        ? { opacity: 1 }
                        : { height: "auto", opacity: 1, filter: "blur(0px)" }
                    }
                    exit={
                      reduce
                        ? { opacity: 0 }
                        : { height: 0, opacity: 0, filter: blur.disclosure }
                    }
                    transition={disclosureTransition}
                    className="overflow-hidden"
                  >
                    <p className="px-4 pb-3.5 text-xs text-[#555555] leading-relaxed border-t border-black/5 pt-2.5">
                      {item.answer}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
