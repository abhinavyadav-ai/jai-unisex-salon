import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Admin Login | Jai Unisex Salon",
  robots: { index: false, follow: false },
};

export default function AdminLoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
