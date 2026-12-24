"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    fetch("/api/crashes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "client:error-boundary",
        route: typeof window !== "undefined" ? window.location.pathname : "/",
        message: error?.message || "Unhandled client error",
        stack: error?.stack || error?.digest || "",
        severity: "ERROR",
      }),
    }).catch(() => {});
  }, [error]);

  return (
    <div className="min-h-screen bg-[#F6F6F6] flex items-center justify-center px-5 py-10">
      <div className="max-w-md w-full bg-[#FFFFFF] rounded-3xl p-6 shadow-sm border border-black/5 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#F96D24]/10 text-[#F96D24] flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#F96D24]">
            Jai Unisex Salon
          </p>
          <h1 className="text-xl font-bold text-[#141414]">
            Something went wrong
          </h1>
          <p className="text-sm text-[#6B6B6B]">
            We logged this issue to the Crash Box so our team can fix it right away.
          </p>
        </div>
        {error?.digest && (
          <p className="text-[11px] font-mono bg-[#F6F6F6] text-[#6B6B6B] rounded-xl px-3 py-1.5">
            Ref: {error.digest}
          </p>
        )}
        <div className="flex gap-2.5 pt-2">
          <button
            onClick={reset}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F96D24] text-white text-sm font-semibold py-3 px-4 active:scale-[0.98] transition"
          >
            <RotateCcw className="w-4 h-4" />
            Try Again
          </button>
          <Link
            href="/"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#141414] text-white text-sm font-semibold py-3 px-4 active:scale-[0.98] transition"
          >
            <Home className="w-4 h-4" />
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
