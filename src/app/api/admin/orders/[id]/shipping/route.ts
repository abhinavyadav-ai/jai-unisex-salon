import { NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, logAdminAudit, requireAdmin } from "@/lib/auth";
import { logCrash } from "@/lib/crashLogger";
import { updateOrderShipping } from "@/modules/inventory-shipping/service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const order = await updateOrderShipping(id, body);
    await logAdminAudit({
      action: "ORDER_SHIPPING_UPDATED",
      adminEmail: auth.user.email,
      ip: getClientIp(request),
      details: `Order ${id} -> ${order.shippingStatus}`,
    });
    return NextResponse.json({ order });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid shipping status", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "PATCH /api/admin/orders/[id]/shipping",
      route: "/api/admin/orders/[id]/shipping",
      error,
    });
    return NextResponse.json(
      { error: "Failed to update shipping status" },
      { status: 500 }
    );
  }
}
