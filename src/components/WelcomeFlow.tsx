"use client";

import React, { useRef, useState } from "react";
import { ChevronRight, Scissors } from "lucide-react";
import {
  QuickOnboardModal,
  type OnboardedCustomer,
} from "@/components/QuickOnboardModal";
import { SalonImage } from "@/components/SalonImage";
import type { SalonConfigDTO } from "@/modules/config/service";

export function WelcomeFlow({
  config,
  hasActiveSession = false,
  headlineAs = "h1",
  onComplete,
}: {
  config: SalonConfigDTO;
  hasActiveSession?: boolean;
  headlineAs?: "h1" | "p";
  onComplete: (customer?: OnboardedCustomer) => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);

  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [showOnboardModal, setShowOnboardModal] = useState(false);
  const startXRef = useRef(0);
  const movedRef = useRef(false);

  const accent = config.accentColor || "#F96D24";
  const HeadlineTag = headlineAs;

  const getMaxTravel = () => {
    if (!trackRef.current || !pillRef.current) return 160;
    return Math.max(
      40,
      trackRef.current.clientWidth - pillRef.current.clientWidth - 12
    );
  };

  const handleGetStarted = () => {
    if (completing) return;
    setCompleting(true);
    setDragX(getMaxTravel());
    setTimeout(() => {
      if (hasActiveSession) {
        onComplete();
      } else {
        setShowOnboardModal(true);
        setCompleting(false);
      }
    }, 220);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (completing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    startXRef.current = e.clientX - dragX;
    movedRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || completing) return;
    const rawDelta = e.clientX - startXRef.current;
    if (Math.abs(rawDelta) > 6) {
      movedRef.current = true;
    }
    const maxTravel = getMaxTravel();
    const clamped = Math.max(0, Math.min(rawDelta, maxTravel));
    setDragX(clamped);
  };

  const handlePointerUp = () => {
    if (!dragging || completing) return;
    setDragging(false);
    const maxTravel = getMaxTravel();
    if (!movedRef.current || dragX >= maxTravel * 0.42) {
      handleGetStarted();
    } else {
      setDragX(0);
    }
  };

  return (
    <div className="relative min-h-screen h-full w-full flex flex-col justify-end overflow-hidden bg-[#141414]">
      <div className="absolute inset-0 animate-hero-zoom">
        <SalonImage
          src={config.welcomeHeroImage || "/images/welcome-bg.jpg"}
          alt={`${config.salonName} studio — haircuts, beard styling and skin care`}
          fill
          priority
          fetchPriority="high"
          sizes="(max-width: 430px) 100vw, 430px"
          className="object-cover object-center"
        />
      </div>

      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[#141414] via-[#141414]/80 to-transparent pointer-events-none" />

      <div className="relative z-10 px-6 pb-10 pt-20 flex flex-col">
        <div className="self-start flex items-center gap-2 mb-3">
          {config.logoUrl && (
            <SalonImage
              src={config.logoUrl}
              alt={`${config.salonName} emblem`}
              width={28}
              height={28}
              className="w-7 h-7 rounded-full object-cover border border-white/20"
            />
          )}
          <span
            style={{
              backgroundColor: `${accent}33`,
              borderColor: `${accent}66`,
              color: accent,
            }}
            className="px-3.5 py-1 rounded-full border text-[11px] font-extrabold uppercase tracking-widest"
          >
            {config.salonName}
          </span>
        </div>

        <HeadlineTag className="text-[34px] leading-[1.12] font-extrabold tracking-[-0.02em] text-white">
          {config.welcomeHeadline}
        </HeadlineTag>
        <p className="mt-3.5 text-[14px] leading-[1.6] text-[#A8A8A8] font-normal">
          {config.tagline}
        </p>

        <div
          ref={trackRef}
          onClick={() => {
            if (!dragging) handleGetStarted();
          }}
          role="button"
          tabIndex={0}
          aria-label="Get Started"
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              handleGetStarted();
            }
          }}
          className="mt-8 w-full rounded-full border border-white/15 bg-white/5 p-1.5 backdrop-blur-md flex items-center justify-between relative select-none cursor-pointer overflow-hidden"
        >
          <div
            ref={pillRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              transform: `translateX(${dragX}px)`,
              transition: dragging
                ? "none"
                : "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
            className="relative z-10 flex items-center gap-3 rounded-full bg-[#242424]/95 border border-white/10 p-1.5 pr-5 shadow-lg touch-none cursor-grab active:cursor-grabbing"
          >
            <span
              style={{ backgroundColor: accent }}
              className="w-11 h-11 rounded-full flex items-center justify-center shadow-md shrink-0"
            >
              <Scissors className="w-5 h-5 text-white -rotate-45" />
            </span>
            <span className="text-white text-[15px] font-semibold tracking-tight whitespace-nowrap">
              Get Started
            </span>
          </div>

          <div className="pr-4 flex items-center gap-0.5 text-white/40 pointer-events-none">
            <ChevronRight className="w-4 h-4 -mr-2 animate-chevron-1" />
            <ChevronRight className="w-4 h-4 -mr-2 text-white/60 animate-chevron-2" />
            <ChevronRight className="w-4 h-4 text-white/90 animate-chevron-3" />
          </div>
        </div>
      </div>

      {/* Step 2: Name & 10-Digit Phone Modal over blurred Welcome backdrop */}
      {showOnboardModal && (
        <QuickOnboardModal
          salonName={config.salonName}
          accentColor={accent}
          onClose={() => {
            setShowOnboardModal(false);
            setDragX(0);
          }}
          onSuccess={(cust) => {
            setShowOnboardModal(false);
            onComplete(cust);
          }}
        />
      )}
    </div>
  );
}
