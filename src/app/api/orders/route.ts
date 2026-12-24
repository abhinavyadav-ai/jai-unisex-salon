import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit } from "@/lib/rateLimit";
import { logCrash } from "@/lib/crashLogger";
import { createOrder, listOrders } from "@/modules/billing-pos/service";
import { getOrdersByCustomerPhone } from "@/modules/inventory-shipping/service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const phone = searchParams.get("phone")?.trim();

  try {
    const orders = phone
      ? await getOrdersByCustomerPhone(phone)
      : await listOrders();
    return NextResponse.json({ orders });
  } catch (error) {
    await logCrash({ source: "GET /api/orders", route: "/api/orders", error });
    return NextResponse.json(
      { error: "Failed to fetch orders" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "orders-post", 15);
  if (limited) return limited;

  try {
    const body = await request.json();
    const order = await createOrder(body);
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid order payload", issues: error.issues },
        { status: 400 }
      );
    }
    if (error instanceof Error && error.message === "NO_VALID_ITEMS") {
      return NextResponse.json(
        { error: "No valid products or services in order" },
        { status: 400 }
      );
    }
    await logCrash({ source: "POST /api/orders", route: "/api/orders", error });
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    );
  }
}
