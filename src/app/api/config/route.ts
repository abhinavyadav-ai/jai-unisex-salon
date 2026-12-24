import { NextResponse, connection } from "next/server";
import { logCrash } from "@/lib/crashLogger";
import { getSalonConfig } from "@/modules/config/service";

export async function GET() {
  await connection();
  try {
    const config = await getSalonConfig();
    return NextResponse.json(
      { config },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    );
  } catch (error) {
    await logCrash({ source: "GET /api/config", route: "/api/config", error });
    return NextResponse.json(
      { error: "Failed to load salon configuration" },
      { status: 500 }
    );
  }
}
