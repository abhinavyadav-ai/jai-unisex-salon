import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  getServerSession,
  getSessionCookieOptions,
} from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rateLimit";

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "auth-logout", 10);
  if (limited) return limited;

  const session = await getServerSession();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(
    SESSION_COOKIE_NAME,
    "",
    getSessionCookieOptions(request, 0, session?.role ?? "CUSTOMER")
  );
  return res;
}
