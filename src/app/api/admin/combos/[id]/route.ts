import { NextResponse } from "next/server";
import { z } from "zod";
import { prismaWrite } from "@/lib/db";
import { getClientIp, logAdminAudit, requireAdmin } from "@/lib/auth";
import { invalidateCache } from "@/lib/cache";
import { logCrash } from "@/lib/crashLogger";

const updateComboSchema = z.object({
  title: z.string().min(2).max(100).optional(),
  description: z.string().min(2).max(400).optional(),
  price: z.number().int().min(1).max(100000).optional(),
  originalPrice: z.number().int().min(1).max(100000).optional(),
  imageUrl: z.string().min(1).max(300000).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const input = updateComboSchema.parse(body);

    const combo = await prismaWrite.comboPackage.update({
      where: { id },
      data: input,
    });

    await Promise.all([
      invalidateCache(["catalog:combos"]),
      logAdminAudit({
        action: "COMBO_UPDATED",
        adminEmail: auth.user.email,
        ip: getClientIp(request),
        details: `${combo.title} (₹${combo.price})`,
      }),
    ]);

    return NextResponse.json({ combo });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid combo update", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "PATCH /api/admin/combos/[id]",
      route: "/api/admin/combos/[id]",
      error,
    });
    return NextResponse.json(
      { error: "Failed to update combo" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    await prismaWrite.comboPackage.delete({ where: { id } });

    await Promise.all([
      invalidateCache(["catalog:combos"]),
      logAdminAudit({
        action: "COMBO_DELETED",
        adminEmail: auth.user.email,
        ip: getClientIp(request),
        details: `Deleted combo ${id}`,
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    await logCrash({
      source: "DELETE /api/admin/combos/[id]",
      route: "/api/admin/combos/[id]",
      error,
    });
    return NextResponse.json(
      { error: "Failed to delete combo" },
      { status: 500 }
    );
  }
}
