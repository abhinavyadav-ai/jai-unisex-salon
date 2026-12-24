import React from "react";

export default function AdminLoading() {
  return (
    <div className="min-h-screen bg-[#F6F6F6] flex">
      <div className="hidden lg:block w-64 bg-[#141414] shrink-0 p-5 space-y-4">
        <div className="h-12 rounded-2xl bg-white/10 skeleton-shimmer" />
        {[1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div key={i} className="h-11 rounded-2xl bg-white/5 skeleton-shimmer" />
        ))}
      </div>
      <div className="flex-1 p-6 lg:p-8 space-y-6">
        <div className="h-14 rounded-3xl bg-white border border-gray-100 skeleton-shimmer" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-3xl bg-white border border-gray-100 skeleton-shimmer"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-80 rounded-3xl bg-white border border-gray-100 skeleton-shimmer" />
          <div className="lg:col-span-4 h-80 rounded-3xl bg-white border border-gray-100 skeleton-shimmer" />
        </div>
      </div>
    </div>
  );
}
