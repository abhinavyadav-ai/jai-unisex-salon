import { NextResponse, connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { logCrash } from "@/lib/crashLogger";
import { getUnifiedAdminStats } from "@/lib/analyticsEngine";

export async function GET(request: Request) {
  await connection();
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const monthA = searchParams.get("monthA")?.trim();
    const monthB = searchParams.get("monthB")?.trim();

    const stats = await getUnifiedAdminStats({ monthA, monthB });
    return NextResponse.json(stats);
  } catch (error) {
    await logCrash({
      source: "GET /api/admin/stats",
      route: "/api/admin/stats",
      error,
    });
    return NextResponse.json(
      { error: "Failed to load unified admin stats" },
      { status: 500 }
    );
  }
}
