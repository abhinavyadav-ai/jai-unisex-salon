import crypto from "node:crypto";
import { NextResponse, connection } from "next/server";
import { prismaRead, prismaWrite } from "@/lib/db";
import { logCrash } from "@/lib/crashLogger";
import { publishEvent } from "@/lib/eventBus";
import { refreshMonthlyStatsCache } from "@/lib/cache";
import { getSalonConfig } from "@/modules/config/service";
import {
  buildBookingCancelUrl,
  generateSignedCancelToken,
  sendCustomerReminder,
} from "@/lib/whatsapp";

function resolveRequestOrigin(request: Request): string {
  const fwdHost = request.headers.get("x-forwarded-host");
  const fwdProto = request.headers.get("x-forwarded-proto") || "https";
  if (fwdHost) {
    return `${fwdProto}://${fwdHost}`;
  }
  return process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
}

function isAuthorizedCron(request: Request): boolean {
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;

  const authHeader = request.headers.get("authorization") ?? "";
  const bearerToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const { searchParams } = new URL(request.url);
  const querySecret = searchParams.get("secret") ?? "";
  const candidate = bearerToken || querySecret;

  if (!candidate) return false;
  const a = Buffer.from(candidate, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Parses a booking's date ("YYYY-MM-DD") and timeSlot ("09:00", "14:30", or "09:00 AM")
 * in Asia/Kolkata (+05:30) and returns epoch milliseconds.
 */
function parseSlotEpochMs(dateStr: string, timeSlot: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const clean = timeSlot.trim().toUpperCase();
  const m = clean.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/);
  if (!m) return null;

  let hour = Number(m[1]);
  const minute = Number(m[2]);
  const ampm = m[3];

  if (ampm === "PM" && hour < 12) hour += 12;
  else if (ampm === "AM" && hour === 12) hour = 0;
  else if (!ampm && hour >= 1 && hour <= 6) hour += 12;

  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;

  const iso = `${dateStr}T${String(hour).padStart(2, "0")}:${String(
    minute
  ).padStart(2, "0")}:00+05:30`;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

async function runRemindersCron(request: Request) {
  await connection();

  if (!isAuthorizedCron(request)) {
    return NextResponse.json(
      { error: "Unauthorized: valid CRON_SECRET required" },
      { status: 401 }
    );
  }

  try {
    const nowMs = Date.now();
    const baseOrigin = resolveRequestOrigin(request);
    const [config, candidates] = await Promise.all([
      getSalonConfig(),
      prismaRead.booking.findMany({
        where: {
          status: { in: ["CONFIRMED", "Confirmed"] },
        },
        include: { specialist: true },
      }),
    ]);

    const autoCancelMins = config.autoCancelMins ?? 15;

    const due = candidates.filter((b) => {
      if (b.reminderSent) return false;
      const slotMs = parseSlotEpochMs(b.date, b.timeSlot);
      if (slotMs === null) return false;
      const diffMins = (slotMs - nowMs) / 60_000;
      return diffMins >= 8 && diffMins <= 15;
    });

    const autoNoShowDue = candidates.filter((b) => {
      if (b.arrivedAt) return false;
      const slotMs = parseSlotEpochMs(b.date, b.timeSlot);
      if (slotMs === null) return false;
      return nowMs >= slotMs + autoCancelMins * 60_000;
    });

    const processed: Array<{
      bookingId: string;
      customerName: string;
      date: string;
      timeSlot: string;
      channel: string;
      sent: boolean;
      waUrl: string;
      cancelUrl: string;
    }> = [];

    for (const b of due) {
      const cancelToken = b.cancelToken || generateSignedCancelToken();
      const cancelUrl = buildBookingCancelUrl(baseOrigin, cancelToken);

      const delivery = await sendCustomerReminder({
        customerName: b.customerName,
        customerPhone: b.customerPhone,
        serviceName: b.specialist.serviceName,
        specialistName: b.specialist.name,
        date: b.date,
        timeSlot: b.timeSlot,
        salonName: config.salonName,
        cancelUrl,
      });

      await prismaWrite.booking.update({
        where: { id: b.id },
        data: {
          reminderSent: true,
          ...(b.cancelToken ? {} : { cancelToken }),
        },
      });

      await publishEvent("BOOKING_REMINDER_SENT", {
        bookingId: b.id,
        customerName: b.customerName,
        customerPhone: b.customerPhone,
        serviceName: b.specialist.serviceName,
        date: b.date,
        timeSlot: b.timeSlot,
        channel: delivery.channel,
        sent: delivery.sent,
        waUrl: delivery.waUrl,
        cancelUrl,
      });

      processed.push({
        bookingId: b.id,
        customerName: b.customerName,
        date: b.date,
        timeSlot: b.timeSlot,
        channel: delivery.channel,
        sent: delivery.sent,
        waUrl: delivery.waUrl,
        cancelUrl,
      });
    }

    const autoNoShows: Array<{
      bookingId: string;
      customerName: string;
      customerPhone: string;
      date: string;
      timeSlot: string;
      noShowCount: number;
      isBlocked: boolean;
    }> = [];

    for (const b of autoNoShowDue) {
      const result = await prismaWrite.$transaction(async (tx) => {
        await tx.booking.update({
          where: { id: b.id },
          data: { status: "NO_SHOW" },
        });
        const cust = await tx.customer.findUnique({
          where: { phone: b.customerPhone },
        });
        if (!cust) {
          return { noShowCount: 1, isBlocked: false };
        }
        const nextCount = cust.noShowCount + 1;
        const shouldBlock = nextCount >= 2;
        await tx.customer.update({
          where: { id: cust.id },
          data: {
            noShowCount: nextCount,
            ...(shouldBlock ? { isBlocked: true } : {}),
          },
        });
        return {
          noShowCount: nextCount,
          isBlocked: cust.isBlocked || shouldBlock,
        };
      });

      await publishEvent("BOOKING_AUTO_NO_SHOW", {
        bookingId: b.id,
        customerName: b.customerName,
        customerPhone: b.customerPhone,
        date: b.date,
        timeSlot: b.timeSlot,
        noShowCount: result.noShowCount,
        isBlocked: result.isBlocked,
      });

      autoNoShows.push({
        bookingId: b.id,
        customerName: b.customerName,
        customerPhone: b.customerPhone,
        date: b.date,
        timeSlot: b.timeSlot,
        noShowCount: result.noShowCount,
        isBlocked: result.isBlocked,
      });
    }

    if (autoNoShows.length > 0) {
      await refreshMonthlyStatsCache();
    }

    return NextResponse.json({
      ok: true,
      checked: candidates.length,
      autoCancelMins,
      dueCount: due.length,
      reminders: processed,
      autoNoShowCount: autoNoShows.length,
      autoNoShows,
    });
  } catch (error) {
    await logCrash({
      source: "GET /api/cron/reminders",
      route: "/api/cron/reminders",
      error,
    });
    return NextResponse.json(
      { error: "Failed to run reminders cron" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  return runRemindersCron(request);
}

export async function POST(request: Request) {
  return runRemindersCron(request);
}
