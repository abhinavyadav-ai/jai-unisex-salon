import { NextResponse, connection } from "next/server";
import { z } from "zod";
import { prismaRead, prismaWrite } from "@/lib/db";
import { refreshMonthlyStatsCache } from "@/lib/cache";
import { publishEvent } from "@/lib/eventBus";
import { logCrash } from "@/lib/crashLogger";
import { verifySignedCancelToken } from "@/lib/whatsapp";

const cancelQuerySchema = z.object({
  token: z.string().min(10).max(200),
});

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderCancelPage(opts: {
  title: string;
  badge: string;
  isOk: boolean;
  subtitle: string;
  customerName?: string;
  serviceName?: string;
  specialistId?: string;
  specialistName?: string;
  date?: string;
  timeSlot?: string;
  price?: number;
}) {
  const pillBg = opts.isOk ? "#FFF7ED" : "#FEF2F2";
  const pillText = opts.isOk ? "#C2410C" : "#B91C1C";
  const icon = opts.isOk ? "🗓️" : "⚠️";

  const detailsHtml = opts.customerName
    ? `
      <div class="card">
        <div class="row"><span>Customer</span><strong>${escapeHtml(opts.customerName)}</strong></div>
        <div class="row"><span>Service</span><strong>${escapeHtml(opts.serviceName || "")}</strong></div>
        <div class="row"><span>Specialist</span><strong>${escapeHtml(opts.specialistName || "")}</strong></div>
        <div class="row"><span>Date &amp; Slot</span><strong>${escapeHtml(opts.date || "")} • ${escapeHtml(opts.timeSlot || "")}</strong></div>
        <div class="row total"><span>Amount</span><strong>₹${Number(opts.price ?? 0)}</strong></div>
      </div>
    `
    : "";

  const rebookHref = opts.specialistId
    ? `/book/${encodeURIComponent(opts.specialistId)}`
    : "/";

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
    .btn-primary { display: block; width: 100%; text-align: center; text-decoration: none; background: #F96D24; color: #fff; font-weight: 800; font-size: 14px; padding: 14px 18px; border-radius: 999px; }
    .btn-dark { display: block; width: 100%; text-align: center; text-decoration: none; background: #141414; color: #fff; font-weight: 700; font-size: 13px; padding: 12px 18px; border-radius: 999px; margin-top: 10px; }
  </style>
</head>
<body>
  <main class="shell">
    <div class="brand">
      <div class="dot">J</div>
      <div>
        <div class="brand-name">Jai Unisex Salon</div>
        <div class="brand-sub">1-Tap Appointment Cancel</div>
      </div>
    </div>
    <span class="status-pill">${icon} ${escapeHtml(opts.badge)}</span>
    <h1>${escapeHtml(opts.title)}</h1>
    <p class="sub">${escapeHtml(opts.subtitle)}</p>
    ${detailsHtml}
    <a class="btn-primary" href="${escapeHtml(rebookHref)}">Book Another Slot →</a>
    <a class="btn-dark" href="/">Return to Salon Home</a>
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
    const parsed = cancelQuerySchema.safeParse({
      token: searchParams.get("token") ?? "",
    });

    if (!parsed.success) {
      return new NextResponse(
        renderCancelPage({
          title: "Invalid Cancel Link",
          badge: "INVALID LINK",
          isOk: false,
          subtitle: "The cancellation token is missing or malformed.",
        }).body,
        { status: 400, headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }

    const { token } = parsed.data;
    if (!verifySignedCancelToken(token)) {
      return new NextResponse(
        renderCancelPage({
          title: "Security Check Failed",
          badge: "UNAUTHORIZED",
          isOk: false,
          subtitle: "This cancellation link failed security verification.",
        }).body,
        { status: 403, headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }

    const booking = await prismaRead.booking.findUnique({
      where: { cancelToken: token },
      include: { specialist: true },
    });

    if (!booking) {
      return new NextResponse(
        renderCancelPage({
          title: "Booking Not Found",
          badge: "NOT FOUND",
          isOk: false,
          subtitle: "This appointment no longer exists or has expired.",
        }).body,
        { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }

    if (booking.status === "COMPLETED" || booking.status === "Completed") {
      return renderCancelPage({
        title: "Already Completed",
        badge: "COMPLETED",
        isOk: false,
        subtitle: "Completed appointments cannot be cancelled.",
        customerName: booking.customerName,
        serviceName: booking.specialist.serviceName,
        specialistId: booking.specialistId,
        specialistName: booking.specialist.name,
        date: booking.date,
        timeSlot: booking.timeSlot,
        price: booking.price,
      });
    }

    const updated =
      booking.status === "CANCELLED"
        ? booking
        : await prismaWrite.booking.update({
            where: { id: booking.id },
            data: { status: "CANCELLED" },
            include: { specialist: true },
          });

    if (booking.status !== "CANCELLED") {
      await Promise.all([
        refreshMonthlyStatsCache(),
        publishEvent("BOOKING_CANCELLED", {
          bookingId: updated.id,
          customerName: updated.customerName,
          customerPhone: updated.customerPhone,
          serviceName: updated.specialist.serviceName,
          date: updated.date,
          timeSlot: updated.timeSlot,
        }),
      ]);
    }

    return renderCancelPage({
      title: "Appointment Cancelled",
      badge: "CANCELLED",
      isOk: true,
      subtitle:
        "Thank you for letting us know! Your slot has been released and your account remains in good standing (no No-Show penalty).",
      customerName: updated.customerName,
      serviceName: updated.specialist.serviceName,
      specialistId: updated.specialistId,
      specialistName: updated.specialist.name,
      date: updated.date,
      timeSlot: updated.timeSlot,
      price: updated.price,
    });
  } catch (error) {
    await logCrash({
      source: "GET /api/bookings/cancel",
      route: "/api/bookings/cancel",
      error,
    });
    return new NextResponse(
      renderCancelPage({
        title: "Unable to Cancel",
        badge: "SERVER ERROR",
        isOk: false,
        subtitle: "Something went wrong while cancelling your booking.",
      }).body,
      { status: 500, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }
}
