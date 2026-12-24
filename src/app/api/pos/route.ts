import { NextResponse, connection } from "next/server";
import { z } from "zod";
import {
  createOrder,
  getDailyCashBox,
  listOrders,
  updateDailyCashBox,
} from "@/modules/billing-pos/service";
import { logCrash } from "@/lib/crashLogger";
import { getClientIp, logAdminAudit, requireAdmin } from "@/lib/auth";

export async function GET(request: Request) {
  await connection();
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date") ?? undefined;

  try {
    const [cashBox, orders] = await Promise.all([
      getDailyCashBox(date),
      listOrders(),
    ]);
    return NextResponse.json({ cashBox, orders });
  } catch (error) {
    await logCrash({ source: "GET /api/pos", route: "/api/pos", error });
    return NextResponse.json(
      { error: "Failed to load POS drawer" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    if (body && body.action === "reconcile") {
      const cashBox = await updateDailyCashBox(body);
      await logAdminAudit({
        action: "CASH_BOX_RECONCILED",
        adminEmail: auth.user.email,
        ip: getClientIp(request),
        details: `Date ${cashBox.date}`,
      });
      return NextResponse.json({ cashBox });
    }
    const order = await createOrder({
      ...body,
      customerName: body?.customerName?.trim() || "Walk-in Customer",
      source: "OFFLINE",
    });
    await logAdminAudit({
      action: "POS_SALE_COMPLETED",
      adminEmail: auth.user.email,
      ip: getClientIp(request),
      details: `Order ${order.id} (${order.invoiceNumber}) ₹${order.total} ${order.paymentMethod}`,
    });
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid POS request", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({ source: "POST /api/pos", route: "/api/pos", error });
    return NextResponse.json(
      { error: "POS operation failed" },
      { status: 500 }
    );
  }
}
