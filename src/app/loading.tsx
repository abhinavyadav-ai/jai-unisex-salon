import React from "react";
import { MobileShell } from "@/components/MobileShell";

export default function HomeLoading() {
  return (
    <MobileShell>
      <div className="px-5 pt-6 pb-28 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-black/10 skeleton-shimmer" />
            <div className="space-y-1.5">
              <div className="w-28 h-3 rounded bg-black/10 skeleton-shimmer" />
              <div className="w-32 h-4 rounded bg-black/10 skeleton-shimmer" />
            </div>
          </div>
          <div className="w-11 h-11 rounded-full bg-black/10 skeleton-shimmer" />
        </div>
        <div className="h-11 rounded-full bg-white shadow-sm skeleton-shimmer" />
        <div className="h-12 rounded-full bg-white shadow-sm skeleton-shimmer" />
        <div className="h-38 rounded-3xl bg-[#141414]/90 skeleton-shimmer" />
        <div className="flex gap-2 overflow-hidden">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-9 w-24 rounded-full bg-white shrink-0 skeleton-shimmer"
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-56 rounded-3xl bg-white shadow-sm skeleton-shimmer"
            />
          ))}
        </div>
      </div>
    </MobileShell>
  );
}
