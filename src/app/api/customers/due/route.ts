import { NextResponse, connection } from "next/server";
import { logCrash } from "@/lib/crashLogger";
import { listDueCustomers } from "@/modules/crm-growth/service";

export async function GET() {
  await connection();
  try {
    const customers = await listDueCustomers();
    return NextResponse.json({
      customers,
      count: customers.length,
    });
  } catch (error) {
    await logCrash({
      source: "GET /api/customers/due",
      route: "/api/customers/due",
      error,
    });
    return NextResponse.json(
      { error: "Failed to load due customers" },
      { status: 500 }
    );
  }
}
