import React, { Suspense } from "react";
import { connection } from "next/server";
import { prismaRead } from "@/lib/db";
import { resolveCustomerFromSession } from "@/lib/customerSession";
import { getSalonConfig } from "@/modules/config/service";
import { CustomerProfileClient } from "@/components/CustomerProfileClient";
import { MobileShell } from "@/components/MobileShell";

async function ProfileLoader() {
  await connection();
  const [{ hasActiveSession, customer }, config, specialists] =
    await Promise.all([
      resolveCustomerFromSession(),
      getSalonConfig(),
      prismaRead.specialist.findMany({
        where: { isVisible: true },
        select: { id: true, name: true, serviceName: true },
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      }),
    ]);

  const [bookings, orders] = await Promise.all([
    prismaRead.booking.findMany({
      where: { customerPhone: customer.phone },
      include: {
        specialist: {
          select: { id: true, name: true, serviceName: true, image: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prismaRead.order.findMany({
      where: { customerPhone: customer.phone },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  return (
    <CustomerProfileClient
      initialHasSession={hasActiveSession}
      initialCustomer={{
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        avatarUrl: customer.avatarUrl,
        gender: customer.gender,
        birthMonth: customer.birthMonth,
        preferredSpecialistId: customer.preferredSpecialistId,
        groomingNotes: customer.groomingNotes,
        deliveryAddress: customer.deliveryAddress,
        loyaltyPoints: customer.loyaltyPoints,
        referralCode: customer.referralCode,
        isVipMember: customer.isVipMember,
        vipExpiresAt: customer.vipExpiresAt?.toISOString() ?? null,
      }}
      initialBookings={bookings}
      initialOrders={orders.map((o) => ({
        id: o.id,
        itemsJson: o.itemsJson,
        total: o.total,
        paymentMethod: o.paymentMethod,
        shippingStatus: o.shippingStatus,
        trackingNote: o.trackingNote,
        deliveryAddress: o.deliveryAddress,
        createdAt: o.createdAt.toISOString(),
      }))}
      specialists={specialists}
      config={config}
    />
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <MobileShell>
          <div className="p-6 text-sm text-[#8A8A8A]">Loading Profile...</div>
        </MobileShell>
      }
    >
      <ProfileLoader />
    </Suspense>
  );
}
