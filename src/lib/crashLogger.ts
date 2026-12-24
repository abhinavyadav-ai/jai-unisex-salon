import { prismaWrite } from "@/lib/db";

export type CrashSeverity = "ERROR" | "FATAL" | "WARN";

export async function logCrash(params: {
  source: string;
  route?: string;
  error: unknown;
  severity?: CrashSeverity;
  context?: Record<string, unknown>;
}) {
  const message =
    params.error instanceof Error
      ? params.error.message
      : typeof params.error === "string"
      ? params.error
      : "Unknown runtime error";
  const stack =
    params.error instanceof Error ? params.error.stack ?? null : null;

  // Sentry-ready hook if SENTRY_DSN is configured in production
  if (process.env.SENTRY_DSN) {
    console.error("[Sentry-Ready]", params.source, message);
  }

  try {
    await prismaWrite.crashLog.create({
      data: {
        source: params.source,
        route: params.route ?? null,
        message: message.slice(0, 1000),
        stack: stack ? stack.slice(0, 4000) : null,
        contextJson: params.context ? JSON.stringify(params.context) : null,
        severity: params.severity ?? "ERROR",
      },
    });
  } catch (dbErr) {
    console.error("Failed to persist CrashLog:", dbErr, message);
  }
}
