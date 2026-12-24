import React from "react";
import { MobileShell } from "@/components/MobileShell";

export default function AboutLoading() {
  return (
    <MobileShell>
      <div className="p-5 space-y-5">
        <div className="h-6 w-36 rounded-full bg-white skeleton-shimmer" />
        <div className="h-44 rounded-3xl bg-[#141414]/90 skeleton-shimmer" />
        <div className="h-48 rounded-3xl bg-white skeleton-shimmer" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-24 rounded-2xl bg-white skeleton-shimmer" />
          <div className="h-24 rounded-2xl bg-white skeleton-shimmer" />
        </div>
      </div>
    </MobileShell>
  );
}
