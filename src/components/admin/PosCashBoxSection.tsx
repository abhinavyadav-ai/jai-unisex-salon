"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileText,
  MessageCircle,
  Minus,
  Plus,
  Receipt,
  ShoppingBag,
  Trash2,
  Wallet,
} from "lucide-react";
import { toWaPhone, type AdminAnalyticsResponse } from "./types";
import { SalonImage } from "@/components/SalonImage";

interface PosCartItem {
  id: string;
  name: string;
  type: "product" | "service";
  price: number;
  qty: number;
}

const JAI_PRESETS = [
  { id: "spec-1", label: "Haircut ₹60", name: "Boys Haircut", price: 60 },
  { id: "spec-2", label: "Beard ₹40", name: "Beard Trim & Styling", price: 40 },
  { id: "spec-3", label: "Hair Wash ₹30", name: "Hair Wash & Conditioning", price: 30 },
  { id: "spec-5", label: "Face Massage ₹100", name: "Face Massage", price: 100 },
  { id: "spec-9", label: "D-Tan ₹300", name: "D-Tan Pack Treatment", price: 300 },
  { id: "spec-13", label: "Hair Spa ₹650", name: "Deep Nourishing Hair Spa", price: 650 },
  { id: "spec-10", label: "Facial ₹1000", name: "Fruit & Vitamin-C Glow Facial", price: 1000 },
];

export function PosCashBoxSection({
  data,
  onUpdated,
  showToast,
}: {
  data: AdminAnalyticsResponse;
  onUpdated: () => void;
  showToast: (msg: string) => void;
}) {
  const { products, cashBox, salonConfig } = data;

  const [posItems, setPosItems] = useState<PosCartItem[]>([]);
  const [posCustomer, setPosCustomer] = useState("");
  const [posPhone, setPosPhone] = useState("");
  const [customLabel, setCustomLabel] = useState("");
  const [customAmount, setCustomAmount] = useState("");
  const [posPromo20, setPosPromo20] = useState(false);
  const [submittingMethod, setSubmittingMethod] = useState<string | null>(null);
  const [lastReceipt, setLastReceipt] = useState<{
    orderId: string;
    invoiceNumber: string;
    name: string;
    phone: string;
    total: number;
    method: string;
    summary: string;
  } | null>(null);

  const [openingCash, setOpeningCash] = useState(String(cashBox.openingCash));
  const [countedCash, setCountedCash] = useState(
    cashBox.countedCash !== null && cashBox.countedCash !== undefined
      ? String(cashBox.countedCash)
      : ""
  );
  const [cashNotes, setCashNotes] = useState(cashBox.notes ?? "");
  const [savingCashBox, setSavingCashBox] = useState(false);

  const addItem = (item: Omit<PosCartItem, "qty">) => {
    setPosItems((prev) => {
      const idx = prev.findIndex(
        (x) => x.id === item.id && x.type === item.type
      );
      if (idx >= 0) {
        return prev.map((x, i) => (i === idx ? { ...x, qty: x.qty + 1 } : x));
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const adjustQty = (id: string, type: "product" | "service", delta: number) => {
    setPosItems((prev) =>
      prev
        .map((x) =>
          x.id === id && x.type === type ? { ...x, qty: x.qty + delta } : x
        )
        .filter((x) => x.qty > 0)
    );
  };

  const addCustomAmount = () => {
    const amt = Math.round(Number(customAmount));
    if (!Number.isFinite(amt) || amt <= 0) {
      showToast("Enter a valid custom ₹ amount");
      return;
    }
    const label = customLabel.trim() || `Custom Service ₹${amt}`;
    addItem({
      id: `custom-${Date.now()}`,
      name: label,
      type: "service",
      price: amt,
    });
    setCustomLabel("");
    setCustomAmount("");
  };

  const subtotal = posItems.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = posPromo20 ? Math.round(subtotal * 0.2) : 0;
  const total = Math.max(0, subtotal - discount);

  const handleCheckout = async (method: "CASH" | "UPI" | "CARD") => {
    if (posItems.length === 0 || submittingMethod) return;
    setSubmittingMethod(method);
    const finalName = posCustomer.trim() || "Walk-in Customer";
    try {
      const res = await fetch("/api/pos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: finalName,
          customerPhone: posPhone.trim() || undefined,
          items: posItems,
          discount,
          paymentMethod: method,
          source: "OFFLINE",
        }),
      });
      if (res.ok) {
        const created = (await res.json()) as {
          order?: { id: string; invoiceNumber?: string | null };
        };
        const orderId = created.order?.id || "";
        const invoiceNumber = created.order?.invoiceNumber || orderId;
        const summary = posItems.map((i) => `${i.qty}× ${i.name}`).join(", ");
        setLastReceipt({
          orderId,
          invoiceNumber,
          name: finalName,
          phone: posPhone.trim(),
          total,
          method,
          summary,
        });
        setPosItems([]);
        setPosPromo20(false);
        setPosCustomer("");
        setPosPhone("");
        showToast(`Saved ₹${total} (${method}) • ${invoiceNumber}`);
        onUpdated();
      } else {
        showToast("POS checkout failed");
      }
    } finally {
      setSubmittingMethod(null);
    }
  };

  const handleReconcile = async () => {
    setSavingCashBox(true);
    try {
      const res = await fetch("/api/pos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reconcile",
          openingCash: Number(openingCash) || 0,
          countedCash:
            countedCash.trim() === "" ? undefined : Number(countedCash),
          notes: cashNotes.trim() || undefined,
          closedBy: "Admin",
        }),
      });
      if (res.ok) {
        showToast("Daily Cash Box reconciled");
        onUpdated();
      } else {
        showToast("Failed to save reconciliation");
      }
    } finally {
      setSavingCashBox(false);
    }
  };

  const buildWaReceiptHref = () => {
    if (!lastReceipt) return "#";
    const digits = toWaPhone(lastReceipt.phone);
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const invKey = lastReceipt.invoiceNumber || lastReceipt.orderId;
    const invoiceUrl = `${origin}/invoice/${encodeURIComponent(invKey)}`;
    const msg = `Hi ${lastReceipt.name}, thank you for visiting ${salonConfig.salonName}! Invoice ${invKey}: ${lastReceipt.summary} | Paid: ₹${lastReceipt.total} (${lastReceipt.method}). View Bill: ${invoiceUrl} | Review: ${salonConfig.googleReviewUrl}`;
    return digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="space-y-6">
      {/* 2-col POS Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 1-tap Presets + Products (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-base font-extrabold text-[#141414]">
              1-Tap Jai Unisex Service Presets
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {JAI_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() =>
                    addItem({
                      id: preset.id,
                      name: preset.name,
                      type: "service",
                      price: preset.price,
                    })
                  }
                  className="rounded-2xl bg-[#F6F6F6] hover:bg-[#141414] hover:text-white p-3.5 text-left transition-all active:scale-95 cursor-pointer group"
                >
                  <p className="text-xs font-extrabold">{preset.label}</p>
                  <p className="text-[11px] font-bold text-[#F96D24] mt-0.5 truncate">
                    {preset.name}
                  </p>
                </button>
              ))}
            </div>

            {/* Custom ₹ Walk-in Service Quick Add */}
            <div className="pt-2 border-t border-gray-100 flex flex-wrap sm:flex-nowrap items-center gap-2">
              <input
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder="Custom service (optional)"
                className="flex-1 min-w-[140px] rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5 text-xs font-semibold outline-none"
              />
              <input
                type="number"
                min={1}
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                placeholder="Custom ₹"
                className="w-28 rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5 text-xs font-extrabold outline-none"
              />
              <button
                type="button"
                onClick={addCustomAmount}
                className="px-4 py-2.5 rounded-full bg-[#141414] hover:bg-black text-white text-xs font-bold cursor-pointer active:scale-95 transition whitespace-nowrap"
              >
                + Custom ₹
              </button>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#141414] flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#F96D24]" />
                Retail Beauty Products
              </h3>
              <span className="text-xs text-[#8A8A8A]">
                {products.length} items
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[340px] overflow-y-auto pr-1">
              {products.map((p) => (
                <button
                  key={p.id}
                  onClick={() =>
                    addItem({
                      id: p.id,
                      name: p.name,
                      type: "product",
                      price: p.price,
                    })
                  }
                  className="rounded-2xl bg-[#F6F6F6] hover:bg-[#EAEAEA] p-3 flex items-center gap-3 text-left cursor-pointer transition-all active:scale-95"
                >
                  <SalonImage
                    src={p.image}
                    alt={p.name}
                    width={44}
                    height={44}
                    className="w-11 h-11 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#141414] truncate">
                      {p.name}
                    </p>
                    <p className="text-xs font-extrabold text-[#F96D24]">
                      ₹{p.price}{" "}
                      <span className="text-[10px] font-medium text-[#8A8A8A]">
                        • {p.stock} left
                      </span>
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Sticky Bill Cart (5 cols) */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#141414] flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[#F96D24]" />
              Current Walk-In Bill
            </h2>
            {posItems.length > 0 && (
              <button
                onClick={() => setPosItems([])}
                className="text-xs font-bold text-red-500 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <input
              value={posCustomer}
              onChange={(e) => setPosCustomer(e.target.value)}
              placeholder="Name (optional: Walk-in)"
              className="rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5 text-xs font-semibold outline-none"
            />
            <input
              value={posPhone}
              onChange={(e) => setPosPhone(e.target.value)}
              placeholder="Phone (optional)"
              className="rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5 text-xs font-semibold outline-none"
            />
          </div>

          {posItems.length === 0 ? (
            <div className="rounded-2xl bg-[#F6F6F6] p-8 text-center text-xs text-[#8A8A8A]">
              Tap any service preset or product on the left to build a bill.
            </div>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {posItems.map((item) => (
                <div
                  key={`${item.type}-${item.id}`}
                  className="rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#141414] truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-[#F96D24] font-bold">
                      ₹{item.price * item.qty}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => adjustQty(item.id, item.type, -1)}
                      className="w-7 h-7 rounded-full bg-white flex items-center justify-center shadow-sm cursor-pointer"
                    >
                      {item.qty === 1 ? (
                        <Trash2 className="w-3 h-3 text-red-500" />
                      ) : (
                        <Minus className="w-3 h-3" />
                      )}
                    </button>
                    <span className="w-5 text-center text-xs font-bold">
                      {item.qty}
                    </span>
                    <button
                      onClick={() => adjustQty(item.id, item.type, 1)}
                      className="w-7 h-7 rounded-full bg-[#141414] text-white flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={posPromo20}
                onChange={(e) => setPosPromo20(e.target.checked)}
                className="accent-[#F96D24]"
              />
              20% Happy Hour
            </label>
            <button
              type="button"
              disabled={posItems.length === 0 || Boolean(submittingMethod)}
              onClick={() => handleCheckout("CARD")}
              className="px-3 py-1 rounded-full bg-[#F6F6F6] hover:bg-[#EAEAEA] text-[11px] font-bold text-[#555555] cursor-pointer disabled:opacity-50"
            >
              {submittingMethod === "CARD" ? "Saving..." : "Card"}
            </button>
          </div>

          <div className="flex items-center justify-between text-sm font-extrabold pt-1">
            <span className="text-[#8A8A8A]">Total Offline Bill</span>
            <span className="text-xl text-[#141414]">₹{total}</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              disabled={posItems.length === 0 || Boolean(submittingMethod)}
              onClick={() => handleCheckout("CASH")}
              className="h-12 rounded-full bg-[#141414] hover:bg-black text-white font-extrabold text-xs shadow-md cursor-pointer disabled:opacity-50 active:scale-95 transition"
            >
              {submittingMethod === "CASH"
                ? "Saving..."
                : `Save Cash • ₹${total}`}
            </button>
            <button
              disabled={posItems.length === 0 || Boolean(submittingMethod)}
              onClick={() => handleCheckout("UPI")}
              className="h-12 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white font-extrabold text-xs shadow-md cursor-pointer disabled:opacity-50 active:scale-95 transition"
            >
              {submittingMethod === "UPI"
                ? "Saving..."
                : `Save UPI • ₹${total}`}
            </button>
          </div>

          {lastReceipt && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold text-emerald-800">
                <span>Bill Ready: {lastReceipt.invoiceNumber}</span>
                <span>₹{lastReceipt.total}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href={`/invoice/${encodeURIComponent(
                    lastReceipt.invoiceNumber || lastReceipt.orderId
                  )}`}
                  target="_blank"
                  className="h-10 rounded-full bg-[#141414] hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-[#F96D24]" />
                  Invoice
                </Link>
                <a
                  href={buildWaReceiptHref()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp Bill
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom: Daily Cash Box Summary */}
      <section className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-[#141414] text-white flex items-center justify-center">
              <Wallet className="w-5 h-5 text-[#F96D24]" />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-[#141414]">
                Daily Cash Box — {cashBox.date}
              </h3>
              <p className="text-xs text-[#8A8A8A]">
                {cashBox.ordersCount} paid orders today • Cash vs UPI drawer
                reconciliation
              </p>
            </div>
          </div>

          {cashBox.variance !== null && (
            <span
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold ${
                cashBox.variance === 0
                  ? "bg-emerald-100 text-emerald-700"
                  : cashBox.variance > 0
                  ? "bg-amber-100 text-amber-800"
                  : "bg-red-100 text-red-700"
              }`}
            >
              Variance:{" "}
              {cashBox.variance === 0
                ? "₹0 (Balanced)"
                : `${cashBox.variance > 0 ? "+" : ""}₹${cashBox.variance}`}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="rounded-2xl bg-[#F6F6F6] p-4">
            <p className="text-[11px] text-[#8A8A8A]">Cash Sales</p>
            <p className="text-lg font-extrabold mt-0.5">
              ₹{cashBox.cashSales}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F6F6F6] p-4">
            <p className="text-[11px] text-[#8A8A8A]">UPI Sales</p>
            <p className="text-lg font-extrabold text-[#F96D24] mt-0.5">
              ₹{cashBox.upiSales}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F6F6F6] p-4">
            <p className="text-[11px] text-[#8A8A8A]">Card Sales</p>
            <p className="text-lg font-extrabold mt-0.5">
              ₹{cashBox.cardSales}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F6F6F6] p-4">
            <p className="text-[11px] text-[#8A8A8A]">Expected Cash</p>
            <p className="text-lg font-extrabold mt-0.5">
              ₹{cashBox.expectedCashInDrawer}
            </p>
          </div>
          <div className="rounded-2xl bg-[#141414] text-white p-4">
            <p className="text-[11px] text-white/60">Day Total</p>
            <p className="text-lg font-extrabold text-[#F96D24] mt-0.5">
              ₹{cashBox.totalDaySales}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <label className="text-xs font-bold">Opening Float (₹)</label>
            <input
              type="number"
              value={openingCash}
              onChange={(e) => setOpeningCash(e.target.value)}
              className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs font-semibold outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <label className="text-xs font-bold">Counted Cash (₹)</label>
            <input
              type="number"
              value={countedCash}
              onChange={(e) => setCountedCash(e.target.value)}
              placeholder="Physical count"
              className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs font-semibold outline-none"
            />
          </div>
          <div className="md:col-span-4">
            <label className="text-xs font-bold">Handover Notes</label>
            <input
              value={cashNotes}
              onChange={(e) => setCashNotes(e.target.value)}
              placeholder="Shift notes..."
              className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs font-semibold outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <button
              onClick={handleReconcile}
              disabled={savingCashBox}
              className="w-full h-10 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {savingCashBox ? "Saving..." : "Reconcile"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
