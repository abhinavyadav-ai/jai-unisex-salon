import { NextResponse } from "next/server";
import { z } from "zod";
import { getActiveCameraPin } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rateLimit";

const pinSchema = z.object({
  pin: z.string().min(1).max(120),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "camera-pin", 10);
  if (limited) return limited;

  try {
    const body = await request.json();
    const { pin } = pinSchema.parse(body);
    const expected = await getActiveCameraPin();

    if (pin.trim() !== expected) {
      return NextResponse.json(
        { ok: false, error: "Invalid Camera PIN" },
        { status: 403 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "PIN is required" },
      { status: 400 }
    );
  }
}
