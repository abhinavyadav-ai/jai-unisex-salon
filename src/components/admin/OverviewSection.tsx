"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BellRing,
  CalendarCheck,
  Check,
  IndianRupee,
  Minus,
  Plus,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import {
  toWaPhone,
  type AdminAnalyticsResponse,
  type MonthlyAnalyticsResponse,
} from "./types";
import type { ChartSeriesPoint } from "./RevenueAreaChart";
import { SalonImage } from "@/components/SalonImage";

const RevenueAreaChart = dynamic(() => import("./RevenueAreaChart"), {
  ssr: false,
  loading: () => (
    <div className="h-[260px] w-full rounded-2xl bg-[#F6F6F6] skeleton-shimmer" />
  ),
});

function GrowthBadge({ pct }: { pct: number | null }) {
  if (pct === null) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-100 text-[#8A8A8A] text-[10px] font-bold">
        vs last mo
      </span>
    );
  }
  const positive = pct >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
        positive
          ? "bg-emerald-50 text-emerald-700"
          : "bg-red-50 text-red-700"
      }`}
    >
      {positive ? (
        <ArrowUpRight className="w-3 h-3" />
      ) : (
        <ArrowDownRight className="w-3 h-3" />
      )}
      {positive ? "+" : ""}
      {pct}% vs Last Month
    </span>
  );
}

export function OverviewSection({
  data,
  onCrowdUpdated,
  onNavigate,
  showToast,
}: {
  data: AdminAnalyticsResponse;
  onCrowdUpdated: () => void;
  onNavigate: (tab: "bookings" | "products") => void;
  showToast: (msg: string) => void;
}) {
  const { kpis, crowd, bookings, products, salonConfig } = data;

  const [staffCount, setStaffCount] = useState(crowd.staffCount);
  const [manualOverride, setManualOverride] = useState(crowd.manualOverride);
  const [overrideWaiting, setOverrideWaiting] = useState(crowd.overrideWaiting);
  const [savingCrowd, setSavingCrowd] = useState(false);

  // Part 2 Monthly Analytics & Compare State
  const [monthly, setMonthly] = useState<MonthlyAnalyticsResponse | null>(null);
  const [monthA, setMonthA] = useState<string>("");
  const [monthB, setMonthB] = useState<string>("");
  const [chartWindow, setChartWindow] = useState<"6m" | "12m">("6m");
  const [chartMetric, setChartMetric] = useState<
    "channel" | "revenue" | "customers"
  >("channel");
  const [actingBookingId, setActingBookingId] = useState<string | null>(null);

  const loadMonthly = useCallback(async (a?: string, b?: string) => {
    try {
      const qs = new URLSearchParams();
      if (a) qs.set("monthA", a);
      if (b) qs.set("monthB", b);
      const url = `/api/admin/analytics/monthly${
        qs.toString() ? `?${qs.toString()}` : ""
      }`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as MonthlyAnalyticsResponse;
      setMonthly(json);
      if (!a) setMonthA(json.comparison.monthA);
      if (!b) setMonthB(json.comparison.monthB);
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadMonthly(monthA || undefined, monthB || undefined);
    }, 0);
    return () => clearTimeout(t);
  }, [loadMonthly, kpis.totalRevenue, kpis.totalMonthlyVisitors, monthA, monthB]);

  const handleCompareChange = (nextA: string, nextB: string) => {
    setMonthA(nextA);
    setMonthB(nextB);
    void loadMonthly(nextA, nextB);
  };

  const pendingApprovals = useMemo(
    () => bookings.filter((b) => b.status === "PENDING_OWNER"),
    [bookings]
  );

  const lowStockProducts = products.filter((p) => p.stock <= 8);

  const chartData: ChartSeriesPoint[] = useMemo(() => {
    if (!monthly || monthly.months.length === 0) {
      return data.revenueSeries.map((pt) => ({
        label: pt.day,
        services: pt.services,
        products: pt.products,
        onlineRevenue: pt.services + pt.products,
        offlineRevenue: 0,
        customers: 0,
      }));
    }
    const slice =
      chartWindow === "6m" ? monthly.months.slice(-6) : monthly.months;
    return slice.map((m) => ({
      label: m.label,
      services: m.serviceRevenue,
      products: m.productRevenue,
      onlineRevenue: m.onlineRevenue ?? 0,
      offlineRevenue: m.offlineRevenue ?? 0,
      customers: m.totalCustomers,
    }));
  }, [monthly, chartWindow, data.revenueSeries]);

  const updateFloor = async (patch: {
    staffCount?: number;
    manualOverride?: boolean;
    overrideWaiting?: number;
  }) => {
    setSavingCrowd(true);
    try {
      const res = await fetch("/api/crowd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        showToast("Live floor telemetry updated");
        onCrowdUpdated();
      }
    } finally {
      setSavingCrowd(false);
    }
  };

  const handleBookingDecision = async (
    id: string,
    status: "CONFIRMED" | "REJECTED"
  ) => {
    setActingBookingId(id);
    try {
      const res = await fetch(`/api/bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        showToast(`Booking ${status === "CONFIRMED" ? "confirmed" : "rejected"}`);
        onCrowdUpdated();
        void loadMonthly(monthA || undefined, monthB || undefined);
      } else {
        showToast("Failed to update booking");
      }
    } finally {
      setActingBookingId(null);
    }
  };

  const revGrowthPct = monthly?.thisMonthVsLastMonth.revenueGrowthPct ?? null;
  const custGrowthPct =
    monthly?.thisMonthVsLastMonth.customersGrowthPct ?? null;

  return (
    <div className="space-y-6">
      {/* Pending Owner Approval Card (Part 1 Fallback & Live Alert Box) */}
      {pendingApprovals.length > 0 && (
        <div className="bg-white rounded-3xl p-6 border-2 border-[#F96D24]/30 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-2xl bg-[#F96D24]/15 text-[#F96D24] flex items-center justify-center">
                <BellRing className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-[#141414]">
                  Pending Owner Approval ({pendingApprovals.length})
                </h2>
                <p className="text-[11px] text-[#8A8A8A]">
                  1-tap approve/reject incoming bookings or open WhatsApp alert
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate("bookings")}
              className="text-xs font-bold text-[#F96D24] cursor-pointer"
            >
              Manage All →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingApprovals.slice(0, 4).map((b) => {
              const waClean = toWaPhone(b.customerPhone);
              const waHref = waClean
                ? `https://wa.me/${waClean}?text=${encodeURIComponent(
                    `Hi ${b.customerName}, your booking at ${salonConfig.salonName} for ${b.specialist.serviceName} on ${b.date} at ${b.timeSlot} is CONFIRMED!`
                  )}`
                : `https://wa.me/?text=${encodeURIComponent(
                    `Booking confirmed for ${b.customerName} (${b.date} ${b.timeSlot})`
                  )}`;

              return (
                <div
                  key={b.id}
                  className="rounded-2xl bg-[#F6F6F6] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#141414] truncate">
                        {b.customerName} • {b.specialist.serviceName}
                      </p>
                      <p className="text-[11px] text-[#8A8A8A] mt-0.5">
                        {b.customerPhone} • {b.date} at {b.timeSlot}
                      </p>
                      {b.selectedStyleName && (
                        <div className="mt-1.5 inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white border border-gray-200">
                          {b.selectedStyleImage && (
                            <SalonImage
                              src={b.selectedStyleImage}
                              alt={b.selectedStyleName}
                              width={20}
                              height={20}
                              className="w-5 h-5 rounded-full object-cover"
                            />
                          )}
                          <span className="text-[10px] font-extrabold text-[#141414]">
                            Style: {b.selectedStyleName}
                          </span>
                        </div>
                      )}
                    </div>
                    <span className="text-sm font-extrabold text-[#F96D24] shrink-0">
                      ₹{b.price}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      disabled={actingBookingId === b.id}
                      onClick={() => void handleBookingDecision(b.id, "CONFIRMED")}
                      className="flex-1 min-w-[96px] py-2 px-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition"
                    >
                      <Check className="w-3.5 h-3.5" /> Confirm
                    </button>
                    <button
                      disabled={actingBookingId === b.id}
                      onClick={() => void handleBookingDecision(b.id, "REJECTED")}
                      className="flex-1 min-w-[96px] py-2 px-3 rounded-full bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 rounded-full bg-white text-[#141414] border border-gray-200 text-[11px] font-bold whitespace-nowrap hover:bg-gray-50"
                    >
                      WhatsApp
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#8A8A8A]">Today Revenue</p>
            <p className="text-2xl font-extrabold text-[#141414] mt-1">
              ₹{kpis.todayRevenue.toLocaleString("en-IN")}
            </p>
            <p className="text-[11px] font-semibold text-[#F96D24] mt-1">
              Online ₹{(kpis.todayOnlineRevenue ?? 0).toLocaleString("en-IN")} • Offline ₹{(kpis.todayOfflineRevenue ?? 0).toLocaleString("en-IN")}
            </p>
            <p className="text-[10px] text-[#8A8A8A] mt-0.5">
              {kpis.todayCustomers ?? 0} Customers ({kpis.todayOnlineCustomers ?? 0} Online • {kpis.todayOfflineCustomers ?? 0} Walk-in)
            </p>
          </div>
          <span className="w-12 h-12 rounded-2xl bg-[#F96D24]/10 text-[#F96D24] flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </span>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#8A8A8A]">Month Revenue</p>
            <p className="text-2xl font-extrabold text-[#141414] mt-1">
              ₹{kpis.totalRevenue.toLocaleString("en-IN")}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <GrowthBadge pct={revGrowthPct} />
            </div>
            <p className="text-[11px] font-semibold text-[#141414] mt-1">
              Online ₹{(kpis.onlineRevenue ?? 0).toLocaleString("en-IN")} • Offline ₹{(kpis.offlineRevenue ?? 0).toLocaleString("en-IN")}
            </p>
          </div>
          <span className="w-12 h-12 rounded-2xl bg-[#141414] text-white flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5 text-[#F96D24]" />
          </span>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#8A8A8A]">
              Monthly Customers
            </p>
            <p className="text-2xl font-extrabold text-[#141414] mt-1">
              {kpis.totalMonthlyVisitors}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <GrowthBadge pct={custGrowthPct} />
            </div>
            <p className="text-[11px] text-[#8A8A8A] mt-1">
              {kpis.onlineCustomers ?? 0} Completed Online • {kpis.offlineCustomers ?? 0} Walk-In POS
            </p>
          </div>
          <span className="w-12 h-12 rounded-2xl bg-[#F6F6F6] text-[#141414] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </span>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[#8A8A8A]">Live Crowd</p>
            <p className="text-2xl font-extrabold text-[#141414] mt-1">
              {crowd.waiting} waiting
            </p>
            <p className="text-[11px] font-semibold mt-1">
              <span
                className={
                  crowd.level === "busy"
                    ? "text-red-600"
                    : crowd.level === "moderate"
                    ? "text-amber-600"
                    : "text-emerald-600"
                }
              >
                {crowd.label}
              </span>{" "}
              <span className="text-[#8A8A8A]">(~{crowd.estWaitMinutes}m)</span>
            </p>
          </div>
          <span className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </span>
        </div>
      </div>

      {/* 8-col Upgraded Recharts Chart (6M / 12M & Revenue / Customers) + 4-col Live Floor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-extrabold text-[#141414]">
                {chartMetric === "channel"
                  ? "Monthly Revenue (Online vs Offline)"
                  : chartMetric === "revenue"
                  ? "Monthly Growth (Services vs Products)"
                  : "Monthly Customers Served"}
              </h2>
              <p className="text-xs text-[#8A8A8A]">
                {chartWindow === "6m" ? "Last 6 Months" : "Last 12 Months"}{" "}
                performance comparison
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-full bg-[#F6F6F6] p-1">
                {(
                  [
                    { id: "6m", label: "6 Months" },
                    { id: "12m", label: "12 Months" },
                  ] as const
                ).map((w) => (
                  <button
                    key={w.id}
                    onClick={() => setChartWindow(w.id)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer transition ${
                      chartWindow === w.id
                        ? "bg-[#141414] text-white"
                        : "text-[#8A8A8A] hover:text-[#141414]"
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>

              <div className="inline-flex rounded-full bg-[#F6F6F6] p-1">
                {(
                  [
                    { id: "channel", label: "Online vs Offline" },
                    { id: "revenue", label: "Svc vs Prod" },
                    { id: "customers", label: "Customers" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setChartMetric(m.id)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer transition ${
                      chartMetric === m.id
                        ? "bg-[#F96D24] text-white"
                        : "text-[#8A8A8A] hover:text-[#141414]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <RevenueAreaChart data={chartData} metric={chartMetric} />
        </div>

        {/* 4-col Live Floor Card */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#141414]">
                Live Floor Control
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  crowd.cameraStatus === "ONLINE"
                    ? "bg-emerald-100 text-emerald-700"
                    : crowd.cameraStatus === "OFFLINE"
                    ? "bg-red-100 text-red-700"
                    : "bg-amber-100 text-amber-700"
                }`}
              >
                {crowd.cameraStatus}
              </span>
            </div>
            <p className="text-xs text-[#8A8A8A] mt-1">
              Formula: <code>max(0, rawCount - staffCount)</code>
            </p>
          </div>

          <div className="rounded-2xl bg-[#F6F6F6] p-4 flex items-center justify-between">
            <span className="text-xs font-bold text-[#141414]">
              Camera rawCount
            </span>
            <span className="text-2xl font-extrabold text-[#F96D24]">
              {crowd.rawCount}
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#141414]">
                Active Staff Offset
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={savingCrowd}
                  onClick={() => {
                    const next = Math.max(1, staffCount - 1);
                    setStaffCount(next);
                    void updateFloor({ staffCount: next });
                  }}
                  className="w-8 h-8 rounded-full bg-[#F6F6F6] hover:bg-[#EAEAEA] flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-6 text-center text-sm font-extrabold">
                  {staffCount}
                </span>
                <button
                  disabled={savingCrowd}
                  onClick={() => {
                    const next = staffCount + 1;
                    setStaffCount(next);
                    void updateFloor({ staffCount: next });
                  }}
                  className="w-8 h-8 rounded-full bg-[#141414] text-white flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
              <span className="text-xs font-bold text-[#141414]">
                Manual Override
              </span>
              <input
                type="checkbox"
                checked={manualOverride}
                onChange={(e) => {
                  const next = e.target.checked;
                  setManualOverride(next);
                  void updateFloor({ manualOverride: next, overrideWaiting });
                }}
                className="w-4 h-4 accent-[#F96D24] cursor-pointer"
              />
            </div>

            {manualOverride && (
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#8A8A8A] font-semibold">
                  Override Waiting
                </span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={savingCrowd}
                    onClick={() => {
                      const next = Math.max(0, overrideWaiting - 1);
                      setOverrideWaiting(next);
                      void updateFloor({
                        manualOverride: true,
                        overrideWaiting: next,
                      });
                    }}
                    className="w-8 h-8 rounded-full bg-[#F6F6F6] flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-extrabold text-[#F96D24]">
                    {overrideWaiting}
                  </span>
                  <button
                    disabled={savingCrowd}
                    onClick={() => {
                      const next = overrideWaiting + 1;
                      setOverrideWaiting(next);
                      void updateFloor({
                        manualOverride: true,
                        overrideWaiting: next,
                      });
                    }}
                    className="w-8 h-8 rounded-full bg-[#F96D24] text-white flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Month-to-Month Compare Card */}
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-extrabold text-[#141414]">
              Month-to-Month Compare
            </h2>
            <p className="text-xs text-[#8A8A8A]">
              Side-by-side comparison of customers, service income, product sales &amp; growth %
            </p>
          </div>

          {monthly && (
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Compare Month A"
                value={monthA}
                onChange={(e) => handleCompareChange(e.target.value, monthB)}
                className="rounded-full bg-[#F6F6F6] px-4 py-2 text-xs font-bold text-[#141414] outline-none cursor-pointer"
              >
                {monthly.months.map((m) => (
                  <option key={`a-${m.month}`} value={m.month}>
                    {m.label}
                  </option>
                ))}
              </select>
              <span className="text-xs font-extrabold text-[#8A8A8A]">vs</span>
              <select
                aria-label="Compare Month B"
                value={monthB}
                onChange={(e) => handleCompareChange(monthA, e.target.value)}
                className="rounded-full bg-[#F96D24]/10 text-[#F96D24] px-4 py-2 text-xs font-bold outline-none cursor-pointer"
              >
                {monthly.months.map((m) => (
                  <option key={`b-${m.month}`} value={m.month}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {!monthly ? (
          <div className="h-28 rounded-2xl bg-[#F6F6F6] skeleton-shimmer" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              {
                title: "Total Customers",
                valA: monthly.comparison.metricsA.totalCustomers.toString(),
                valB: monthly.comparison.metricsB.totalCustomers.toString(),
                diff: monthly.comparison.diffPct.totalCustomers,
              },
              {
                title: "Online Revenue",
                valA: `₹${(monthly.comparison.metricsA.onlineRevenue ?? 0).toLocaleString("en-IN")}`,
                valB: `₹${(monthly.comparison.metricsB.onlineRevenue ?? 0).toLocaleString("en-IN")}`,
                diff: monthly.comparison.diffPct.onlineRevenue ?? 0,
              },
              {
                title: "Offline POS Bills",
                valA: `₹${(monthly.comparison.metricsA.offlineRevenue ?? 0).toLocaleString("en-IN")}`,
                valB: `₹${(monthly.comparison.metricsB.offlineRevenue ?? 0).toLocaleString("en-IN")}`,
                diff: monthly.comparison.diffPct.offlineRevenue ?? 0,
              },
              {
                title: "Total Revenue",
                valA: `₹${monthly.comparison.metricsA.totalRevenue.toLocaleString("en-IN")}`,
                valB: `₹${monthly.comparison.metricsB.totalRevenue.toLocaleString("en-IN")}`,
                diff: monthly.comparison.diffPct.totalRevenue,
              },
            ].map((row) => (
              <div
                key={row.title}
                className="rounded-2xl bg-[#F6F6F6] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#8A8A8A]">
                    {row.title}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      row.diff >= 0
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {row.diff >= 0 ? "+" : ""}
                    {row.diff}%
                  </span>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <p className="text-[10px] text-[#8A8A8A] font-semibold">
                      {monthly.comparison.metricsA.label}
                    </p>
                    <p className="text-sm font-bold text-[#555555]">
                      {row.valA}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-[#F96D24] font-bold">
                      {monthly.comparison.metricsB.label}
                    </p>
                    <p className="text-lg font-extrabold text-[#141414]">
                      {row.valB}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom: Recent Bookings & Low Stock Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#141414] flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-[#F96D24]" />
              Recent Bookings
            </h3>
            <button
              onClick={() => onNavigate("bookings")}
              className="text-xs font-bold text-[#F96D24] cursor-pointer"
            >
              View All →
            </button>
          </div>
          {bookings.length === 0 ? (
            <p className="text-xs text-[#8A8A8A] py-4">No bookings yet.</p>
          ) : (
            <div className="space-y-2.5">
              {bookings.slice(0, 5).map((b) => (
                <div
                  key={b.id}
                  className="rounded-2xl bg-[#F6F6F6] px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#141414] truncate">
                      {b.customerName} — {b.specialist.serviceName}
                    </p>
                    <p className="text-[11px] text-[#8A8A8A]">
                      {b.specialist.name} • {b.date} ({b.timeSlot})
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-extrabold text-[#F96D24]">
                      ₹{b.price}
                    </p>
                    <span className="text-[10px] font-bold text-[#555555]">
                      {b.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#141414] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#F96D24]" />
              Low Stock Watchlist ({lowStockProducts.length})
            </h3>
            <button
              onClick={() => onNavigate("products")}
              className="text-xs font-bold text-[#F96D24] cursor-pointer"
            >
              Manage Inventory →
            </button>
          </div>
          {lowStockProducts.length === 0 ? (
            <div className="rounded-2xl bg-emerald-50 text-emerald-700 p-4 text-xs font-semibold">
              All beauty products are well stocked!
            </div>
          ) : (
            <div className="space-y-2.5">
              {lowStockProducts.slice(0, 5).map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl bg-[#F6F6F6] px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#141414] truncate">
                      {p.name}
                    </p>
                    <p className="text-[11px] text-[#8A8A8A]">
                      {p.category} • ₹{p.price}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-red-100 text-red-700 text-[11px] font-extrabold shrink-0">
                    {p.stock} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
