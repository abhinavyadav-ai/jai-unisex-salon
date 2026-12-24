import { NextResponse } from "next/server";
import { z } from "zod";
import { prismaWrite } from "@/lib/db";
import { getClientIp, logAdminAudit, requireAdmin } from "@/lib/auth";
import { invalidateCache } from "@/lib/cache";
import { logCrash } from "@/lib/crashLogger";

const updateServiceSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  serviceName: z.string().min(2).max(100).optional(),
  category: z.string().min(2).max(60).optional(),
  price: z.number().int().min(1).max(100000).optional(),
  duration: z.string().min(2).max(40).optional(),
  rating: z.number().min(1).max(5).optional(),
  image: z.string().min(1).max(300000).optional(),
  bio: z.string().min(2).max(500).optional(),
  experience: z.string().min(1).max(40).optional(),
  workingHours: z.string().min(3).max(60).optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
  isVisible: z.boolean().optional(),
  lookbookJson: z.string().optional(),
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
    const input = updateServiceSchema.parse(body);

    const service = await prismaWrite.specialist.update({
      where: { id },
      data: input,
    });

    await Promise.all([
      invalidateCache(["catalog:specialists"]),
      logAdminAudit({
        action: "SERVICE_UPDATED",
        adminEmail: auth.user.email,
        ip: getClientIp(request),
        details: `${service.serviceName} (${id})`,
      }),
    ]);

    return NextResponse.json({ service });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid service update", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "PATCH /api/admin/services/[id]",
      route: "/api/admin/services/[id]",
      error,
    });
    return NextResponse.json(
      { error: "Failed to update service" },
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
    await prismaWrite.specialist.delete({ where: { id } });

    await Promise.all([
      invalidateCache(["catalog:specialists"]),
      logAdminAudit({
        action: "SERVICE_DELETED",
        adminEmail: auth.user.email,
        ip: getClientIp(request),
        details: `Deleted specialist/service ${id}`,
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    await logCrash({
      source: "DELETE /api/admin/services/[id]",
      route: "/api/admin/services/[id]",
      error,
    });
    return NextResponse.json(
      { error: "Failed to delete service" },
      { status: 500 }
    );
  }
}
