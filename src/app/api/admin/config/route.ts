import { NextResponse, connection } from "next/server";
import { z } from "zod";
import { getClientIp, requireAdmin } from "@/lib/auth";
import { logCrash } from "@/lib/crashLogger";
import { getSalonConfig, updateSalonConfig } from "@/modules/config/service";

export async function GET() {
  await connection();
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const config = await getSalonConfig();
    return NextResponse.json({ config });
  } catch (error) {
    await logCrash({
      source: "GET /api/admin/config",
      route: "/api/admin/config",
      error,
    });
    return NextResponse.json(
      { error: "Failed to load config" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const config = await updateSalonConfig(body, {
      adminEmail: auth.user.email,
      ip: getClientIp(request),
    });
    return NextResponse.json({ config });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid salon configuration", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "PATCH /api/admin/config",
      route: "/api/admin/config",
      error,
    });
    return NextResponse.json(
      { error: "Failed to save salon config" },
      { status: 500 }
    );
  }
}
