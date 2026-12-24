import type { CrowdSummary } from "@/lib/crowd";
import type { SalonConfigDTO } from "@/modules/config/service";
import type { StyleDesignDTO } from "@/modules/styles/service";

export type AdminNavSection =
  | "overview"
  | "pos"
  | "bookings"
  | "products"
  | "customers"
  | "customize"
  | "system";

export interface AdminBooking {
  id: string;
  invoiceNumber?: string | null;
  customerName: string;
  customerPhone: string;
  date: string;
  timeSlot: string;
  price: number;
  discountApplied: boolean;
  discountAmount?: number;
  paymentMethod?: string;
  selectedStyleName?: string | null;
  selectedStyleImage?: string | null;
  status: string;
  arrivedAt?: string | null;
  cancelToken?: string | null;
  advancePaid?: boolean;
  advanceAmount?: number;
  customerNoShowCount?: number;
  reminderSent?: boolean;
  ownerActionToken?: string | null;
  specialist: {
    id: string;
    name: string;
    serviceName: string;
    category: string;
    image: string;
  };
}

export interface MonthlyBreakdownItem {
  month: string;
  label: string;
  shortLabel: string;
  totalCustomers: number;
  onlineCustomers?: number;
  offlineCustomers?: number;
  serviceRevenue: number;
  productRevenue: number;
  onlineRevenue?: number;
  offlineRevenue?: number;
  totalRevenue: number;
  bookingsCount?: number;
  onlineBookingsCount?: number;
  onlineOrdersCount?: number;
  offlineBillsCount?: number;
  ordersCount?: number;
}

export interface MonthlyAnalyticsResponse {
  months: MonthlyBreakdownItem[];
  thisMonthVsLastMonth: {
    current: MonthlyBreakdownItem;
    previous: MonthlyBreakdownItem;
    customersGrowthPct: number;
    revenueGrowthPct: number;
    onlineGrowthPct?: number;
    offlineGrowthPct?: number;
    serviceGrowthPct: number;
    productGrowthPct: number;
  };
  comparison: {
    monthA: string;
    monthB: string;
    metricsA: MonthlyBreakdownItem;
    metricsB: MonthlyBreakdownItem;
    diffPct: {
      totalCustomers: number;
      serviceRevenue: number;
      productRevenue: number;
      onlineRevenue?: number;
      offlineRevenue?: number;
      totalRevenue: number;
    };
  };
}

export interface AdminOrder {
  id: string;
  invoiceNumber?: string | null;
  customerName: string;
  customerPhone: string | null;
  deliveryAddress: string | null;
  itemsJson: string;
  subtotal: number;
  discount: number;
  discountAmount?: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  shippingStatus: "PICKUP" | "PENDING" | "PACKED" | "SHIPPED" | "DELIVERED";
  trackingNote: string | null;
  source: string;
  createdAt: string;
}

export interface AdminSpecialist {
  id: string;
  name: string;
  serviceName: string;
  category: string;
  price: number;
  duration: string;
  rating: number;
  image: string;
  bio: string;
  experience: string;
  workingHours: string;
  sortOrder: number;
  isVisible: boolean;
  lookbookJson: string;
}

export interface AdminProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  image: string;
  description: string;
}

export interface AdminCombo {
  id: string;
  title: string;
  description: string;
  price: number;
  originalPrice: number;
  imageUrl: string;
}

export interface AdminCustomerRow {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  avatarUrl: string;
  gender: string;
  birthMonth: number;
  preferredSpecialistId: string | null;
  groomingNotes: string | null;
  deliveryAddress: string | null;
  loyaltyPoints: number;
  referralCode: string;
  lastVisitAt: string;
  isVipMember: boolean;
  noShowCount: number;
  isBlocked: boolean;
  visitsCount: number;
}

export interface CashBoxSummary {
  date: string;
  openingCash: number;
  countedCash: number | null;
  expectedCashInDrawer: number;
  variance: number | null;
  cashSales: number;
  upiSales: number;
  cardSales: number;
  totalDaySales: number;
  ordersCount: number;
  notes: string | null;
  closedBy: string | null;
  updatedAt: string;
}

export interface EventLogItem {
  id: string;
  type: string;
  status: string;
  attempts: number;
  lastError: string | null;
  createdAt: string;
}

export interface CrashLogItem {
  id: string;
  source: string;
  route: string | null;
  message: string;
  severity: string;
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  action: string;
  adminEmail: string;
  ip: string;
  details: string | null;
  createdAt: string;
}

export interface AdminAnalyticsResponse {
  kpis: {
    todayRevenue: number;
    todayOnlineRevenue?: number;
    todayOfflineRevenue?: number;
    todayCustomers?: number;
    todayOnlineCustomers?: number;
    todayOfflineCustomers?: number;
    totalMonthlyVisitors: number;
    onlineCustomers?: number;
    offlineCustomers?: number;
    totalBookings: number;
    confirmedBookings: number;
    completedBookings: number;
    totalRevenue: number;
    onlineRevenue?: number;
    offlineRevenue?: number;
    bookingsRevenue: number;
    productRevenue: number;
    ordersCount: number;
    avgWaitMinutes: number;
    pendingAlertsCount?: number;
  };
  revenueSeries: Array<{
    day: string;
    services: number;
    products: number;
  }>;
  crowd: CrowdSummary;
  crowdLogs: Array<{
    id: string;
    rawCount: number;
    waiting: number;
    recordedAt: string;
  }>;
  categoryBreakdown: Array<{ category: string; revenue: number }>;
  bookings: AdminBooking[];
  orders: AdminOrder[];
  specialists: AdminSpecialist[];
  products: AdminProduct[];
  combos: AdminCombo[];
  styles?: StyleDesignDTO[];
  settings: {
    googleReviewUrl: string;
    happyHourDiscount: number;
  };
  salonConfig: SalonConfigDTO;
  dueCustomers: AdminCustomerRow[];
  allCustomers: AdminCustomerRow[];
  cashBox: CashBoxSummary;
  eventLogs: EventLogItem[];
  crashLogs: CrashLogItem[];
  auditLogs: AuditLogItem[];
  cameraPin: string;
  systemHealth: {
    dbLatencyMs: number;
    cache: {
      memoryEntries: number;
      redisConfigured: boolean;
    };
    cameraStatus: string;
    pendingEvents: number;
    replicated: boolean;
  };
}

export function toWaPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
}
