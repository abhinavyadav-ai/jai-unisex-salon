import { z } from "zod";
import { prismaRead, prismaWrite } from "@/lib/db";
import { getCached, invalidateCache } from "@/lib/cache";
import { getClientIp, logAdminAudit } from "@/lib/auth";

export interface StyleDesignDTO {
  id: string;
  name: string;
  category: "HAIRCUT" | "BEARD";
  imageUrl: string;
  barberNotes: string;
  faceShape: string;
  linkedServicePrice: number;
  isTrending: boolean;
  sortOrder: number;
}

export const createStyleDesignSchema = z.object({
  name: z.string().min(2).max(100),
  category: z.enum(["HAIRCUT", "BEARD"]),
  imageUrl: z.string().min(1).max(300000),
  barberNotes: z.string().min(3).max(300),
  faceShape: z.string().min(2).max(80),
  linkedServicePrice: z.number().int().min(10).max(10000).optional(),
  isTrending: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(500).optional(),
});

export const updateStyleDesignSchema = createStyleDesignSchema.partial();

export async function listStyleDesigns(filters?: {
  category?: string | null;
  faceShape?: string | null;
  trendingOnly?: boolean;
}) {
  const { data } = await getCached("catalog:styles", 60, async () => {
    const rows = await prismaRead.styleDesign.findMany({
      orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
    });
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category === "BEARD" ? "BEARD" : "HAIRCUT",
      imageUrl: r.imageUrl,
      barberNotes: r.barberNotes,
      faceShape: r.faceShape,
      linkedServicePrice: r.linkedServicePrice,
      isTrending: r.isTrending,
      sortOrder: r.sortOrder,
    })) as StyleDesignDTO[];
  });

  let result = data;
  if (
    filters?.category &&
    (filters.category === "HAIRCUT" || filters.category === "BEARD")
  ) {
    result = result.filter((s) => s.category === filters.category);
  }
  if (filters?.faceShape && filters.faceShape !== "All") {
    const q = filters.faceShape.toLowerCase();
    result = result.filter((s) => s.faceShape.toLowerCase().includes(q));
  }
  if (filters?.trendingOnly) {
    result = result.filter((s) => s.isTrending);
  }
  return result;
}

export async function createStyleDesign(
  rawInput: unknown,
  adminEmail: string,
  req: Request
) {
  const input = createStyleDesignSchema.parse(rawInput);
  const price =
    input.linkedServicePrice ?? (input.category === "BEARD" ? 40 : 60);

  const created = await prismaWrite.styleDesign.create({
    data: {
      name: input.name.trim(),
      category: input.category,
      imageUrl: input.imageUrl.trim(),
      barberNotes: input.barberNotes.trim(),
      faceShape: input.faceShape.trim(),
      linkedServicePrice: price,
      isTrending: input.isTrending ?? false,
      sortOrder: input.sortOrder ?? 50,
    },
  });

  await Promise.all([
    invalidateCache(["catalog:styles"]),
    logAdminAudit({
      action: "STYLE_DESIGN_CREATED",
      adminEmail,
      ip: getClientIp(req),
      details: `${created.name} (${created.category})`,
    }),
  ]);
  return created;
}

export async function updateStyleDesign(
  id: string,
  rawInput: unknown,
  adminEmail: string,
  req: Request
) {
  const input = updateStyleDesignSchema.parse(rawInput);
  const updated = await prismaWrite.styleDesign.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.imageUrl !== undefined
        ? { imageUrl: input.imageUrl.trim() }
        : {}),
      ...(input.barberNotes !== undefined
        ? { barberNotes: input.barberNotes.trim() }
        : {}),
      ...(input.faceShape !== undefined
        ? { faceShape: input.faceShape.trim() }
        : {}),
      ...(input.linkedServicePrice !== undefined
        ? { linkedServicePrice: input.linkedServicePrice }
        : {}),
      ...(input.isTrending !== undefined
        ? { isTrending: input.isTrending }
        : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
    },
  });

  await Promise.all([
    invalidateCache(["catalog:styles"]),
    logAdminAudit({
      action: "STYLE_DESIGN_UPDATED",
      adminEmail,
      ip: getClientIp(req),
      details: `${updated.name} (${id})`,
    }),
  ]);
  return updated;
}

export async function deleteStyleDesign(
  id: string,
  adminEmail: string,
  req: Request
) {
  await prismaWrite.styleDesign.delete({ where: { id } });
  await Promise.all([
    invalidateCache(["catalog:styles"]),
    logAdminAudit({
      action: "STYLE_DESIGN_DELETED",
      adminEmail,
      ip: getClientIp(req),
      details: id,
    }),
  ]);
}
