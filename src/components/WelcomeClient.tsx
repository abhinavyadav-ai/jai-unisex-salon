"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { MobileShell } from "@/components/MobileShell";
import { WelcomeFlow } from "@/components/WelcomeFlow";
import type { SalonConfigDTO } from "@/modules/config/service";

export function WelcomeClient({
  config,
  hasActiveSession = false,
}: {
  config: SalonConfigDTO;
  hasActiveSession?: boolean;
}) {
  const router = useRouter();

  return (
    <MobileShell className="!bg-[#141414]">
      <WelcomeFlow
        config={config}
        hasActiveSession={hasActiveSession}
        headlineAs="h1"
        onComplete={() => {
          router.push("/");
          router.refresh();
        }}
      />
    </MobileShell>
  );
}
