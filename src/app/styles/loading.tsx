import React from "react";

export default function StylesLoading() {
  return (
    <div className="min-h-screen bg-[#EAEAEA] flex justify-center">
      <div className="w-full max-w-[430px] bg-[#F6F6F6] min-h-screen p-5 space-y-5">
        <div className="h-10 w-48 rounded-full bg-white skeleton-shimmer" />
        <div className="flex gap-2">
          <div className="h-10 flex-1 rounded-full bg-white skeleton-shimmer" />
          <div className="h-10 flex-1 rounded-full bg-white skeleton-shimmer" />
        </div>
        <div className="grid grid-cols-2 gap-3.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-60 rounded-3xl bg-white skeleton-shimmer"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
