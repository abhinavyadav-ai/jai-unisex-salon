import { NextResponse, connection } from "next/server";
import { prismaRead } from "@/lib/db";
import {
  cacheStatusSummary,
  refreshMonthlyStatsCache,
} from "@/lib/cache";
import { computeCrowdSummary } from "@/lib/crowd";
import { logCrash } from "@/lib/crashLogger";
import { getActiveCameraPin, requireAdmin } from "@/lib/auth";
import { getDailyCashBox } from "@/modules/billing-pos/service";
import { getOrCreateCrowdState } from "@/modules/crowd-ai/service";
import { getSettings, listDueCustomers } from "@/modules/crm-growth/service";
import { getSalonConfig } from "@/modules/config/service";
import { getUnifiedAdminStats } from "@/lib/analyticsEngine";

export async function GET() {
  await connection();
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const dbStart = Date.now();
    const [
      bookings,
      orders,
      specialists,
      products,
      combos,
      styles,
      crowdState,
      crowdLogs,
      settings,
      salonConfig,
      dueCustomers,
      allCustomers,
      pendingAlertsCount,
      pendingEventsCount,
      monthlyCache,
      unifiedStats,
      cashBox,
      eventLogs,
      crashLogs,
      auditLogs,
      cameraPin,
    ] = await Promise.all([
      prismaRead.booking.findMany({
        include: { specialist: true },
        orderBy: { createdAt: "desc" },
      }),
      prismaRead.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 60,
      }),
      prismaRead.specialist.findMany({
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      }),
      prismaRead.product.findMany({ orderBy: { id: "asc" } }),
      prismaRead.comboPackage.findMany({ orderBy: { price: "asc" } }),
      prismaRead.styleDesign.findMany({
        orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
      }),
      getOrCreateCrowdState(),
      prismaRead.crowdLog.findMany({
        orderBy: { recordedAt: "desc" },
        take: 16,
      }),
      getSettings(),
      getSalonConfig(),
      listDueCustomers(),
      prismaRead.customer.findMany({ orderBy: { lastVisitAt: "desc" } }),
      prismaRead.crowdAlert.count({ where: { notified: false } }),
      prismaRead.eventLog.count({ where: { status: "PENDING" } }),
      prismaRead.monthlyStatsCache.findUnique({ where: { id: "current" } }),
      getUnifiedAdminStats(),
      getDailyCashBox(),
      prismaRead.eventLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
      prismaRead.crashLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
      prismaRead.adminAuditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
      getActiveCameraPin(),
    ]);
    const dbLatencyMs = Date.now() - dbStart;

    const stats = monthlyCache ?? (await refreshMonthlyStatsCache());
    // Revenue & Category charts only count COMPLETED online bookings (+ OFFLINE POS)
    const completedBookingsOnly = bookings.filter(
      (b) => b.status === "COMPLETED" || b.status === "Completed"
    );
    const crowd = computeCrowdSummary(crowdState);
    const avgWaiting =
      crowdLogs.length > 0
        ? Math.round(
            (crowdLogs.reduce((s, l) => s + l.waiting, 0) / crowdLogs.length) *
              5
          )
        : crowd.estWaitMinutes;

    // 7-day Services vs Products revenue series for Recharts (COMPLETED bookings + PAID orders)
    const revenueSeries: Array<{
      day: string;
      services: number;
      products: number;
    }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400 * 1000);
      const ymd = d.toISOString().split("T")[0];
      const label = d.toLocaleDateString("en-IN", { weekday: "short" });
      const bookingSvc = completedBookingsOnly
        .filter(
          (b) =>
            b.date === ymd || b.createdAt.toISOString().split("T")[0] === ymd
        )
        .reduce((s, b) => s + b.price, 0);
      const offlinePosSvc = orders
        .filter(
          (o) =>
            o.paymentStatus === "PAID" &&
            (o.source === "OFFLINE" || o.source === "ADMIN_POS") &&
            o.createdAt.toISOString().split("T")[0] === ymd
        )
        .reduce((s, o) => s + o.total, 0);
      const prod = orders
        .filter(
          (o) =>
            o.paymentStatus === "PAID" &&
            o.source !== "OFFLINE" &&
            o.source !== "ADMIN_POS" &&
            o.createdAt.toISOString().split("T")[0] === ymd
        )
        .reduce((s, o) => s + o.total, 0);
      revenueSeries.push({
        day: label,
        services: bookingSvc + offlinePosSvc,
        products: prod,
      });
    }

    const categoryTotals: Record<string, number> = {
      "Hair & Beard": 0,
      "Facial & Skin": 0,
      "Hair Spa & Colour": 0,
      "Ladies & Unisex": 0,
      "Beauty Products": unifiedStats.month.productRevenue,
    };

    for (const b of completedBookingsOnly) {
      const cat = b.specialist.category;
      categoryTotals[cat] = (categoryTotals[cat] ?? 0) + b.price;
    }

    // Visit & No-Show counts per customer phone
    const customerNoShowMap = new Map<string, number>();
    for (const c of allCustomers) {
      customerNoShowMap.set(c.phone, c.noShowCount);
    }
    const visitMap = new Map<string, number>();
    for (const b of completedBookingsOnly) {
      visitMap.set(b.customerPhone, (visitMap.get(b.customerPhone) ?? 0) + 1);
    }
    for (const o of orders) {
      if (o.customerPhone && o.paymentStatus === "PAID") {
        visitMap.set(o.customerPhone, (visitMap.get(o.customerPhone) ?? 0) + 1);
      }
    }

    const bookingsEnriched = bookings.map((b) => ({
      ...b,
      arrivedAt: b.arrivedAt?.toISOString() ?? null,
      createdAt: b.createdAt.toISOString(),
      customerNoShowCount: customerNoShowMap.get(b.customerPhone) ?? 0,
    }));

    const customersEnriched = allCustomers.map((c) => ({
      ...c,
      visitsCount: visitMap.get(c.phone) ?? 0,
      lastVisitAt: c.lastVisitAt.toISOString(),
      vipExpiresAt: c.vipExpiresAt?.toISOString() ?? null,
      createdAt: c.createdAt.toISOString(),
    }));

    return NextResponse.json({
      kpis: {
        todayRevenue: unifiedStats.today.totalRevenue,
        todayOnlineRevenue: unifiedStats.today.onlineRevenue,
        todayOfflineRevenue: unifiedStats.today.offlineRevenue,
        todayCustomers: unifiedStats.today.totalCustomers,
        todayOnlineCustomers: unifiedStats.today.onlineCustomers,
        todayOfflineCustomers: unifiedStats.today.offlineCustomers,
        totalMonthlyVisitors: unifiedStats.month.totalCustomers,
        onlineCustomers: unifiedStats.month.onlineCustomers,
        offlineCustomers: unifiedStats.month.offlineCustomers,
        totalBookings: stats.totalBookings,
        confirmedBookings: stats.confirmedBookings,
        completedBookings: unifiedStats.month.onlineBookingsCount,
        totalRevenue: unifiedStats.month.totalRevenue,
        onlineRevenue: unifiedStats.month.onlineRevenue,
        offlineRevenue: unifiedStats.month.offlineRevenue,
        bookingsRevenue: unifiedStats.month.serviceRevenue,
        productRevenue: unifiedStats.month.productRevenue,
        ordersCount:
          unifiedStats.month.onlineOrdersCount +
          unifiedStats.month.offlineBillsCount,
        avgWaitMinutes: avgWaiting,
        pendingAlertsCount,
      },
      revenueSeries,
      crowd,
      crowdLogs: crowdLogs.reverse(),
      categoryBreakdown: Object.entries(categoryTotals).map(
        ([category, revenue]) => ({
          category,
          revenue,
        })
      ),
      bookings: bookingsEnriched,
      orders,
      specialists,
      products,
      combos,
      styles,
      settings,
      salonConfig,
      dueCustomers,
      allCustomers: customersEnriched,
      cashBox,
      eventLogs,
      crashLogs,
      auditLogs,
      cameraPin,
      systemHealth: {
        dbLatencyMs,
        cache: cacheStatusSummary(),
        cameraStatus: crowd.cameraStatus,
        pendingEvents: pendingEventsCount,
        replicated:
          Boolean(process.env.DATABASE_READ_URL) &&
          process.env.DATABASE_READ_URL !== process.env.DATABASE_URL,
      },
    });
  } catch (error) {
    await logCrash({
      source: "GET /api/admin/analytics",
      route: "/api/admin/analytics",
      error,
    });
    return NextResponse.json(
      { error: "Failed to load admin analytics" },
      { status: 500 }
    );
  }
}
