"use client";

import React, { useState } from "react";
import { Phone, Scissors, Sparkles, User, X } from "lucide-react";
import { motion } from "motion/react";
import {
  blur,
  scale,
  spring,
  useShouldReduceMotion,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";
import { AnimateButton } from "@/components/ui/AnimatePrimitives";

export interface OnboardedCustomer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  avatarUrl: string;
  gender: string;
  birthMonth: number;
  preferredSpecialistId: string | null;
  groomingNotes: string | null;
  deliveryAddress: string | null;
  loyaltyPoints: number;
  referralCode: string;
  isVipMember: boolean;
  vipExpiresAt: string | null;
}

export function QuickOnboardModal({
  salonName,
  accentColor = "#F96D24",
  onSuccess,
  onClose,
}: {
  salonName: string;
  accentColor?: string;
  onSuccess: (customer: OnboardedCustomer, isNew: boolean) => void;
  onClose?: () => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const reduce = useShouldReduceMotion();
  const dialogTransition = useTempoTransition(spring.dialog);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const digits = phone.replace(/\D/g, "");
    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (digits.length !== 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/customer/quick-onboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: digits,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not continue. Please check your details.");
        return;
      }

      const cust = data.customer as OnboardedCustomer;
      try {
        localStorage.setItem("salon_user_name", cust.name);
        localStorage.setItem("salon_user_phone", cust.phone);
      } catch {}

      onSuccess(cust, Boolean(data.isNew));
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md px-5"
    >
      <motion.div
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
        transition={dialogTransition}
        className="w-full max-w-[390px] rounded-3xl overflow-hidden bg-white shadow-2xl border border-black/10"
      >
        {/* Dark #141414 Hero Top */}
        <div className="bg-[#141414] text-white px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span
              style={{ backgroundColor: accentColor }}
              className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-lg shrink-0"
            >
              <Scissors className="w-5 h-5 text-white -rotate-45" />
            </span>
            <div>
              <p
                style={{ color: accentColor }}
                className="text-[10px] font-extrabold uppercase tracking-widest"
              >
                {salonName}
              </p>
              <h2 className="text-lg font-extrabold tracking-tight">
                Welcome! Let&apos;s Get Started
              </h2>
            </div>
          </div>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <Sparkles style={{ color: accentColor }} className="w-5 h-5 shrink-0" />
          )}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs text-[#6B6B6B] leading-relaxed">
            Enter your name and 10-digit WhatsApp/mobile number to personalize
            bookings, track orders, and unlock loyalty points.
          </p>

          <div>
            <label className="text-xs font-bold text-[#111111]">
              Full Name
            </label>
            <div className="mt-1.5 flex items-center gap-2.5 rounded-2xl bg-[#F6F6F6] px-4 py-3 focus-within:ring-2 focus-within:ring-[#F96D24]/30">
              <User className="w-4 h-4 text-[#8A8A8A] shrink-0" />
              <input
                type="text"
                required
                autoFocus
                placeholder="e.g. Aarav Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-transparent text-sm font-semibold text-[#111111] placeholder:text-[#8A8A8A] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-[#111111]">
              10-Digit Mobile Number
            </label>
            <div className="mt-1.5 flex items-center gap-2 rounded-2xl bg-[#F6F6F6] px-4 py-3 focus-within:ring-2 focus-within:ring-[#F96D24]/30">
              <Phone className="w-4 h-4 text-[#8A8A8A] shrink-0" />
              <span className="text-xs font-extrabold text-[#111111] bg-white px-2 py-0.5 rounded-lg border border-black/5">
                +91
              </span>
              <input
                type="tel"
                required
                inputMode="numeric"
                maxLength={10}
                placeholder="9876543210"
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                }
                className="w-full bg-transparent text-sm font-semibold text-[#111111] placeholder:text-[#8A8A8A] outline-none tracking-wider"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-2xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-bold text-red-600">
              {error}
            </div>
          )}

          <AnimateButton
            type="submit"
            disabled={submitting}
            style={{ backgroundColor: accentColor }}
            className="w-full h-12 rounded-full text-white font-bold text-sm shadow-lg cursor-pointer disabled:opacity-60 transition-colors"
          >
            {submitting ? "Checking Profile..." : "Continue to Salon →"}
          </AnimateButton>
        </form>
      </motion.div>
    </div>
  );
}
