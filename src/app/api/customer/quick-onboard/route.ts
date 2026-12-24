import { NextResponse } from "next/server";
import { z } from "zod";
import { prismaRead, prismaWrite } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
  signSessionToken,
} from "@/lib/auth";
import { formatTenDigitPhone } from "@/lib/customerSession";
import { enforceRateLimit } from "@/lib/rateLimit";
import { logCrash } from "@/lib/crashLogger";

const quickOnboardSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(80),
  phone: z.string().trim().min(10, "Enter a valid 10-digit phone number").max(20),
});

function generateUniqueReferral(name: string): string {
  const prefix =
    name
      .replace(/[^a-zA-Z]/g, "")
      .toUpperCase()
      .slice(0, 5) || "JAI";
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}${rand}`;
}

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "quick-onboard", 15);
  if (limited) return limited;

  try {
    const body = await request.json();
    const input = quickOnboardSchema.parse(body);

    const formattedPhone = formatTenDigitPhone(input.phone);
    if (!formattedPhone) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    const rawDigits = formattedPhone.replace(/\D/g, "").slice(-10);

    // Match formatted (+91 XXXXX XXXXX), raw 10-digit, or any formatting with the same last 10 digits
    let customer = await prismaRead.customer.findFirst({
      where: {
        OR: [
          { phone: formattedPhone },
          { phone: rawDigits },
          { phone: `+91${rawDigits}` },
        ],
      },
    });

    if (!customer) {
      const candidates = await prismaRead.customer.findMany({
        where: { phone: { endsWith: rawDigits.slice(-5) } },
      });
      customer =
        candidates.find(
          (c) => c.phone.replace(/\D/g, "").slice(-10) === rawDigits
        ) ?? null;
    }

    let isNew = false;

    if (customer) {
      customer = await prismaWrite.customer.update({
        where: { id: customer.id },
        data: {
          lastVisitAt: new Date(),
        },
      });
    } else {
      isNew = true;
      let referralCode = generateUniqueReferral(input.name);
      const conflict = await prismaRead.customer.findUnique({
        where: { referralCode },
      });
      if (conflict) {
        referralCode = `${referralCode.slice(0, 4)}${Date.now().toString().slice(-4)}`;
      }

      customer = await prismaWrite.customer.create({
        data: {
          name: input.name,
          phone: formattedPhone,
          birthMonth: new Date().getMonth() + 1,
          referralCode,
          avatarUrl: "/images/avatar-user.jpg",
          gender: "Prefer not to say",
          loyaltyPoints: 0,
        },
      });
    }

    // Strictly force role: "CUSTOMER" — never read role from body
    const token = await signSessionToken({
      sub: customer.id,
      email: customer.email || `${rawDigits}@guest.jaiunisex.com`,
      name: customer.name,
      phone: customer.phone,
      role: "CUSTOMER",
      tokenVersion: 0,
    });

    const response = NextResponse.json(
      { customer, isNew },
      { status: isNew ? 201 : 200 }
    );

    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions(request, undefined, "CUSTOMER")
    );

    return response;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message || "Invalid name or phone", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "POST /api/customer/quick-onboard",
      route: "/api/customer/quick-onboard",
      error,
    });
    return NextResponse.json(
      { error: "Could not sign you in. Please try again." },
      { status: 500 }
    );
  }
}
