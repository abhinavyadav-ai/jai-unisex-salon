"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  CheckCircle2,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Palette,
  Plus,
  Receipt,
  Scissors,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import type {
  AdminAnalyticsResponse,
  AdminNavSection,
} from "@/components/admin/types";
import { OverviewSection } from "@/components/admin/OverviewSection";
import { PosCashBoxSection } from "@/components/admin/PosCashBoxSection";
import { BookingsSection } from "@/components/admin/BookingsSection";
import { ProductsShippingSection } from "@/components/admin/ProductsShippingSection";
import { CustomersGrowthSection } from "@/components/admin/CustomersGrowthSection";
import { CustomizeSalonSection } from "@/components/admin/CustomizeSalonSection";
import { SystemSecuritySection } from "@/components/admin/SystemSecuritySection";
import { formatSalonHoursRange } from "@/lib/salonHours";

const NAV_ITEMS: Array<{
  id: AdminNavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "pos", label: "POS & Cash Box", icon: Receipt },
  { id: "bookings", label: "Bookings", icon: CalendarCheck },
  { id: "products", label: "Products & Shipping", icon: Package },
  { id: "customers", label: "Customers & Growth", icon: Users },
  { id: "customize", label: "Customize Salon", icon: Palette },
  { id: "system", label: "System & Security", icon: ShieldCheck },
];

export default function AdminDashboardPage() {
  const router = useRouter();
  const [section, setSection] = useState<AdminNavSection>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [data, setData] = useState<AdminAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 3000);
  };

  const loadAnalytics = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/analytics", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        router.push("/");
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as AdminAnalyticsResponse;
        setData(json);
      }
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const initialTimer = setTimeout(() => {
      void loadAnalytics();
    }, 0);
    const id = setInterval(() => {
      void loadAnalytics();
    }, 10_000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(id);
    };
  }, [loadAnalytics]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/admin-login");
    router.refresh();
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === section) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#F6F6F6] text-[#141414] flex overflow-x-hidden">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      {/* Fixed #141414 Left Sidebar (w-64, slide-over drawer on mobile) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#141414] text-white flex flex-col justify-between p-5 transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-2xl bg-[#F96D24] flex items-center justify-center shrink-0">
                <Scissors className="w-5 h-5 text-white -rotate-45" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold truncate">
                  {data?.salonConfig.salonName || "Jai Unisex Salon"}
                </p>
                <p className="text-[11px] text-white/55">Admin Control</p>
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden text-white/70 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-1.5" aria-label="Admin Sidebar">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = section === id;
              return (
                <button
                  key={id}
                  onClick={() => {
                    setSection(id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                    active
                      ? "bg-[#F96D24] text-white shadow-md shadow-[#F96D24]/25"
                      : "text-white/70 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-white/10 space-y-3">
          <div className="rounded-2xl bg-white/5 px-3.5 py-2.5 text-[11px] space-y-1">
            <p className="text-white/50">Live Floor</p>
            <p className="font-bold text-white">
              {data ? `${data.crowd.waiting} waiting (~${data.crowd.estWaitMinutes}m)` : "Syncing..."}
            </p>
            {data && (
              <p className="text-[10px] font-semibold text-[#F96D24]">
                Hours:{" "}
                {formatSalonHoursRange(
                  data.salonConfig.openingTime,
                  data.salonConfig.closingTime
                )}{" "}
                IST
              </p>
            )}
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-red-600 text-xs font-bold text-white cursor-pointer transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Admin Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 min-w-0 flex flex-col">
        {/* Sticky White Topbar */}
        <header className="sticky top-0 z-30 bg-white border-b border-gray-100 h-16 px-5 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden w-9 h-9 rounded-xl bg-[#F6F6F6] flex items-center justify-center cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-extrabold text-[#141414] truncate">
              {activeNav.label}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Live Camera Pill */}
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${
                data?.crowd.cameraStatus === "ONLINE"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-700"
              }`}
            >
              <span>{data?.crowd.cameraStatus === "ONLINE" ? "🟢" : "🔴"}</span>
              <span>
                {data?.crowd.cameraStatus === "ONLINE" ? "Online" : "Offline"}
              </span>
            </span>

            <button
              onClick={() => setSection("pos")}
              className="px-3.5 py-2 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Walk-In Bill</span>
              <span className="sm:hidden">POS</span>
            </button>

            <button
              onClick={handleLogout}
              className="px-3 py-2 rounded-full bg-[#F6F6F6] hover:bg-red-50 hover:text-red-600 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              title="Admin Logout"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="p-5 lg:p-8 max-w-7xl w-full mx-auto">
          {loading || !data ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((k) => (
                  <div
                    key={k}
                    className="h-28 rounded-3xl bg-white border border-gray-100 skeleton-shimmer"
                  />
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 h-80 rounded-3xl bg-white border border-gray-100 skeleton-shimmer" />
                <div className="lg:col-span-4 h-80 rounded-3xl bg-white border border-gray-100 skeleton-shimmer" />
              </div>
            </div>
          ) : (
            <div key={section} className="animate-tab-fade">
              {section === "overview" && (
                <OverviewSection
                  data={data}
                  onCrowdUpdated={loadAnalytics}
                  onNavigate={(tab) => setSection(tab)}
                  showToast={showToast}
                />
              )}

              {section === "pos" && (
                <PosCashBoxSection
                  data={data}
                  onUpdated={loadAnalytics}
                  showToast={showToast}
                />
              )}

              {section === "bookings" && (
                <BookingsSection
                  bookings={data.bookings}
                  salonName={data.salonConfig.salonName}
                  googleReviewUrl={data.salonConfig.googleReviewUrl}
                  onUpdated={loadAnalytics}
                  showToast={showToast}
                />
              )}

              {section === "products" && (
                <ProductsShippingSection
                  products={data.products}
                  orders={data.orders}
                  onUpdated={loadAnalytics}
                  showToast={showToast}
                />
              )}

              {section === "customers" && (
                <CustomersGrowthSection
                  allCustomers={data.allCustomers}
                  dueCustomers={data.dueCustomers}
                  specialists={data.specialists}
                  combos={data.combos}
                  salonConfig={data.salonConfig}
                  onUpdated={loadAnalytics}
                  showToast={showToast}
                />
              )}

              {section === "customize" && (
                <CustomizeSalonSection
                  salonConfig={data.salonConfig}
                  specialists={data.specialists}
                  styles={data.styles ?? []}
                  onUpdated={loadAnalytics}
                  showToast={showToast}
                />
              )}

              {section === "system" && (
                <SystemSecuritySection
                  data={data}
                  onUpdated={loadAnalytics}
                  showToast={showToast}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#141414] text-white px-4 py-3 rounded-full shadow-xl flex items-center gap-2 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-[#F96D24]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
