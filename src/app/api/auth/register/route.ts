import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prismaRead, prismaWrite } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
  signSessionToken,
} from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rateLimit";
import { logCrash } from "@/lib/crashLogger";

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().min(7).max(24).optional(),
  password: z.string().min(6).max(100),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "auth-register", 5);
  if (limited) return limited;

  try {
    const body = await request.json();
    const input = registerSchema.parse(body);
    const normalizedEmail = input.email.trim().toLowerCase();

    const existing = await prismaRead.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(input.password, 10);

    // Customer signup ALWAYS forces role: "CUSTOMER" (ignores any role field in request body)
    const user = await prismaWrite.user.create({
      data: {
        name: input.name.trim(),
        email: normalizedEmail,
        phone: input.phone?.trim() || null,
        passwordHash,
        role: "CUSTOMER",
        tokenVersion: 0,
      },
    });

    const token = await signSessionToken({
      sub: user.id,
      email: user.email,
      name: user.name,
      ...(user.phone ? { phone: user.phone } : {}),
      role: "CUSTOMER",
      tokenVersion: user.tokenVersion,
    });

    const res = NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: "CUSTOMER",
        },
      },
      { status: 201 }
    );

    res.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions(request, undefined, "CUSTOMER")
    );

    return res;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid signup payload", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "POST /api/auth/register",
      route: "/api/auth/register",
      error,
    });
    return NextResponse.json(
      { error: "Failed to register customer" },
      { status: 500 }
    );
  }
}
