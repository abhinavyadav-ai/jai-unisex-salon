"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MessageCircle,
  Printer,
  Receipt,
} from "lucide-react";
import type { InvoiceDTO } from "@/lib/invoice";
import { SalonImage } from "@/components/SalonImage";

function toWaDigits(phone: string | null | undefined): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  return digits.length === 10 ? `91${digits}` : digits;
}

export function InvoiceClient({ invoice }: { invoice: InvoiceDTO }) {
  const [paperMode, setPaperMode] = useState<"a4" | "thermal">("a4");

  const handleWhatsAppShare = () => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const invoiceUrl = `${origin}/invoice/${encodeURIComponent(
      invoice.invoiceNumber
    )}`;
    const itemLines = invoice.items
      .map((i) => `• ${i.qty}× ${i.name} — ₹${i.totalPrice}`)
      .join("\n");

    const lines = [
      `🧾 *${invoice.salon.name}* — Invoice *${invoice.invoiceNumber}*`,
      `👤 Customer: ${invoice.customerName}`,
      `📅 Date: ${invoice.date}${invoice.timeSlot ? ` (${invoice.timeSlot})` : ""}`,
      ``,
      itemLines,
      ``,
      invoice.discountAmount > 0 ? `🎁 Discount: -₹${invoice.discountAmount}` : null,
      `💰 *Total Bill: ₹${invoice.total}* (${invoice.paymentMethod} • ${
        invoice.isPaid ? "PAID" : "PENDING"
      })`,
      `🔗 View / Print Digital Bill: ${invoiceUrl}`,
    ]
      .filter((x) => x !== null)
      .join("\n");

    const cleanPhone = toWaDigits(invoice.customerPhone);
    const waHref = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines)}`
      : `https://wa.me/?text=${encodeURIComponent(lines)}`;

    window.open(waHref, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="invoice-print-page min-h-screen bg-[#F6F6F6] py-8 px-4">
      {/* Top Toolbar (Hidden on Print) */}
      <div className="print:hidden max-w-2xl mx-auto mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-gray-200 text-xs font-bold text-[#141414] hover:bg-gray-50 shadow-sm"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-white border border-gray-200 p-1 shadow-sm">
            <button
              onClick={() => setPaperMode("a4")}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer transition ${
                paperMode === "a4"
                  ? "bg-[#141414] text-white"
                  : "text-[#8A8A8A] hover:text-[#141414]"
              }`}
            >
              A4 PDF
            </button>
            <button
              onClick={() => setPaperMode("thermal")}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer transition ${
                paperMode === "thermal"
                  ? "bg-[#141414] text-white"
                  : "text-[#8A8A8A] hover:text-[#141414]"
              }`}
            >
              80mm Thermal
            </button>
          </div>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white text-xs font-bold shadow-sm cursor-pointer active:scale-95 transition"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>

          <button
            onClick={handleWhatsAppShare}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm cursor-pointer active:scale-95 transition"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            Send on WhatsApp
          </button>
        </div>
      </div>

      {/* Printable Invoice Container */}
      <article
        className={`mx-auto bg-white rounded-3xl border border-gray-100 shadow-sm transition-all ${
          paperMode === "thermal"
            ? "invoice-card-thermal max-w-[340px] p-5"
            : "invoice-card-a4 max-w-2xl p-8"
        }`}
      >
        {/* Header: Brand Logo + Salon Details */}
        <header
          className={`flex ${
            paperMode === "thermal"
              ? "flex-col items-center text-center gap-3 pb-4"
              : "flex-wrap items-start justify-between gap-4 pb-6"
          } border-b border-dashed border-gray-200`}
        >
          <div
            className={`flex items-center gap-3 ${
              paperMode === "thermal" ? "flex-col text-center" : ""
            }`}
          >
            <SalonImage
              src={invoice.salon.logoUrl}
              alt={invoice.salon.name}
              width={52}
              height={52}
              className="w-13 h-13 rounded-2xl object-cover border border-gray-100 shrink-0"
            />
            <div>
              <h1 className="text-lg font-extrabold text-[#141414] leading-tight">
                {invoice.salon.name}
              </h1>
              <p className="text-[11px] text-[#8A8A8A] mt-0.5">
                {invoice.salon.address}
              </p>
              <p className="text-[11px] font-semibold text-[#555555]">
                Ph: {invoice.salon.phone}
              </p>
            </div>
          </div>

          <div className={paperMode === "thermal" ? "text-center" : "text-right"}>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141414] text-white text-[11px] font-extrabold tracking-wide">
              <Receipt className="w-3 h-3 text-[#F96D24]" />
              {invoice.invoiceNumber}
            </div>
            <p className="text-xs font-bold text-[#141414] mt-2">
              Date: {invoice.date}
              {invoice.timeSlot ? ` • ${invoice.timeSlot}` : ""}
            </p>
            <p className="text-[11px] text-[#8A8A8A]">{invoice.sourceLabel}</p>
          </div>
        </header>

        {/* Customer + Status Row */}
        <section className="py-4 border-b border-dashed border-gray-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-wider font-bold text-[#8A8A8A]">
              Billed To
            </p>
            <p className="text-sm font-extrabold text-[#141414] mt-0.5">
              {invoice.customerName}
            </p>
            <p className="text-xs font-semibold text-[#555555]">
              {invoice.customerPhone}
            </p>
            {invoice.deliveryAddress && (
              <p className="text-[11px] text-[#8A8A8A] mt-0.5">
                {invoice.deliveryAddress}
              </p>
            )}
          </div>

          <div className="flex flex-col items-end gap-1.5">
            {invoice.isPaid ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-extrabold">
                <CheckCircle2 className="w-3.5 h-3.5" /> PAID
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
                <Clock className="w-3.5 h-3.5" /> {invoice.statusLabel}
              </span>
            )}
            <span className="px-2.5 py-0.5 rounded-full bg-[#F6F6F6] text-[11px] font-bold text-[#141414]">
              Payment: {invoice.paymentMethod}
            </span>
          </div>
        </section>

        {/* Itemized Table */}
        <section className="py-4 border-b border-dashed border-gray-200">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-[10px] uppercase text-[#8A8A8A]">
                <th className="py-2 pr-2">Item / Service</th>
                <th className="py-2 px-2 text-center">Qty</th>
                <th className="py-2 px-2 text-right">Rate</th>
                <th className="py-2 pl-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {invoice.items.map((item, idx) => (
                <tr key={`${item.name}-${idx}`}>
                  <td className="py-2.5 pr-2">
                    <p className="font-bold text-[#141414]">{item.name}</p>
                    <p className="text-[10px] text-[#8A8A8A]">{item.kind}</p>
                  </td>
                  <td className="py-2.5 px-2 text-center font-semibold">
                    {item.qty}
                  </td>
                  <td className="py-2.5 px-2 text-right text-[#555555]">
                    ₹{item.unitPrice}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-bold text-[#141414]">
                    ₹{item.totalPrice}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Totals */}
        <section className="pt-4 space-y-2 text-xs">
          <div className="flex justify-between text-[#555555] font-semibold">
            <span>Subtotal</span>
            <span>₹{invoice.subtotal}</span>
          </div>

          {invoice.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700 font-bold">
              <span>
                Discount
                {invoice.couponCode ? ` (${invoice.couponCode})` : ""}
              </span>
              <span>-₹{invoice.discountAmount}</span>
            </div>
          )}

          <div className="flex justify-between items-center pt-3 border-t border-gray-200">
            <span className="text-sm font-extrabold text-[#141414]">
              Grand Total
            </span>
            <span className="text-2xl font-extrabold text-[#F96D24]">
              ₹{invoice.total.toLocaleString("en-IN")}
            </span>
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-6 pt-4 border-t border-dashed border-gray-200 text-center space-y-1">
          <p className="text-xs font-bold text-[#141414]">
            Thank you for visiting {invoice.salon.name}!
          </p>
          <p className="text-[11px] text-[#8A8A8A]">
            {invoice.salon.tagline}
          </p>
        </footer>
      </article>
    </div>
  );
}
