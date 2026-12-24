import { NextResponse, connection } from "next/server";
import { z } from "zod";
import {
  SESSION_COOKIE_NAME,
  getServerSession,
  getSessionCookieOptions,
  signSessionToken,
} from "@/lib/auth";
import { resolveCustomerFromSession } from "@/lib/customerSession";
import { logCrash } from "@/lib/crashLogger";
import { updateCustomerProfile } from "@/modules/crm-growth/service";

export async function GET() {
  await connection();
  try {
    const { hasActiveSession, customer } = await resolveCustomerFromSession();
    return NextResponse.json({ hasActiveSession, customer });
  } catch (error) {
    await logCrash({
      source: "GET /api/customer/profile",
      route: "/api/customer/profile",
      error,
    });
    return NextResponse.json(
      { error: "Failed to load customer profile" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession();
    const body = await request.json();

    // Update Customer using session sub (if customer) or phone lookup; ignore any role in body
    const updated = await updateCustomerProfile(
      body,
      session?.role === "CUSTOMER" ? session.sub : undefined
    );

    const response = NextResponse.json({ customer: updated });

    // Refresh HttpOnly JWT if this is a customer session so Home reflects updated Name/Phone immediately
    if (session && session.role === "CUSTOMER") {
      const digits = updated.phone.replace(/\D/g, "").slice(-10);
      const token = await signSessionToken({
        sub: updated.id,
        email: updated.email || `${digits}@guest.jaiunisex.com`,
        name: updated.name,
        phone: updated.phone,
        role: "CUSTOMER",
        tokenVersion: session.tokenVersion,
      });
      response.cookies.set(
        SESSION_COOKIE_NAME,
        token,
        getSessionCookieOptions(request, undefined, "CUSTOMER")
      );
    }

    return response;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message || "Invalid profile update", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "PATCH /api/customer/profile",
      route: "/api/customer/profile",
      error,
    });
    return NextResponse.json(
      { error: "Failed to update customer profile" },
      { status: 500 }
    );
  }
}
