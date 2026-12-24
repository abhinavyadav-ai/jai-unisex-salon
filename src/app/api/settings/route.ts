import { NextResponse, connection } from "next/server";
import { z } from "zod";
import { getClientIp, logAdminAudit, requireAdmin } from "@/lib/auth";
import { logCrash } from "@/lib/crashLogger";
import { getSettings, updateSettings } from "@/modules/crm-growth/service";

export async function GET() {
  await connection();
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const settings = await getSettings();
    return NextResponse.json({ settings });
  } catch (error) {
    await logCrash({
      source: "GET /api/settings",
      route: "/api/settings",
      error,
    });
    return NextResponse.json(
      { error: "Failed to load settings" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const settings = await updateSettings(body);
    await logAdminAudit({
      action: "SETTINGS_UPDATED",
      adminEmail: auth.user.email,
      ip: getClientIp(request),
      details: `HappyHour ${settings.happyHourDiscount}%`,
    });
    return NextResponse.json({ settings });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid settings payload", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "PATCH /api/settings",
      route: "/api/settings",
      error,
    });
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
}
