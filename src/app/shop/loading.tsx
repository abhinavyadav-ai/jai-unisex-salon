import React from "react";
import { MobileShell } from "@/components/MobileShell";

export default function ShopLoading() {
  return (
    <MobileShell>
      <div className="px-5 pt-6 pb-28 space-y-4">
        <div className="flex items-center justify-between">
          <div className="w-36 h-10 rounded-full bg-white skeleton-shimmer" />
          <div className="w-11 h-11 rounded-full bg-white skeleton-shimmer" />
        </div>
        <div className="h-12 rounded-full bg-white skeleton-shimmer" />
        <div className="grid grid-cols-2 gap-3.5 pt-2">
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
