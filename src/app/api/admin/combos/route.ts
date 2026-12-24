import { NextResponse } from "next/server";
import { z } from "zod";
import { prismaWrite } from "@/lib/db";
import { getClientIp, logAdminAudit, requireAdmin } from "@/lib/auth";
import { invalidateCache } from "@/lib/cache";
import { logCrash } from "@/lib/crashLogger";

const comboSchema = z.object({
  title: z.string().min(2).max(100),
  description: z.string().min(2).max(400),
  price: z.number().int().min(1).max(100000),
  originalPrice: z.number().int().min(1).max(100000),
  imageUrl: z.string().min(1).max(300000).default("/images/promo-banner.jpg"),
});

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const input = comboSchema.parse(body);

    const combo = await prismaWrite.comboPackage.create({
      data: {
        id: `combo-${Date.now()}`,
        ...input,
      },
    });

    await Promise.all([
      invalidateCache(["catalog:combos"]),
      logAdminAudit({
        action: "COMBO_CREATED",
        adminEmail: auth.user.email,
        ip: getClientIp(request),
        details: `${combo.title} (₹${combo.price})`,
      }),
    ]);

    return NextResponse.json({ combo }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid combo payload", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "POST /api/admin/combos",
      route: "/api/admin/combos",
      error,
    });
    return NextResponse.json(
      { error: "Failed to create combo" },
      { status: 500 }
    );
  }
}
