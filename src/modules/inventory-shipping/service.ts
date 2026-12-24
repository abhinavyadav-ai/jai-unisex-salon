import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prismaRead, prismaWrite } from "@/lib/db";
import { getCached, invalidateCache, refreshMonthlyStatsCache } from "@/lib/cache";
import { publishEvent } from "@/lib/eventBus";

export const updateShippingSchema = z.object({
  shippingStatus: z.enum([
    "PICKUP",
    "PENDING",
    "PACKED",
    "SHIPPED",
    "DELIVERED",
  ]),
  paymentStatus: z.enum(["PAID", "PENDING", "REFUNDED"]).optional(),
  trackingNote: z.string().max(240).optional(),
});

export async function listProducts(search?: string | null) {
  const { data: products } = await getCached("catalog:products", 60, async () =>
    prismaRead.product.findMany({ orderBy: { id: "asc" } })
  );

  if (!search?.trim()) return products;
  const q = search.trim().toLowerCase();
  return products.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
  );
}

export async function decrementProductStock(
  tx: Prisma.TransactionClient,
  productId: string,
  qty: number
) {
  const updated = await tx.product.update({
    where: { id: productId },
    data: { stock: { decrement: qty } },
  });

  await invalidateCache(["catalog:products"]);

  if (updated.stock <= 5) {
    void publishEvent("STOCK_LOW", {
      productId: updated.id,
      name: updated.name,
      remainingStock: updated.stock,
    });
  }
  return updated;
}

export async function updateOrderShipping(orderId: string, rawInput: unknown) {
  const input = updateShippingSchema.parse(rawInput);

  const updated = await prismaWrite.order.update({
    where: { id: orderId },
    data: {
      shippingStatus: input.shippingStatus,
      ...(input.paymentStatus !== undefined
        ? { paymentStatus: input.paymentStatus }
        : {}),
      ...(input.trackingNote !== undefined
        ? { trackingNote: input.trackingNote }
        : {}),
    },
  });

  await refreshMonthlyStatsCache();
  return updated;
}

export async function getOrdersByCustomerPhone(phone: string) {
  return prismaRead.order.findMany({
    where: { customerPhone: phone },
    orderBy: { createdAt: "desc" },
    take: 10,
  });
}
