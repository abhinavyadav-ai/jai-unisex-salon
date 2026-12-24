import { NextResponse, connection } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prismaRead, prismaWrite } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  getClientIp,
  getSessionCookieOptions,
  logAdminAudit,
  requireAdmin,
  setActiveCameraPin,
  signSessionToken,
} from "@/lib/auth";
import { logCrash } from "@/lib/crashLogger";

const securityActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("change_password"),
    currentPassword: z.string().min(4),
    newPassword: z.string().min(8).max(100),
  }),
  z.object({
    action: z.literal("set_camera_pin"),
    pin: z.string().trim().min(4).max(80),
  }),
  z.object({
    action: z.literal("logout_all"),
  }),
]);

export async function GET() {
  await connection();
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const auditLogs = await prismaRead.adminAuditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 40,
  });

  return NextResponse.json({ auditLogs });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const ip = getClientIp(request);

  try {
    const body = await request.json();
    const input = securityActionSchema.parse(body);

    if (input.action === "logout_all") {
      await prismaWrite.user.update({
        where: { id: auth.user.id },
        data: { tokenVersion: { increment: 1 } },
      });

      await logAdminAudit({
        action: "ADMIN_LOGOUT_ALL_DEVICES",
        adminEmail: auth.user.email,
        ip,
        details: "All active admin JWT sessions invalidated via tokenVersion bump",
      });

      const res = NextResponse.json({
        ok: true,
        message: "Logged out from all devices. Please sign in again.",
      });
      res.cookies.set(
        SESSION_COOKIE_NAME,
        "",
        getSessionCookieOptions(request, 0)
      );
      return res;
    }

    if (input.action === "set_camera_pin") {
      await setActiveCameraPin(input.pin);
      await logAdminAudit({
        action: "CAMERA_PIN_UPDATED",
        adminEmail: auth.user.email,
        ip,
        details: "Camera node security PIN rotated",
      });
      return NextResponse.json({
        ok: true,
        message: "Camera PIN updated for /camera node.",
      });
    }

    // Change password + rotate tokenVersion + issue fresh cookie for current session
    const fullUser = await prismaRead.user.findUnique({
      where: { id: auth.user.id },
    });
    if (!fullUser) {
      return NextResponse.json({ error: "Admin account not found" }, { status: 404 });
    }

    const matches = await bcrypt.compare(
      input.currentPassword,
      fullUser.passwordHash
    );
    if (!matches) {
      await logAdminAudit({
        action: "ADMIN_PASSWORD_CHANGE_FAILED",
        adminEmail: auth.user.email,
        ip,
        details: "Incorrect current password supplied",
      });
      return NextResponse.json(
        { error: "Current password is incorrect" },
        { status: 400 }
      );
    }

    const newHash = await bcrypt.hash(input.newPassword, 10);
    const updatedUser = await prismaWrite.user.update({
      where: { id: auth.user.id },
      data: {
        passwordHash: newHash,
        tokenVersion: { increment: 1 },
      },
    });

    await logAdminAudit({
      action: "ADMIN_PASSWORD_CHANGED",
      adminEmail: auth.user.email,
      ip,
      details: "Password rotated & older sessions revoked",
    });

    const newToken = await signSessionToken({
      sub: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      role: "ADMIN",
      tokenVersion: updatedUser.tokenVersion,
    });

    const res = NextResponse.json({
      ok: true,
      message: "Password updated and old sessions revoked.",
    });
    res.cookies.set(
      SESSION_COOKIE_NAME,
      newToken,
      getSessionCookieOptions(request)
    );
    return res;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid security request", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "POST /api/admin/security",
      route: "/api/admin/security",
      error,
    });
    return NextResponse.json(
      { error: "Security action failed" },
      { status: 500 }
    );
  }
}
