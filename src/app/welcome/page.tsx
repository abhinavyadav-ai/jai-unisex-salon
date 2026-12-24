import React, { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getServerSession } from "@/lib/auth";
import { getSalonConfig } from "@/modules/config/service";
import { WelcomeClient } from "@/components/WelcomeClient";
import { MobileShell } from "@/components/MobileShell";

export const metadata: Metadata = {
  title: "Welcome — Jai Unisex Salon (Open 7 AM – 9 PM Daily)",
  description:
    "Sign in quickly with your mobile number at Jai Unisex Salon to check live chair wait times, book 30-min slots, and view grooming styles.",
  alternates: {
    canonical: "/welcome",
  },
};

async function WelcomeLoader() {
  await connection();
  const [config, session] = await Promise.all([
    getSalonConfig(),
    getServerSession(),
  ]);
  if (session && session.role === "CUSTOMER") {
    redirect("/");
  }
  return (
    <WelcomeClient
      config={config}
      hasActiveSession={Boolean(session)}
    />
  );
}

export default function WelcomePage() {
  return (
    <Suspense
      fallback={
        <MobileShell className="!bg-[#141414]">
          <div className="min-h-screen bg-[#141414]" />
        </MobileShell>
      }
    >
      <WelcomeLoader />
    </Suspense>
  );
}
