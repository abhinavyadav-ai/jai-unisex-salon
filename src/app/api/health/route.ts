import { NextResponse, connection } from "next/server";
import { prismaRead, prismaWrite } from "@/lib/db";
import { cacheStatusSummary } from "@/lib/cache";
import { computeCrowdSummary } from "@/lib/crowd";

export async function GET() {
  await connection();
  const start = performance.now();

  try {
    const [, crowdState, pendingEvents, recentCrashes] = await Promise.all([
      prismaRead.$queryRaw`SELECT 1`,
      prismaRead.crowdState.findUnique({ where: { id: "live" } }),
      prismaRead.eventLog.count({ where: { status: "PENDING" } }),
      prismaRead.crashLog.count({
        where: {
          createdAt: { gte: new Date(Date.now() - 24 * 3600 * 1000) },
        },
      }),
    ]);

    const writeStart = performance.now();
    await prismaWrite.$queryRaw`SELECT 1`;
    const dbReadLatencyMs = Math.round(performance.now() - start);
    const dbWriteLatencyMs = Math.round(performance.now() - writeStart);

    const crowd = crowdState ? computeCrowdSummary(crowdState) : null;

    return NextResponse.json({
      status: "healthy",
      salon: "Jai Unisex Salon",
      timestamp: new Date().toISOString(),
      db: {
        readLatencyMs: dbReadLatencyMs,
        writeLatencyMs: dbWriteLatencyMs,
        replicated:
          Boolean(process.env.DATABASE_READ_URL) &&
          process.env.DATABASE_READ_URL !== process.env.DATABASE_URL,
      },
      cache: cacheStatusSummary(),
      camera: {
        status: crowd?.cameraStatus ?? "STANDBY",
        waiting: crowd?.waiting ?? 0,
        updatedAt: crowd?.updatedAt ?? null,
      },
      outbox: {
        pendingEvents,
      },
      crashesLast24h: recentCrashes,
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "degraded",
        error: error instanceof Error ? error.message : "Health check failed",
      },
      { status: 500 }
    );
  }
}
