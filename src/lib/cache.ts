import { prismaRead, prismaWrite } from "@/lib/db";

interface MemoryEntry {
  value: unknown;
  expiresAt: number;
}

const memoryCache = new Map<string, MemoryEntry>();

function isCacheValid(expiresAt: number) {
  return Date.now() < expiresAt;
}

export async function getCached<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<{ data: T; source: "memory" | "redis" | "sql" | "origin" }> {
  // 1. L1 In-Memory Cache
  const memHit = memoryCache.get(key);
  if (memHit && isCacheValid(memHit.expiresAt)) {
    return { data: memHit.value as T, source: "memory" };
  }

  // 2. Optional Redis REST / HTTP bridge if REDIS_URL is configured (stateless multi-replica)
  if (process.env.REDIS_REST_URL && process.env.REDIS_REST_TOKEN) {
    try {
      const resp = await fetch(
        `${process.env.REDIS_REST_URL}/get/${encodeURIComponent(key)}`,
        {
          headers: {
            Authorization: `Bearer ${process.env.REDIS_REST_TOKEN}`,
          },
          cache: "no-store",
        }
      );
      if (resp.ok) {
        const payload = (await resp.json()) as { result?: string | null };
        if (payload.result) {
          const parsed = JSON.parse(payload.result) as T;
          memoryCache.set(key, {
            value: parsed,
            expiresAt: Date.now() + ttlSeconds * 1000,
          });
          return { data: parsed, source: "redis" };
        }
      }
    } catch {
      // Fallback gracefully to SqlCache
    }
  }

  // 3. L2 SqlCache (Prisma Read Replica)
  try {
    const sqlHit = await prismaRead.sqlCache.findUnique({ where: { key } });
    if (sqlHit && sqlHit.expiresAt.getTime() > Date.now()) {
      const parsed = JSON.parse(sqlHit.valueJson) as T;
      memoryCache.set(key, {
        value: parsed,
        expiresAt: sqlHit.expiresAt.getTime(),
      });
      return { data: parsed, source: "sql" };
    }
  } catch {
    // Ignore SQL cache miss/error and fetch from origin
  }

  // 4. Origin fetch + populate L1 & L2
  const fresh = await fetcher();
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

  memoryCache.set(key, {
    value: fresh,
    expiresAt: expiresAt.getTime(),
  });

  try {
    await prismaWrite.sqlCache.upsert({
      where: { key },
      update: {
        valueJson: JSON.stringify(fresh),
        expiresAt,
      },
      create: {
        key,
        valueJson: JSON.stringify(fresh),
        expiresAt,
      },
    });
  } catch {
    // Non-fatal cache write error
  }

  if (process.env.REDIS_REST_URL && process.env.REDIS_REST_TOKEN) {
    try {
      await fetch(
        `${process.env.REDIS_REST_URL}/set/${encodeURIComponent(key)}?EX=${ttlSeconds}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.REDIS_REST_TOKEN}`,
          },
          body: JSON.stringify(fresh),
        }
      );
    } catch {
      // Ignore Redis write failure
    }
  }

  return { data: fresh, source: "origin" };
}

export async function invalidateCache(keys: string[]) {
  for (const key of keys) {
    memoryCache.delete(key);
  }
  try {
    await prismaWrite.sqlCache.deleteMany({
      where: { key: { in: keys } },
    });
  } catch {
    // ignore
  }
}

const COMPLETED_BOOKING_STATUSES = new Set(["COMPLETED", "Completed"]);

export function getMonthKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  })
    .format(date)
    .slice(0, 7);
}

function getBookingMonthKey(b: { date: string; createdAt: Date }): string {
  if (/^\d{4}-\d{2}/.test(b.date)) return b.date.slice(0, 7);
  return getMonthKey(b.createdAt);
}

function isOfflineSource(source: string | null | undefined): boolean {
  const s = (source || "").toUpperCase();
  return s === "OFFLINE" || s === "ADMIN_POS";
}

function splitOrderRevenue(order: {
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
    return isOfflineSource(order.source)
      ? { service: order.total, product: 0 }
      : { service: 0, product: order.total };
  }
  const product = Math.round((rawProduct / rawTotal) * order.total);
  const service = order.total - product;
  return { service, product };
}

export async function refreshMonthlyStatsCache() {
  const currentMonthKey = getMonthKey(new Date());

  const [bookings, orders] = await Promise.all([
    prismaRead.booking.findMany(),
    prismaRead.order.findMany(),
  ]);

  const monthKeys = new Set<string>([currentMonthKey]);
  for (const b of bookings) monthKeys.add(getBookingMonthKey(b));
  for (const o of orders) monthKeys.add(getMonthKey(o.createdAt));

  let currentStats = null;

  for (const mk of monthKeys) {
    const monthBookings = bookings.filter((b) => getBookingMonthKey(b) === mk);
    const completedOnlineBookings = monthBookings.filter((b) =>
      COMPLETED_BOOKING_STATUSES.has(b.status)
    );
    const onlineBookingsRev = completedOnlineBookings.reduce(
      (s, b) => s + b.price,
      0
    );

    const paidOrders = orders.filter(
      (o) => getMonthKey(o.createdAt) === mk && o.paymentStatus === "PAID"
    );
    const offlineBills = paidOrders.filter((o) => isOfflineSource(o.source));
    const onlineOrders = paidOrders.filter((o) => !isOfflineSource(o.source));

    let orderServiceRev = 0;
    let productRevenue = 0;
    let cashTotal = 0;
    let upiTotal = 0;
    let cardTotal = 0;

    for (const order of paidOrders) {
      const pm = order.paymentMethod.toUpperCase();
      if (pm === "CASH") cashTotal += order.total;
      else if (pm === "CARD") cardTotal += order.total;
      else upiTotal += order.total;

      const split = splitOrderRevenue(order);
      orderServiceRev += split.service;
      productRevenue += split.product;
    }

    for (const b of completedOnlineBookings) {
      const pm = (b.paymentMethod || "CASH").toUpperCase();
      if (pm === "CASH") cashTotal += b.price;
      else if (pm === "CARD") cardTotal += b.price;
      else upiTotal += b.price;
    }

    const totalRevenue =
      onlineBookingsRev +
      onlineOrders.reduce((s, o) => s + o.total, 0) +
      offlineBills.reduce((s, o) => s + o.total, 0);
    const totalServiceRevenue = onlineBookingsRev + orderServiceRev;
    const totalVisitors =
      completedOnlineBookings.length + offlineBills.length;

    const payload = {
      monthKey: mk,
      totalVisitors,
      totalBookings: monthBookings.length,
      confirmedBookings: monthBookings.filter(
        (b) => b.status === "CONFIRMED" || b.status === "Confirmed"
      ).length,
      completedBookings: completedOnlineBookings.length,
      totalRevenue,
      bookingsRevenue: totalServiceRevenue,
      productRevenue,
      ordersCount: paidOrders.length,
      cashTotal,
      upiTotal,
      cardTotal,
    };

    await prismaWrite.monthlyStatsCache.upsert({
      where: { id: `month:${mk}` },
      update: payload,
      create: { id: `month:${mk}`, ...payload },
    });

    if (mk === currentMonthKey) {
      currentStats = await prismaWrite.monthlyStatsCache.upsert({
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
  return currentStats!;
}

export function cacheStatusSummary() {
  let validEntries = 0;
  const now = Date.now();
  for (const entry of memoryCache.values()) {
    if (entry.expiresAt > now) validEntries++;
  }
  return {
    memoryEntries: validEntries,
    redisConfigured: Boolean(process.env.REDIS_URL || process.env.REDIS_REST_URL),
  };
}
