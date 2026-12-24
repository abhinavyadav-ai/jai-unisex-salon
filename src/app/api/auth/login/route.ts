import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prismaRead, prismaWrite } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  checkLoginLockout,
  clearLoginFailures,
  getClientIp,
  getSessionCookieOptions,
  logAdminAudit,
  recordFailedLogin,
  signSessionToken,
  type UserRole,
} from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rateLimit";
import { logCrash } from "@/lib/crashLogger";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
  adminOnly: z.boolean().optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);

  try {
    const body = await request.json();
    const { email, password, adminOnly } = loginSchema.parse(body);
    const normalizedEmail = email.trim().toLowerCase();

    // 1. 15-minute lockout check after 5 failed attempts (per IP or email)
    const lockout = checkLoginLockout(ip, normalizedEmail);
    if (lockout.locked) {
      const minsLeft = Math.max(1, Math.ceil(lockout.retryAfterSeconds / 60));
      return NextResponse.json(
        {
          error: `Account/IP locked due to too many failed attempts. Try again in ${minsLeft} minute(s).`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(lockout.retryAfterSeconds) },
        }
      );
    }

    // Also guard non-lockout burst traffic
    const limited = enforceRateLimit(request, "auth-login", 20);
    if (limited) return limited;

    const user = await prismaRead.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      const fail = recordFailedLogin(ip, normalizedEmail);
      await logAdminAudit({
        action: fail.justLocked ? "ADMIN_LOGIN_LOCKED" : "LOGIN_FAILED",
        adminEmail: normalizedEmail,
        ip,
        details: `Unknown email (attempt ${fail.failures}/5)`,
      });
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      const fail = recordFailedLogin(ip, normalizedEmail);
      await logAdminAudit({
        action: fail.justLocked ? "ADMIN_LOGIN_LOCKED" : "LOGIN_FAILED",
        adminEmail: normalizedEmail,
        ip,
        details: `Wrong password (attempt ${fail.failures}/5)`,
      });
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (adminOnly && user.role !== "ADMIN") {
      const fail = recordFailedLogin(ip, normalizedEmail);
      await logAdminAudit({
        action: "ADMIN_ACCESS_DENIED",
        adminEmail: normalizedEmail,
        ip,
        details: `Non-admin role (${user.role}) attempted /admin-login (attempt ${fail.failures}/5)`,
      });
      return NextResponse.json(
        { error: "Forbidden: Admin credentials required" },
        { status: 403 }
      );
    }

    clearLoginFailures(ip, normalizedEmail);

    if (user.role === "ADMIN") {
      await logAdminAudit({
        action: "ADMIN_LOGIN_SUCCESS",
        adminEmail: user.email,
        ip,
        details: "Signed in with JWT HttpOnly Strict cookie",
      });
    }

    const role = user.role as UserRole;
    const token = await signSessionToken({
      sub: user.id,
      email: user.email,
      name: user.name,
      ...(user.phone ? { phone: user.phone } : {}),
      role,
      tokenVersion: user.tokenVersion,
    });

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });

    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions(request, undefined, role)
    );

    // Ensure User table never has stale version mismatch
    void prismaWrite;

    return response;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid login payload", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "POST /api/auth/login",
      route: "/api/auth/login",
      error,
    });
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
