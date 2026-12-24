import { z } from "zod";
import { prismaRead, prismaWrite } from "@/lib/db";
import { getCached, invalidateCache, refreshMonthlyStatsCache } from "@/lib/cache";
import { publishEvent } from "@/lib/eventBus";
import {
  buildBookingCancelUrl,
  generateSignedCancelToken,
  generateSignedOwnerToken,
  sendOwnerBookingAlert,
} from "@/lib/whatsapp";
import { getSalonConfig } from "@/modules/config/service";
import { generateNextInvoiceNumber, normalizePaymentMode } from "@/lib/invoice";
import {
  formatMinutesTo12h,
  getIstNowParts,
  parseTimeToMinutes,
} from "@/lib/salonHours";

export const createBookingSchema = z.object({
  specialistId: z.string().min(1),
  comboId: z.string().optional(),
  customerName: z.string().max(80).optional(),
  customerPhone: z.string().max(24).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format YYYY-MM-DD"),
  timeSlot: z.string().min(3).max(12),
  discountApplied: z.boolean().optional(),
  couponCode: z.string().max(32).optional(),
  paymentMethod: z.enum(["CASH", "UPI", "CARD", "Cash", "Card", "Online"]).optional(),
  addons: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string().min(1),
        price: z.number().nonnegative(),
      })
    )
    .optional(),
  selectedStyleName: z.string().max(120).optional(),
  selectedStyleImage: z.string().max(300000).optional(),
  advancePaid: z.boolean().optional(),
  advanceAmount: z.number().int().min(0).max(5000).optional(),
  notes: z.string().max(300).optional(),
});

export const updateBookingStatusSchema = z.object({
  status: z
    .enum([
      "PENDING_OWNER",
      "CONFIRMED",
      "REJECTED",
      "COMPLETED",
      "NO_SHOW",
      "CANCELLED",
      "Confirmed",
      "In Service",
      "Completed",
      "Cancelled",
    ])
    .optional(),
  markArrived: z.boolean().optional(),
  arrivedAt: z.string().datetime().nullable().optional(),
});

export async function listSpecialists(filters?: {
  category?: string | null;
  search?: string | null;
  favoritesOnly?: boolean;
  includeHidden?: boolean;
}) {
  const { data: specialists } = await getCached(
    "catalog:specialists",
    60,
    async () =>
      prismaRead.specialist.findMany({
        include: {
          reviews: { orderBy: { createdAt: "desc" }, take: 5 },
        },
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      })
  );

  let result = filters?.includeHidden
    ? specialists
    : specialists.filter((s) => s.isVisible !== false);
  if (
    filters?.category &&
    filters.category !== "All" &&
    filters.category !== "Beauty Products" &&
    filters.category !== "Combos"
  ) {
    result = result.filter((s) => s.category === filters.category);
  }
  if (filters?.favoritesOnly) {
    result = result.filter((s) => s.isFavorite);
  }
  if (filters?.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    result = result.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.serviceName.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.shopName.toLowerCase().includes(q)
    );
  }
  return result;
}

export async function getSpecialistDetail(id: string) {
  return prismaRead.specialist.findUnique({
    where: { id },
    include: {
      reviews: { orderBy: { createdAt: "desc" } },
      bookings: {
        where: {
          status: { notIn: ["Cancelled", "CANCELLED", "REJECTED", "NO_SHOW"] },
        },
        select: { date: true, timeSlot: true },
      },
    },
  });
}

export async function toggleSpecialistFavorite(id: string, isFavorite?: boolean) {
  const existing = await prismaRead.specialist.findUnique({ where: { id } });
  if (!existing) return null;

  const updated = await prismaWrite.specialist.update({
    where: { id },
    data: {
      isFavorite: typeof isFavorite === "boolean" ? isFavorite : !existing.isFavorite,
    },
  });
  await invalidateCache(["catalog:specialists"]);
  return updated;
}

export async function listCombos() {
  const { data } = await getCached("catalog:combos", 60, async () =>
    prismaRead.comboPackage.findMany({ orderBy: { price: "asc" } })
  );
  return data;
}

export async function listBookings(status?: string | null, phone?: string | null) {
  return prismaRead.booking.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(phone ? { customerPhone: phone } : {}),
    },
    include: { specialist: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function createBooking(
  rawInput: unknown,
  options?: { baseOrigin?: string }
) {
  const input = createBookingSchema.parse(rawInput);

  const specialist = await prismaRead.specialist.findUnique({
    where: { id: input.specialistId },
  });
  if (!specialist) {
    throw new Error("SPECIALIST_NOT_FOUND");
  }

  let basePrice = specialist.price;
  let comboNote: string | null = null;
  if (input.comboId) {
    const combo = await prismaRead.comboPackage.findUnique({
      where: { id: input.comboId },
    });
    if (combo) {
      basePrice = combo.price;
      comboNote = `Combo: ${combo.title}`;
    }
  }

  const validAddons = (input.addons ?? []).map((a) => ({
    id: String(a.id || a.name),
    name: a.name,
    price: Math.round(a.price),
  }));
  const addonsTotal = validAddons.reduce((s, a) => s + a.price, 0);
  const subtotal = basePrice + addonsTotal;

  const normalizedCode = input.couponCode?.trim().toUpperCase() || "";
  let discountAmount = 0;
  let appliedCode: string | null = null;

  if (normalizedCode === "BDAY25") {
    discountAmount = Math.round(subtotal * 0.25);
    appliedCode = "BDAY25";
  } else if (normalizedCode) {
    const refOwner = await prismaRead.customer.findUnique({
      where: { referralCode: normalizedCode },
    });
    if (refOwner || normalizedCode === "SALON100") {
      discountAmount = Math.min(subtotal, 100);
      appliedCode = normalizedCode;
    }
  }

  if (input.discountApplied && discountAmount === 0) {
    const settings = await prismaRead.salonSettings.findUnique({
      where: { id: "default" },
    });
    const pct = settings?.happyHourDiscount ?? 20;
    discountAmount = Math.round(subtotal * (pct / 100));
  }

  const finalPrice = Math.max(0, subtotal - discountAmount);
  const cleanName = input.customerName?.trim() || "Aarav Sharma";
  const cleanPhone = input.customerPhone?.trim() || "+91 98765 43210";

  const [salonConfig, existingCustomerCheck] = await Promise.all([
    getSalonConfig(),
    prismaRead.customer.findUnique({ where: { phone: cleanPhone } }),
  ]);

  if (
    existingCustomerCheck &&
    (existingCustomerCheck.isBlocked || existingCustomerCheck.noShowCount >= 2)
  ) {
    throw new Error("CUSTOMER_BLOCKED");
  }

  // Strictly enforce booking hours (07:00–21:00 IST or SalonConfig bounds) & no past IST slots
  const slotMins = parseTimeToMinutes(input.timeSlot);
  if (slotMins === null) {
    throw new Error("INVALID_TIME_SLOT");
  }
  const openMins = parseTimeToMinutes(salonConfig.openingTime) ?? 7 * 60;
  const closeMins = parseTimeToMinutes(salonConfig.closingTime) ?? 21 * 60;
  if (slotMins < openMins || slotMins > closeMins) {
    throw new Error("OUTSIDE_SALON_HOURS");
  }
  const istNow = getIstNowParts();
  if (
    input.date < istNow.dateStr ||
    (input.date === istNow.dateStr && slotMins <= istNow.totalMinutes)
  ) {
    throw new Error("PAST_TIME_SLOT");
  }

  const canonicalSlot = formatMinutesTo12h(slotMins, true);
  const slotTime = `${input.date} ${canonicalSlot}`;
  const ownerActionToken = generateSignedOwnerToken();
  const cancelToken = generateSignedCancelToken();
  const advanceRequired =
    salonConfig.requireAdvance && finalPrice >= (salonConfig.advanceAbove ?? 500);
  const advancePaid = advanceRequired ? Boolean(input.advancePaid) : false;
  const advanceAmount = advancePaid ? input.advanceAmount ?? 50 : 0;

  const booking = await prismaWrite.$transaction(async (tx) => {
    // Prevent double-booking the same specialist and time slot
    const sameDayBookings = await tx.booking.findMany({
      where: {
        specialistId: specialist.id,
        date: input.date,
        status: { notIn: ["Cancelled", "CANCELLED", "REJECTED", "NO_SHOW"] },
      },
      select: { id: true, timeSlot: true },
    });
    if (
      sameDayBookings.some((b) => parseTimeToMinutes(b.timeSlot) === slotMins)
    ) {
      throw new Error("SLOT_ALREADY_BOOKED");
    }

    const existingCust = await tx.customer.findUnique({
      where: { phone: cleanPhone },
    });
    if (existingCust) {
      await tx.customer.update({
        where: { phone: cleanPhone },
        data: {
          name: cleanName,
          lastVisitAt: new Date(),
          loyaltyPoints: { increment: 20 },
        },
      });
    } else {
      const prefix =
        cleanName
          .replace(/[^a-zA-Z]/g, "")
          .toUpperCase()
          .slice(0, 5) || "GUEST";
      await tx.customer.create({
        data: {
          name: cleanName,
          phone: cleanPhone,
          birthMonth: new Date().getMonth() + 1,
          referralCode: `${prefix}${Math.floor(100 + Math.random() * 900)}`,
          referredBy:
            appliedCode && appliedCode !== "BDAY25" ? appliedCode : null,
          lastVisitAt: new Date(),
          loyaltyPoints: 20,
        },
      });
    }

    const invoiceNumber = await generateNextInvoiceNumber(tx);
    return tx.booking.create({
      data: {
        invoiceNumber,
        specialistId: specialist.id,
        customerName: cleanName,
        customerPhone: cleanPhone,
        date: input.date,
        timeSlot: canonicalSlot,
        slotTime,
        price: finalPrice,
        discountApplied: Boolean(input.discountApplied) || discountAmount > 0,
        discountAmount,
        paymentMethod: normalizePaymentMode(input.paymentMethod ?? "CASH"),
        couponCode: appliedCode,
        addonsJson: validAddons.length > 0 ? JSON.stringify(validAddons) : null,
        selectedStyleName: input.selectedStyleName?.trim() || null,
        selectedStyleImage: input.selectedStyleImage?.trim() || null,
        status: "PENDING_OWNER",
        reminderSent: false,
        ownerActionToken,
        cancelToken,
        advancePaid,
        advanceAmount,
        notes:
          [
            comboNote,
            advancePaid ? "₹50 UPI Advance Confirmed" : null,
            input.notes?.trim() || null,
          ]
            .filter(Boolean)
            .join(" • ") || null,
      },
      include: { specialist: true },
    });
  });

  const baseOrigin =
    options?.baseOrigin ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://127.0.0.1:3000";
  const cancelUrl = buildBookingCancelUrl(baseOrigin, cancelToken);

  const [, , ownerAlert] = await Promise.all([
    refreshMonthlyStatsCache(),
    publishEvent("BOOKING_CREATED", {
      bookingId: booking.id,
      specialistId: specialist.id,
      serviceName: specialist.serviceName,
      customerName: cleanName,
      price: finalPrice,
      slotTime,
      selectedStyleName: booking.selectedStyleName,
    }),
    sendOwnerBookingAlert({
      baseOrigin,
      token: ownerActionToken,
      customerName: cleanName,
      customerPhone: cleanPhone,
      serviceName: specialist.serviceName,
      specialistName: specialist.name,
      date: input.date,
      timeSlot: canonicalSlot,
      price: finalPrice,
      selectedStyleName: booking.selectedStyleName,
    }),
  ]);

  return { booking, ownerAlert, cancelUrl };
}

export async function updateBookingStatus(id: string, rawInput: unknown) {
  const input = updateBookingStatusSchema.parse(rawInput);

  const updated = await prismaWrite.$transaction(async (tx) => {
    const existing = await tx.booking.findUnique({ where: { id } });
    if (!existing) throw new Error("BOOKING_NOT_FOUND");

    const nextArrivedAt =
      input.markArrived === true
        ? existing.arrivedAt ?? new Date()
        : input.arrivedAt !== undefined
        ? input.arrivedAt
          ? new Date(input.arrivedAt)
          : null
        : undefined;

    const nextStatus =
      input.status ??
      (input.markArrived === true && existing.status === "PENDING_OWNER"
        ? "CONFIRMED"
        : undefined);

    const row = await tx.booking.update({
      where: { id },
      data: {
        ...(nextStatus !== undefined ? { status: nextStatus } : {}),
        ...(nextArrivedAt !== undefined ? { arrivedAt: nextArrivedAt } : {}),
      },
      include: { specialist: true },
    });

    if (nextStatus === "NO_SHOW" && existing.status !== "NO_SHOW") {
      const cust = await tx.customer.findUnique({
        where: { phone: existing.customerPhone },
      });
      if (cust) {
        const nextCount = cust.noShowCount + 1;
        await tx.customer.update({
          where: { id: cust.id },
          data: {
            noShowCount: nextCount,
            ...(nextCount >= 2 ? { isBlocked: true } : {}),
          },
        });
      }
    }

    return row;
  });

  await refreshMonthlyStatsCache();
  return updated;
}

export async function deleteBooking(id: string) {
  await prismaWrite.booking.delete({ where: { id } });
  await refreshMonthlyStatsCache();
}
