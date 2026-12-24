import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prismaRead, prismaWrite } from "@/lib/db";

export type UserRole = "ADMIN" | "STAFF" | "CUSTOMER";

export interface SessionPayload {
  sub: string;
  email: string;
  name: string;
  phone?: string;
  role: UserRole;
  tokenVersion: number;
}

export const SESSION_COOKIE_NAME = "jai_salon_session";
export const CUSTOMER_COOKIE_MAX_AGE = 60 * 60 * 24 * 90; // 90 days
export const ADMIN_COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function getSecretKey(): Uint8Array {
  const secret =
    process.env.JWT_SECRET || "jai-unisex-salon-prod-jwt-secret-2026";
  return new TextEncoder().encode(secret);
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip")?.trim() || "127.0.0.1";
}

export function getSessionCookieOptions(
  request: Request,
  maxAge?: number,
  role: UserRole = "ADMIN"
) {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const isHttps =
    forwardedProto === "https" ||
    request.url.startsWith("https://") ||
    process.env.FORCE_SECURE_COOKIE === "true";

  if (role === "CUSTOMER") {
    return {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: maxAge ?? CUSTOMER_COOKIE_MAX_AGE,
    };
  }

  return {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: isHttps,
    path: "/",
    maxAge: maxAge ?? ADMIN_COOKIE_MAX_AGE,
  };
}

export async function signSessionToken(
  payload: SessionPayload
): Promise<string> {
  const expiration = payload.role === "CUSTOMER" ? "90d" : "7d";
  return new SignJWT({
    email: payload.email,
    name: payload.name,
    ...(payload.phone ? { phone: payload.phone } : {}),
    role: payload.role,
    tokenVersion: payload.tokenVersion,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(expiration)
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.sub || !payload.email || !payload.role) return null;
    return {
      sub: payload.sub,
      email: String(payload.email),
      name: String(payload.name || payload.email),
      phone: payload.phone ? String(payload.phone) : undefined,
      role: String(payload.role) as UserRole,
      tokenVersion:
        typeof payload.tokenVersion === "number" ? payload.tokenVersion : 0,
    };
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionPayload | null> {
  try {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    return await verifySessionToken(token);
  } catch {
    return null;
  }
}

/**
 * Layer-3 server-side Admin check: verifies JWT signature, DB existence,
 * role === "ADMIN", and matching tokenVersion (for Logout All Devices).
 */
export async function requireAdmin() {
  const session = await getServerSession();
  if (!session || session.role !== "ADMIN") {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 }),
    };
  }

  const dbUser = await prismaRead.user.findUnique({
    where: { id: session.sub },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      tokenVersion: true,
    },
  });

  if (
    !dbUser ||
    dbUser.role !== "ADMIN" ||
    dbUser.tokenVersion !== session.tokenVersion
  ) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Forbidden: Session expired or revoked" }, { status: 403 }),
    };
  }

  return { ok: true as const, user: dbUser, session };
}

// ---------------------------------------------------------------------------
// 5 failed attempts -> 15-minute Admin login lockout (per IP + email)
// ---------------------------------------------------------------------------
interface LockoutEntry {
  failures: number;
  lockedUntil: number;
}

const MAX_ADMIN_FAILURES = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const lockoutStore = new Map<string, LockoutEntry>();

export function checkLoginLockout(ip: string, email: string): {
  locked: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const keys = [`ip:${ip}`, `email:${email.toLowerCase()}`];
  let maxLockedUntil = 0;

  for (const k of keys) {
    const entry = lockoutStore.get(k);
    if (entry && entry.lockedUntil > now) {
      maxLockedUntil = Math.max(maxLockedUntil, entry.lockedUntil);
    } else if (entry && entry.lockedUntil > 0 && entry.lockedUntil <= now) {
      lockoutStore.delete(k);
    }
  }

  if (maxLockedUntil > now) {
    return {
      locked: true,
      retryAfterSeconds: Math.ceil((maxLockedUntil - now) / 1000),
    };
  }
  return { locked: false, retryAfterSeconds: 0 };
}

export function recordFailedLogin(ip: string, email: string): {
  justLocked: boolean;
  failures: number;
} {
  const now = Date.now();
  const keys = [`ip:${ip}`, `email:${email.toLowerCase()}`];
  let maxFailures = 0;
  let justLocked = false;

  for (const k of keys) {
    const current = lockoutStore.get(k) || { failures: 0, lockedUntil: 0 };
    const nextFailures = current.failures + 1;
    const lockedUntil =
      nextFailures >= MAX_ADMIN_FAILURES ? now + LOCKOUT_DURATION_MS : 0;
    if (nextFailures >= MAX_ADMIN_FAILURES) justLocked = true;
    lockoutStore.set(k, { failures: nextFailures, lockedUntil });
    maxFailures = Math.max(maxFailures, nextFailures);
  }

  return { justLocked, failures: maxFailures };
}

export function clearLoginFailures(ip: string, email: string) {
  lockoutStore.delete(`ip:${ip}`);
  lockoutStore.delete(`email:${email.toLowerCase()}`);
}

export async function logAdminAudit(params: {
  action: string;
  adminEmail: string;
  ip: string;
  details?: string;
}) {
  try {
    await prismaWrite.adminAuditLog.create({
      data: {
        action: params.action,
        adminEmail: params.adminEmail,
        ip: params.ip,
        details: params.details ?? null,
      },
    });
  } catch (err) {
    console.error("[admin-audit] failed to write audit log:", err);
  }
}

export async function getActiveCameraPin(): Promise<string> {
  try {
    const cached = await prismaRead.sqlCache.findUnique({
      where: { key: "system:camera_pin" },
    });
    if (cached && cached.valueJson) {
      const parsed = JSON.parse(cached.valueJson) as { pin?: string };
      if (parsed.pin) return parsed.pin;
    }
  } catch {}
  return process.env.CAMERA_SECRET || "jai-camera-secret-2026";
}

export async function setActiveCameraPin(pin: string): Promise<void> {
  await prismaWrite.sqlCache.upsert({
    where: { key: "system:camera_pin" },
    update: {
      valueJson: JSON.stringify({ pin }),
      expiresAt: new Date("2099-01-01T00:00:00.000Z"),
    },
    create: {
      key: "system:camera_pin",
      valueJson: JSON.stringify({ pin }),
      expiresAt: new Date("2099-01-01T00:00:00.000Z"),
    },
  });
}
