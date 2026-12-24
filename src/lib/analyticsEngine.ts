import { prismaRead, prismaWrite } from "@/lib/db";
import { getMonthKey, invalidateCache } from "@/lib/cache";

export interface UnifiedPeriodStats {
  totalCustomers: number;
  onlineCustomers: number;
  offlineCustomers: number;
  totalRevenue: number;
  onlineRevenue: number;
  offlineRevenue: number;
  onlineBookingsRevenue: number;
  onlineProductRevenue: number;
  serviceRevenue: number;
  productRevenue: number;
  onlineBookingsCount: number;
  onlineOrdersCount: number;
  offlineBillsCount: number;
  cashTotal: number;
  upiTotal: number;
  cardTotal: number;
}

export interface MonthlyUnifiedItem extends UnifiedPeriodStats {
  month: string; // YYYY-MM
  label: string; // e.g. "Nov 2026"
  shortLabel: string; // e.g. "Nov"
}

const COMPLETED_BOOKING_STATUSES = new Set(["COMPLETED", "Completed"]);

export function getIstDateKey(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function getBookingDateKey(b: { date: string; createdAt: Date }): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(b.date)) return b.date;
  return getIstDateKey(b.createdAt);
}

function getBookingMonthKey(b: { date: string; createdAt: Date }): string {
  if (/^\d{4}-\d{2}/.test(b.date)) return b.date.slice(0, 7);
  return getMonthKey(b.createdAt);
}

export function isOfflineOrderSource(source: string | null | undefined): boolean {
  const s = (source || "").toUpperCase();
  return s === "OFFLINE" || s === "ADMIN_POS";
}

function splitOrderItemsRevenue(order: {
  total: number;
  itemsJson: string;
  source: string;
}) {
  let rawService = 0;
  let rawProduct = 0;
  try {
    const items = JSON.parse(order.itemsJson) as Array<{
      type?: string;
      price: number;
      qty: number;
    }>;
    for (const item of items) {
      const line = (item.price || 0) * (item.qty || 1);
      if (item.type === "service") rawService += line;
      else rawProduct += line;
    }
  } catch {
    // ignore malformed json
  }
  const rawTotal = rawService + rawProduct;
  if (rawTotal <= 0) {
    return isOfflineOrderSource(order.source)
      ? { service: order.total, product: 0 }
      : { service: 0, product: order.total };
  }
  const product = Math.round((rawProduct / rawTotal) * order.total);
  const service = order.total - product;
  return { service, product };
}

export function computeUnifiedStatsForRecords(
  bookings: Array<{
    status: string;
    price: number;
    paymentMethod?: string | null;
  }>,
  orders: Array<{
    paymentStatus: string;
    paymentMethod: string;
    total: number;
    itemsJson: string;
    source: string;
  }>
): UnifiedPeriodStats {
  // Completed ONLINE Bookings
  const completedOnlineBookings = bookings.filter((b) =>
    COMPLETED_BOOKING_STATUSES.has(b.status)
  );
  const onlineBookingsCount = completedOnlineBookings.length;
  const onlineBookingsRevenue = completedOnlineBookings.reduce(
    (s, b) => s + b.price,
    0
  );

  // Paid Orders partitioned cleanly into OFFLINE POS bills vs Paid ONLINE Product Orders
  const paidOrders = orders.filter((o) => o.paymentStatus === "PAID");
  const offlineOrders = paidOrders.filter((o) => isOfflineOrderSource(o.source));
  const onlineOrders = paidOrders.filter((o) => !isOfflineOrderSource(o.source));

  const onlineProductRevenue = onlineOrders.reduce((s, o) => s + o.total, 0);
  const offlineRevenue = offlineOrders.reduce((s, o) => s + o.total, 0);

  let serviceFromOrders = 0;
  let productFromOrders = 0;
  let cashTotal = 0;
  let upiTotal = 0;
  let cardTotal = 0;

  for (const o of paidOrders) {
    const pm = o.paymentMethod.toUpperCase();
    if (pm === "CASH") cashTotal += o.total;
    else if (pm === "CARD") cardTotal += o.total;
    else upiTotal += o.total;

    const split = splitOrderItemsRevenue(o);
    serviceFromOrders += split.service;
    productFromOrders += split.product;
  }

  for (const b of completedOnlineBookings) {
    const pm = (b.paymentMethod || "CASH").toUpperCase();
    if (pm === "CASH") cashTotal += b.price;
    else if (pm === "CARD") cardTotal += b.price;
    else upiTotal += b.price;
  }

  const onlineRevenue = onlineBookingsRevenue + onlineProductRevenue;
  const totalRevenue = onlineRevenue + offlineRevenue;
  const totalCustomers = onlineBookingsCount + offlineOrders.length;

  return {
    totalCustomers,
    onlineCustomers: onlineBookingsCount,
    offlineCustomers: offlineOrders.length,
    totalRevenue,
    onlineRevenue,
    offlineRevenue,
    onlineBookingsRevenue,
    onlineProductRevenue,
    serviceRevenue: onlineBookingsRevenue + serviceFromOrders,
    productRevenue: productFromOrders,
    onlineBookingsCount,
    onlineOrdersCount: onlineOrders.length,
    offlineBillsCount: offlineOrders.length,
    cashTotal,
    upiTotal,
    cardTotal,
  };
}

function formatMonthLabels(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, (m || 1) - 1, 1));
  return {
    label: d.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }),
    shortLabel: d.toLocaleDateString("en-US", {
      month: "short",
      timeZone: "UTC",
    }),
  };
}

export function getLast12MonthKeys(now = new Date()): string[] {
  const currentYm = getMonthKey(now);
  const [cy, cm] = currentYm.split("-").map(Number);
  const list: string[] = [];
  for (let offset = 11; offset >= 0; offset--) {
    const d = new Date(Date.UTC(cy, cm - 1 - offset, 1));
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    list.push(`${y}-${m}`);
  }
  return list;
}

export function calcGrowthPct(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export async function getUnifiedAdminStats(options?: {
  monthA?: string | null;
  monthB?: string | null;
}) {
  const now = new Date();
  const todayKey = getIstDateKey(now);
  const currentMonthKey = getMonthKey(now);
  const last12Keys = getLast12MonthKeys(now);
  const previousMonthKey = last12Keys[last12Keys.length - 2];

  const [bookings, orders] = await Promise.all([
    prismaRead.booking.findMany({
      select: {
        id: true,
        date: true,
        price: true,
        status: true,
        paymentMethod: true,
        createdAt: true,
      },
    }),
    prismaRead.order.findMany({
      select: {
        id: true,
        total: true,
        itemsJson: true,
        paymentStatus: true,
        paymentMethod: true,
        source: true,
        createdAt: true,
      },
    }),
  ]);

  const todayStats = computeUnifiedStatsForRecords(
    bookings.filter((b) => getBookingDateKey(b) === todayKey),
    orders.filter((o) => getIstDateKey(o.createdAt) === todayKey)
  );

  const months: MonthlyUnifiedItem[] = last12Keys.map((mk) => {
    const mBookings = bookings.filter((b) => getBookingMonthKey(b) === mk);
    const mOrders = orders.filter((o) => getMonthKey(o.createdAt) === mk);
    const stats = computeUnifiedStatsForRecords(mBookings, mOrders);
    const { label, shortLabel } = formatMonthLabels(mk);
    return {
      month: mk,
      label,
      shortLabel,
      ...stats,
    };
  });

  const byMonth = new Map(months.map((m) => [m.month, m]));
  const currentMonthStats = byMonth.get(currentMonthKey)!;
  const previousMonthStats = byMonth.get(previousMonthKey)!;

  const validYm = (v?: string | null) =>
    v && /^\d{4}-\d{2}$/.test(v) && byMonth.has(v) ? v : null;

  const monthA = validYm(options?.monthA) ?? previousMonthKey;
  const monthB = validYm(options?.monthB) ?? currentMonthKey;
  const metricsA = byMonth.get(monthA)!;
  const metricsB = byMonth.get(monthB)!;

  return {
    todayKey,
    currentMonthKey,
    today: todayStats,
    month: currentMonthStats,
    months,
    thisMonthVsLastMonth: {
      current: currentMonthStats,
      previous: previousMonthStats,
      customersGrowthPct: calcGrowthPct(
        currentMonthStats.totalCustomers,
        previousMonthStats.totalCustomers
      ),
      revenueGrowthPct: calcGrowthPct(
        currentMonthStats.totalRevenue,
        previousMonthStats.totalRevenue
      ),
      onlineGrowthPct: calcGrowthPct(
        currentMonthStats.onlineRevenue,
        previousMonthStats.onlineRevenue
      ),
      offlineGrowthPct: calcGrowthPct(
        currentMonthStats.offlineRevenue,
        previousMonthStats.offlineRevenue
      ),
      serviceGrowthPct: calcGrowthPct(
        currentMonthStats.serviceRevenue,
        previousMonthStats.serviceRevenue
      ),
      productGrowthPct: calcGrowthPct(
        currentMonthStats.productRevenue,
        previousMonthStats.productRevenue
      ),
    },
    comparison: {
      monthA,
      monthB,
      metricsA,
      metricsB,
      diffPct: {
        totalCustomers: calcGrowthPct(
          metricsB.totalCustomers,
          metricsA.totalCustomers
        ),
        serviceRevenue: calcGrowthPct(
          metricsB.serviceRevenue,
          metricsA.serviceRevenue
        ),
        productRevenue: calcGrowthPct(
          metricsB.productRevenue,
          metricsA.productRevenue
        ),
        onlineRevenue: calcGrowthPct(
          metricsB.onlineRevenue,
          metricsA.onlineRevenue
        ),
        offlineRevenue: calcGrowthPct(
          metricsB.offlineRevenue,
          metricsA.offlineRevenue
        ),
        totalRevenue: calcGrowthPct(
          metricsB.totalRevenue,
          metricsA.totalRevenue
        ),
      },
    },
  };
}

export async function syncAllMonthlyStatsCaches() {
  const report = await getUnifiedAdminStats();

  for (const m of report.months) {
    const payload = {
      monthKey: m.month,
      totalVisitors: m.totalCustomers,
      totalBookings: m.onlineBookingsCount,
      confirmedBookings: 0,
      completedBookings: m.onlineBookingsCount,
      totalRevenue: m.totalRevenue,
      bookingsRevenue: m.serviceRevenue,
      productRevenue: m.productRevenue,
      ordersCount: m.onlineOrdersCount + m.offlineBillsCount,
      cashTotal: m.cashTotal,
      upiTotal: m.upiTotal,
      cardTotal: m.cardTotal,
    };

    await prismaWrite.monthlyStatsCache.upsert({
      where: { id: `month:${m.month}` },
      update: payload,
      create: { id: `month:${m.month}`, ...payload },
    });

    if (m.month === report.currentMonthKey) {
      await prismaWrite.monthlyStatsCache.upsert({
        where: { id: "current" },
        update: payload,
        create: { id: "current", ...payload },
      });
    }
  }

  await invalidateCache([
    "admin:analytics",
    "stats:unified",
    "stats:monthly",
    "catalog:specialists",
    "catalog:products",
  ]);
}
