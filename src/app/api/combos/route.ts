import { NextResponse, connection } from "next/server";
import { logCrash } from "@/lib/crashLogger";
import { listCombos } from "@/modules/booking/service";

export async function GET() {
  await connection();
  try {
    const combos = await listCombos();
    return NextResponse.json(
      { combos },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    );
  } catch (error) {
    await logCrash({ source: "GET /api/combos", route: "/api/combos", error });
    return NextResponse.json(
      { error: "Failed to load combo packages" },
      { status: 500 }
    );
  }
}
