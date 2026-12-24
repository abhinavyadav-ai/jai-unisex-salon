"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "motion/react";
import { spring, useTempoTransition } from "@animate-ui/react/utils/motion";
import QRCode from "qrcode";
import { AnimateButton, SlidingNumber } from "@/components/ui/AnimatePrimitives";
import {
  Cake,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Heart,
  MessageCircle,
  MoreHorizontal,
  PhoneCall,
  Plus,
  QrCode,
  Share2,
  ShieldAlert,
  Sparkles,
  Star,
  Tag,
  X,
  Zap,
} from "lucide-react";
import { MobileShell } from "@/components/MobileShell";
import { SalonImage } from "@/components/SalonImage";
import { SalonBreadcrumb } from "@/components/SalonBreadcrumb";
import { SalonFooter } from "@/components/SalonFooter";
import {
  formatSalonHoursRange,
  generateHalfHourSlots,
  getIstNowParts,
  parseTimeToMinutes,
  type SlotPeriod,
} from "@/lib/salonHours";
import type { SalonConfigDTO } from "@/modules/config/service";

interface ReviewItem {
  id: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface BookedSlot {
  date: string;
  timeSlot: string;
}

interface LookbookItem {
  beforeImg: string;
  afterImg: string;
  label: string;
}

interface ComboSummary {
  id: string;
  title: string;
  description: string;
  price: number;
  originalPrice: number;
  imageUrl: string;
}

export interface SpecialistDetail {
  id: string;
  name: string;
  serviceName: string;
  category: string;
  price: number;
  duration?: string;
  rating: number;
  reviewCount: number;
  shopName: string;
  image: string;
  bio: string;
  experience: string;
  workingHours?: string;
  isFavorite: boolean;
  lookbook: LookbookItem[];
  reviews: ReviewItem[];
  bookings: BookedSlot[];
}

const SLOT_PERIODS: Array<{ key: SlotPeriod; label: string }> = [
  { key: "Morning", label: "Morning 7–12" },
  { key: "Afternoon", label: "Afternoon 12–5" },
  { key: "Evening", label: "Evening 5–9" },
];

const UPSELL_ADDONS = [
  {
    id: "addon-wash",
    name: "Hair Wash & Conditioning",
    price: 30,
    subtitle: "Scalp refresh & blow-dry (10 mins)",
  },
  {
    id: "addon-beard",
    name: "Beard Trim & Styling",
    price: 40,
    subtitle: "Precision shaping & razor line (15 mins)",
  },
  {
    id: "addon-face",
    name: "Face Massage",
    price: 100,
    subtitle: "Pressure-point cream massage (20 mins)",
  },
];

function formatYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function BookingDetailClient({
  specialist,
  promoPercent = 0,
  isHappyHour = false,
  initialCoupon = "",
  comboPackage = null,
  isBirthdayMonth = false,
  config,
  initialCustomerName,
  initialCustomerPhone,
  initialCustomerBlocked = false,
  initialCustomerNoShowCount = 0,
  initialStyleName,
  initialStyleImage,
}: {
  specialist: SpecialistDetail;
  promoPercent?: number;
  isHappyHour?: boolean;
  initialCoupon?: string;
  comboPackage?: ComboSummary | null;
  isBirthdayMonth?: boolean;
  config?: SalonConfigDTO;
  initialCustomerName?: string;
  initialCustomerPhone?: string;
  initialCustomerBlocked?: boolean;
  initialCustomerNoShowCount?: number;
  initialStyleName?: string;
  initialStyleImage?: string;
}) {
  const upsells = config?.upsells?.length ? config.upsells : UPSELL_ADDONS;
  const accent = config?.accentColor || "#F96D24";
  const salonName = config?.salonName || specialist.shopName || "Jai Unisex Salon";
  const waDigits = (config?.whatsappNumber || "+91 98765 00001").replace(/\D/g, "");
  const waNumber = waDigits.length === 10 ? `91${waDigits}` : waDigits;
  const router = useRouter();
  const [isFavorite, setIsFavorite] = useState(specialist.isFavorite);
  const [activeTab, setActiveTab] = useState<"Booking" | "About" | "Reviews">(
    "Booking"
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const selectionTransition = useTempoTransition(spring.selection);

  const weekDays = useMemo(() => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const sunday = new Date(today);
    sunday.setDate(today.getDate() - dayOfWeek);

    const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      return {
        key: formatYMD(d),
        dayName: names[i],
        dayNum: d.getDate(),
        monthYear: d.toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
        }),
        fullLabel: d.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
      };
    });
  }, []);

  const timeSlots = useMemo(
    () =>
      generateHalfHourSlots(
        config?.openingTime ?? "07:00",
        config?.closingTime ?? "21:00"
      ),
    [config?.openingTime, config?.closingTime]
  );

  const [istNow, setIstNow] = useState(() => getIstNowParts());

  useEffect(() => {
    const id = setInterval(() => {
      setIstNow(getIstNowParts());
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  const todayKey = istNow.dateStr;
  const defaultDay =
    weekDays.find((d) => d.key === todayKey)?.key ?? weekDays[0].key;

  const [selectedDate, setSelectedDate] = useState<string>(defaultDay);
  const [bookedSlots, setBookedSlots] = useState<BookedSlot[]>(
    specialist.bookings
  );

  const isSlotDisabledForDate = useMemo(() => {
    const takenMinutes = new Set(
      bookedSlots
        .filter((b) => b.date === selectedDate)
        .map((b) => parseTimeToMinutes(b.timeSlot))
        .filter((m): m is number => m !== null)
    );
    return (slot: (typeof timeSlots)[number]) => {
      const isTaken = takenMinutes.has(slot.minutes);
      const isPast =
        selectedDate < istNow.dateStr ||
        (selectedDate === istNow.dateStr && slot.minutes <= istNow.totalMinutes);
      return { isTaken, isPast, disabled: isTaken || isPast };
    };
  }, [bookedSlots, selectedDate, istNow]);

  const [slotPeriod, setSlotPeriod] = useState<SlotPeriod>(() => {
    const firstOpen = timeSlots.find((s) => !isSlotDisabledForDate(s).disabled);
    if (firstOpen) return firstOpen.period;
    return istNow.hour < 12
      ? "Morning"
      : istNow.hour < 17
      ? "Afternoon"
      : "Evening";
  });

  const [selectedSlot, setSelectedSlot] = useState<string>(() => {
    const firstOpen = timeSlots.find((s) => !isSlotDisabledForDate(s).disabled);
    return firstOpen?.label ?? timeSlots[0]?.label ?? "07:00 AM";
  });

  const filteredTimeSlots = useMemo(
    () => timeSlots.filter((s) => s.period === slotPeriod),
    [timeSlots, slotPeriod]
  );

  const hasAnyAvailableToday = useMemo(
    () => timeSlots.some((s) => !isSlotDisabledForDate(s).disabled),
    [timeSlots, isSlotDisabledForDate]
  );

  const [customerName, setCustomerName] = useState(() => {
    if (initialCustomerName) return initialCustomerName;
    if (typeof window !== "undefined") {
      return localStorage.getItem("salon_user_name") || "Aarav Sharma";
    }
    return "Aarav Sharma";
  });
  const [customerPhone, setCustomerPhone] = useState(() => {
    if (initialCustomerPhone) return initialCustomerPhone;
    if (typeof window !== "undefined") {
      return localStorage.getItem("salon_user_phone") || "+91 98765 43210";
    }
    return "+91 98765 43210";
  });

  // Smart Checkout Upsell Modal & Coupon State
  const [upsellOpen, setUpsellOpen] = useState(false);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [couponInput, setCouponInput] = useState(initialCoupon.toUpperCase());
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(
    initialCoupon ? initialCoupon.trim().toUpperCase() : null
  );

  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmedId, setConfirmedId] = useState<string | null>(null);
  const [cancelUrl, setCancelUrl] = useState<string | null>(null);
  const [ownerAlertUrl, setOwnerAlertUrl] = useState<string | null>(null);
  const [ownerAlertSentViaApi, setOwnerAlertSentViaApi] = useState(false);
  const [isBlocked, setIsBlocked] = useState(initialCustomerBlocked);
  const [noShowCount, setNoShowCount] = useState(initialCustomerNoShowCount);
  const [advanceQrStep, setAdvanceQrStep] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [attachedStyle, setAttachedStyle] = useState<{
    name: string;
    imageUrl: string;
  } | null>(
    initialStyleName
      ? {
          name: initialStyleName,
          imageUrl: initialStyleImage || specialist.image,
        }
      : null
  );

  const selectedDayObj =
    weekDays.find((d) => d.key === selectedDate) ?? weekDays[0];
  const selectedSlotObj =
    timeSlots.find((t) => t.label === selectedSlot) ?? timeSlots[0];
  const selectedSlotStatus = selectedSlotObj
    ? isSlotDisabledForDate(selectedSlotObj)
    : { isTaken: true, isPast: true, disabled: true };

  const basePrice = comboPackage ? comboPackage.price : specialist.price;
  const activeAddonItems = upsells.filter((a) =>
    selectedAddons.includes(a.id)
  );
  const addonsTotal = activeAddonItems.reduce((s, a) => s + a.price, 0);
  const subtotal = basePrice + addonsTotal;

  const isPromo = promoPercent > 0;

  const { discountAmount, discountLabel } = useMemo(() => {
    const code = appliedCoupon?.toUpperCase() || "";
    if (code === "BDAY25" && (config?.birthdayEnabled ?? true)) {
      const bRate = config?.birthdayDiscount ?? 25;
      return {
        discountAmount: Math.round(subtotal * (bRate / 100)),
        discountLabel: `BDAY25 (${bRate}% Off)`,
      };
    }
    if (code && (config?.referralEnabled ?? true)) {
      const refAmt = config?.referralAmount ?? 100;
      return {
        discountAmount: Math.min(subtotal, refAmt),
        discountLabel: `Referral ${code} (-₹${refAmt})`,
      };
    }
    if (isPromo) {
      return {
        discountAmount: Math.round(subtotal * (promoPercent / 100)),
        discountLabel: isHappyHour
          ? `Happy Hour (${promoPercent}% Off)`
          : `Promo (${promoPercent}% Off)`,
      };
    }
    return { discountAmount: 0, discountLabel: "" };
  }, [
    appliedCoupon,
    subtotal,
    isPromo,
    promoPercent,
    isHappyHour,
    config?.birthdayEnabled,
    config?.birthdayDiscount,
    config?.referralEnabled,
    config?.referralAmount,
  ]);

  const finalPrice = Math.max(0, subtotal - discountAmount);
  const advanceThreshold = config?.advanceAbove ?? 500;
  const advanceRequired =
    Boolean(config?.requireAdvance) && finalPrice >= advanceThreshold;
  const salonPhone = config?.phone || "+91 98765 43210";
  const upiVpa = `${(waDigits.slice(-10) || "9876500001")}@upi`;
  const upiPayUri = `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${encodeURIComponent(
    salonName
  )}&am=50&cu=INR&tn=${encodeURIComponent(
    `Booking Advance - ${specialist.serviceName}`
  )}`;

  useEffect(() => {
    const clean = customerPhone.trim();
    if (clean.length < 7) return;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/customers?phone=${encodeURIComponent(clean)}&checkOnly=1`
        );
        if (res.ok) {
          const data = await res.json();
          const c = data.customer;
          if (c) {
            const count = Number(c.noShowCount ?? 0);
            setNoShowCount(count);
            setIsBlocked(Boolean(c.isBlocked) || count >= 2);
          } else {
            setNoShowCount(0);
            setIsBlocked(false);
          }
        }
      } catch {
        // ignore network hiccup
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [customerPhone]);

  useEffect(() => {
    if (!upsellOpen || !advanceRequired) return;
    let active = true;
    QRCode.toDataURL(upiPayUri, { width: 220, margin: 2 })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [upsellOpen, advanceRequired, upiPayUri]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const toggleFavorite = async () => {
    const next = !isFavorite;
    setIsFavorite(next);
    try {
      await fetch(`/api/specialists/${specialist.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFavorite: next }),
      });
    } catch {
      setIsFavorite(!next);
    }
  };

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleConfirmBooking = async (advancePaid = false) => {
    if (submitting || isBlocked) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          specialistId: specialist.id,
          comboId: comboPackage?.id,
          customerName,
          customerPhone,
          date: selectedDate,
          timeSlot: selectedSlot,
          discountApplied: isPromo,
          couponCode: appliedCoupon ?? undefined,
          paymentMethod: advancePaid ? "UPI" : "CASH",
          advancePaid,
          advanceAmount: advancePaid ? 50 : 0,
          addons: activeAddonItems.map((a) => ({
            id: a.id,
            name: a.name,
            price: a.price,
          })),
          selectedStyleName: attachedStyle?.name,
          selectedStyleImage: attachedStyle?.imageUrl,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setConfirmedId(data.booking?.id ?? "confirmed");
        setCancelUrl(data.cancelUrl ?? null);
        setOwnerAlertUrl(data.ownerAlert?.waUrl ?? null);
        setOwnerAlertSentViaApi(Boolean(data.ownerAlert?.sent));
        setBookedSlots((prev) => [
          ...prev,
          { date: selectedDate, timeSlot: selectedSlot },
        ]);
        setAdvanceQrStep(false);
        setUpsellOpen(false);
        showToast(
          `Request sent for ${specialist.name} on ${selectedDayObj.fullLabel} at ${selectedSlot}!`
        );
      } else {
        const errData = await res.json().catch(() => ({}));
        if (res.status === 403 && errData?.error === "CUSTOMER_BLOCKED") {
          setIsBlocked(true);
          setUpsellOpen(false);
          setAdvanceQrStep(false);
          showToast("Call salon to book — online booking paused.");
        } else if (errData?.error === "SLOT_ALREADY_BOOKED") {
          setBookedSlots((prev) => [
            ...prev,
            { date: selectedDate, timeSlot: selectedSlot },
          ]);
          setUpsellOpen(false);
          showToast(errData.message || "Slot already booked. Choose another time.");
        } else if (errData?.message) {
          setUpsellOpen(false);
          showToast(errData.message);
        } else {
          showToast("Booking failed. Please try another slot.");
        }
      }
    } catch {
      showToast("Network error saving booking.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MobileShell className="!bg-white">
      {accent.toLowerCase() !== "#f96d24" && (
        <style>{`
          .bg-\\[\\#F96D24\\] { background-color: ${accent} !important; }
          .text-\\[\\#F96D24\\] { color: ${accent} !important; }
          .border-\\[\\#F96D24\\] { border-color: ${accent} !important; }
        `}</style>
      )}
      <div className="min-h-screen flex flex-col bg-white relative">
        {/* 1. Hero Image (Top 40%) */}
        <div className="relative h-[340px] w-full bg-[#141414] overflow-hidden shrink-0">
          <SalonImage
            src={comboPackage ? comboPackage.imageUrl : specialist.image}
            alt={`${
              comboPackage ? comboPackage.title : specialist.serviceName
            } with ${specialist.name} at ${salonName}`}
            fill
            priority
            fetchPriority="high"
            sizes="(max-width: 430px) 100vw, 430px"
            className="object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/20 pointer-events-none" />

          {/* Top Floating Controls */}
          <div className="absolute top-6 inset-x-5 flex items-center justify-between z-20">
            <button
              onClick={() => router.back()}
              aria-label="Back"
              className="w-10 h-10 rounded-full bg-white/95 shadow-lg flex items-center justify-center text-[#111111] hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="More options"
                className="w-10 h-10 rounded-full bg-white/95 shadow-lg flex items-center justify-center text-[#111111] hover:bg-white cursor-pointer"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-44 rounded-2xl bg-white shadow-xl border border-black/5 p-1.5 z-30">
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      if (navigator.clipboard) {
                        navigator.clipboard.writeText(window.location.href);
                      }
                      showToast("Specialist link copied!");
                    }}
                    className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-[#111111] hover:bg-[#F6F6F6] flex items-center gap-2 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5 text-[#F96D24]" />
                    Share Specialist
                  </button>
                  <a
                    href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                      `Hi ${salonName}, I'd like help booking with ${specialist.name}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-[#111111] hover:bg-[#F6F6F6] flex items-center gap-2"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                    WhatsApp Salon
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2. Overlapping White Sheet (Bottom 60%) */}
        <div className="rounded-t-[32px] bg-white -mt-8 relative z-10 p-6 flex-1 flex flex-col animate-sheet-up">
          <div className="mb-2">
            <SalonBreadcrumb
              variant="compact"
              items={[
                { label: "Home", href: "/" },
                { label: "Book", href: "/#services" },
                { label: comboPackage ? comboPackage.title : specialist.serviceName },
              ]}
            />
          </div>
          {/* Title Row */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-[22px] font-extrabold text-[#111111] tracking-tight leading-tight">
                {comboPackage ? comboPackage.title : specialist.serviceName}
              </h1>
              <p className="text-xs font-medium text-[#8A8A8A] mt-0.5">
                {comboPackage
                  ? `With ${specialist.name} • Combo Package`
                  : `${specialist.name} • ${specialist.duration || "30 mins"}`}
              </p>
            </div>

            <button
              onClick={toggleFavorite}
              aria-label="Toggle favorite"
              className="w-10 h-10 rounded-full bg-[#F6F6F6] flex items-center justify-center cursor-pointer shrink-0 transition-transform active:scale-90"
            >
              <Heart
                className={`w-5 h-5 transition-transform duration-200 ${
                  isFavorite
                    ? "fill-[#EF4444] text-[#EF4444] scale-110"
                    : "text-[#8A8A8A] scale-100"
                }`}
              />
            </button>
          </div>

          {/* Rating & Price Row */}
          <div className="mt-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2 text-[13px]">
              <span className="inline-flex items-center gap-1 font-bold text-[#111111]">
                <Star className="w-4 h-4 fill-[#FACC15] text-[#FACC15]" />
                {specialist.rating.toFixed(1)}
              </span>
              <span className="text-[#8A8A8A]">({specialist.reviewCount})</span>
              <span className="text-[#8A8A8A]">•</span>
              <span className="font-semibold text-[#F96D24]">
                {salonName}
              </span>
            </div>

            <div className="text-right">
              {(discountAmount > 0 || comboPackage) && (
                <span className="text-xs line-through text-[#8A8A8A] mr-1.5">
                  ₹{comboPackage ? comboPackage.originalPrice : subtotal}
                </span>
              )}
              <span className="text-base font-extrabold text-[#111111]">
                ₹{finalPrice}
              </span>
            </div>
          </div>

          {(isHappyHour || isPromo || appliedCoupon) && (
            <div className="mt-3 rounded-2xl bg-[#F96D24]/10 px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-bold text-[#F96D24]">
              <div className="flex items-center gap-2">
                {isHappyHour ? (
                  <Zap className="w-4 h-4 shrink-0" />
                ) : (
                  <Sparkles className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {discountLabel} — Save ₹{discountAmount}!
                </span>
              </div>
            </div>
          )}

          {/* 3 Pill Tabs */}
          <div className="mt-5 grid grid-cols-3 gap-2.5">
            {(["Booking", "About", "Reviews"] as const).map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`relative py-2.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "text-white"
                      : "bg-[#F1F1F1] text-[#8A8A8A] hover:text-[#111111]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="booking-detail-tab"
                      transition={selectionTransition}
                      className="absolute inset-0 rounded-full bg-[#F96D24] shadow-sm shadow-[#F96D24]/25"
                    />
                  )}
                  <span className="relative z-10">{tab}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          {activeTab === "Booking" && (
            <div className="mt-6 flex-1 flex flex-col justify-between">
              <div>
                {/* Date Selector */}
                <div className="flex items-center justify-between mb-3.5">
                  <h2 className="text-[15px] font-bold text-[#111111]">
                    {selectedDayObj.monthYear}
                  </h2>
                  <span className="text-xs font-medium text-[#8A8A8A]">
                    Select Date
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {weekDays.map((day) => {
                    const isSelected = day.key === selectedDate;
                    const isPastDay = day.key < istNow.dateStr;
                    return (
                      <button
                        key={day.key}
                        disabled={isPastDay}
                        onClick={() => {
                          setSelectedDate(day.key);
                          const takenForDay = new Set(
                            bookedSlots
                              .filter((b) => b.date === day.key)
                              .map((b) => parseTimeToMinutes(b.timeSlot))
                              .filter((m): m is number => m !== null)
                          );
                          const nextOpen = timeSlots.find((s) => {
                            const taken = takenForDay.has(s.minutes);
                            const past =
                              day.key < istNow.dateStr ||
                              (day.key === istNow.dateStr &&
                                s.minutes <= istNow.totalMinutes);
                            return !taken && !past;
                          });
                          if (nextOpen) {
                            setSlotPeriod(nextOpen.period);
                            setSelectedSlot(nextOpen.label);
                          }
                        }}
                        className={`rounded-full py-2 px-1 flex flex-col items-center justify-between gap-2.5 transition-all ${
                          isPastDay
                            ? "opacity-40 cursor-not-allowed"
                            : isSelected
                            ? "bg-[#F96D24] text-white shadow-md shadow-[#F96D24]/25 scale-105 cursor-pointer"
                            : "bg-transparent hover:bg-[#F6F6F6] active:scale-95 cursor-pointer"
                        }`}
                      >
                        <span
                          className={`text-[11px] font-medium ${
                            isSelected ? "text-white" : "text-[#8A8A8A]"
                          }`}
                        >
                          {day.dayName}
                        </span>
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                            isSelected
                              ? "bg-white text-[#F96D24]"
                              : "bg-[#F6F6F6] text-[#111111]"
                          }`}
                        >
                          {day.dayNum}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Time Slots (Dynamic 30-min intervals with Morning / Afternoon / Evening pills) */}
                <div className="mt-6 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[15px] font-bold text-[#111111]">
                      Available Time
                    </h3>
                    <span className="text-[11px] font-bold text-[#F96D24]">
                      {formatSalonHoursRange(
                        config?.openingTime ?? "07:00",
                        config?.closingTime ?? "21:00"
                      )}{" "}
                      IST
                    </span>
                  </div>

                  {/* Period Filter Pills */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {SLOT_PERIODS.map((p) => {
                      const active = slotPeriod === p.key;
                      return (
                        <button
                          key={p.key}
                          type="button"
                          onClick={() => setSlotPeriod(p.key)}
                          className={`relative py-2 px-2 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                            active
                              ? "text-white"
                              : "bg-[#F6F6F6] text-[#8A8A8A] hover:text-[#111111]"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="booking-period-pill"
                              transition={selectionTransition}
                              className="absolute inset-0 rounded-full bg-[#F96D24] shadow-sm shadow-[#F96D24]/25"
                            />
                          )}
                          <span className="relative z-10">{p.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {!hasAnyAvailableToday ? (
                    <div className="rounded-2xl bg-[#F6F6F6] px-4 py-3 text-xs font-semibold text-[#8A8A8A] text-center">
                      All slots for {selectedDayObj.fullLabel} have closed or are booked. Pick another date above!
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {filteredTimeSlots.map((slot) => {
                        const status = isSlotDisabledForDate(slot);
                        const isSelected =
                          !status.disabled && selectedSlot === slot.label;
                        return (
                          <button
                            key={slot.label}
                            type="button"
                            disabled={status.disabled}
                            onClick={() => setSelectedSlot(slot.label)}
                            title={
                              status.isTaken
                                ? "Already booked"
                                : status.isPast
                                ? "Time passed (IST)"
                                : slot.label
                            }
                            className={`py-2.5 px-2 rounded-full text-[12px] font-bold whitespace-nowrap transition-all ${
                              status.disabled
                                ? "bg-[#F3F3F3] text-[#8A8A8A]/45 line-through cursor-not-allowed"
                                : isSelected
                                ? "bg-[#F96D24] text-white shadow-sm shadow-[#F96D24]/25 cursor-pointer active:scale-95"
                                : "bg-[#F3F3F3] text-[#111111] hover:bg-[#E8E8E8] cursor-pointer active:scale-95"
                            }`}
                          >
                            {slot.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Guest Details Mini Row */}
                {attachedStyle && (
                  <div className="mt-4 rounded-2xl bg-[#141414] text-white p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <SalonImage
                        src={attachedStyle.imageUrl}
                        alt={attachedStyle.name}
                        width={44}
                        height={44}
                        className="w-11 h-11 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold text-[#F96D24] uppercase tracking-wider">
                          Selected Lookbook Style
                        </p>
                        <p className="text-xs font-extrabold truncate">
                          {attachedStyle.name}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setAttachedStyle(null)}
                      aria-label="Remove style attachment"
                      className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your Name"
                    aria-label="Customer Name"
                    className="rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5 text-xs font-semibold text-[#111111] outline-none focus:ring-2 focus:ring-[#F96D24]/30"
                  />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Phone Number"
                    aria-label="Customer Phone"
                    className="rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5 text-xs font-semibold text-[#111111] outline-none focus:ring-2 focus:ring-[#F96D24]/30"
                  />
                </div>
              </div>

              {/* Summary Row + CTA (opens Smart Checkout Upsell Modal) */}
              <div className="mt-6 pt-4 border-t border-black/5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 text-[#111111]">
                    <Calendar className="w-4 h-4 text-[#F96D24]" />
                    <span className="text-[13px] font-bold">
                      {selectedDayObj.fullLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#8A8A8A]">
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {selectedSlotObj
                        ? `${selectedSlotObj.label} – ${selectedSlotObj.endLabel}`
                        : selectedSlot}
                    </span>
                  </div>
                </div>

                {confirmedId ? (
                  <div className="space-y-2.5">
                    <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          {ownerAlertSentViaApi
                            ? "Booking Sent — Owner Notified!"
                            : "Booking Saved — Awaiting Owner Approval"}
                        </span>
                      </div>
                      <Link
                        href="/"
                        className="text-xs font-extrabold text-[#F96D24] shrink-0"
                      >
                        Back Home
                      </Link>
                    </div>
                    {ownerAlertUrl && !ownerAlertSentViaApi && (
                      <a
                        href={ownerAlertUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full h-11 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm active:scale-95 transition"
                      >
                        Notify Owner on WhatsApp for 1-Tap Confirm →
                      </a>
                    )}
                    {cancelUrl && (
                      <a
                        href={cancelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full h-10 rounded-full bg-[#F6F6F6] hover:bg-red-50 border border-red-200 text-red-600 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        Cancel Appointment (1-Tap Free Slot)
                      </a>
                    )}
                  </div>
                ) : isBlocked ? (
                  <div className="space-y-2.5">
                    <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 flex items-start gap-2.5 text-red-700">
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="text-xs leading-relaxed">
                        <p className="font-extrabold">Call salon to book</p>
                        <p className="text-[11px] text-red-600 mt-0.5">
                          Online booking is paused ({noShowCount} missed
                          appointments). Call {salonName} directly to reserve a
                          chair.
                        </p>
                      </div>
                    </div>
                    <a
                      href={`tel:${salonPhone.replace(/\s+/g, "")}`}
                      className="w-full h-13 rounded-full bg-[#141414] hover:bg-black text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition"
                    >
                      <PhoneCall className="w-4 h-4 text-[#F96D24]" />
                      Call Salon to Book ({salonPhone})
                    </a>
                  </div>
                ) : (
                  <AnimateButton
                    disabled={selectedSlotStatus.disabled}
                    onClick={() => {
                      setAdvanceQrStep(false);
                      setUpsellOpen(true);
                    }}
                    className="w-full h-14 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white font-bold text-[15px] shadow-lg shadow-[#F96D24]/30 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1"
                  >
                    {selectedSlotStatus.disabled ? (
                      "Select an Upcoming Slot"
                    ) : (
                      <>
                        <span>Book Now • ₹</span>
                        <SlidingNumber number={finalPrice} initiallyStable />
                      </>
                    )}
                  </AnimateButton>
                )}
              </div>
            </div>
          )}

          {activeTab === "About" && (
            <div className="mt-6 space-y-5">
              <div className="rounded-2xl bg-[#F6F6F6] p-4">
                <h3 className="text-sm font-bold text-[#111111]">
                  Specialist Profile
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[#555555]">
                  {specialist.bio}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#F6F6F6] p-4">
                  <p className="text-[11px] font-medium text-[#8A8A8A]">
                    Experience
                  </p>
                  <p className="text-base font-extrabold text-[#111111] mt-1">
                    {specialist.experience}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F6F6F6] p-4">
                  <p className="text-[11px] font-medium text-[#8A8A8A]">
                    Category
                  </p>
                  <p className="text-base font-extrabold text-[#111111] mt-1">
                    {specialist.category}
                  </p>
                </div>
              </div>
              <div className="rounded-2xl bg-[#F6F6F6] p-4 flex items-center justify-between text-xs">
                <div>
                  <p className="text-[11px] font-medium text-[#8A8A8A]">
                    Working Hours
                  </p>
                  <p className="font-bold text-[#111111] mt-0.5">
                    {formatSalonHoursRange(
                      config?.openingTime ?? "07:00",
                      config?.closingTime ?? "21:00"
                    )}{" "}
                    IST
                  </p>
                </div>
                {config?.address && (
                  <p className="text-[11px] text-[#8A8A8A] text-right max-w-[170px] truncate">
                    {config.address}
                  </p>
                )}
              </div>

              {/* Barber "Before & After" Lookbook (Feature 6) */}
              {specialist.lookbook.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-extrabold text-[#111111]">
                      Before &amp; After Lookbook
                    </h3>
                    <span className="text-[11px] font-semibold text-[#F96D24]">
                      Verified Work
                    </span>
                  </div>
                  <div className="space-y-3">
                    {specialist.lookbook.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-3xl bg-[#F6F6F6] p-3 space-y-2"
                      >
                        <div className="grid grid-cols-2 gap-2">
                          <div className="relative aspect-square rounded-2xl overflow-hidden bg-black/10">
                            <SalonImage
                              src={item.beforeImg}
                              alt={`${item.label} before haircut and grooming at ${salonName}`}
                              fill
                              sizes="(max-width: 430px) 45vw, 185px"
                              className="object-cover"
                            />
                            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/75 text-white text-[10px] font-bold">
                              Before
                            </span>
                          </div>
                          <div className="relative aspect-square rounded-2xl overflow-hidden bg-black/10">
                            <SalonImage
                              src={item.afterImg}
                              alt={`${item.label} after haircut transformation at ${salonName}`}
                              fill
                              sizes="(max-width: 430px) 45vw, 185px"
                              className="object-cover"
                            />
                            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#F96D24] text-white text-[10px] font-bold">
                              After
                            </span>
                          </div>
                        </div>
                        <p className="text-xs font-bold text-[#111111] px-1">
                          {item.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={() => setActiveTab("Booking")}
                className="w-full h-13 rounded-full bg-[#F96D24] text-white font-bold text-sm cursor-pointer"
              >
                Choose Date &amp; Time
              </button>
            </div>
          )}

          {activeTab === "Reviews" && (
            <div className="mt-6 space-y-3">
              {specialist.reviews.length === 0 ? (
                <p className="text-sm text-[#8A8A8A]">No reviews yet.</p>
              ) : (
                specialist.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-2xl bg-[#F6F6F6] p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#111111]">
                        {rev.author}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#111111]">
                        <Star className="w-3.5 h-3.5 fill-[#FACC15] text-[#FACC15]" />
                        {rev.rating}.0
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#555555]">
                      {rev.comment}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}

          <SalonFooter
            salonName={salonName}
            address={config?.address}
            hoursLabel={`${formatSalonHoursRange(
              config?.openingTime ?? "07:00",
              config?.closingTime ?? "21:00"
            )} IST`}
          />
        </div>

        {/* Smart Checkout Upsell Bottom Sheet (Feature 3 + Feature 7/8 Coupon) */}
        {upsellOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px]">
            <div className="w-full max-w-[430px] bg-white rounded-t-[32px] p-6 pb-8 shadow-2xl animate-sheet-up">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-extrabold text-[#111111]">
                    Complete Your Style
                  </h3>
                  <p className="text-xs text-[#8A8A8A]">
                    Quick add-ons for your {selectedSlot} appointment
                  </p>
                </div>
                <button
                  onClick={() => setUpsellOpen(false)}
                  className="w-9 h-9 rounded-full bg-[#F1F1F1] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4 text-[#111111]" />
                </button>
              </div>

              {/* Quick Add-ons */}
              <div className="space-y-2.5">
                {upsells.map((addon) => {
                  const selected = selectedAddons.includes(addon.id);
                  return (
                    <div
                      key={addon.id}
                      onClick={() => toggleAddon(addon.id)}
                      className={`rounded-2xl p-3.5 flex items-center justify-between border transition-all cursor-pointer ${
                        selected
                          ? "bg-[#F96D24]/10 border-[#F96D24]"
                          : "bg-[#F6F6F6] border-transparent"
                      }`}
                    >
                      <div>
                        <p className="text-xs font-extrabold text-[#111111]">
                          Add {addon.name}
                        </p>
                        <p className="text-[11px] text-[#8A8A8A]">
                          {addon.subtitle} •{" "}
                          <strong className="text-[#F96D24]">
                            +₹{addon.price}
                          </strong>
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 ${
                          selected
                            ? "bg-[#F96D24] text-white"
                            : "bg-white text-[#111111] shadow-sm"
                        }`}
                      >
                        {selected ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Added
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5 text-[#F96D24]" /> Add
                          </>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Referral / Coupon Code Input */}
              <div className="mt-4 pt-4 border-t border-black/5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#111111]">
                    Have a Referral / Coupon Code?
                  </label>
                  {isBirthdayMonth && appliedCoupon !== "BDAY25" && (
                    <button
                      onClick={() => {
                        setCouponInput("BDAY25");
                        setAppliedCoupon("BDAY25");
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#F96D24] cursor-pointer"
                    >
                      <Cake className="w-3 h-3" /> Use BDAY25 ({config?.birthdayDiscount ?? 25}% Off)
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 flex items-center gap-2 rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5">
                    <Tag className="w-3.5 h-3.5 text-[#F96D24] shrink-0" />
                    <input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="SALON100 or BDAY25"
                      className="w-full bg-transparent text-xs font-bold text-[#111111] outline-none uppercase"
                    />
                  </div>
                  <button
                    onClick={() => {
                      const c = couponInput.trim().toUpperCase();
                      setAppliedCoupon(c || null);
                    }}
                    className="px-4 py-2.5 rounded-2xl bg-[#141414] text-white text-xs font-bold cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              </div>

              {/* Breakdown + Final CTA / ₹50 UPI QR Advance Step */}
              {advanceQrStep ? (
                <div className="mt-2 pt-3 border-t border-black/5 space-y-3 text-center">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F96D24]/10 text-[#F96D24] text-[11px] font-extrabold">
                    <QrCode className="w-3.5 h-3.5" />
                    ₹50 UPI Booking Advance Required
                  </div>
                  <p className="text-xs text-[#555555]">
                    Scan with GPay, PhonePe, or Paytm to lock your slot (₹
                    {Math.max(0, finalPrice - 50)} balance payable at salon).
                  </p>
                  <div className="mx-auto w-44 h-44 rounded-3xl bg-[#F6F6F6] p-3 flex items-center justify-center border border-gray-200">
                    {qrDataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={qrDataUrl}
                        width={176}
                        height={176}
                        alt={`Scan UPI QR code to pay ₹50 advance for ${specialist.serviceName} at ${salonName}`}
                        className="w-full h-full object-contain rounded-xl"
                      />
                    ) : (
                      <QrCode className="w-16 h-16 text-[#141414]/40" />
                    )}
                  </div>
                  <p className="text-[11px] font-bold text-[#141414]">
                    UPI ID: <span className="text-[#F96D24]">{upiVpa}</span> •
                    ₹50
                  </p>
                  <a
                    href={upiPayUri}
                    className="block w-full py-2.5 rounded-full bg-[#141414] text-white text-xs font-bold"
                  >
                    Open UPI App (Pay ₹50) →
                  </a>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setAdvanceQrStep(false)}
                      className="px-4 h-12 rounded-full bg-[#F6F6F6] text-[#111111] text-xs font-bold cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => handleConfirmBooking(true)}
                      disabled={submitting}
                      className="flex-1 h-12 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white font-bold text-xs shadow-lg shadow-[#F96D24]/30 cursor-pointer disabled:opacity-60"
                    >
                      {submitting
                        ? "Saving Booking..."
                        : "I Have Paid ₹50 • Confirm"}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mt-4 pt-4 border-t border-black/5 space-y-1.5 text-xs">
                    <div className="flex justify-between text-[#8A8A8A]">
                      <span>Subtotal</span>
                      <span className="font-bold text-[#111111]">
                        ₹{subtotal}
                      </span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-600 font-bold">
                        <span>{discountLabel}</span>
                        <span>-₹{discountAmount}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm font-extrabold text-[#111111] pt-1">
                      <span>Total Payable</span>
                      <span>₹{finalPrice}</span>
                    </div>
                    {advanceRequired && (
                      <div className="flex justify-between text-[11px] font-bold text-[#F96D24]">
                        <span>UPI Advance Now (₹{advanceThreshold}+)</span>
                        <span>₹50</span>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      if (advanceRequired) {
                        setAdvanceQrStep(true);
                      } else {
                        void handleConfirmBooking(false);
                      }
                    }}
                    disabled={submitting}
                    className="mt-4 w-full h-14 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white font-bold text-[15px] shadow-lg shadow-[#F96D24]/30 cursor-pointer disabled:opacity-60"
                  >
                    {submitting
                      ? "Confirming Appointment..."
                      : advanceRequired
                      ? `Continue • ₹50 UPI Advance`
                      : `Confirm Booking • ₹${finalPrice}`}
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Toast */}
        {toast && (
          <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-[#141414] text-white px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2 text-xs font-semibold max-w-[380px]">
            <CheckCircle2 className="w-4 h-4 text-[#F96D24] shrink-0" />
            <span className="truncate">{toast}</span>
          </div>
        )}
      </div>
    </MobileShell>
  );
}
