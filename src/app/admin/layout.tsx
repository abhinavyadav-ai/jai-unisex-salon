import React, { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Admin Dashboard | Jai Unisex Salon",
  robots: { index: false, follow: false },
};
import { connection } from "next/server";
import { prismaRead } from "@/lib/db";
import { getServerSession } from "@/lib/auth";

async function AdminAuthGate({ children }: { children: React.ReactNode }) {
  await connection();

  const session = await getServerSession();
  if (!session || session.role !== "ADMIN") {
    redirect("/");
  }

  const dbUser = await prismaRead.user.findUnique({
    where: { id: session.sub },
    select: { id: true, role: true, tokenVersion: true },
  });

  if (
    !dbUser ||
    dbUser.role !== "ADMIN" ||
    dbUser.tokenVersion !== session.tokenVersion
  ) {
    redirect("/");
  }

  return <>{children}</>;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F6F6] flex items-center justify-center text-sm font-bold text-[#141414]">
          Verifying Admin Access...
        </div>
      }
    >
      <AdminAuthGate>{children}</AdminAuthGate>
    </Suspense>
  );
}
