import { NextResponse } from "next/server";
import { logCrash } from "@/lib/crashLogger";
import { listSpecialists } from "@/modules/booking/service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const search = searchParams.get("search");
  const favoritesOnly = searchParams.get("favorites") === "1";

  try {
    const specialists = await listSpecialists({
      category,
      search,
      favoritesOnly,
    });

    return NextResponse.json(
      { specialists },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    );
  } catch (error) {
    await logCrash({
      source: "GET /api/specialists",
      route: "/api/specialists",
      error,
    });
    return NextResponse.json(
      { error: "Failed to fetch specialists" },
      { status: 500 }
    );
  }
}
