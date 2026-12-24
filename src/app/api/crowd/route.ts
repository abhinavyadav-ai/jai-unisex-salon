import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit } from "@/lib/rateLimit";
import { logCrash } from "@/lib/crashLogger";
import { getCrowdStatus, updateCrowdStatus } from "@/modules/crowd-ai/service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeHistory = searchParams.get("history") === "1";

  try {
    const data = await getCrowdStatus(includeHistory);
    return NextResponse.json(data);
  } catch (error) {
    await logCrash({ source: "GET /api/crowd", route: "/api/crowd", error });
    return NextResponse.json(
      { error: "Failed to fetch crowd status" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "crowd-post", 30);
  if (limited) return limited;

  try {
    const body = await request.json();
    const result = await updateCrowdStatus(body);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid crowd payload", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({ source: "POST /api/crowd", route: "/api/crowd", error });
    return NextResponse.json(
      { error: "Failed to update crowd status" },
      { status: 500 }
    );
  }
}
