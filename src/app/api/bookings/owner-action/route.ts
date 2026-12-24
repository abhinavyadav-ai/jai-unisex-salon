import { NextResponse, connection } from "next/server";
import { z } from "zod";
import { prismaRead, prismaWrite } from "@/lib/db";
import { refreshMonthlyStatsCache } from "@/lib/cache";
import { publishEvent } from "@/lib/eventBus";
import { logCrash } from "@/lib/crashLogger";
import {
  buildBookingCancelUrl,
  generateSignedCancelToken,
  sendCustomerStatusNotification,
  verifySignedOwnerToken,
} from "@/lib/whatsapp";

const ownerActionQuerySchema = z.object({
  token: z.string().min(10).max(200),
  action: z.enum(["CONFIRMED", "REJECTED"]),
});

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderMobileStatusPage(opts: {
  title: string;
  badge: string;
  isPositive: boolean;
  subtitle: string;
  customerName?: string;
  customerPhone?: string;
  serviceName?: string;
  specialistName?: string;
  date?: string;
  timeSlot?: string;
  price?: number;
  waUrl?: string;
  autoSent?: boolean;
}) {
  const accent = opts.isPositive ? "#10B981" : "#EF4444";
  const pillBg = opts.isPositive ? "#ECFDF5" : "#FEF2F2";
  const pillText = opts.isPositive ? "#047857" : "#B91C1C";
  const icon = opts.isPositive ? "✅" : "❌";

  const detailsHtml = opts.customerName
    ? `
      <div class="card">
        <div class="row"><span>Customer</span><strong>${escapeHtml(opts.customerName)}</strong></div>
        <div class="row"><span>Phone</span><strong>${escapeHtml(opts.customerPhone || "")}</strong></div>
        <div class="row"><span>Service</span><strong>${escapeHtml(opts.serviceName || "")}</strong></div>
        <div class="row"><span>Specialist</span><strong>${escapeHtml(opts.specialistName || "")}</strong></div>
        <div class="row"><span>Date &amp; Slot</span><strong>${escapeHtml(opts.date || "")} • ${escapeHtml(opts.timeSlot || "")}</strong></div>
        <div class="row total"><span>Total</span><strong>₹${Number(opts.price ?? 0)}</strong></div>
      </div>
    `
    : "";

  const notifyHtml = opts.waUrl
    ? `
      <div class="notify-box">
        ${
          opts.autoSent
            ? `<p class="auto-ok">✓ Customer was automatically notified on WhatsApp Cloud API.</p>`
            : `<p class="auto-hint">Tap below to send instant WhatsApp confirmation to ${escapeHtml(opts.customerName || "Customer")}:</p>`
        }
        <a class="btn-wa" href="${escapeHtml(opts.waUrl)}" target="_blank" rel="noopener noreferrer">
          💬 Notify Customer on WhatsApp
        </a>
      </div>
    `
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(opts.title)} — Jai Unisex Salon</title>
  <style>
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { margin: 0; background: #141414; color: #141414; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 18px; }
    .shell { width: 100%; max-width: 420px; background: #ffffff; border-radius: 28px; padding: 26px 22px; box-shadow: 0 24px 60px rgba(0,0,0,0.45); }
    .brand { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; }
    .dot { width: 34px; height: 34px; border-radius: 12px; background: #F96D24; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 16px; }
    .brand-name { font-weight: 800; font-size: 14px; color: #141414; }
    .brand-sub { font-size: 11px; color: #8A8A8A; }
    .status-pill { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; background: ${pillBg}; color: ${pillText}; font-weight: 800; font-size: 12px; }
    h1 { margin: 12px 0 6px; font-size: 22px; font-weight: 800; color: #141414; }
    p.sub { margin: 0 0 18px; font-size: 13px; color: #666; line-height: 1.45; }
    .card { background: #F6F6F6; border-radius: 20px; padding: 14px 16px; margin-bottom: 16px; }
    .row { display: flex; justify-content: space-between; align-items: center; padding: 6px 0; font-size: 12px; color: #666; border-bottom: 1px solid rgba(0,0,0,0.05); }
    .row:last-child { border-bottom: none; }
    .row strong { color: #141414; text-align: right; max-width: 60%; }
    .row.total strong { color: #F96D24; font-size: 15px; }
    .notify-box { margin-bottom: 14px; }
    .auto-ok { margin: 0 0 10px; font-size: 12px; font-weight: 700; color: #047857; background: #ECFDF5; padding: 10px 12px; border-radius: 14px; }
    .auto-hint { margin: 0 0 10px; font-size: 12px; color: #555; }
    .btn-wa { display: block; width: 100%; text-align: center; text-decoration: none; background: #16A34A; color: #fff; font-weight: 800; font-size: 14px; padding: 14px 18px; border-radius: 999px; box-shadow: 0 8px 20px rgba(22,163,74,0.28); }
    .btn-admin { display: block; width: 100%; text-align: center; text-decoration: none; background: #141414; color: #fff; font-weight: 700; font-size: 13px; padding: 12px 18px; border-radius: 999px; margin-top: 10px; border-top: 2px solid ${accent}00; }
  </style>
</head>
<body>
  <main class="shell">
    <div class="brand">
      <div class="dot">J</div>
      <div>
        <div class="brand-name">Jai Unisex Salon</div>
        <div class="brand-sub">Owner Quick Action</div>
      </div>
    </div>
    <span class="status-pill">${icon} ${escapeHtml(opts.badge)}</span>
    <h1>${escapeHtml(opts.title)}</h1>
    <p class="sub">${escapeHtml(opts.subtitle)}</p>
    ${detailsHtml}
    ${notifyHtml}
    <a class="btn-admin" href="/admin">Open Admin Dashboard →</a>
  </main>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

export async function GET(request: Request) {
  await connection();
  const { searchParams } = new URL(request.url);

  try {
    const parsed = ownerActionQuerySchema.safeParse({
      token: searchParams.get("token") ?? "",
      action: searchParams.get("action") ?? "",
    });

    if (!parsed.success) {
      return new NextResponse(
        renderMobileStatusPage({
          title: "Invalid Action Link",
          badge: "LINK INVALID",
          isPositive: false,
          subtitle: "Missing or malformed confirmation token or action.",
        }).body,
        { status: 400, headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }

    const { token, action } = parsed.data;
    if (!verifySignedOwnerToken(token)) {
      return new NextResponse(
        renderMobileStatusPage({
          title: "Signature Verification Failed",
          badge: "UNAUTHORIZED",
          isPositive: false,
          subtitle: "This link failed security verification.",
        }).body,
        { status: 403, headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }

    const booking = await prismaRead.booking.findUnique({
      where: { ownerActionToken: token },
      include: { specialist: true },
    });

    if (!booking) {
      return new NextResponse(
        renderMobileStatusPage({
          title: "Booking Not Found",
          badge: "NOT FOUND",
          isPositive: false,
          subtitle: "This booking request no longer exists or link expired.",
        }).body,
        { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }

    const reqOrigin =
      request.headers.get("x-forwarded-host")
        ? `${request.headers.get("x-forwarded-proto") || "https"}://${request.headers.get("x-forwarded-host")}`
        : process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;

    const ensuredCancelToken = booking.cancelToken || generateSignedCancelToken();

    const updated =
      booking.status === action && booking.cancelToken
        ? booking
        : await prismaWrite.booking.update({
            where: { id: booking.id },
            data: {
              status: action,
              ...(booking.cancelToken ? {} : { cancelToken: ensuredCancelToken }),
            },
            include: { specialist: true },
          });

    const cancelUrl = buildBookingCancelUrl(reqOrigin, ensuredCancelToken);

    const [, notifyResult] = await Promise.all([
      refreshMonthlyStatsCache(),
      sendCustomerStatusNotification({
        customerName: updated.customerName,
        customerPhone: updated.customerPhone,
        serviceName: updated.specialist.serviceName,
        specialistName: updated.specialist.name,
        date: updated.date,
        timeSlot: updated.timeSlot,
        action,
        cancelUrl,
      }),
      publishEvent("BOOKING_OWNER_ACTION", {
        bookingId: updated.id,
        action,
        customerName: updated.customerName,
        serviceName: updated.specialist.serviceName,
      }),
    ]);

    return renderMobileStatusPage({
      title:
        action === "CONFIRMED" ? "Appointment Confirmed!" : "Appointment Rejected",
      badge: action,
      isPositive: action === "CONFIRMED",
      subtitle:
        action === "CONFIRMED"
          ? "Booking status updated to CONFIRMED. Automatic 10-minute WhatsApp reminder is now scheduled."
          : "Booking status updated to REJECTED and the slot has been freed.",
      customerName: updated.customerName,
      customerPhone: updated.customerPhone,
      serviceName: updated.specialist.serviceName,
      specialistName: updated.specialist.name,
      date: updated.date,
      timeSlot: updated.timeSlot,
      price: updated.price,
      waUrl: notifyResult.waUrl,
      autoSent: notifyResult.sent,
    });
  } catch (error) {
    await logCrash({
      source: "GET /api/bookings/owner-action",
      route: "/api/bookings/owner-action",
      error,
    });
    return new NextResponse(
      renderMobileStatusPage({
        title: "Action Failed",
        badge: "SERVER ERROR",
        isPositive: false,
        subtitle: "Something went wrong while updating the booking status.",
      }).body,
      { status: 500, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }
}
