import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "AI Crowd Camera Node | Jai Unisex Salon",
  robots: { index: false, follow: false },
};

export default function CameraLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
