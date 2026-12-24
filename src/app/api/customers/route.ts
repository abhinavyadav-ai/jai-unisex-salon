import { NextResponse } from "next/server";
import { z } from "zod";
import { logCrash } from "@/lib/crashLogger";
import {
  getOrCreateCustomerByPhone,
  updateCustomerProfile,
} from "@/modules/crm-growth/service";

import { prismaRead } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const phone = searchParams.get("phone")?.trim() || "+91 98765 43210";
  const checkOnly = searchParams.get("checkOnly") === "1";

  try {
    if (checkOnly) {
      const customer = await prismaRead.customer.findUnique({
        where: { phone },
        select: {
          id: true,
          phone: true,
          noShowCount: true,
          isBlocked: true,
        },
      });
      return NextResponse.json({ customer });
    }
    const customer = await getOrCreateCustomerByPhone(phone);
    return NextResponse.json({ customer });
  } catch (error) {
    await logCrash({
      source: "GET /api/customers",
      route: "/api/customers",
      error,
    });
    return NextResponse.json(
      { error: "Failed to fetch customer" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const customer = await updateCustomerProfile(body);
    return NextResponse.json({ customer });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid customer payload", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "PATCH /api/customers",
      route: "/api/customers",
      error,
    });
    return NextResponse.json(
      { error: "Failed to update customer profile" },
      { status: 500 }
    );
  }
}
