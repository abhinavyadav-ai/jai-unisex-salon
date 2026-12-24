"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  Cake,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronLeft,
  Copy,
  Crown,
  Gift,
  Heart,
  Home,
  LogOut,
  MessageCircle,
  Package,
  RefreshCw,
  Save,
  ShoppingBag,
  Truck,
  User,
} from "lucide-react";
import { MobileShell } from "@/components/MobileShell";
import { SalonImage } from "@/components/SalonImage";
import {
  QuickOnboardModal,
  type OnboardedCustomer,
} from "@/components/QuickOnboardModal";
import type { SalonConfigDTO } from "@/modules/config/service";

interface ProfileBooking {
  id: string;
  date: string;
  timeSlot: string;
  price: number;
  status: string;
  cancelToken?: string | null;
  specialist: {
    id: string;
    name: string;
    serviceName: string;
    image: string;
  };
}

interface ProfileOrder {
  id: string;
  itemsJson: string;
  total: number;
  paymentMethod: string;
  shippingStatus: string;
  trackingNote: string | null;
  deliveryAddress: string | null;
  createdAt: string;
}

interface SpecialistOption {
  id: string;
  name: string;
  serviceName: string;
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const PRESET_AVATARS = [
  "/images/avatar-user.jpg",
  "/images/spec-1.jpg",
  "/images/spec-3.jpg",
  "/images/spec-6.jpg",
];

export function CustomerProfileClient({
  initialHasSession,
  initialCustomer,
  initialBookings,
  initialOrders,
  specialists,
  config,
}: {
  initialHasSession: boolean;
  initialCustomer: OnboardedCustomer;
  initialBookings: ProfileBooking[];
  initialOrders: ProfileOrder[];
  specialists: SpecialistOption[];
  config: SalonConfigDTO;
}) {
  const router = useRouter();
  const [hasSession, setHasSession] = useState(initialHasSession);
  const [customer, setCustomer] = useState<OnboardedCustomer>(initialCustomer);
  const [bookings, setBookings] = useState<ProfileBooking[]>(initialBookings);
  const [orders, setOrders] = useState<ProfileOrder[]>(initialOrders);
  const [activeTab, setActiveTab] = useState<
    "customize" | "bookings" | "orders" | "rewards"
  >("customize");

  // Customize form fields
  const [name, setName] = useState(initialCustomer.name);
  const [phone, setPhone] = useState(initialCustomer.phone);
  const [email, setEmail] = useState(initialCustomer.email || "");
  const [avatarUrl, setAvatarUrl] = useState(
    initialCustomer.avatarUrl || "/images/avatar-user.jpg"
  );
  const [gender, setGender] = useState(
    initialCustomer.gender || "Prefer not to say"
  );
  const [birthMonth, setBirthMonth] = useState(initialCustomer.birthMonth);
  const [preferredSpecialistId, setPreferredSpecialistId] = useState(
    initialCustomer.preferredSpecialistId || ""
  );
  const [groomingNotes, setGroomingNotes] = useState(
    initialCustomer.groomingNotes || ""
  );
  const [deliveryAddress, setDeliveryAddress] = useState(
    initialCustomer.deliveryAddress || ""
  );

  const [saving, setSaving] = useState(false);
  const [activatingVip, setActivatingVip] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const accent = config.accentColor || "#F96D24";
  const currentMonth = new Date().getMonth() + 1;
  const isBirthdayMonth = config.birthdayEnabled && birthMonth === currentMonth;
  const totalVisits = bookings.length + orders.length;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((p) => (p === msg ? null : p));
    }, 3200);
  };

  const applyCustomerState = (c: OnboardedCustomer) => {
    setCustomer(c);
    setName(c.name);
    setPhone(c.phone);
    setEmail(c.email || "");
    setAvatarUrl(c.avatarUrl || "/images/avatar-user.jpg");
    setGender(c.gender || "Prefer not to say");
    setBirthMonth(c.birthMonth);
    setPreferredSpecialistId(c.preferredSpecialistId || "");
    setGroomingNotes(c.groomingNotes || "");
    setDeliveryAddress(c.deliveryAddress || "");
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200 * 1024) {
      showToast("Choose an avatar photo under 200 KB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || "");
      if (url) {
        setAvatarUrl(url);
        showToast("Avatar selected — tap Save Profile");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/customer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          avatarUrl,
          gender,
          birthMonth: Number(birthMonth),
          preferredSpecialistId: preferredSpecialistId || null,
          groomingNotes: groomingNotes.trim() || null,
          deliveryAddress: deliveryAddress.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to save profile");
        return;
      }
      applyCustomerState(data.customer);
      try {
        localStorage.setItem("salon_user_name", data.customer.name);
        localStorage.setItem("salon_user_phone", data.customer.phone);
      } catch {}
      showToast("Profile & preferences saved!");
      router.refresh();
    } catch {
      showToast("Network error saving profile");
    } finally {
      setSaving(false);
    }
  };

  const handleActivateVip = async () => {
    if (activatingVip) return;
    setActivatingVip(true);
    try {
      const res = await fetch("/api/vip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          paymentMethod: "UPI",
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.customer) applyCustomerState(data.customer);
        showToast(`VIP Pass activated! Enjoy ₹${config.vipPrice}/mo perks.`);
      } else {
        showToast("Could not activate VIP Pass");
      }
    } finally {
      setActivatingVip(false);
    }
  };

  const refreshBookings = async () => {
    const res = await fetch(
      `/api/bookings?phone=${encodeURIComponent(customer.phone)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const json = await res.json();
      setBookings(json.bookings ?? []);
    }
  };

  const refreshOrders = async () => {
    const res = await fetch(
      `/api/orders?phone=${encodeURIComponent(customer.phone)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const json = await res.json();
      setOrders(json.orders ?? []);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      try {
        localStorage.removeItem("salon_user_name");
        localStorage.removeItem("salon_user_phone");
      } catch {}
      router.push("/welcome");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const referralShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Hey! Book your next haircut or facial at ${config.salonName} using my code ${customer.referralCode} and we both get ₹${config.referralAmount} off!`
  )}`;

  return (
    <MobileShell>
      {accent.toLowerCase() !== "#f96d24" && (
        <style>{`
          .bg-\\[\\#F96D24\\] { background-color: ${accent} !important; }
          .text-\\[\\#F96D24\\] { color: ${accent} !important; }
          .border-\\[\\#F96D24\\] { border-color: ${accent} !important; }
        `}</style>
      )}

      {!hasSession && (
        <QuickOnboardModal
          salonName={config.salonName}
          accentColor={accent}
          onSuccess={(cust) => {
            applyCustomerState(cust);
            setHasSession(true);
            showToast(`Welcome, ${cust.name}!`);
            router.refresh();
          }}
        />
      )}

      <div className="px-5 pt-6 pb-32 min-h-screen flex flex-col space-y-4">
        {/* Top Nav Row */}
        <header className="flex items-center justify-between">
          <Link
            href="/"
            className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center text-[#111111]"
            aria-label="Back to Home"
          >
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div className="text-center">
            <p className="text-[11px] font-bold text-[#F96D24] uppercase tracking-wider">
              {config.salonName}
            </p>
            <h1 className="text-base font-extrabold text-[#111111]">
              My Salon Profile
            </h1>
          </div>
          <Link
            href="/welcome"
            className="px-3 py-1.5 rounded-full bg-white text-[11px] font-bold text-[#111111] shadow-sm"
          >
            Intro
          </Link>
        </header>

        {/* Top Identity & Loyalty Hero Card (#141414) */}
        <section className="rounded-3xl bg-[#141414] text-white p-5 shadow-lg space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <SalonImage
                src={avatarUrl}
                alt={customer.name}
                width={72}
                height={72}
                priority
                className="w-18 h-18 rounded-full object-cover ring-2 ring-[#F96D24]"
              />
              <label
                title="Upload profile photo"
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#F96D24] text-white flex items-center justify-center shadow cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-extrabold truncate">
                  {customer.name}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                    customer.isVipMember
                      ? "bg-[#F96D24] text-white"
                      : "bg-white/10 text-white/75"
                  }`}
                >
                  <Crown className="w-2.5 h-2.5" />
                  {customer.isVipMember ? "VIP PASS" : "MEMBER"}
                </span>
              </div>
              <p className="text-xs text-white/65 mt-0.5">{customer.phone}</p>
              {customer.email && (
                <p className="text-[11px] text-white/50 truncate">
                  {customer.email}
                </p>
              )}
            </div>
          </div>

          {/* Preset Avatars Row */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-white/55 font-medium">
              Quick Avatars:
            </span>
            <div className="flex items-center gap-2">
              {PRESET_AVATARS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setAvatarUrl(preset);
                    showToast("Avatar updated — tap Save Profile");
                  }}
                  className={`w-8 h-8 rounded-full overflow-hidden border-2 cursor-pointer transition ${
                    avatarUrl === preset
                      ? "border-[#F96D24] scale-110"
                      : "border-white/15 opacity-70 hover:opacity-100"
                  }`}
                >
                  <SalonImage
                    src={preset}
                    alt="Preset Avatar"
                    width={32}
                    height={32}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Total Visits & Loyalty Points */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="rounded-2xl bg-white/5 border border-white/10 px-3.5 py-2.5">
              <p className="text-[10px] uppercase tracking-wider text-white/55 font-bold">
                Total Visits
              </p>
              <p className="text-lg font-extrabold text-white mt-0.5">
                {totalVisits}
              </p>
            </div>
            <div className="rounded-2xl bg-white/5 border border-white/10 px-3.5 py-2.5">
              <p className="text-[10px] uppercase tracking-wider text-white/55 font-bold flex items-center gap-1">
                <Award className="w-3 h-3 text-[#F96D24]" /> Loyalty Points
              </p>
              <p className="text-lg font-extrabold text-[#F96D24] mt-0.5">
                {customer.loyaltyPoints} pts
              </p>
            </div>
          </div>
        </section>

        {/* 4 Orange-Accent Pill Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {(
            [
              { id: "customize", label: "Customize Profile" },
              { id: "bookings", label: `Bookings (${bookings.length})` },
              { id: "orders", label: `Orders (${orders.length})` },
              { id: "rewards", label: "Rewards" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                activeTab === tab.id
                  ? "bg-[#F96D24] text-white shadow-sm"
                  : "bg-white text-[#8A8A8A] hover:text-[#111111]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Customize Profile */}
        {activeTab === "customize" && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-3xl p-5 shadow-sm space-y-3.5"
          >
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="text-xs font-bold text-[#111111]">
                  Full Name
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-[#F96D24]/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-[#111111]">
                    Mobile Number
                  </label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-[#F96D24]/30"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#111111]">
                    Email
                  </label>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-[#F96D24]/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-[#111111]">
                    Gender
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5 text-xs font-semibold outline-none"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#111111]">
                    Birth Month (BDAY25)
                  </label>
                  <select
                    value={birthMonth}
                    onChange={(e) => setBirthMonth(Number(e.target.value))}
                    className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5 text-xs font-semibold outline-none"
                  >
                    {MONTHS.map((m, idx) => (
                      <option key={m} value={idx + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#111111]">
                  Preferred Barber / Specialist
                </label>
                <select
                  value={preferredSpecialistId}
                  onChange={(e) => setPreferredSpecialistId(e.target.value)}
                  className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5 text-xs font-semibold outline-none"
                >
                  <option value="">Any Available Specialist</option>
                  {specialists.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {s.serviceName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-[#111111]">
                  Grooming Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Low fade, scissor trim top, sensitive skin"
                  value={groomingNotes}
                  onChange={(e) => setGroomingNotes(e.target.value)}
                  className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-[#F96D24]/30"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#111111]">
                  Default Delivery Address (Beauty Products)
                </label>
                <textarea
                  rows={2}
                  placeholder="House/Flat No, Street, Landmark, PIN"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-[#F96D24]/30"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full h-12 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? "Saving Preferences..." : "Save Profile"}
            </button>
          </form>
        )}

        {/* Tab 2: Bookings */}
        {activeTab === "bookings" && (
          <div className="bg-white rounded-3xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#111111]">
                Your Appointments
              </h3>
              <button
                onClick={refreshBookings}
                className="text-xs font-bold text-[#F96D24] inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Refresh
              </button>
            </div>

            {bookings.length === 0 ? (
              <div className="text-center py-6 space-y-2">
                <Calendar className="w-7 h-7 text-[#8A8A8A] mx-auto" />
                <p className="text-xs text-[#8A8A8A]">
                  No appointments found for {customer.phone}.
                </p>
                <Link
                  href="/"
                  className="inline-block px-4 py-2 rounded-full bg-[#F96D24] text-white text-xs font-bold"
                >
                  Browse Services
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-2xl bg-[#F6F6F6] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SalonImage
                        src={b.specialist.image}
                        alt={b.specialist.name}
                        width={48}
                        height={48}
                        className="w-12 h-12 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#111111] truncate">
                          {b.specialist.serviceName}
                        </p>
                        <p className="text-[11px] text-[#8A8A8A] truncate">
                          with {b.specialist.name} • {b.date} ({b.timeSlot})
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs font-bold text-[#F96D24]">
                            ₹{b.price}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              b.status === "CONFIRMED" || b.status === "Confirmed"
                                ? "bg-emerald-50 text-emerald-700"
                                : b.status === "PENDING_OWNER"
                                ? "bg-amber-50 text-amber-700"
                                : b.status === "REJECTED" ||
                                  b.status === "Cancelled" ||
                                  b.status === "CANCELLED" ||
                                  b.status === "NO_SHOW"
                                ? "bg-red-50 text-red-700"
                                : "bg-white text-[#111111]"
                            }`}
                          >
                            {b.status === "PENDING_OWNER"
                              ? "Awaiting Approval"
                              : b.status === "NO_SHOW"
                              ? "No-Show"
                              : b.status}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <Link
                        href={`/book/${b.specialist.id}`}
                        className="px-3 py-1.5 rounded-full bg-[#F96D24] text-white text-[11px] font-bold whitespace-nowrap"
                      >
                        Book Again
                      </Link>
                      {b.cancelToken &&
                        (b.status === "PENDING_OWNER" ||
                          b.status === "CONFIRMED" ||
                          b.status === "Confirmed") && (
                          <a
                            href={`/api/bookings/cancel?token=${encodeURIComponent(
                              b.cancelToken
                            )}`}
                            className="px-3 py-1 rounded-full bg-white border border-red-200 text-red-600 text-[10px] font-bold whitespace-nowrap"
                          >
                            1-Tap Cancel
                          </a>
                        )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Orders & Shipping Tracker */}
        {activeTab === "orders" && (
          <div className="bg-white rounded-3xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#F96D24]" />
                <h3 className="text-sm font-extrabold text-[#111111]">
                  Beauty Product Orders
                </h3>
              </div>
              <button
                onClick={refreshOrders}
                className="text-xs font-bold text-[#F96D24] inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Refresh
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="text-center py-6 space-y-2">
                <Package className="w-7 h-7 text-[#8A8A8A] mx-auto" />
                <p className="text-xs text-[#8A8A8A]">
                  No product orders yet for {customer.phone}.
                </p>
                <Link
                  href="/shop"
                  className="inline-block px-4 py-2 rounded-full bg-[#F96D24] text-white text-xs font-bold"
                >
                  Open Beauty Shop
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((o) => {
                  let itemText = "Beauty Order";
                  try {
                    const parsed = JSON.parse(o.itemsJson) as Array<{
                      name: string;
                      qty: number;
                    }>;
                    itemText = parsed.map((p) => `${p.qty}× ${p.name}`).join(", ");
                  } catch {}
                  const steps = ["PENDING", "PACKED", "SHIPPED", "DELIVERED"];
                  const activeIdx =
                    o.shippingStatus === "PICKUP"
                      ? 3
                      : Math.max(0, steps.indexOf(o.shippingStatus));

                  return (
                    <div
                      key={o.id}
                      className="rounded-2xl bg-[#F6F6F6] p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#111111] truncate">
                            {itemText}
                          </p>
                          <p className="text-[11px] text-[#8A8A8A] truncate">
                            {o.trackingNote || `${o.paymentMethod} • Paid`}
                          </p>
                          {o.deliveryAddress && (
                            <p className="text-[10px] text-[#555555] mt-0.5 truncate">
                              Ship to: {o.deliveryAddress}
                            </p>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-extrabold text-[#111111]">
                            ₹{o.total}
                          </p>
                          <span className="inline-block px-2 py-0.5 rounded-full bg-white text-[#F96D24] text-[10px] font-bold">
                            {o.shippingStatus}
                          </span>
                        </div>
                      </div>

                      {o.shippingStatus !== "PICKUP" && (
                        <div className="grid grid-cols-4 gap-1 pt-1">
                          {steps.map((st, idx) => (
                            <div key={st} className="space-y-1">
                              <div
                                className={`h-1.5 rounded-full ${
                                  idx <= activeIdx
                                    ? "bg-[#F96D24]"
                                    : "bg-black/10"
                                }`}
                              />
                              <p className="text-[9px] font-bold text-center text-[#8A8A8A]">
                                {st}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Rewards (VIP, Birthday, Referral) */}
        {activeTab === "rewards" && (
          <div className="space-y-4">
            {config.vipEnabled && (
              <div className="rounded-3xl bg-[#141414] text-white p-5 shadow-md space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Crown className="w-5 h-5 text-[#F96D24]" />
                    <span className="text-sm font-extrabold">
                      {customer.isVipMember
                        ? "VIP Membership Active"
                        : "Upgrade to VIP Pass"}
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F96D24] text-white text-[10px] font-bold">
                    {customer.isVipMember ? "ACTIVE" : `₹${config.vipPrice}/mo`}
                  </span>
                </div>
                <p className="text-xs text-white/75">{config.vipPerks}</p>
                {!customer.isVipMember && (
                  <button
                    onClick={handleActivateVip}
                    disabled={activatingVip}
                    className="px-4 py-2 rounded-full bg-[#F96D24] text-white text-xs font-bold cursor-pointer"
                  >
                    {activatingVip
                      ? "Activating..."
                      : `Activate VIP Pass • ₹${config.vipPrice}`}
                  </button>
                )}
              </div>
            )}

            {config.birthdayEnabled && (
              <div className="bg-white rounded-3xl p-5 shadow-sm flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-2xl bg-[#F96D24]/15 text-[#F96D24] flex items-center justify-center shrink-0">
                    <Cake className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-xs font-extrabold text-[#111111]">
                      Birthday Treat ({MONTHS[birthMonth - 1]})
                    </p>
                    <p className="text-[11px] text-[#8A8A8A]">
                      {isBirthdayMonth
                        ? `Unlocked! ${config.birthdayDiscount}% Off with BDAY25`
                        : `Unlocks ${config.birthdayDiscount}% off in ${MONTHS[birthMonth - 1]}`}
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#F6F6F6] text-[11px] font-extrabold text-[#F96D24]">
                  BDAY25
                </span>
              </div>
            )}

            {config.referralEnabled && (
              <div className="bg-white rounded-3xl p-5 shadow-sm space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-[#F96D24]/15 text-[#F96D24] flex items-center justify-center">
                    <Gift className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#111111]">
                      Refer &amp; Earn ₹{config.referralAmount}
                    </h3>
                    <p className="text-[11px] text-[#8A8A8A]">
                      Share your unique code via WhatsApp
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F6F6F6] px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] uppercase text-[#8A8A8A] font-bold">
                      Referral Code
                    </p>
                    <p className="text-base font-extrabold tracking-wider text-[#111111]">
                      {customer.referralCode}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(customer.referralCode);
                      showToast(`Copied ${customer.referralCode}`);
                    }}
                    className="px-3 py-1.5 rounded-full bg-white text-xs font-bold shadow-sm inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#F96D24]" /> Copy
                  </button>
                </div>

                <a
                  href={referralShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  Share on WhatsApp
                </a>
              </div>
            )}
          </div>
        )}

        {/* Logout Button at Bottom */}
        <div className="pt-2">
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full h-12 rounded-full bg-white border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
          >
            <LogOut className="w-4 h-4" />
            {loggingOut ? "Signing Out..." : "Logout"}
          </button>
        </div>
      </div>

      {/* Floating Dark Pill Bottom Navigation */}
      <nav
        aria-label="Primary Bottom Navigation"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[398px] z-40"
      >
        <div className="bg-[#141414] rounded-full p-2 shadow-[0_14px_34px_rgba(0,0,0,0.28)] flex items-center justify-between gap-1.5">
          <Link
            href="/"
            aria-label="Home"
            className="w-11 h-11 rounded-full bg-[#222222] text-[#9E9E9E] hover:text-white flex items-center justify-center"
          >
            <Home className="w-[18px] h-[18px]" />
          </Link>
          <Link
            href="/shop"
            aria-label="Shop"
            className="w-11 h-11 rounded-full bg-[#222222] text-[#9E9E9E] hover:text-white flex items-center justify-center"
          >
            <ShoppingBag className="w-[18px] h-[18px]" />
          </Link>
          <Link
            href="/?tab=Favorites"
            aria-label="Favorites"
            className="w-11 h-11 rounded-full bg-[#222222] text-[#9E9E9E] hover:text-white flex items-center justify-center"
          >
            <Heart className="w-[18px] h-[18px]" />
          </Link>
          <span className="bg-white rounded-full py-1.5 pl-1.5 pr-4 flex items-center gap-2">
            <span className="w-9 h-9 rounded-full bg-[#F96D24] text-white flex items-center justify-center shadow-sm">
              <User className="w-[17px] h-[17px]" />
            </span>
            <span className="text-[#F96D24] text-[13px] font-bold">
              Profile
            </span>
          </span>
        </div>
      </nav>

      {toast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-[#141414] text-white px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2 text-xs font-semibold max-w-[390px]">
          <CheckCircle2 className="w-4 h-4 text-[#F96D24] shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}
    </MobileShell>
  );
}
