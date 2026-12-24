"use client";

import { useEffect } from "react";

export default function GlobalError({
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
        source: "client:global-error",
        route: typeof window !== "undefined" ? window.location.pathname : "/",
        message: error?.message || "Critical application error",
        stack: error?.stack || error?.digest || "",
        severity: "FATAL",
      }),
    }).catch(() => {});
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F6F6F6] text-[#141414] flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-[#FFFFFF] rounded-3xl p-6 shadow-sm border border-black/5 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F96D24]/15 text-[#F96D24] flex items-center justify-center mx-auto font-bold text-xl">
            !
          </div>
          <h1 className="text-xl font-bold">Jai Unisex Salon — Recovery Mode</h1>
          <p className="text-sm text-[#6B6B6B]">
            A critical UI error occurred and has been reported to the Crash Box.
          </p>
          <button
            onClick={reset}
            className="w-full rounded-2xl bg-[#F96D24] text-white text-sm font-semibold py-3 px-4"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
