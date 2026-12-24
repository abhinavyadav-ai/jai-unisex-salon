import { z } from "zod";
import { prismaRead, prismaWrite } from "@/lib/db";
import { computeCrowdSummary, type CrowdSummary } from "@/lib/crowd";
import { broadcastCrowdUpdate, publishEvent } from "@/lib/eventBus";

export const updateCrowdSchema = z.object({
  rawCount: z.number().int().min(0).max(500).optional(),
  staffCount: z.number().int().min(0).max(100).optional(),
  manualOverride: z.boolean().optional(),
  overrideWaiting: z.number().int().min(0).max(500).optional(),
  cameraActive: z.boolean().optional(),
});

export const createCrowdAlertSchema = z.object({
  phone: z.string().min(7).max(24),
});

export async function getOrCreateCrowdState() {
  return prismaWrite.crowdState.upsert({
    where: { id: "live" },
    update: {},
    create: {
      id: "live",
      rawCount: 4,
      staffCount: 2,
      manualOverride: false,
      overrideWaiting: 2,
      cameraActive: false,
    },
  });
}

export async function getCrowdStatus(includeHistory = false): Promise<
  CrowdSummary & {
    logs?: Array<{
      id: string;
      rawCount: number;
      waiting: number;
      recordedAt: Date;
    }>;
  }
> {
  const state = await getOrCreateCrowdState();
  const summary = computeCrowdSummary(state);

  if (!includeHistory) return summary;

  const logs = await prismaRead.crowdLog.findMany({
    orderBy: { recordedAt: "desc" },
    take: 24,
  });

  return {
    ...summary,
    logs: logs.reverse(),
  };
}

export async function updateCrowdStatus(rawInput: unknown) {
  const input = updateCrowdSchema.parse(rawInput);
  const previous = await getOrCreateCrowdState();
  const prevSummary = computeCrowdSummary(previous);

  const updated = await prismaWrite.crowdState.update({
    where: { id: "live" },
    data: {
      ...(input.rawCount !== undefined ? { rawCount: input.rawCount } : {}),
      ...(input.staffCount !== undefined ? { staffCount: input.staffCount } : {}),
      ...(input.manualOverride !== undefined
        ? { manualOverride: input.manualOverride }
        : {}),
      ...(input.overrideWaiting !== undefined
        ? { overrideWaiting: input.overrideWaiting }
        : {}),
      ...(input.cameraActive !== undefined
        ? { cameraActive: input.cameraActive }
        : {}),
    },
  });

  const summary = computeCrowdSummary(updated);

  const lastLog = await prismaRead.crowdLog.findFirst({
    orderBy: { recordedAt: "desc" },
  });
  const shouldLog =
    !lastLog ||
    lastLog.rawCount !== updated.rawCount ||
    lastLog.waiting !== summary.waiting ||
    Date.now() - new Date(lastLog.recordedAt).getTime() > 120_000;

  if (shouldLog) {
    await prismaWrite.crowdLog.create({
      data: {
        rawCount: updated.rawCount,
        waiting: summary.waiting,
      },
    });
  }

  // Emit CROWD_LOW outbox event when transitioning into Low Crowd (<= 3)
  if (summary.waiting <= 3 && prevSummary.waiting > 3) {
    await publishEvent("CROWD_LOW", {
      waiting: summary.waiting,
      rawCount: summary.rawCount,
      estWaitMinutes: summary.estWaitMinutes,
    });
  }

  broadcastCrowdUpdate(summary);

  const pendingAlertsCount =
    summary.waiting <= 3
      ? await prismaRead.crowdAlert.count({ where: { notified: false } })
      : 0;

  return {
    ...summary,
    pendingAlertsCount,
  };
}

export async function checkAndTriggerAlerts(phone?: string) {
  const alerts = await prismaRead.crowdAlert.findMany({
    where: phone ? { phone } : undefined,
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  const state = await getOrCreateCrowdState();
  const summary = computeCrowdSummary(state);

  const unnotified = alerts.filter((a) => !a.notified);
  let triggered: typeof alerts = [];

  if (summary.waiting <= 3 && unnotified.length > 0) {
    await prismaWrite.crowdAlert.updateMany({
      where: { id: { in: unnotified.map((a) => a.id) } },
      data: { notified: true },
    });
    triggered = unnotified.map((a) => ({ ...a, notified: true }));
  }

  return { alerts, triggered, waiting: summary.waiting };
}

export async function createCrowdAlert(rawInput: unknown) {
  const input = createCrowdAlertSchema.parse(rawInput);
  return prismaWrite.crowdAlert.create({
    data: {
      phone: input.phone.trim(),
      notified: false,
    },
  });
}
