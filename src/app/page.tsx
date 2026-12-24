import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { prismaRead, prismaWrite } from "@/lib/db";
import { computeCrowdSummary } from "@/lib/crowd";
import { resolveCustomerFromSession } from "@/lib/customerSession";
import { listCombos, listSpecialists } from "@/modules/booking/service";
import { listProducts } from "@/modules/inventory-shipping/service";
import { listStyleDesigns } from "@/modules/styles/service";
import { getSalonConfig } from "@/modules/config/service";
import {
  buildFaqSchema,
  buildHairSalonSchema,
  buildStylistPersonSchemas,
} from "@/lib/seoSchema";
import { HomeClient } from "@/components/HomeClient";
import { WelcomeGate } from "@/components/WelcomeGate";
import HomeLoading from "@/app/loading";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const config = await getSalonConfig();
  return {
    title: `${config.salonName} — Haircuts ₹60, Live Crowd & 7 AM–9 PM Booking`,
    description:
      "Visit Jai Unisex Salon open 7 AM–9 PM daily. Boys Haircut ₹60, facials, hair spa, live AI chair wait tracker, and instant online slot booking.",
    alternates: {
      canonical: "/",
    },
  };
}

async function HomeDataLoader({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await connection();
  const [sp, sessionCtx] = await Promise.all([
    searchParams,
    resolveCustomerFromSession(),
  ]);

  const initialTab =
    sp.tab === "Shop" || sp.tab === "Favorites" || sp.tab === "Profile"
      ? sp.tab
      : "Home";

  const [specialists, products, combos, styles, crowdRow, salonConfig, bookings] =
    await Promise.all([
      listSpecialists(),
      listProducts(),
      listCombos(),
      listStyleDesigns({ trendingOnly: true }),
      prismaRead.crowdState.findUnique({ where: { id: "live" } }),
      getSalonConfig(),
      sessionCtx.hasActiveSession
        ? prismaRead.booking.findMany({
            where: { customerPhone: sessionCtx.customer.phone },
            select: {
              id: true,
              date: true,
              timeSlot: true,
              price: true,
              status: true,
              customerName: true,
              specialist: {
                select: {
                  id: true,
                  name: true,
                  serviceName: true,
                  image: true,
                },
              },
            },
            orderBy: { createdAt: "desc" },
            take: 10,
          })
        : Promise.resolve([]),
    ]);

  const crowdState =
    crowdRow ??
    (await prismaWrite.crowdState.create({
      data: {
        id: "live",
        rawCount: 4,
        staffCount: 2,
        manualOverride: false,
        overrideWaiting: 2,
        cameraActive: false,
      },
    }));

  const c = sessionCtx.customer;
  const schemas = [
    buildHairSalonSchema(salonConfig, specialists),
    buildFaqSchema(),
    ...buildStylistPersonSchemas(salonConfig, specialists),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemas) }}
      />
      <WelcomeGate hasSession={sessionCtx.hasActiveSession} config={salonConfig}>
        <HomeClient
          key={`${sessionCtx.hasActiveSession ? "auth" : "guest"}-${c.id}`}
          initialTab={initialTab}
          initialHasSession={sessionCtx.hasActiveSession}
          initialSpecialists={specialists}
          initialProducts={products}
          initialCombos={combos}
          initialStyles={styles}
          initialCrowd={computeCrowdSummary(crowdState)}
          initialBookings={bookings}
          initialSettings={{
            googleReviewUrl: salonConfig.googleReviewUrl,
            happyHourDiscount: salonConfig.happyHourDiscount,
          }}
          initialConfig={salonConfig}
          initialCustomer={{
            id: c.id,
            name: c.name,
            phone: c.phone,
            email: c.email,
            avatarUrl: c.avatarUrl,
            gender: c.gender,
            birthMonth: c.birthMonth,
            preferredSpecialistId: c.preferredSpecialistId,
            groomingNotes: c.groomingNotes,
            deliveryAddress: c.deliveryAddress,
            loyaltyPoints: c.loyaltyPoints,
            referralCode: c.referralCode,
            isVipMember: c.isVipMember,
            vipExpiresAt: c.vipExpiresAt?.toISOString() ?? null,
          }}
        />
      </WelcomeGate>
    </>
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  return (
    <Suspense fallback={<HomeLoading />}>
      <HomeDataLoader searchParams={searchParams} />
    </Suspense>
  );
}
