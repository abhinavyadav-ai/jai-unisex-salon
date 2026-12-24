import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  SESSION_COOKIE_NAME,
  getActiveCameraPin,
  verifySessionToken,
} from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 0. Welcome (/welcome): redirect returning customers directly to /
  // Note: Root (/) returns 200 SSR directly (zero redirect chain for crawlers & first-time guests).
  if (pathname === "/welcome") {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = token ? await verifySessionToken(token) : null;
    if (session && session.role === "CUSTOMER") {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  // 1. Protect POST /api/crowd with X-CAMERA-SECRET or valid ADMIN session
  if (pathname === "/api/crowd" && request.method === "POST") {
    const providedSecret = request.headers.get("x-camera-secret");
    const expectedSecret = await getActiveCameraPin();

    if (providedSecret && providedSecret === expectedSecret) {
      return NextResponse.next();
    }

    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = token ? await verifySessionToken(token) : null;
    if (session && session.role === "ADMIN") {
      return NextResponse.next();
    }

    return NextResponse.json(
      { error: "Forbidden: valid X-CAMERA-SECRET or Admin session required" },
      { status: 403 }
    );
  }

  // 2. Strict Admin-Only Lockout on /admin, /api/admin/*, /api/pos/*, /api/settings/*
  const isAdminPage = pathname.startsWith("/admin");
  const isAdminApi =
    pathname.startsWith("/api/admin") ||
    pathname.startsWith("/api/pos") ||
    pathname.startsWith("/api/settings");

  if (isAdminPage || isAdminApi) {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = token ? await verifySessionToken(token) : null;

    if (!session || session.role !== "ADMIN") {
      if (isAdminApi) {
        return NextResponse.json(
          { error: "Forbidden: Admin access required" },
          { status: 403 }
        );
      }
      // Redirect non-admins directly to customer home so /admin remains hidden
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/welcome",
    "/admin/:path*",
    "/api/admin/:path*",
    "/api/pos/:path*",
    "/api/settings/:path*",
    "/api/crowd",
  ],
};
