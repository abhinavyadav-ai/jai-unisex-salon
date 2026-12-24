import React from "react";
import { MobileShell } from "@/components/MobileShell";

export default function ProfileLoading() {
  return (
    <MobileShell>
      <div className="px-5 pt-6 pb-28 space-y-4">
        <div className="h-10 rounded-full bg-white skeleton-shimmer" />
        <div className="h-44 rounded-3xl bg-[#141414]/90 skeleton-shimmer" />
        <div className="flex gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-9 w-24 rounded-full bg-white skeleton-shimmer"
            />
          ))}
        </div>
        <div className="h-72 rounded-3xl bg-white skeleton-shimmer" />
      </div>
    </MobileShell>
  );
}
