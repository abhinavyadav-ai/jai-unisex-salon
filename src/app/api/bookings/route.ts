import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit } from "@/lib/rateLimit";
import { logCrash } from "@/lib/crashLogger";
import { createBooking, listBookings } from "@/modules/booking/service";
import { getSalonConfig } from "@/modules/config/service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const phone = searchParams.get("phone")?.trim() || null;

  try {
    const bookings = await listBookings(status, phone);
    return NextResponse.json({ bookings });
  } catch (error) {
    await logCrash({
      source: "GET /api/bookings",
      route: "/api/bookings",
      error,
    });
    return NextResponse.json(
      { error: "Failed to fetch bookings" },
      { status: 500 }
    );
  }
}

function resolveRequestOrigin(request: Request): string {
  const fwdHost = request.headers.get("x-forwarded-host");
  const fwdProto = request.headers.get("x-forwarded-proto") || "https";
  if (fwdHost) {
    return `${fwdProto}://${fwdHost}`;
  }
  return process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
}

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "bookings-post", 15);
  if (limited) return limited;

  try {
    const body = await request.json();
    const { booking, ownerAlert, cancelUrl } = await createBooking(body, {
      baseOrigin: resolveRequestOrigin(request),
    });
    return NextResponse.json({ booking, ownerAlert, cancelUrl }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid booking details", issues: error.issues },
        { status: 400 }
      );
    }
    if (error instanceof Error && error.message === "CUSTOMER_BLOCKED") {
      const config = await getSalonConfig();
      return NextResponse.json(
        {
          error: "CUSTOMER_BLOCKED",
          message:
            "Online booking is restricted due to repeated missed appointments. Please call the salon to book.",
          salonPhone: config.phone,
        },
        { status: 403 }
      );
    }
    if (error instanceof Error && error.message === "INVALID_TIME_SLOT") {
      return NextResponse.json(
        { error: "INVALID_TIME_SLOT", message: "Please select a valid time slot." },
        { status: 400 }
      );
    }
    if (error instanceof Error && error.message === "OUTSIDE_SALON_HOURS") {
      const config = await getSalonConfig();
      return NextResponse.json(
        {
          error: "OUTSIDE_SALON_HOURS",
          message: `Bookings are only allowed within salon hours (${config.openingTime} – ${config.closingTime} IST).`,
        },
        { status: 400 }
      );
    }
    if (error instanceof Error && error.message === "PAST_TIME_SLOT") {
      return NextResponse.json(
        {
          error: "PAST_TIME_SLOT",
          message: "This time slot has already passed in IST. Please choose an upcoming slot.",
        },
        { status: 400 }
      );
    }
    if (error instanceof Error && error.message === "SLOT_ALREADY_BOOKED") {
      return NextResponse.json(
        {
          error: "SLOT_ALREADY_BOOKED",
          message: "This specialist slot is already booked. Please select another time.",
        },
        { status: 409 }
      );
    }
    if (error instanceof Error && error.message === "SPECIALIST_NOT_FOUND") {
      return NextResponse.json(
        { error: "Specialist not found" },
        { status: 404 }
      );
    }
    await logCrash({
      source: "POST /api/bookings",
      route: "/api/bookings",
      error,
    });
    return NextResponse.json(
      { error: "Failed to create booking" },
      { status: 500 }
    );
  }
}
