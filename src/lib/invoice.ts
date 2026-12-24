import type { Prisma } from "@prisma/client";
import { prismaRead, prismaWrite } from "@/lib/db";
import { getSalonConfig } from "@/modules/config/service";

export interface InvoiceLineItem {
  name: string;
  kind: string;
  qty: number;
  unitPrice: number;
  totalPrice: number;
}

export interface InvoiceDTO {
  recordId: string;
  recordType: "BOOKING" | "ORDER";
  invoiceNumber: string;
  date: string;
  timeSlot?: string | null;
  customerName: string;
  customerPhone: string;
  deliveryAddress?: string | null;
  items: InvoiceLineItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string | null;
  total: number;
  paymentMethod: string;
  isPaid: boolean;
  statusLabel: string;
  sourceLabel: string;
  salon: {
    name: string;
    tagline: string;
    logoUrl: string;
    phone: string;
    whatsappNumber: string;
    address: string;
    googleReviewUrl: string;
  };
}

/**
 * Generates an atomic, globally unique sequential invoice number in `JUS-YYYY-NNNN` format
 * across both Booking and Order tables inside a Prisma transaction.
 */
export async function generateNextInvoiceNumber(
  tx: Prisma.TransactionClient
): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `JUS-${year}-`;

  const [bookingsWithInv, ordersWithInv] = await Promise.all([
    tx.booking.findMany({
      where: { invoiceNumber: { startsWith: prefix } },
      select: { invoiceNumber: true },
    }),
    tx.order.findMany({
      where: { invoiceNumber: { startsWith: prefix } },
      select: { invoiceNumber: true },
    }),
  ]);

  let maxSeq = 0;
  for (const row of [...bookingsWithInv, ...ordersWithInv]) {
    if (!row.invoiceNumber) continue;
    const numPart = Number(row.invoiceNumber.slice(prefix.length));
    if (Number.isFinite(numPart) && numPart > maxSeq) {
      maxSeq = numPart;
    }
  }

  return `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;
}

export function normalizePaymentMode(raw: string | null | undefined): string {
  const upper = (raw || "UPI").trim().toUpperCase();
  if (upper === "CASH") return "CASH";
  if (upper === "CARD") return "CARD";
  return "UPI";
}

export async function getInvoiceByIdOrNumber(
  idOrNumber: string
): Promise<InvoiceDTO | null> {
  const key = decodeURIComponent(idOrNumber).trim();
  if (!key) return null;

  const [salonConfig, orderRow, bookingRow] = await Promise.all([
    getSalonConfig(),
    prismaRead.order.findFirst({
      where: { OR: [{ id: key }, { invoiceNumber: key }] },
    }),
    prismaRead.booking.findFirst({
      where: { OR: [{ id: key }, { invoiceNumber: key }] },
      include: { specialist: true },
    }),
  ]);

  const salonInfo = {
    name: salonConfig.salonName,
    tagline: salonConfig.tagline,
    logoUrl: salonConfig.logoUrl,
    phone: salonConfig.phone,
    whatsappNumber: salonConfig.whatsappNumber,
    address: salonConfig.address,
    googleReviewUrl: salonConfig.googleReviewUrl,
  };

  if (orderRow) {
    let parsedItems: InvoiceLineItem[] = [];
    try {
      const raw = JSON.parse(orderRow.itemsJson) as Array<{
        name: string;
        type?: string;
        price: number;
        qty: number;
      }>;
      parsedItems = raw.map((it) => ({
        name: it.name,
        kind: it.type === "service" ? "Service" : "Product",
        qty: it.qty || 1,
        unitPrice: it.price || 0,
        totalPrice: (it.price || 0) * (it.qty || 1),
      }));
    } catch {
      parsedItems = [];
    }

    let invoiceNum = orderRow.invoiceNumber;
    if (!invoiceNum) {
      invoiceNum = await prismaWrite.$transaction(async (tx) => {
        const nextNum = await generateNextInvoiceNumber(tx);
        await tx.order.update({
          where: { id: orderRow.id },
          data: { invoiceNumber: nextNum },
        });
        return nextNum;
      });
    }

    const discountAmount = orderRow.discountAmount || orderRow.discount || 0;

    return {
      recordId: orderRow.id,
      recordType: "ORDER",
      invoiceNumber: invoiceNum,
      date: orderRow.createdAt.toISOString().split("T")[0],
      timeSlot: null,
      customerName: orderRow.customerName,
      customerPhone: orderRow.customerPhone || "Walk-in",
      deliveryAddress: orderRow.deliveryAddress,
      items: parsedItems,
      subtotal: orderRow.subtotal,
      discountAmount,
      couponCode: orderRow.couponCode,
      total: orderRow.total,
      paymentMethod: normalizePaymentMode(orderRow.paymentMethod),
      isPaid: orderRow.paymentStatus === "PAID",
      statusLabel: orderRow.paymentStatus,
      sourceLabel:
        orderRow.source === "ADMIN_POS"
          ? "POS Walk-In Bill"
          : "Beauty Shop Order",
      salon: salonInfo,
    };
  }

  if (bookingRow) {
    let addonItems: InvoiceLineItem[] = [];
    if (bookingRow.addonsJson) {
      try {
        const parsedAddons = JSON.parse(bookingRow.addonsJson) as Array<{
          name: string;
          price: number;
        }>;
        addonItems = parsedAddons.map((a) => ({
          name: a.name,
          kind: "Add-On",
          qty: 1,
          unitPrice: a.price || 0,
          totalPrice: a.price || 0,
        }));
      } catch {
        addonItems = [];
      }
    }

    const items: InvoiceLineItem[] = [
      {
        name: `${bookingRow.specialist.serviceName} (${bookingRow.specialist.name})`,
        kind: "Service",
        qty: 1,
        unitPrice: Math.max(
          0,
          bookingRow.price +
            bookingRow.discountAmount -
            addonItems.reduce((s, a) => s + a.totalPrice, 0)
        ),
        totalPrice: Math.max(
          0,
          bookingRow.price +
            bookingRow.discountAmount -
            addonItems.reduce((s, a) => s + a.totalPrice, 0)
        ),
      },
      ...addonItems,
    ];

    const computedSubtotal = items.reduce((s, i) => s + i.totalPrice, 0);

    let invoiceNum = bookingRow.invoiceNumber;
    if (!invoiceNum) {
      invoiceNum = await prismaWrite.$transaction(async (tx) => {
        const nextNum = await generateNextInvoiceNumber(tx);
        await tx.booking.update({
          where: { id: bookingRow.id },
          data: { invoiceNumber: nextNum },
        });
        return nextNum;
      });
    }

    const paidStatuses = new Set([
      "COMPLETED",
      "Completed",
      "CONFIRMED",
      "Confirmed",
      "In Service",
    ]);

    return {
      recordId: bookingRow.id,
      recordType: "BOOKING",
      invoiceNumber: invoiceNum,
      date: bookingRow.date,
      timeSlot: bookingRow.timeSlot,
      customerName: bookingRow.customerName,
      customerPhone: bookingRow.customerPhone,
      deliveryAddress: null,
      items,
      subtotal: computedSubtotal,
      discountAmount: bookingRow.discountAmount,
      couponCode: bookingRow.couponCode,
      total: bookingRow.price,
      paymentMethod: normalizePaymentMode(bookingRow.paymentMethod),
      isPaid: paidStatuses.has(bookingRow.status),
      statusLabel: bookingRow.status,
      sourceLabel: "Salon Appointment",
      salon: salonInfo,
    };
  }

  return null;
}
