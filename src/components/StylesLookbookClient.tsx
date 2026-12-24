"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  blur,
  scale,
  spring,
  transition as motionTransition,
  useShouldReduceMotion,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";
import { AnimateButton, AnimateToast } from "@/components/ui/AnimatePrimitives";
import {
  BookmarkCheck,
  CalendarPlus,
  ChevronLeft,
  Flame,
  Scissors,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { MobileShell } from "@/components/MobileShell";
import { SalonImage } from "@/components/SalonImage";
import { SalonBreadcrumb } from "@/components/SalonBreadcrumb";
import { SalonFooter } from "@/components/SalonFooter";
import type { StyleDesignDTO } from "@/modules/styles/service";

const FACE_SHAPES = ["All", "Oval", "Square", "Round", "Diamond", "Heart"];

export function StylesLookbookClient({
  initialStyles,
  initialOpenId,
  initialGroomingNotes,
  salonName = "Jai Unisex Salon",
  salonAddress = "Shop 12, Main Market Road, Sector 14",
}: {
  initialStyles: StyleDesignDTO[];
  initialOpenId?: string | null;
  initialGroomingNotes?: string | null;
  salonName?: string;
  salonAddress?: string;
}) {
  const router = useRouter();
  const [category, setCategory] = useState<"HAIRCUT" | "BEARD">(() => {
    if (initialOpenId) {
      const found = initialStyles.find((s) => s.id === initialOpenId);
      if (found) return found.category;
    }
    return "HAIRCUT";
  });
  const [faceFilter, setFaceFilter] = useState<string>("All");
  const [selectedStyle, setSelectedStyle] = useState<StyleDesignDTO | null>(
    () =>
      initialOpenId
        ? initialStyles.find((s) => s.id === initialOpenId) ?? null
        : null
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const reduce = useShouldReduceMotion();
  const selectionTransition = useTempoTransition(spring.selection);
  const pressTransition = useTempoTransition(spring.press);
  const dialogTransition = useTempoTransition(spring.dialog);
  const dismissTransition = useTempoTransition(motionTransition.dismiss);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 3000);
  };

  const haircutCount = useMemo(
    () => initialStyles.filter((s) => s.category === "HAIRCUT").length,
    [initialStyles]
  );
  const beardCount = useMemo(
    () => initialStyles.filter((s) => s.category === "BEARD").length,
    [initialStyles]
  );

  const visibleStyles = useMemo(() => {
    return initialStyles.filter((s) => {
      if (s.category !== category) return false;
      if (faceFilter === "All") return true;
      return (
        s.faceShape.toLowerCase().includes(faceFilter.toLowerCase()) ||
        s.faceShape.toLowerCase().includes("all face")
      );
    });
  }, [initialStyles, category, faceFilter]);

  const handleSaveToProfile = async (style: StyleDesignDTO) => {
    setSavingProfile(true);
    try {
      const noteLine = `Saved Style: ${style.name} (${style.barberNotes})`;
      const nextNotes =
        initialGroomingNotes && !initialGroomingNotes.includes(style.name)
          ? `${noteLine} | ${initialGroomingNotes}`.slice(0, 295)
          : noteLine.slice(0, 295);

      const res = await fetch("/api/customer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groomingNotes: nextNotes }),
      });

      if (res.ok) {
        showToast(`Saved "${style.name}" to your grooming profile!`);
      } else {
        showToast("Please sign in on Welcome to save to your profile.");
      }
    } catch {
      showToast("Could not save style right now.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleBookStyle = (style: StyleDesignDTO) => {
    const targetSpec = style.category === "BEARD" ? "spec-2" : "spec-1";
    const qs = new URLSearchParams({
      styleName: style.name,
      styleImg: style.imageUrl,
    });
    router.push(`/book/${targetSpec}?${qs.toString()}`);
  };

  return (
    <MobileShell>
      <div className="min-h-screen bg-[#F6F6F6] pb-12">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-[#F6F6F6]/95 backdrop-blur-md px-5 pt-5 pb-3 border-b border-black/5">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center text-[#111111] hover:bg-[#141414] hover:text-white transition"
              aria-label="Back to Home"
            >
              <ChevronLeft className="w-5 h-5" />
            </Link>
            <div className="text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#F96D24]">
                {salonName}
              </p>
              <h1 className="text-base font-extrabold text-[#141414]">
                Style Lookbook
              </h1>
            </div>
            <Link
              href="/profile"
              className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center text-[#141414]"
              aria-label="My Profile"
            >
              <UserCheck className="w-4 h-4 text-[#F96D24]" />
            </Link>
          </div>

          {/* Haircut vs Beard Toggle Pills */}
          <div className="mt-4 grid grid-cols-2 gap-2">
            {(
              [
                { key: "HAIRCUT" as const, label: `Haircut Designs (${haircutCount})` },
                { key: "BEARD" as const, label: `Beard Designs (${beardCount})` },
              ]
            ).map((opt) => {
              const active = category === opt.key;
              return (
                <button
                  key={opt.key}
                  onClick={() => setCategory(opt.key)}
                  className={`relative py-2.5 px-3 rounded-full text-xs font-extrabold cursor-pointer transition-colors ${
                    active ? "text-white" : "bg-white text-[#8A8A8A] hover:text-[#111111]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="styles-category-pill"
                      transition={selectionTransition}
                      className="absolute inset-0 rounded-full bg-[#F96D24] shadow-md shadow-[#F96D24]/25"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Face Shape Filter Pills */}
          <div className="mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {FACE_SHAPES.map((shape) => {
              const active = faceFilter === shape;
              return (
                <button
                  key={shape}
                  onClick={() => setFaceFilter(shape)}
                  className={`relative px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? "text-white"
                      : "bg-white text-[#8A8A8A] hover:text-[#141414]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="styles-face-pill"
                      transition={selectionTransition}
                      className="absolute inset-0 rounded-full bg-[#141414]"
                    />
                  )}
                  <span className="relative z-10">
                    {shape === "All" ? "All Face Shapes" : shape}
                  </span>
                </button>
              );
            })}
          </div>
        </header>

        {/* 2-Column Lookbook Grid */}
        <main className="px-5 pt-3">
          <div className="mb-2">
            <SalonBreadcrumb
              variant="compact"
              items={[{ label: "Home", href: "/" }, { label: "Styles" }]}
            />
          </div>
          <h2 className="text-sm font-extrabold text-[#111111] mb-3">
            {category === "HAIRCUT"
              ? "Trending Men & Unisex Haircut Styles"
              : "Beard Shaping & Trim Guides"}
          </h2>
          {visibleStyles.length === 0 ? (
            <div className="rounded-3xl bg-white p-10 text-center text-xs text-[#8A8A8A] shadow-sm">
              No designs match &ldquo;{faceFilter}&rdquo;. Try another face shape filter.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5">
              {visibleStyles.map((style, idx) => (
                <motion.button
                  key={style.id}
                  whileTap={reduce ? undefined : { transform: `scale(${scale.choice})` }}
                  transition={pressTransition}
                  onClick={() => setSelectedStyle(style)}
                  className="rounded-3xl bg-white p-2.5 text-left shadow-[0_4px_16px_rgba(0,0,0,0.04)] flex flex-col justify-between group transition-shadow duration-200 hover:shadow-lg cursor-pointer"
                >
                  <div>
                    <div className="aspect-[4/4.4] w-full overflow-hidden rounded-2xl bg-[#141414] relative">
                      <SalonImage
                        src={style.imageUrl}
                        alt={`${style.name} ${style.category.toLowerCase()} style for ${style.faceShape} face at ${salonName}`}
                        fill
                        priority={idx < 2}
                        sizes="(max-width: 430px) 45vw, 185px"
                        className="object-cover object-top group-hover:scale-105 transition-transform duration-300"
                      />
                      {style.isTrending && (
                        <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F96D24] text-white text-[9px] font-extrabold shadow-sm">
                          <Flame className="w-2.5 h-2.5" /> TRENDING
                        </span>
                      )}
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-[#141414]/85 text-white text-[10px] font-extrabold backdrop-blur-xs">
                        ₹{style.linkedServicePrice}
                      </span>
                    </div>

                    <h3 className="mt-2.5 px-1 text-[13px] font-extrabold text-[#111111] leading-snug line-clamp-1">
                      {style.name}
                    </h3>
                    <p className="mt-0.5 px-1 text-[10px] font-semibold text-[#F96D24]">
                      {style.faceShape}
                    </p>
                  </div>

                  <p className="mt-1.5 px-1 pb-0.5 text-[10px] text-[#8A8A8A] line-clamp-2 leading-relaxed">
                    {style.barberNotes}
                  </p>
                </motion.button>
              ))}
            </div>
          )}

          <SalonFooter salonName={salonName} address={salonAddress} />
        </main>
      </div>

      {/* Full-Screen "Show to Barber" Modal */}
      <AnimatePresence>
        {selectedStyle && (
          <motion.div
            key={selectedStyle.id}
            data-lenis-prevent
            initial={
              reduce
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    filter: blur.surface,
                    transform: `scale(${scale.dialog})`,
                  }
            }
            animate={
              reduce
                ? { opacity: 1 }
                : { opacity: 1, filter: "blur(0px)", transform: "scale(1)" }
            }
            exit={
              reduce
                ? { opacity: 0, transition: dismissTransition }
                : {
                    opacity: 0,
                    filter: blur.surface,
                    transform: `scale(${scale.dialog})`,
                    transition: dismissTransition,
                  }
            }
            transition={dialogTransition}
            className="fixed inset-0 z-50 bg-[#141414] flex flex-col max-w-[430px] mx-auto"
          >
          {/* Top Large Photo */}
          <div className="relative h-[46vh] min-h-[280px] w-full bg-black shrink-0">
            <SalonImage
              src={selectedStyle.imageUrl}
              alt={`${selectedStyle.name} full-screen barber guide at ${salonName}`}
              fill
              priority
              sizes="(max-width: 430px) 100vw, 430px"
              className="object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-black/45 pointer-events-none" />

            <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-md text-white text-[11px] font-extrabold">
                <Scissors className="w-3.5 h-3.5 text-[#F96D24]" />
                Show to Barber Mode
              </span>
              <button
                onClick={() => setSelectedStyle(null)}
                className="w-10 h-10 rounded-full bg-white text-[#141414] flex items-center justify-center shadow-lg cursor-pointer"
                aria-label="Close lookbook card"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Bottom Dark-to-Light Reference Sheet */}
          <div className="flex-1 bg-white rounded-t-[32px] -mt-6 relative z-10 p-6 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F96D24]/10 text-[#F96D24] text-[10px] font-extrabold">
                      {selectedStyle.category === "BEARD"
                        ? "BEARD DESIGN"
                        : "HAIRCUT DESIGN"}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#141414] text-white text-[10px] font-bold">
                      Best for: {selectedStyle.faceShape}
                    </span>
                  </div>
                  <h2 className="text-xl font-extrabold text-[#141414]">
                    {selectedStyle.name}
                  </h2>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-[10px] font-bold text-[#8A8A8A]">Price</p>
                  <p className="text-xl font-extrabold text-[#F96D24]">
                    ₹{selectedStyle.linkedServicePrice}
                  </p>
                </div>
              </div>

              {/* Barber Guide Reference Card */}
              <div className="rounded-3xl bg-[#141414] text-white p-4 space-y-1.5">
                <p className="text-[10px] uppercase tracking-wider font-extrabold text-[#F96D24] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Barber Guide (Show This At Salon Chair)
                </p>
                <p className="text-xs leading-relaxed text-white/90 font-medium">
                  {selectedStyle.barberNotes}
                </p>
              </div>
            </div>

            <div className="pt-5 grid grid-cols-2 gap-3">
              <AnimateButton
                disabled={savingProfile}
                onClick={() => handleSaveToProfile(selectedStyle)}
                className="h-12 rounded-full bg-[#F6F6F6] hover:bg-[#EAEAEA] text-[#141414] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <BookmarkCheck className="w-4 h-4 text-[#F96D24]" />
                {savingProfile ? "Saving..." : "Save to Profile"}
              </AnimateButton>

              <AnimateButton
                onClick={() => handleBookStyle(selectedStyle)}
                className="h-12 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-lg shadow-[#F96D24]/30 cursor-pointer transition-colors"
              >
                <CalendarPlus className="w-4 h-4" />
                Book This Style
              </AnimateButton>
            </div>
          </div>
        </motion.div>
        )}
      </AnimatePresence>

      <AnimateToast message={toast} />
    </MobileShell>
  );
}
