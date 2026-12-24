import { NextResponse } from "next/server";
import { z } from "zod";
import { logCrash } from "@/lib/crashLogger";
import {
  activateVipMembership,
  getOrCreateCustomerByPhone,
} from "@/modules/crm-growth/service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const phone = searchParams.get("phone")?.trim() || "+91 98765 43210";

  try {
    const customer = await getOrCreateCustomerByPhone(phone);
    return NextResponse.json({ customer });
  } catch (error) {
    await logCrash({ source: "GET /api/vip", route: "/api/vip", error });
    return NextResponse.json(
      { error: "Failed to load VIP status" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const customer = await activateVipMembership(body);
    return NextResponse.json({ customer }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid VIP payload", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({ source: "POST /api/vip", route: "/api/vip", error });
    return NextResponse.json(
      { error: "Failed to activate VIP membership" },
      { status: 500 }
    );
  }
}
