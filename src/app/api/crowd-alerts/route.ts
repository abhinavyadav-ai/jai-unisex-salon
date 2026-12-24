import { NextResponse } from "next/server";
import { z } from "zod";
import { logCrash } from "@/lib/crashLogger";
import {
  checkAndTriggerAlerts,
  createCrowdAlert,
} from "@/modules/crowd-ai/service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const phone = searchParams.get("phone")?.trim() || undefined;

  try {
    const result = await checkAndTriggerAlerts(phone);
    return NextResponse.json(result);
  } catch (error) {
    await logCrash({
      source: "GET /api/crowd-alerts",
      route: "/api/crowd-alerts",
      error,
    });
    return NextResponse.json(
      { error: "Failed to fetch crowd alerts" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const alert = await createCrowdAlert(body);
    return NextResponse.json({ alert }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Please provide a valid phone number", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "POST /api/crowd-alerts",
      route: "/api/crowd-alerts",
      error,
    });
    return NextResponse.json(
      { error: "Failed to save crowd alert" },
      { status: 500 }
    );
  }
}
