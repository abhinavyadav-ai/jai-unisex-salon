import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { logCrash } from "@/lib/crashLogger";
import { deleteBooking, updateBookingStatus } from "@/modules/booking/service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const updated = await updateBookingStatus(id, body);
    return NextResponse.json({ booking: updated });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid booking status", issues: error.issues },
        { status: 400 }
      );
    }
    if (error instanceof Error && error.message === "BOOKING_NOT_FOUND") {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    await logCrash({
      source: "PATCH /api/bookings/[id]",
      route: "/api/bookings/[id]",
      error,
    });
    return NextResponse.json(
      { error: "Failed to update booking" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    await deleteBooking(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    await logCrash({
      source: "DELETE /api/bookings/[id]",
      route: "/api/bookings/[id]",
      error,
    });
    return NextResponse.json(
      { error: "Failed to delete booking" },
      { status: 500 }
    );
  }
}
