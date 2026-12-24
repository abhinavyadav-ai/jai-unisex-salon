import { NextResponse, connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { logCrash } from "@/lib/crashLogger";
import { getUnifiedAdminStats } from "@/lib/analyticsEngine";

export type { MonthlyUnifiedItem as MonthlyBreakdownItem } from "@/lib/analyticsEngine";

export async function GET(request: Request) {
  await connection();
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const paramA = searchParams.get("monthA")?.trim();
    const paramB = searchParams.get("monthB")?.trim();

    const unified = await getUnifiedAdminStats({
      monthA: paramA,
      monthB: paramB,
    });

    return NextResponse.json({
      months: unified.months,
      today: unified.today,
      month: unified.month,
      thisMonthVsLastMonth: unified.thisMonthVsLastMonth,
      comparison: unified.comparison,
    });
  } catch (error) {
    await logCrash({
      source: "GET /api/admin/analytics/monthly",
      route: "/api/admin/analytics/monthly",
      error,
    });
    return NextResponse.json(
      { error: "Failed to load monthly comparison analytics" },
      { status: 500 }
    );
  }
}
