import { prismaWrite } from "@/lib/db";
import { logCrash } from "@/lib/crashLogger";

export type SalonEventType =
  | "BOOKING_CREATED"
  | "BOOKING_OWNER_ACTION"
  | "BOOKING_REMINDER_SENT"
  | "BOOKING_CANCELLED"
  | "BOOKING_AUTO_NO_SHOW"
  | "ORDER_PAID"
  | "CROWD_LOW"
  | "STOCK_LOW";

type EventListener = (event: {
  id: string;
  type: SalonEventType;
  payload: Record<string, unknown>;
  timestamp: string;
}) => void;

const globalBus = globalThis as unknown as {
  __salonEventListeners?: Set<EventListener>;
  __crowdStreamListeners?: Set<(crowd: unknown) => void>;
};

const listeners =
  globalBus.__salonEventListeners ?? new Set<EventListener>();
globalBus.__salonEventListeners = listeners;

const crowdListeners =
  globalBus.__crowdStreamListeners ?? new Set<(crowd: unknown) => void>();
globalBus.__crowdStreamListeners = crowdListeners;

export function subscribeEvents(fn: EventListener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function subscribeCrowdUpdates(fn: (crowd: unknown) => void): () => void {
  crowdListeners.add(fn);
  return () => crowdListeners.delete(fn);
}

export function broadcastCrowdUpdate(crowd: unknown) {
  for (const fn of crowdListeners) {
    try {
      fn(crowd);
    } catch {
      // ignore closed listener
    }
  }
}

async function deliverWithRetry(
  eventId: string,
  type: SalonEventType,
  payload: Record<string, unknown>
) {
  const maxAttempts = 3;
  let lastError: string | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      for (const listener of listeners) {
        listener({
          id: eventId,
          type,
          payload,
          timestamp: new Date().toISOString(),
        });
      }

      // Optional external webhook / crowd microservice bridge
      if (process.env.EVENT_WEBHOOK_URL) {
        const res = await fetch(process.env.EVENT_WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: eventId, type, payload }),
        });
        if (!res.ok) throw new Error(`Webhook HTTP ${res.status}`);
      }

      await prismaWrite.eventLog.update({
        where: { id: eventId },
        data: {
          status: "DELIVERED",
          attempts: attempt,
          processedAt: new Date(),
        },
      });
      return;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      await prismaWrite.eventLog
        .update({
          where: { id: eventId },
          data: { attempts: attempt, lastError },
        })
        .catch(() => {});

      if (attempt < maxAttempts) {
        // Exponential backoff: 150ms, 450ms
        await new Promise((r) => setTimeout(r, 150 * Math.pow(3, attempt - 1)));
      }
    }
  }

  await prismaWrite.eventLog
    .update({
      where: { id: eventId },
      data: { status: "FAILED", lastError },
    })
    .catch(() => {});

  await logCrash({
    source: "eventBus",
    error: lastError ?? "Event delivery failed after 3 attempts",
    severity: "WARN",
    context: { eventId, type },
  });
}

export async function publishEvent(
  type: SalonEventType,
  payload: Record<string, unknown>
) {
  const event = await prismaWrite.eventLog.create({
    data: {
      type,
      payloadJson: JSON.stringify(payload),
      status: "PENDING",
      attempts: 0,
    },
  });

  // Fire-and-forget outbox delivery with 3x retry backoff
  void deliverWithRetry(event.id, type, payload);
  return event;
}
