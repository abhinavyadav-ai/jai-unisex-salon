"use client";

import React, { useMemo, useState } from "react";
import {
  Award,
  Cake,
  Crown,
  Gift,
  MessageCircle,
  Plus,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  Zap,
} from "lucide-react";
import type { SalonConfigDTO, UpsellItem } from "@/modules/config/service";
import {
  toWaPhone,
  type AdminCombo,
  type AdminCustomerRow,
  type AdminSpecialist,
} from "./types";

export function CustomersGrowthSection({
  allCustomers,
  dueCustomers,
  specialists,
  combos,
  salonConfig,
  onUpdated,
  showToast,
}: {
  allCustomers: AdminCustomerRow[];
  dueCustomers: AdminCustomerRow[];
  specialists: AdminSpecialist[];
  combos: AdminCombo[];
  salonConfig: SalonConfigDTO;
  onUpdated: () => void;
  showToast: (msg: string) => void;
}) {
  const [subTab, setSubTab] = useState<"all" | "due" | "growth">("all");
  const [search, setSearch] = useState("");
  const [nowMs] = useState(() => Date.now());

  // Growth controls state
  const [configDraft, setConfigDraft] = useState<SalonConfigDTO>(salonConfig);
  const [savingGrowth, setSavingGrowth] = useState(false);

  // Combo creator
  const [newCombo, setNewCombo] = useState({
    title: "",
    description: "",
    price: 299,
    originalPrice: 399,
  });

  const specialistNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of specialists) map.set(s.id, s.name);
    return map;
  }, [specialists]);

  const filteredCustomers = useMemo(() => {
    if (!search.trim()) return allCustomers;
    const q = search.trim().toLowerCase();
    return allCustomers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.referralCode.toLowerCase().includes(q)
    );
  }, [allCustomers, search]);

  const buildDueOfferHref = (name: string, phone: string) => {
    const clean = toWaPhone(phone);
    const msg = `Hi ${name}, long time no see! Show this message for ₹${configDraft.referralAmount} off your next haircut or facial this week at ${salonConfig.salonName}.`;
    return `https://wa.me/${clean}?text=${encodeURIComponent(msg)}`;
  };

  const handleSaveGrowth = async (overrideDraft?: SalonConfigDTO) => {
    const target = overrideDraft ?? configDraft;
    setSavingGrowth(true);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          happyHourEnabled: target.happyHourEnabled,
          happyHourDiscount: Number(target.happyHourDiscount),
          happyHourThreshold: Number(target.happyHourThreshold),
          vipEnabled: target.vipEnabled,
          vipPrice: Number(target.vipPrice),
          vipPerks: target.vipPerks,
          referralEnabled: target.referralEnabled,
          referralAmount: Number(target.referralAmount),
          birthdayEnabled: target.birthdayEnabled,
          birthdayDiscount: Number(target.birthdayDiscount),
          autoCancelMins: Number(target.autoCancelMins),
          advanceAbove: Number(target.advanceAbove),
          requireAdvance: target.requireAdvance,
          upsells: target.upsells,
        }),
      });
      if (res.ok) {
        showToast("Growth offers & No-Show rules saved");
        onUpdated();
      } else {
        showToast("Failed to save growth settings");
      }
    } finally {
      setSavingGrowth(false);
    }
  };

  const handleToggleCustomerBlock = async (
    customerId: string,
    nextBlocked: boolean
  ) => {
    const res = await fetch(`/api/admin/customers/${customerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        isBlocked: nextBlocked,
        resetNoShowCount: !nextBlocked,
      }),
    });
    if (res.ok) {
      showToast(
        nextBlocked
          ? "Customer blocked from online booking"
          : "Customer unblocked & No-Show count reset"
      );
      onUpdated();
    } else {
      showToast("Failed to update customer booking access");
    }
  };

  const handleAddCombo = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/combos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newCombo,
        price: Number(newCombo.price),
        originalPrice: Number(newCombo.originalPrice),
        imageUrl: "/images/promo-banner.jpg",
      }),
    });
    if (res.ok) {
      showToast("Combo added");
      setNewCombo({ title: "", description: "", price: 299, originalPrice: 399 });
      onUpdated();
    }
  };

  const handleDeleteCombo = async (id: string) => {
    const res = await fetch(`/api/admin/combos/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Combo deleted");
      onUpdated();
    }
  };

  const addUpsell = () => {
    const next: UpsellItem = {
      id: `addon-${Date.now()}`,
      name: "Quick Add-on",
      price: 50,
      subtitle: "10 mins finish",
    };
    setConfigDraft((p) => ({ ...p, upsells: [...p.upsells, next] }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setSubTab("all")}
          className={`px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
            subTab === "all"
              ? "bg-[#F96D24] text-white shadow-sm"
              : "bg-white text-[#8A8A8A] border border-gray-100"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          All Customers ({allCustomers.length})
        </button>
        <button
          onClick={() => setSubTab("due")}
          className={`px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
            subTab === "due"
              ? "bg-[#F96D24] text-white shadow-sm"
              : "bg-white text-[#8A8A8A] border border-gray-100"
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          Due for Visit 30+ Days ({dueCustomers.length})
        </button>
        <button
          onClick={() => setSubTab("growth")}
          className={`px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
            subTab === "growth"
              ? "bg-[#F96D24] text-white shadow-sm"
              : "bg-white text-[#8A8A8A] border border-gray-100"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Growth Controls
        </button>
      </div>

      {/* 1. All Customers */}
      {subTab === "all" && (
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-[#141414]">
              Customer Directory
            </h2>
            <div className="w-full sm:w-72 rounded-full bg-[#F6F6F6] px-4 py-2 flex items-center gap-2">
              <Search className="w-4 h-4 text-[#8A8A8A]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, phone, code..."
                className="w-full bg-transparent text-xs font-semibold outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-100 text-[11px] uppercase text-[#8A8A8A]">
                  <th className="py-3 pr-4">Name</th>
                  <th className="py-3 pr-4">Phone</th>
                  <th className="py-3 pr-4">Visits</th>
                  <th className="py-3 pr-4">No-Shows</th>
                  <th className="py-3 pr-4">Tier</th>
                  <th className="py-3 pr-4">Loyalty Points</th>
                  <th className="py-3 pr-4">Preferred Barber</th>
                  <th className="py-3">Booking Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredCustomers.map((c) => {
                  const blocked = c.isBlocked || (c.noShowCount ?? 0) >= 2;
                  return (
                    <tr
                      key={c.id}
                      className="hover:bg-[#F9F9F9] transition-colors"
                    >
                      <td className="py-3.5 pr-4 font-bold text-[#141414]">
                        {c.name}
                      </td>
                      <td className="py-3.5 pr-4 text-[#555555]">{c.phone}</td>
                      <td className="py-3.5 pr-4 font-bold">{c.visitsCount}</td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                            (c.noShowCount ?? 0) >= 2
                              ? "bg-red-50 text-red-700"
                              : (c.noShowCount ?? 0) === 1
                              ? "bg-amber-50 text-amber-700"
                              : "bg-[#F6F6F6] text-[#8A8A8A]"
                          }`}
                        >
                          {c.noShowCount ?? 0}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4">
                        {c.isVipMember ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#141414] text-[#F96D24] text-[10px] font-extrabold">
                            VIP
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#8A8A8A]">
                            Standard
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 font-bold text-[#F96D24]">
                        <span className="inline-flex items-center gap-1">
                          <Award className="w-3.5 h-3.5" /> {c.loyaltyPoints} pts
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 text-[#555555]">
                        {c.preferredSpecialistId
                          ? specialistNameById.get(c.preferredSpecialistId) ||
                            "Assigned"
                          : "Any"}
                      </td>
                      <td className="py-3.5">
                        {blocked ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleCustomerBlock(c.id, false)
                            }
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer active:scale-95 transition"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Unblock
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleCustomerBlock(c.id, true)
                            }
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F6F6F6] hover:bg-red-50 hover:text-red-700 text-[#555555] text-[11px] font-bold cursor-pointer active:scale-95 transition"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            Block
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. Due for Visit */}
      {subTab === "due" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {dueCustomers.length === 0 ? (
            <div className="md:col-span-2 xl:col-span-3 bg-white rounded-3xl p-10 border border-gray-100 text-center text-xs text-[#8A8A8A]">
              All customers visited within the last 30 days!
            </div>
          ) : (
            dueCustomers.map((c) => {
              const daysAgo = Math.max(
                31,
                Math.floor((nowMs - new Date(c.lastVisitAt).getTime()) / 86400000)
              );
              return (
                <div
                  key={c.id}
                  className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#141414]">
                        {c.name}
                      </h3>
                      <p className="text-xs text-[#8A8A8A] mt-0.5">{c.phone}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                      {daysAgo}d ago
                    </span>
                  </div>
                  <a
                    href={buildDueOfferHref(c.name, c.phone)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-10 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Send Offer on WhatsApp
                  </a>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 3. Growth Controls (2-col grid) */}
      {subTab === "growth" && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              onClick={() => handleSaveGrowth()}
              disabled={savingGrowth}
              className="px-5 py-2.5 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {savingGrowth ? "Saving..." : "Save All Growth Rules"}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Happy Hour Card */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[#F96D24]" />
                  <h3 className="text-sm font-extrabold">Dynamic Happy Hour</h3>
                </div>
                <input
                  type="checkbox"
                  checked={configDraft.happyHourEnabled}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      happyHourEnabled: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-[#F96D24]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-[#8A8A8A]">
                    Discount (%)
                  </label>
                  <input
                    type="number"
                    value={configDraft.happyHourDiscount}
                    onChange={(e) =>
                      setConfigDraft((p) => ({
                        ...p,
                        happyHourDiscount: Number(e.target.value) || 20,
                      }))
                    }
                    className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#8A8A8A]">
                    Max Waiting Threshold
                  </label>
                  <input
                    type="number"
                    value={configDraft.happyHourThreshold}
                    onChange={(e) =>
                      setConfigDraft((p) => ({
                        ...p,
                        happyHourThreshold: Number(e.target.value) || 3,
                      }))
                    }
                    className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-bold outline-none"
                  />
                </div>
              </div>
            </div>

            {/* VIP Pass Card */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-[#F96D24]" />
                  <h3 className="text-sm font-extrabold">VIP Monthly Pass</h3>
                </div>
                <input
                  type="checkbox"
                  checked={configDraft.vipEnabled}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      vipEnabled: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-[#F96D24]"
                />
              </div>
              <div className="space-y-2.5">
                <input
                  type="number"
                  value={configDraft.vipPrice}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      vipPrice: Number(e.target.value) || 299,
                    }))
                  }
                  className="w-full rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-bold outline-none"
                />
                <input
                  value={configDraft.vipPerks}
                  onChange={(e) =>
                    setConfigDraft((p) => ({ ...p, vipPerks: e.target.value }))
                  }
                  className="w-full rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-semibold outline-none"
                />
              </div>
            </div>

            {/* Referral Card */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4 text-[#F96D24]" />
                  <h3 className="text-sm font-extrabold">Refer &amp; Earn</h3>
                </div>
                <input
                  type="checkbox"
                  checked={configDraft.referralEnabled}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      referralEnabled: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-[#F96D24]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-[#8A8A8A]">
                  Reward Discount (₹)
                </label>
                <input
                  type="number"
                  value={configDraft.referralAmount}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      referralAmount: Number(e.target.value) || 100,
                    }))
                  }
                  className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-bold outline-none"
                />
              </div>
            </div>

            {/* No-Show Protection & ₹50 Advance Card */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#F96D24]" />
                  <h3 className="text-sm font-extrabold">
                    No-Show Protection &amp; ₹50 UPI Advance
                  </h3>
                </div>
                <label className="inline-flex items-center gap-2 text-[11px] font-bold text-[#141414] cursor-pointer">
                  <span>Require Advance</span>
                  <input
                    type="checkbox"
                    checked={configDraft.requireAdvance}
                    onChange={(e) =>
                      setConfigDraft((p) => ({
                        ...p,
                        requireAdvance: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#F96D24]"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-[#8A8A8A]">
                    Auto No-Show After (mins)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={configDraft.autoCancelMins}
                    onChange={(e) =>
                      setConfigDraft((p) => ({
                        ...p,
                        autoCancelMins: Number(e.target.value) || 15,
                      }))
                    }
                    className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#8A8A8A]">
                    ₹50 Advance Above (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={configDraft.advanceAbove}
                    onChange={(e) =>
                      setConfigDraft((p) => ({
                        ...p,
                        advanceAbove: Number(e.target.value) || 500,
                      }))
                    }
                    className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-bold outline-none"
                  />
                </div>
              </div>
              <p className="text-[11px] text-[#8A8A8A]">
                Customers with 2+ No-Shows are auto-blocked from online booking
                until unblocked in All Customers.
              </p>
            </div>

            {/* Birthday Card */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cake className="w-4 h-4 text-[#F96D24]" />
                  <h3 className="text-sm font-extrabold">Birthday Coupon</h3>
                </div>
                <input
                  type="checkbox"
                  checked={configDraft.birthdayEnabled}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      birthdayEnabled: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-[#F96D24]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-[#8A8A8A]">
                  BDAY25 Discount (%)
                </label>
                <input
                  type="number"
                  value={configDraft.birthdayDiscount}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      birthdayDiscount: Number(e.target.value) || 25,
                    }))
                  }
                  className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-bold outline-none"
                />
              </div>
            </div>

            {/* Combos Card */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
              <h3 className="text-sm font-extrabold">
                Combo Packages ({combos.length})
              </h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {combos.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold truncate">{c.title}</p>
                      <p className="text-[11px] text-[#F96D24] font-bold">
                        ₹{c.price}{" "}
                        <span className="line-through text-[#8A8A8A]">
                          ₹{c.originalPrice}
                        </span>
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteCombo(c.id)}
                      className="text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddCombo} className="space-y-2 pt-2">
                <input
                  required
                  placeholder="Combo Title"
                  value={newCombo.title}
                  onChange={(e) =>
                    setNewCombo((p) => ({ ...p, title: e.target.value }))
                  }
                  className="w-full rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-semibold outline-none"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    placeholder="Items"
                    value={newCombo.description}
                    onChange={(e) =>
                      setNewCombo((p) => ({ ...p, description: e.target.value }))
                    }
                    className="col-span-1 rounded-2xl bg-[#F6F6F6] px-2.5 py-2 text-xs outline-none"
                  />
                  <input
                    type="number"
                    required
                    value={newCombo.price}
                    onChange={(e) =>
                      setNewCombo((p) => ({
                        ...p,
                        price: Number(e.target.value),
                      }))
                    }
                    className="rounded-2xl bg-[#F6F6F6] px-2.5 py-2 text-xs font-bold outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-2xl bg-[#141414] text-white text-xs font-bold cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
              </form>
            </div>

            {/* Checkout Upsells Card */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold">
                  Checkout Upsells ({configDraft.upsells.length})
                </h3>
                <button
                  type="button"
                  onClick={addUpsell}
                  className="px-3 py-1.5 rounded-full bg-[#F6F6F6] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3 text-[#F96D24]" /> Add
                </button>
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {configDraft.upsells.map((u, idx) => (
                  <div
                    key={u.id}
                    className="rounded-2xl bg-[#F6F6F6] p-3 grid grid-cols-12 gap-2 items-center"
                  >
                    <input
                      value={u.name}
                      onChange={(e) =>
                        setConfigDraft((p) => ({
                          ...p,
                          upsells: p.upsells.map((x, i) =>
                            i === idx ? { ...x, name: e.target.value } : x
                          ),
                        }))
                      }
                      className="col-span-6 rounded-xl bg-white px-2.5 py-1.5 text-xs font-bold outline-none"
                    />
                    <input
                      type="number"
                      value={u.price}
                      onChange={(e) =>
                        setConfigDraft((p) => ({
                          ...p,
                          upsells: p.upsells.map((x, i) =>
                            i === idx
                              ? { ...x, price: Number(e.target.value) || 0 }
                              : x
                          ),
                        }))
                      }
                      className="col-span-4 rounded-xl bg-white px-2.5 py-1.5 text-xs font-bold outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setConfigDraft((p) => ({
                          ...p,
                          upsells: p.upsells.filter((_, i) => i !== idx),
                        }))
                      }
                      className="col-span-2 text-red-500 flex justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
