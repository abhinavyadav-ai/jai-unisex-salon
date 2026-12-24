import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { prismaRead, prismaWrite } from "@/lib/db";
import { computeCrowdSummary } from "@/lib/crowd";
import { resolveCustomerFromSession } from "@/lib/customerSession";
import { listCombos, listSpecialists } from "@/modules/booking/service";
import { listProducts } from "@/modules/inventory-shipping/service";
import { getSalonConfig } from "@/modules/config/service";
import { buildBreadcrumbSchema } from "@/lib/seoSchema";
import { HomeClient } from "@/components/HomeClient";
import ShopLoading from "@/app/shop/loading";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const config = await getSalonConfig();
  return {
    title: `Beauty Products Shop — ${config.salonName}`,
    description:
      "Shop salon-grade argan shampoo, keratin serum, gold facial kits, and matte clay pomade at Jai Unisex Salon with VIP savings and fast pickup.",
    alternates: {
      canonical: "/shop",
    },
  };
}

async function ShopDataLoader() {
  await connection();
  const sessionCtx = await resolveCustomerFromSession();

  const [specialists, products, combos, crowdRow, salonConfig, bookings] =
    await Promise.all([
      listSpecialists(),
      listProducts(),
      listCombos(),
      prismaRead.crowdState.findUnique({ where: { id: "live" } }),
      getSalonConfig(),
      prismaRead.booking.findMany({
        where: sessionCtx.hasActiveSession
          ? { customerPhone: sessionCtx.customer.phone }
          : undefined,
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
      }),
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
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Shop", path: "/shop" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <HomeClient
        initialTab="Shop"
        initialHasSession={sessionCtx.hasActiveSession}
        initialSpecialists={specialists}
        initialProducts={products}
        initialCombos={combos}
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
    </>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<ShopLoading />}>
      <ShopDataLoader />
    </Suspense>
  );
}
