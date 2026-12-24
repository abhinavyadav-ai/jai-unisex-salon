import { z } from "zod";
import { prismaRead, prismaWrite } from "@/lib/db";
import { refreshMonthlyStatsCache } from "@/lib/cache";
import { publishEvent } from "@/lib/eventBus";
import { getSalonConfig, updateSalonConfig } from "@/modules/config/service";

export const updateCustomerSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  phone: z.string().min(7).max(24).optional(),
  email: z.string().email().or(z.literal("")).optional(),
  avatarUrl: z.string().min(1).max(300000).optional(),
  gender: z.enum(["Male", "Female", "Other", "Prefer not to say"]).optional(),
  birthMonth: z.number().int().min(1).max(12).optional(),
  preferredSpecialistId: z.string().max(60).nullable().optional(),
  groomingNotes: z.string().max(300).nullable().optional(),
  deliveryAddress: z.string().max(300).nullable().optional(),
});

export const activateVipSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  phone: z.string().min(7).max(24).optional(),
  paymentMethod: z.enum(["UPI", "Cash", "Card"]).default("UPI"),
});

export const updateSettingsSchema = z.object({
  googleReviewUrl: z.string().url().optional(),
  happyHourDiscount: z.number().int().min(5).max(75).optional(),
});

function makeReferralCode(name: string): string {
  const prefix =
    name
      .replace(/[^a-zA-Z]/g, "")
      .toUpperCase()
      .slice(0, 5) || "SALON";
  return `${prefix}${Math.floor(100 + Math.random() * 900)}`;
}

export async function getOrCreateCustomerByPhone(phone: string) {
  const cleanPhone = phone.trim() || "+91 98765 43210";
  const existing = await prismaRead.customer.findUnique({
    where: { phone: cleanPhone },
  });
  if (existing) return existing;

  return prismaWrite.customer.create({
    data: {
      name: "Aarav Sharma",
      phone: cleanPhone,
      birthMonth: new Date().getMonth() + 1,
      referralCode: makeReferralCode("SALON"),
    },
  });
}

export async function updateCustomerProfile(
  rawInput: unknown,
  customerId?: string
) {
  const input = updateCustomerSchema.parse(rawInput);
  const cleanPhone = input.phone?.trim();
  const cleanName = input.name?.trim();

  const updateFields = {
    ...(cleanName ? { name: cleanName } : {}),
    ...(cleanPhone ? { phone: cleanPhone } : {}),
    ...(input.email !== undefined
      ? { email: input.email.trim() || null }
      : {}),
    ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
    ...(input.gender !== undefined ? { gender: input.gender } : {}),
    ...(input.birthMonth ? { birthMonth: input.birthMonth } : {}),
    ...(input.preferredSpecialistId !== undefined
      ? { preferredSpecialistId: input.preferredSpecialistId || null }
      : {}),
    ...(input.groomingNotes !== undefined
      ? { groomingNotes: input.groomingNotes?.trim() || null }
      : {}),
    ...(input.deliveryAddress !== undefined
      ? { deliveryAddress: input.deliveryAddress?.trim() || null }
      : {}),
  };

  if (customerId) {
    const byId = await prismaRead.customer.findUnique({
      where: { id: customerId },
    });
    if (byId) {
      return prismaWrite.customer.update({
        where: { id: customerId },
        data: updateFields,
      });
    }
  }

  const targetPhone = cleanPhone || "+91 98765 43210";
  const targetName = cleanName || "Aarav Sharma";
  const existing = await prismaRead.customer.findUnique({
    where: { phone: targetPhone },
  });
  if (existing) {
    return prismaWrite.customer.update({
      where: { phone: targetPhone },
      data: updateFields,
    });
  }

  return prismaWrite.customer.create({
    data: {
      name: targetName,
      phone: targetPhone,
      email: input.email?.trim() || null,
      avatarUrl: input.avatarUrl || "/images/avatar-user.jpg",
      gender: input.gender || "Prefer not to say",
      birthMonth: input.birthMonth ?? new Date().getMonth() + 1,
      preferredSpecialistId: input.preferredSpecialistId || null,
      groomingNotes: input.groomingNotes?.trim() || null,
      deliveryAddress: input.deliveryAddress?.trim() || null,
      referralCode: makeReferralCode(targetName),
    },
  });
}

export async function activateVipMembership(rawInput: unknown) {
  const input = activateVipSchema.parse(rawInput);
  const phone = input.phone?.trim() || "+91 98765 43210";
  const name = input.name?.trim() || "Aarav Sharma";
  const vipExpiresAt = new Date(Date.now() + 30 * 86400 * 1000);
  const config = await getSalonConfig();
  const vipPrice = config.vipPrice || 299;

  const customer = await prismaWrite.$transaction(async (tx) => {
    const existing = await tx.customer.findUnique({ where: { phone } });
    const updatedCustomer = existing
      ? await tx.customer.update({
          where: { phone },
          data: {
            name,
            isVipMember: true,
            vipExpiresAt,
            lastVisitAt: new Date(),
          },
        })
      : await tx.customer.create({
          data: {
            name,
            phone,
            birthMonth: new Date().getMonth() + 1,
            referralCode: makeReferralCode(name),
            isVipMember: true,
            vipExpiresAt,
          },
        });

    await tx.order.create({
      data: {
        customerName: name,
        customerPhone: phone,
        itemsJson: JSON.stringify([
          {
            id: "vip-pass-monthly",
            name: `${config.salonName} VIP Pass (₹${vipPrice}/mo)`,
            type: "membership",
            price: vipPrice,
            qty: 1,
          },
        ]),
        subtotal: vipPrice,
        discount: 0,
        total: vipPrice,
        paymentMethod: input.paymentMethod,
        paymentStatus: "PAID",
        shippingStatus: "PICKUP",
        source: "PWA_SHOP",
      },
    });

    return updatedCustomer;
  });

  await Promise.all([
    refreshMonthlyStatsCache(),
    publishEvent("ORDER_PAID", {
      type: "VIP_MEMBERSHIP",
      customerName: name,
      total: vipPrice,
    }),
  ]);

  return customer;
}

export async function listDueCustomers() {
  const cutoff = new Date(Date.now() - 30 * 86400 * 1000);
  return prismaRead.customer.findMany({
    where: { lastVisitAt: { lt: cutoff } },
    orderBy: { lastVisitAt: "asc" },
  });
}

export async function getSettings() {
  return prismaWrite.salonSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      googleReviewUrl: "https://g.page/r/jai-unisex-salon/review",
      happyHourDiscount: 20,
    },
  });
}

export async function updateSettings(rawInput: unknown) {
  const input = updateSettingsSchema.parse(rawInput);
  await updateSalonConfig({
    ...(input.googleReviewUrl ? { googleReviewUrl: input.googleReviewUrl } : {}),
    ...(input.happyHourDiscount !== undefined
      ? { happyHourDiscount: input.happyHourDiscount }
      : {}),
  });
  return prismaWrite.salonSettings.upsert({
    where: { id: "default" },
    update: {
      ...(input.googleReviewUrl ? { googleReviewUrl: input.googleReviewUrl } : {}),
      ...(input.happyHourDiscount !== undefined
        ? { happyHourDiscount: input.happyHourDiscount }
        : {}),
    },
    create: {
      id: "default",
      googleReviewUrl:
        input.googleReviewUrl ?? "https://g.page/r/jai-unisex-salon/review",
      happyHourDiscount: input.happyHourDiscount ?? 20,
    },
  });
}
