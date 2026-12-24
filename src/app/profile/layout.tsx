import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "My Salon Profile | Jai Unisex Salon",
  robots: { index: false, follow: false },
};

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
