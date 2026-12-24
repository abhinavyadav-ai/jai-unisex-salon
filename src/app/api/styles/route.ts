import { NextResponse, connection } from "next/server";
import { logCrash } from "@/lib/crashLogger";
import { listStyleDesigns } from "@/modules/styles/service";

export async function GET(request: Request) {
  await connection();
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category")?.toUpperCase() || null;
  const faceShape = searchParams.get("faceShape") || null;
  const trendingOnly = searchParams.get("trending") === "true";

  try {
    const styles = await listStyleDesigns({
      category,
      faceShape,
      trendingOnly,
    });
    return NextResponse.json({ styles });
  } catch (error) {
    await logCrash({
      source: "GET /api/styles",
      route: "/api/styles",
      error,
    });
    return NextResponse.json(
      { error: "Failed to load style designs" },
      { status: 500 }
    );
  }
}
