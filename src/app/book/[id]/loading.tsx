import React from "react";
import { MobileShell } from "@/components/MobileShell";

export default function BookingLoading() {
  return (
    <MobileShell className="!bg-white">
      <div>
        <div className="h-[340px] bg-[#141414]/85 skeleton-shimmer" />
        <div className="rounded-t-[32px] bg-white -mt-8 relative z-10 p-6 space-y-4">
          <div className="h-7 w-48 rounded-xl bg-black/10 skeleton-shimmer" />
          <div className="h-4 w-56 rounded-xl bg-black/10 skeleton-shimmer" />
          <div className="grid grid-cols-3 gap-2.5 pt-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-10 rounded-full bg-[#F6F6F6] skeleton-shimmer"
              />
            ))}
          </div>
          <div className="h-24 rounded-2xl bg-[#F6F6F6] skeleton-shimmer" />
          <div className="h-14 rounded-full bg-[#F96D24]/40 skeleton-shimmer" />
        </div>
      </div>
    </MobileShell>
  );
}
