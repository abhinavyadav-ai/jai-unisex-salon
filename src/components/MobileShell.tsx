import React from "react";

export function MobileShell({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="min-h-screen w-full bg-[#EAEAEA] flex justify-center">
      <div
        className={`w-full max-w-[430px] mx-auto min-h-screen bg-[#F6F6F6] shadow-2xl relative overflow-x-hidden ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
