"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { KeyRound, ShieldCheck } from "lucide-react";
import { MobileShell } from "@/components/MobileShell";

const CameraScannerNode = dynamic(
  () => import("@/components/CameraScannerNode"),
  {
    ssr: false,
    loading: () => (
      <MobileShell className="!bg-[#0B0B0B] text-white">
        <div className="min-h-screen flex items-center justify-center text-xs font-bold text-white/70">
          Loading AI Vision Engine...
        </div>
      </MobileShell>
    ),
  }
);

export default function CameraCounterPage() {
  const [cameraPin, setCameraPin] = useState<string>("");
  const [pinInput, setPinInput] = useState<string>("");
  const [pinUnlocked, setPinUnlocked] = useState<boolean>(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinChecking, setPinChecking] = useState<boolean>(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = sessionStorage.getItem("jai_camera_pin");
        if (saved) {
          setCameraPin(saved);
          setPinUnlocked(true);
        }
      } catch {}
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleUnlockPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setPinChecking(true);
    try {
      const res = await fetch("/api/crowd/verify-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinInput.trim() }),
      });
      if (!res.ok) {
        setPinError("Invalid CAMERA_SECRET PIN");
        return;
      }
      const clean = pinInput.trim();
      setCameraPin(clean);
      setPinUnlocked(true);
      try {
        sessionStorage.setItem("jai_camera_pin", clean);
      } catch {}
    } catch {
      setPinError("Failed to verify PIN");
    } finally {
      setPinChecking(false);
    }
  };

  const handleLockNode = () => {
    setPinUnlocked(false);
    setCameraPin("");
    setPinInput("");
    try {
      sessionStorage.removeItem("jai_camera_pin");
    } catch {}
  };

  if (pinUnlocked && cameraPin) {
    return <CameraScannerNode cameraPin={cameraPin} onLock={handleLockNode} />;
  }

  return (
    <MobileShell className="!bg-[#0B0B0B] text-white">
      <div className="min-h-screen flex flex-col justify-center p-6 bg-[#0B0B0B] text-white">
        <div className="rounded-3xl bg-[#141414] border border-white/10 p-6 space-y-5 shadow-2xl animate-modal-pop">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="text-xs font-semibold text-white/60 hover:text-white"
            >
              ← Customer App
            </Link>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F96D24]/15 text-[#F96D24] text-[10px] font-bold uppercase">
              <ShieldCheck className="w-3 h-3" /> PIN Protected
            </span>
          </div>

          <div className="text-center space-y-2 pt-2">
            <div className="w-14 h-14 rounded-2xl bg-[#F96D24]/15 border border-[#F96D24]/30 flex items-center justify-center mx-auto">
              <KeyRound className="w-7 h-7 text-[#F96D24]" />
            </div>
            <h1 className="text-lg font-extrabold tracking-tight">
              AI Camera Node Lock
            </h1>
            <p className="text-xs text-white/60">
              Enter the salon <code>CAMERA_SECRET</code> PIN to unlock live
              people detection &amp; crowd telemetry.
            </p>
          </div>

          <form onSubmit={handleUnlockPin} className="space-y-3">
            <input
              type="password"
              required
              placeholder="Enter CAMERA_SECRET PIN"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              className="w-full rounded-2xl bg-[#0B0B0B] border border-white/15 px-4 py-3 text-sm font-semibold text-white placeholder:text-white/30 outline-none focus:border-[#F96D24]"
            />
            {pinError && (
              <p className="text-xs font-bold text-red-400 text-center">
                {pinError}
              </p>
            )}
            <button
              type="submit"
              disabled={pinChecking}
              className="w-full h-12 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white font-bold text-sm cursor-pointer active:scale-95 transition-transform disabled:opacity-60"
            >
              {pinChecking ? "Verifying PIN..." : "Unlock Camera Counter"}
            </button>
          </form>
        </div>
      </div>
    </MobileShell>
  );
}
