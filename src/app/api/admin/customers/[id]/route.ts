import { NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, logAdminAudit, requireAdmin } from "@/lib/auth";
import { prismaRead, prismaWrite } from "@/lib/db";
import { logCrash } from "@/lib/crashLogger";

const patchCustomerAdminSchema = z.object({
  isBlocked: z.boolean(),
  resetNoShowCount: z.boolean().optional(),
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
    const input = patchCustomerAdminSchema.parse(body);

    const existing = await prismaRead.customer.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    const shouldResetNoShows =
      input.isBlocked === false && (input.resetNoShowCount ?? true);

    const updated = await prismaWrite.customer.update({
      where: { id },
      data: {
        isBlocked: input.isBlocked,
        ...(shouldResetNoShows ? { noShowCount: 0 } : {}),
      },
    });

    await logAdminAudit({
      action: input.isBlocked ? "CUSTOMER_BLOCKED" : "CUSTOMER_UNBLOCKED",
      adminEmail: auth.user.email,
      ip: getClientIp(request),
      details: `${updated.name} (${updated.phone}) -> isBlocked=${updated.isBlocked}, noShowCount=${updated.noShowCount}`,
    });

    return NextResponse.json({ customer: updated });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid payload", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "PATCH /api/admin/customers/[id]",
      route: "/api/admin/customers/[id]",
      error,
    });
    return NextResponse.json(
      { error: "Failed to update customer status" },
      { status: 500 }
    );
  }
}
