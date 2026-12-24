import { NextResponse } from "next/server";
import { z } from "zod";
import { logCrash } from "@/lib/crashLogger";

const crashSchema = z.object({
  source: z.string().min(1).max(120),
  route: z.string().max(200).optional(),
  message: z.string().min(1).max(1000),
  stack: z.string().max(4000).optional(),
  severity: z.enum(["ERROR", "FATAL", "WARN"]).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = crashSchema.parse(body);
    await logCrash({
      source: input.source,
      route: input.route,
      error: Object.assign(new Error(input.message), { stack: input.stack }),
      severity: input.severity ?? "ERROR",
    });
    return NextResponse.json({ logged: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid crash payload" }, { status: 400 });
  }
}
