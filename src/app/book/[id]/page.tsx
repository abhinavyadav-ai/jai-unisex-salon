import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { computeCrowdSummary } from "@/lib/crowd";
import { resolveCustomerFromSession } from "@/lib/customerSession";
import { getSalonConfig } from "@/modules/config/service";
import { buildBreadcrumbSchema } from "@/lib/seoSchema";
import { BookingDetailClient } from "@/components/BookingDetailClient";
import { MobileShell } from "@/components/MobileShell";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  await connection();
  const { id } = await params;
  const [specialist, config] = await Promise.all([
    prisma.specialist.findUnique({
      where: { id },
      select: {
        name: true,
        serviceName: true,
        price: true,
        experience: true,
      },
    }),
    getSalonConfig(),
  ]);

  if (!specialist) {
    return {
      title: `Service Not Found — ${config.salonName}`,
      description:
        "This salon service could not be found. Browse haircuts, facials, hair spa, and beauty bookings at Jai Unisex Salon open 7 AM–9 PM daily.",
    };
  }

  const fullDesc = `Book ${specialist.serviceName} with ${specialist.name} (${specialist.experience}) at ${config.salonName} for ₹${specialist.price}. Open 7 AM–9 PM daily with instant 30-min online slots & live wait checks.`;
  const mediumDesc = `Book ${specialist.serviceName} with ${specialist.name} (${specialist.experience}) at ${config.salonName} for ₹${specialist.price}. Open 7 AM–9 PM daily with instant online slots.`;
  const shortDesc = `Book ${specialist.serviceName} with ${specialist.name} (${specialist.experience}) at ${config.salonName} for ₹${specialist.price}. Open 7 AM–9 PM daily.`;
  const description =
    fullDesc.length <= 155
      ? fullDesc
      : mediumDesc.length <= 155
        ? mediumDesc
        : shortDesc.slice(0, 155);

  return {
    title: `${specialist.serviceName} (${specialist.name}) ₹${specialist.price} — ${config.salonName}`,
    description,
    alternates: {
      canonical: `/book/${encodeURIComponent(id)}`,
    },
  };
}

async function BookingDetailLoader({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    promo?: string;
    happyHour?: string;
    coupon?: string;
    combo?: string;
    styleName?: string;
    styleImg?: string;
  }>;
}) {
  await connection();
  const [{ id }, { promo, happyHour, coupon, combo, styleName, styleImg }] =
    await Promise.all([params, searchParams]);

  const [specialist, crowdState, settings, salonConfig, comboPackage, sessionCtx] =
    await Promise.all([
      prisma.specialist.findUnique({
        where: { id },
        include: {
          reviews: { orderBy: { createdAt: "desc" } },
          bookings: {
            where: {
              status: {
                notIn: ["Cancelled", "CANCELLED", "REJECTED", "NO_SHOW"],
              },
            },
            select: { date: true, timeSlot: true },
          },
        },
      }),
      prisma.crowdState.findUnique({ where: { id: "live" } }),
      prisma.salonSettings.upsert({
        where: { id: "default" },
        update: {},
        create: {
          id: "default",
          googleReviewUrl: "https://g.page/r/jai-unisex-salon/review",
          happyHourDiscount: 20,
        },
      }),
      getSalonConfig(),
      combo
        ? prisma.comboPackage.findUnique({ where: { id: combo } })
        : Promise.resolve(null),
      resolveCustomerFromSession(),
    ]);

  if (!specialist) {
    notFound();
  }

  let lookbook: Array<{ beforeImg: string; afterImg: string; label: string }> =
    [];
  try {
    lookbook = JSON.parse(specialist.lookbookJson || "[]");
  } catch {
    lookbook = [];
  }

  const crowd = crowdState
    ? computeCrowdSummary(crowdState)
    : { waiting: 2, level: "low" as const };

  const threshold = salonConfig.happyHourThreshold ?? 3;
  const happyHourActive =
    salonConfig.happyHourEnabled &&
    (crowd.waiting <= threshold || happyHour === "1");
  const discountRate =
    salonConfig.happyHourDiscount ?? settings.happyHourDiscount;
  const promoPercent =
    promo === "20" || happyHourActive ? discountRate : 0;

  const activeCustomer = sessionCtx.customer;
  const currentMonth = new Date().getMonth() + 1;
  const isBirthdayMonth =
    salonConfig.birthdayEnabled && activeCustomer?.birthMonth === currentMonth;

  const serialized = {
    ...specialist,
    lookbook,
    reviews: specialist.reviews.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
  };

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Book", path: "/#services" },
    {
      name: comboPackage ? comboPackage.title : specialist.serviceName,
      path: `/book/${encodeURIComponent(id)}`,
    },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <BookingDetailClient
        specialist={serialized}
        promoPercent={promoPercent}
        isHappyHour={happyHourActive}
        initialCoupon={coupon || ""}
        comboPackage={comboPackage}
        isBirthdayMonth={isBirthdayMonth}
        config={salonConfig}
        initialCustomerName={activeCustomer?.name}
        initialCustomerPhone={activeCustomer?.phone}
        initialCustomerBlocked={
          Boolean(activeCustomer?.isBlocked) ||
          (activeCustomer?.noShowCount ?? 0) >= 2
        }
        initialCustomerNoShowCount={activeCustomer?.noShowCount ?? 0}
        initialStyleName={styleName}
        initialStyleImage={styleImg}
      />
    </>
  );
}

function BookingSkeleton() {
  return (
    <MobileShell className="!bg-white">
      <div className="animate-pulse">
        <div className="h-[340px] bg-black/15" />
        <div className="rounded-t-[32px] bg-white -mt-8 relative z-10 p-6 space-y-4">
          <div className="h-7 w-44 rounded bg-black/10" />
          <div className="h-4 w-56 rounded bg-black/10" />
          <div className="grid grid-cols-3 gap-2.5">
            <div className="h-10 rounded-full bg-black/10" />
            <div className="h-10 rounded-full bg-black/10" />
            <div className="h-10 rounded-full bg-black/10" />
          </div>
          <div className="h-24 rounded-2xl bg-black/10" />
          <div className="h-14 rounded-full bg-black/10" />
        </div>
      </div>
    </MobileShell>
  );
}

export default function BookSpecialistPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    promo?: string;
    happyHour?: string;
    coupon?: string;
    combo?: string;
    styleName?: string;
    styleImg?: string;
  }>;
}) {
  return (
    <Suspense fallback={<BookingSkeleton />}>
      <BookingDetailLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}
