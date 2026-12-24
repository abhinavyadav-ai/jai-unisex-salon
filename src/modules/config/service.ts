import { z } from "zod";
import { prismaRead, prismaWrite } from "@/lib/db";
import { getCached, invalidateCache } from "@/lib/cache";
import { logAdminAudit } from "@/lib/auth";
import { normalizeConfigTime24, parseTimeToMinutes } from "@/lib/salonHours";

export interface UpsellItem {
  id: string;
  name: string;
  price: number;
  subtitle: string;
}

export interface SalonConfigDTO {
  id: string;
  salonName: string;
  tagline: string;
  welcomeHeadline: string;
  logoUrl: string;
  welcomeHeroImage: string;
  promoBannerEnabled: boolean;
  promoBannerText: string;
  promoBannerImage: string;
  accentColor: string;
  phone: string;
  whatsappNumber: string;
  address: string;
  openingTime: string;
  closingTime: string;
  googleReviewUrl: string;
  categories: string[];
  upsells: UpsellItem[];
  happyHourEnabled: boolean;
  happyHourDiscount: number;
  happyHourThreshold: number;
  vipEnabled: boolean;
  vipPrice: number;
  vipPerks: string;
  referralEnabled: boolean;
  referralAmount: number;
  birthdayEnabled: boolean;
  birthdayDiscount: number;
  autoCancelMins: number;
  advanceAbove: number;
  requireAdvance: boolean;
  founderName: string;
  founderRole: string;
  founderBio: string;
  founderYearsExp: number;
}

export const DEFAULT_CATEGORIES = [
  "All",
  "Hair & Beard",
  "Facial & Skin",
  "Hair Spa & Colour",
  "Ladies & Unisex",
  "Combos",
];

export const DEFAULT_UPSELLS: UpsellItem[] = [
  {
    id: "addon-wash",
    name: "Hair Wash & Conditioning",
    price: 30,
    subtitle: "Scalp refresh & blow-dry (10 mins)",
  },
  {
    id: "addon-beard",
    name: "Beard Trim & Styling",
    price: 40,
    subtitle: "Precision shaping & razor line (15 mins)",
  },
  {
    id: "addon-face",
    name: "Face Massage",
    price: 100,
    subtitle: "Pressure-point cream massage (20 mins)",
  },
];

export const updateSalonConfigSchema = z.object({
  salonName: z.string().min(2).max(80).optional(),
  tagline: z.string().min(2).max(160).optional(),
  welcomeHeadline: z.string().min(2).max(120).optional(),
  logoUrl: z.string().min(1).max(300000).optional(),
  welcomeHeroImage: z.string().min(1).max(300000).optional(),
  promoBannerEnabled: z.boolean().optional(),
  promoBannerText: z.string().min(2).max(120).optional(),
  promoBannerImage: z.string().min(1).max(300000).optional(),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Accent color must be a hex color like #F96D24")
    .optional(),
  phone: z.string().min(5).max(32).optional(),
  whatsappNumber: z.string().min(5).max(32).optional(),
  address: z.string().min(3).max(240).optional(),
  openingTime: z
    .string()
    .min(3)
    .max(32)
    .refine((v) => parseTimeToMinutes(v) !== null, "Invalid opening time")
    .optional(),
  closingTime: z
    .string()
    .min(3)
    .max(32)
    .refine((v) => parseTimeToMinutes(v) !== null, "Invalid closing time")
    .optional(),
  googleReviewUrl: z.string().url().optional(),
  categories: z.array(z.string().min(1).max(40)).min(1).max(12).optional(),
  upsells: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1).max(80),
        price: z.number().int().min(0).max(50000),
        subtitle: z.string().min(1).max(140),
      })
    )
    .max(10)
    .optional(),
  happyHourEnabled: z.boolean().optional(),
  happyHourDiscount: z.number().int().min(1).max(80).optional(),
  happyHourThreshold: z.number().int().min(0).max(20).optional(),
  vipEnabled: z.boolean().optional(),
  vipPrice: z.number().int().min(1).max(50000).optional(),
  vipPerks: z.string().min(3).max(240).optional(),
  referralEnabled: z.boolean().optional(),
  referralAmount: z.number().int().min(0).max(5000).optional(),
  birthdayEnabled: z.boolean().optional(),
  birthdayDiscount: z.number().int().min(1).max(80).optional(),
  autoCancelMins: z.number().int().min(5).max(120).optional(),
  advanceAbove: z.number().int().min(0).max(50000).optional(),
  requireAdvance: z.boolean().optional(),
  founderName: z.string().min(2).max(80).optional(),
  founderRole: z.string().min(2).max(80).optional(),
  founderBio: z.string().min(10).max(400).optional(),
  founderYearsExp: z.number().int().min(1).max(60).optional(),
});

function parseJsonSafe<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function getSalonConfig(): Promise<SalonConfigDTO> {
  const { data } = await getCached<SalonConfigDTO>("salon:config", 300, async () => {
    const row = await prismaWrite.salonConfig.upsert({
      where: { id: "default" },
      update: {},
      create: {
        id: "default",
      },
    });

    return {
      id: row.id,
      salonName: row.salonName,
      tagline: row.tagline,
      welcomeHeadline: row.welcomeHeadline,
      logoUrl: row.logoUrl,
      welcomeHeroImage: row.welcomeHeroImage,
      promoBannerEnabled: row.promoBannerEnabled,
      promoBannerText: row.promoBannerText,
      promoBannerImage: row.promoBannerImage,
      accentColor: row.accentColor,
      phone: row.phone,
      whatsappNumber: row.whatsappNumber,
      address: row.address,
      openingTime: row.openingTime,
      closingTime: row.closingTime,
      googleReviewUrl: row.googleReviewUrl,
      categories: parseJsonSafe<string[]>(row.categoriesJson, DEFAULT_CATEGORIES),
      upsells: parseJsonSafe<UpsellItem[]>(row.upsellsJson, DEFAULT_UPSELLS),
      happyHourEnabled: row.happyHourEnabled,
      happyHourDiscount: row.happyHourDiscount,
      happyHourThreshold: row.happyHourThreshold,
      vipEnabled: row.vipEnabled,
      vipPrice: row.vipPrice,
      vipPerks: row.vipPerks,
      referralEnabled: row.referralEnabled,
      referralAmount: row.referralAmount,
      birthdayEnabled: row.birthdayEnabled,
      birthdayDiscount: row.birthdayDiscount,
      autoCancelMins: row.autoCancelMins,
      advanceAbove: row.advanceAbove,
      requireAdvance: row.requireAdvance,
      founderName: row.founderName,
      founderRole: row.founderRole,
      founderBio: row.founderBio,
      founderYearsExp: row.founderYearsExp,
    };
  });

  return data;
}

export async function updateSalonConfig(
  rawInput: unknown,
  audit?: { adminEmail: string; ip: string }
): Promise<SalonConfigDTO> {
  const input = updateSalonConfigSchema.parse(rawInput);

  await prismaWrite.salonConfig.upsert({
    where: { id: "default" },
    update: {
      ...(input.salonName !== undefined ? { salonName: input.salonName } : {}),
      ...(input.tagline !== undefined ? { tagline: input.tagline } : {}),
      ...(input.welcomeHeadline !== undefined
        ? { welcomeHeadline: input.welcomeHeadline }
        : {}),
      ...(input.logoUrl !== undefined ? { logoUrl: input.logoUrl } : {}),
      ...(input.welcomeHeroImage !== undefined
        ? { welcomeHeroImage: input.welcomeHeroImage }
        : {}),
      ...(input.promoBannerEnabled !== undefined
        ? { promoBannerEnabled: input.promoBannerEnabled }
        : {}),
      ...(input.promoBannerText !== undefined
        ? { promoBannerText: input.promoBannerText }
        : {}),
      ...(input.promoBannerImage !== undefined
        ? { promoBannerImage: input.promoBannerImage }
        : {}),
      ...(input.accentColor !== undefined ? { accentColor: input.accentColor } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.whatsappNumber !== undefined
        ? { whatsappNumber: input.whatsappNumber }
        : {}),
      ...(input.address !== undefined ? { address: input.address } : {}),
      ...(input.openingTime !== undefined
        ? { openingTime: normalizeConfigTime24(input.openingTime, "07:00") }
        : {}),
      ...(input.closingTime !== undefined
        ? { closingTime: normalizeConfigTime24(input.closingTime, "21:00") }
        : {}),
      ...(input.googleReviewUrl !== undefined
        ? { googleReviewUrl: input.googleReviewUrl }
        : {}),
      ...(input.categories !== undefined
        ? { categoriesJson: JSON.stringify(input.categories) }
        : {}),
      ...(input.upsells !== undefined
        ? { upsellsJson: JSON.stringify(input.upsells) }
        : {}),
      ...(input.happyHourEnabled !== undefined
        ? { happyHourEnabled: input.happyHourEnabled }
        : {}),
      ...(input.happyHourDiscount !== undefined
        ? { happyHourDiscount: input.happyHourDiscount }
        : {}),
      ...(input.happyHourThreshold !== undefined
        ? { happyHourThreshold: input.happyHourThreshold }
        : {}),
      ...(input.vipEnabled !== undefined ? { vipEnabled: input.vipEnabled } : {}),
      ...(input.vipPrice !== undefined ? { vipPrice: input.vipPrice } : {}),
      ...(input.vipPerks !== undefined ? { vipPerks: input.vipPerks } : {}),
      ...(input.referralEnabled !== undefined
        ? { referralEnabled: input.referralEnabled }
        : {}),
      ...(input.referralAmount !== undefined
        ? { referralAmount: input.referralAmount }
        : {}),
      ...(input.birthdayEnabled !== undefined
        ? { birthdayEnabled: input.birthdayEnabled }
        : {}),
      ...(input.birthdayDiscount !== undefined
        ? { birthdayDiscount: input.birthdayDiscount }
        : {}),
      ...(input.autoCancelMins !== undefined
        ? { autoCancelMins: input.autoCancelMins }
        : {}),
      ...(input.advanceAbove !== undefined
        ? { advanceAbove: input.advanceAbove }
        : {}),
      ...(input.requireAdvance !== undefined
        ? { requireAdvance: input.requireAdvance }
        : {}),
      ...(input.founderName !== undefined
        ? { founderName: input.founderName }
        : {}),
      ...(input.founderRole !== undefined
        ? { founderRole: input.founderRole }
        : {}),
      ...(input.founderBio !== undefined
        ? { founderBio: input.founderBio }
        : {}),
      ...(input.founderYearsExp !== undefined
        ? { founderYearsExp: input.founderYearsExp }
        : {}),
    },
    create: {
      id: "default",
    },
  });

  if (
    input.googleReviewUrl !== undefined ||
    input.happyHourDiscount !== undefined
  ) {
    await prismaWrite.salonSettings.upsert({
      where: { id: "default" },
      update: {
        ...(input.googleReviewUrl !== undefined
          ? { googleReviewUrl: input.googleReviewUrl }
          : {}),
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

  if (input.salonName !== undefined) {
    await prismaWrite.specialist.updateMany({
      data: { shopName: input.salonName },
    });
  }

  await invalidateCache([
    "salon:config",
    "catalog:specialists",
    "catalog:products",
    "catalog:combos",
  ]);

  if (audit) {
    await logAdminAudit({
      action: "SALON_CONFIG_UPDATED",
      adminEmail: audit.adminEmail,
      ip: audit.ip,
      details: Object.keys(input).join(", "),
    });
  }

  // Bypass stale read replica race by reading fresh config from SqlCache/origin
  const row = await prismaRead.salonConfig.findUnique({ where: { id: "default" } });
  if (!row) return getSalonConfig();
  return getSalonConfig();
}
