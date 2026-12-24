"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  FileText,
  MessageCircle,
  Star,
  UserCheck,
} from "lucide-react";
import { toWaPhone, type AdminBooking } from "./types";
import { SalonImage } from "@/components/SalonImage";

export function BookingsSection({
  bookings,
  salonName,
  googleReviewUrl,
  onUpdated,
  showToast,
}: {
  bookings: AdminBooking[];
  salonName: string;
  googleReviewUrl: string;
  onUpdated: () => void;
  showToast: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<
    "All" | "Today" | "Pending" | "Completed" | "No-Show"
  >("All");

  const todayStr = new Date().toISOString().split("T")[0];

  const filteredBookings = useMemo(() => {
    if (filter === "Today") return bookings.filter((b) => b.date === todayStr);
    if (filter === "Pending") {
      return bookings.filter(
        (b) =>
          b.status === "PENDING_OWNER" ||
          b.status === "CONFIRMED" ||
          b.status === "Confirmed" ||
          b.status === "In Service"
      );
    }
    if (filter === "Completed") {
      return bookings.filter(
        (b) => b.status === "COMPLETED" || b.status === "Completed"
      );
    }
    if (filter === "No-Show") {
      return bookings.filter(
        (b) =>
          b.status === "NO_SHOW" ||
          b.status === "CANCELLED" ||
          b.status === "Cancelled"
      );
    }
    return bookings;
  }, [bookings, filter, todayStr]);

  const handleBookingPatch = async (
    id: string,
    payload: { status?: string; markArrived?: boolean },
    toastText: string
  ) => {
    const res = await fetch(`/api/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      showToast(toastText);
      onUpdated();
    } else {
      showToast("Failed to update booking");
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    await handleBookingPatch(id, { status }, `Booking marked ${status}`);
  };

  const buildReviewHref = (b: AdminBooking) => {
    const clean = toWaPhone(b.customerPhone);
    const msg = `Hi ${b.customerName}, thank you for visiting ${salonName}! We'd love your quick feedback — leave us a Google Review here: ${googleReviewUrl}`;
    return clean
      ? `https://wa.me/${clean}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  const buildWaBillHref = (b: AdminBooking) => {
    const clean = toWaPhone(b.customerPhone);
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const invKey = b.invoiceNumber || b.id;
    const invoiceUrl = `${origin}/invoice/${encodeURIComponent(invKey)}`;
    const msg = `Hi ${b.customerName}, here is your ${salonName} bill (${invKey}): ${b.specialist.serviceName} on ${b.date} at ${b.timeSlot} | Total: ₹${b.price}. View Invoice: ${invoiceUrl}`;
    return clean
      ? `https://wa.me/${clean}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-[#F96D24]" />
          <h2 className="text-base font-extrabold text-[#141414]">
            Appointments ({filteredBookings.length})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["All", "Today", "Pending", "Completed", "No-Show"] as const).map(
            (pill) => (
              <button
                key={pill}
                onClick={() => setFilter(pill)}
                className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition ${
                  filter === pill
                    ? "bg-[#F96D24] text-white shadow-sm"
                    : "bg-[#F6F6F6] text-[#8A8A8A] hover:text-[#141414]"
                }`}
              >
                {pill}
              </button>
            )
          )}
        </div>
      </div>

      {filteredBookings.length === 0 ? (
        <div className="rounded-2xl bg-[#F6F6F6] p-10 text-center text-xs text-[#8A8A8A]">
          No bookings match the &ldquo;{filter}&rdquo; filter.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-[11px] uppercase text-[#8A8A8A]">
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Service</th>
                <th className="py-3 pr-4">Specialist</th>
                <th className="py-3 pr-4">Date / Slot</th>
                <th className="py-3 pr-4">Amount</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">Google Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredBookings.map((b) => (
                <tr key={b.id} className="hover:bg-[#F9F9F9] transition-colors">
                  <td className="py-3.5 pr-4">
                    <p className="font-bold text-[#141414]">{b.customerName}</p>
                    <p className="text-[11px] text-[#8A8A8A]">
                      {b.customerPhone}
                    </p>
                    {(b.customerNoShowCount ?? 0) > 0 && (
                      <span className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-700 text-[10px] font-extrabold">
                        <AlertTriangle className="w-2.5 h-2.5" />
                        No-Show: {b.customerNoShowCount}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 pr-4 font-semibold text-[#141414]">
                    <p>{b.specialist.serviceName}</p>
                    {b.selectedStyleName && (
                      <div className="mt-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#F6F6F6] border border-gray-200">
                        {b.selectedStyleImage && (
                          <SalonImage
                            src={b.selectedStyleImage}
                            alt={b.selectedStyleName}
                            width={16}
                            height={16}
                            className="w-4 h-4 rounded-full object-cover"
                          />
                        )}
                        <span className="text-[10px] font-bold text-[#F96D24]">
                          {b.selectedStyleName}
                        </span>
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 pr-4 text-[#555555]">
                    {b.specialist.name}
                  </td>
                  <td className="py-3.5 pr-4 whitespace-nowrap">
                    <p className="font-semibold text-[#141414]">{b.date}</p>
                    <p className="text-[11px] text-[#8A8A8A]">{b.timeSlot}</p>
                  </td>
                  <td className="py-3.5 pr-4 font-extrabold text-[#F96D24]">
                    <p>₹{b.price}</p>
                    {b.advancePaid && (
                      <span className="mt-0.5 inline-block px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold">
                        ₹{b.advanceAmount ?? 50} Adv Paid
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 pr-4 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <select
                        value={b.status}
                        onChange={(e) => handleStatusChange(b.id, e.target.value)}
                        className="rounded-full bg-[#F6F6F6] px-3 py-1.5 text-[11px] font-bold text-[#141414] outline-none cursor-pointer"
                      >
                        <option value="PENDING_OWNER">PENDING_OWNER</option>
                        <option value="CONFIRMED">CONFIRMED</option>
                        <option value="COMPLETED">COMPLETED</option>
                        <option value="NO_SHOW">NO_SHOW</option>
                        <option value="CANCELLED">CANCELLED</option>
                        <option value="REJECTED">REJECTED</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="In Service">In Service</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                      {b.arrivedAt && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold">
                          <UserCheck className="w-3 h-3" />
                          Arrived
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      {!b.arrivedAt &&
                        b.status !== "COMPLETED" &&
                        b.status !== "NO_SHOW" &&
                        b.status !== "CANCELLED" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleBookingPatch(
                                b.id,
                                { markArrived: true },
                                "Customer checked in (Arrived)"
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-700 text-[10px] font-extrabold cursor-pointer active:scale-95 transition"
                          >
                            <UserCheck className="w-3 h-3" />
                            Arrived
                          </button>
                        )}
                      {b.status !== "COMPLETED" &&
                        b.status !== "Completed" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleBookingPatch(
                                b.id,
                                { status: "COMPLETED" },
                                "Booking completed & counted in revenue"
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-extrabold cursor-pointer active:scale-95 transition"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Complete
                          </button>
                        )}
                      {b.status !== "NO_SHOW" &&
                        b.status !== "COMPLETED" &&
                        b.status !== "Completed" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleBookingPatch(
                                b.id,
                                { status: "NO_SHOW" },
                                "Marked NO_SHOW — slot freed & customer count +1"
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 hover:bg-red-100 text-red-700 text-[10px] font-extrabold cursor-pointer active:scale-95 transition"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            No-Show
                          </button>
                        )}
                    </div>
                  </td>
                  <td className="py-3.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link
                        href={`/invoice/${encodeURIComponent(
                          b.invoiceNumber || b.id
                        )}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#141414] hover:bg-black text-white text-[11px] font-bold whitespace-nowrap"
                      >
                        <FileText className="w-3 h-3 text-[#F96D24]" />
                        Invoice
                      </Link>
                      <a
                        href={buildWaBillHref(b)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold whitespace-nowrap"
                      >
                        <MessageCircle className="w-3 h-3" />
                        WhatsApp Bill
                      </a>
                      <a
                        href={buildReviewHref(b)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#F6F6F6] hover:bg-[#EAEAEA] text-[#141414] text-[11px] font-bold whitespace-nowrap"
                      >
                        <Star className="w-3 h-3 text-[#F96D24]" />
                        Review
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
