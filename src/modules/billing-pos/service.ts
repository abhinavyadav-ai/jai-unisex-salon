import { z } from "zod";
import { prismaRead, prismaWrite } from "@/lib/db";
import { refreshMonthlyStatsCache } from "@/lib/cache";
import { publishEvent } from "@/lib/eventBus";
import { decrementProductStock } from "@/modules/inventory-shipping/service";
import { generateNextInvoiceNumber, normalizePaymentMode } from "@/lib/invoice";

export const createOrderSchema = z.object({
  customerName: z.string().max(80).optional(),
  customerPhone: z.string().max(24).optional(),
  deliveryAddress: z.string().max(240).optional(),
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        type: z.enum(["product", "service", "membership"]),
        price: z.number().nonnegative(),
        qty: z.number().int().min(1).max(99),
      })
    )
    .min(1),
  discount: z.number().nonnegative().optional(),
  couponCode: z.string().max(32).optional(),
  paymentMethod: z.enum(["UPI", "CASH", "CARD", "Cash", "Card", "Online"]).default("UPI"),
  shippingStatus: z
    .enum(["PICKUP", "PENDING", "PACKED", "SHIPPED", "DELIVERED"])
    .optional(),
  source: z.enum(["PWA_SHOP", "ADMIN_POS", "OFFLINE", "ONLINE"]).default("PWA_SHOP"),
});

export const cashBoxUpdateSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  openingCash: z.number().int().min(0).optional(),
  countedCash: z.number().int().min(0).optional(),
  notes: z.string().max(300).optional(),
  closedBy: z.string().max(80).optional(),
});

export async function listOrders() {
  return prismaRead.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 40,
  });
}

export async function createOrder(rawInput: unknown) {
  const input = createOrderSchema.parse(rawInput);

  const sanitizedItems: Array<{
    id: string;
    name: string;
    type: "product" | "service" | "membership";
    price: number;
    qty: number;
  }> = [];

  for (const item of input.items) {
    if (item.type === "product") {
      const prod = await prismaRead.product.findUnique({
        where: { id: item.id },
      });
      if (!prod) continue;
      sanitizedItems.push({
        id: prod.id,
        name: prod.name,
        type: "product",
        price: prod.price,
        qty: item.qty,
      });
    } else if (item.type === "service") {
      if (item.id.startsWith("custom-") && (input.source === "OFFLINE" || input.source === "ADMIN_POS")) {
        sanitizedItems.push({
          id: item.id,
          name: item.name.trim() || "Custom Walk-In Service",
          type: "service",
          price: Math.round(item.price),
          qty: item.qty,
        });
      } else {
        const spec = await prismaRead.specialist.findUnique({
          where: { id: item.id },
        });
        if (!spec) {
          if (input.source === "OFFLINE" || input.source === "ADMIN_POS") {
            sanitizedItems.push({
              id: item.id,
              name: item.name.trim(),
              type: "service",
              price: Math.round(item.price),
              qty: item.qty,
            });
          }
          continue;
        }
        sanitizedItems.push({
          id: spec.id,
          name: spec.serviceName,
          type: "service",
          price: spec.price,
          qty: item.qty,
        });
      }
    }
  }

  if (sanitizedItems.length === 0) {
    throw new Error("NO_VALID_ITEMS");
  }

  const subtotal = sanitizedItems.reduce((s, i) => s + i.price * i.qty, 0);
  const cleanPhone = input.customerPhone?.trim() || null;

  let vipDiscount = 0;
  if (cleanPhone) {
    const cust = await prismaRead.customer.findUnique({
      where: { phone: cleanPhone },
    });
    if (cust?.isVipMember) {
      const prodSub = sanitizedItems
        .filter((i) => i.type === "product")
        .reduce((s, i) => s + i.price * i.qty, 0);
      vipDiscount = Math.round(prodSub * 0.1);
    }
  }

  const normalizedCode = input.couponCode?.trim().toUpperCase() || "";
  let couponDiscount = 0;
  let appliedCode: string | null = null;
  if (normalizedCode === "BDAY25") {
    couponDiscount = Math.round(subtotal * 0.25);
    appliedCode = "BDAY25";
  } else if (normalizedCode) {
    const refOwner = await prismaRead.customer.findUnique({
      where: { referralCode: normalizedCode },
    });
    if (refOwner || normalizedCode === "SALON100") {
      couponDiscount = Math.min(subtotal, 100);
      appliedCode = normalizedCode;
    }
  }

  const requestedDiscount = Math.max(0, Math.round(input.discount ?? 0));
  const safeDiscount = Math.min(
    subtotal,
    Math.max(requestedDiscount, vipDiscount + couponDiscount)
  );
  const total = subtotal - safeDiscount;

  const hasProduct = sanitizedItems.some((i) => i.type === "product");
  const isOffline =
    input.source === "OFFLINE" || input.source === "ADMIN_POS";
  const defaultShipping =
    input.shippingStatus ??
    (!isOffline && hasProduct ? "PENDING" : "PICKUP");

  const order = await prismaWrite.$transaction(async (tx) => {
    for (const item of sanitizedItems) {
      if (item.type === "product") {
        await decrementProductStock(tx, item.id, item.qty);
      }
    }

    if (cleanPhone) {
      const existing = await tx.customer.findUnique({
        where: { phone: cleanPhone },
      });
      if (existing) {
        await tx.customer.update({
          where: { phone: cleanPhone },
          data: {
            lastVisitAt: new Date(),
            loyaltyPoints: { increment: 15 },
            ...(input.deliveryAddress?.trim()
              ? { deliveryAddress: input.deliveryAddress.trim() }
              : {}),
          },
        });
      }
    }

    const invoiceNumber = await generateNextInvoiceNumber(tx);
    return tx.order.create({
      data: {
        invoiceNumber,
        customerName:
          input.customerName?.trim() ||
          (isOffline ? "Walk-in Customer" : "Guest Customer"),
        customerPhone: cleanPhone,
        deliveryAddress: input.deliveryAddress?.trim() || null,
        itemsJson: JSON.stringify(sanitizedItems),
        subtotal,
        discount: safeDiscount,
        discountAmount: safeDiscount,
        total,
        couponCode: appliedCode,
        paymentMethod: normalizePaymentMode(input.paymentMethod),
        paymentStatus: "PAID",
        shippingStatus: defaultShipping,
        trackingNote:
          defaultShipping === "PENDING"
            ? "Order received at Jai Unisex Salon"
            : "Completed at salon counter",
        source: input.source,
      },
    });
  });

  await Promise.all([
    refreshMonthlyStatsCache(),
    publishEvent("ORDER_PAID", {
      orderId: order.id,
      customerName: order.customerName,
      total: order.total,
      paymentMethod: order.paymentMethod,
      source: order.source,
    }),
  ]);

  return order;
}

export async function getDailyCashBox(dateStr?: string) {
  const targetDate = dateStr || new Date().toISOString().split("T")[0];
  const dayStart = new Date(`${targetDate}T00:00:00.000Z`);
  const dayEnd = new Date(`${targetDate}T23:59:59.999Z`);

  const [entry, dayOrders] = await Promise.all([
    prismaWrite.cashBoxEntry.upsert({
      where: { date: targetDate },
      update: {},
      create: {
        date: targetDate,
        openingCash: 1000,
        notes: "Daily cash drawer initialized",
      },
    }),
    prismaRead.order.findMany({
      where: {
        createdAt: { gte: dayStart, lte: dayEnd },
        paymentStatus: "PAID",
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  let cashSales = 0;
  let upiSales = 0;
  let cardSales = 0;

  for (const o of dayOrders) {
    const pm = o.paymentMethod.toUpperCase();
    if (pm === "CASH") cashSales += o.total;
    else if (pm === "CARD") cardSales += o.total;
    else upiSales += o.total;
  }

  const expectedCashInDrawer = entry.openingCash + cashSales;
  const variance =
    entry.countedCash !== null && entry.countedCash !== undefined
      ? entry.countedCash - expectedCashInDrawer
      : null;

  return {
    date: targetDate,
    openingCash: entry.openingCash,
    countedCash: entry.countedCash,
    expectedCashInDrawer,
    variance,
    cashSales,
    upiSales,
    cardSales,
    totalDaySales: cashSales + upiSales + cardSales,
    ordersCount: dayOrders.length,
    notes: entry.notes,
    closedBy: entry.closedBy,
    updatedAt: entry.updatedAt.toISOString(),
  };
}

export async function updateDailyCashBox(rawInput: unknown) {
  const input = cashBoxUpdateSchema.parse(rawInput);
  const targetDate = input.date || new Date().toISOString().split("T")[0];

  await prismaWrite.cashBoxEntry.upsert({
    where: { date: targetDate },
    update: {
      ...(input.openingCash !== undefined ? { openingCash: input.openingCash } : {}),
      ...(input.countedCash !== undefined ? { countedCash: input.countedCash } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
      ...(input.closedBy !== undefined ? { closedBy: input.closedBy } : {}),
    },
    create: {
      date: targetDate,
      openingCash: input.openingCash ?? 1000,
      countedCash: input.countedCash ?? null,
      notes: input.notes ?? null,
      closedBy: input.closedBy ?? null,
    },
  });

  return getDailyCashBox(targetDate);
}
