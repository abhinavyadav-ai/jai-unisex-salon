"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileText,
  MessageCircle,
  Minus,
  Package,
  Plus,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { toWaPhone, type AdminOrder, type AdminProduct } from "./types";
import { SalonImage } from "@/components/SalonImage";

const SHIPPING_FLOW: AdminOrder["shippingStatus"][] = [
  "PICKUP",
  "PENDING",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
];

export function ProductsShippingSection({
  products,
  orders,
  onUpdated,
  showToast,
}: {
  products: AdminProduct[];
  orders: AdminOrder[];
  onUpdated: () => void;
  showToast: (msg: string) => void;
}) {
  const [subTab, setSubTab] = useState<"inventory" | "shipping">("inventory");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newProd, setNewProd] = useState({
    name: "",
    category: "Hair Care",
    price: 299,
    stock: 20,
    image: "/images/prod-1.jpg",
    description: "Salon-grade daily hair & skin care",
  });
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const adjustStock = async (prod: AdminProduct, delta: number) => {
    const nextStock = Math.max(0, prod.stock + delta);
    const res = await fetch(`/api/admin/products/${prod.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stock: nextStock }),
    });
    if (res.ok) {
      showToast(`${prod.name} stock: ${nextStock}`);
      onUpdated();
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newProd,
        price: Number(newProd.price),
        stock: Number(newProd.stock),
      }),
    });
    if (res.ok) {
      showToast("Product added to inventory");
      setAddModalOpen(false);
      setNewProd({
        name: "",
        category: "Hair Care",
        price: 299,
        stock: 20,
        image: "/images/prod-1.jpg",
        description: "Salon-grade daily hair & skin care",
      });
      onUpdated();
    } else {
      showToast("Failed to add product");
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Product deleted");
      onUpdated();
    }
  };

  const updateShipping = async (
    orderId: string,
    shippingStatus: AdminOrder["shippingStatus"],
    trackingNote?: string
  ) => {
    const res = await fetch(`/api/admin/orders/${orderId}/shipping`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shippingStatus,
        ...(trackingNote !== undefined ? { trackingNote } : {}),
      }),
    });
    if (res.ok) {
      showToast(`Order marked ${shippingStatus}`);
      onUpdated();
    } else {
      showToast("Failed to update order shipping");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSubTab("inventory")}
            className={`px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === "inventory"
                ? "bg-[#F96D24] text-white shadow-sm"
                : "bg-white text-[#8A8A8A] border border-gray-100"
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            Inventory ({products.length})
          </button>
          <button
            onClick={() => setSubTab("shipping")}
            className={`px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === "shipping"
                ? "bg-[#F96D24] text-white shadow-sm"
                : "bg-white text-[#8A8A8A] border border-gray-100"
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            Orders &amp; Shipping ({orders.length})
          </button>
        </div>

        {subTab === "inventory" && (
          <button
            onClick={() => setAddModalOpen(true)}
            className="px-4 py-2.5 rounded-full bg-[#141414] hover:bg-black text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#F96D24]" />
            Add Product
          </button>
        )}
      </div>

      {/* 1. Inventory Sub-tab */}
      {subTab === "inventory" && (
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm overflow-x-auto">
          {products.length === 0 ? (
            <p className="text-xs text-[#8A8A8A] py-8 text-center">
              No products in inventory yet.
            </p>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-100 text-[11px] uppercase text-[#8A8A8A]">
                  <th className="py-3 pr-4">Product</th>
                  <th className="py-3 pr-4">Category</th>
                  <th className="py-3 pr-4">Price</th>
                  <th className="py-3 pr-4">Stock Level</th>
                  <th className="py-3">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F9F9F9] transition-colors">
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-3">
                        <SalonImage
                          src={p.image}
                          alt={p.name}
                          width={44}
                          height={44}
                          className="w-11 h-11 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-[#141414]">{p.name}</p>
                          <p className="text-[11px] text-[#8A8A8A] max-w-[240px] truncate">
                            {p.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 pr-4 text-[#555555]">{p.category}</td>
                    <td className="py-3.5 pr-4 font-extrabold text-[#F96D24]">
                      ₹{p.price}
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => adjustStock(p, -1)}
                          className="w-7 h-7 rounded-full bg-[#F6F6F6] hover:bg-[#EAEAEA] flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center font-extrabold">
                          {p.stock}
                        </span>
                        <button
                          onClick={() => adjustStock(p, 1)}
                          className="w-7 h-7 rounded-full bg-[#141414] text-white flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        {p.stock <= 5 && (
                          <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-extrabold">
                            Low Stock
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5">
                      <button
                        onClick={() => handleDeleteProduct(p.id)}
                        className="p-2 rounded-full hover:bg-red-50 text-red-500 cursor-pointer"
                        aria-label="Delete product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* 2. Orders & Shipping Sub-tab */}
      {subTab === "shipping" && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 border border-gray-100 text-center text-xs text-[#8A8A8A]">
              No orders recorded yet.
            </div>
          ) : (
            orders.map((o) => {
              let itemsSummary = "Items";
              try {
                const parsed = JSON.parse(o.itemsJson) as Array<{
                  name: string;
                  qty: number;
                }>;
                itemsSummary = parsed
                  .map((i) => `${i.qty}× ${i.name}`)
                  .join(", ");
              } catch {}

              const noteVal =
                noteDrafts[o.id] !== undefined
                  ? noteDrafts[o.id]
                  : o.trackingNote || "";

              return (
                <div
                  key={o.id}
                  className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-extrabold text-[#141414]">
                        {o.customerName}{" "}
                        <span className="text-xs font-medium text-[#8A8A8A]">
                          ({o.customerPhone || "Walk-in"})
                        </span>
                      </p>
                      <p className="text-xs text-[#555555] mt-0.5">
                        {itemsSummary}
                      </p>
                      {o.deliveryAddress && (
                        <p className="text-[11px] text-[#8A8A8A] mt-0.5">
                          Address: {o.deliveryAddress}
                        </p>
                      )}
                    </div>
                    <div className="text-right space-y-1.5">
                      <p className="text-base font-extrabold text-[#F96D24]">
                        ₹{o.total}
                      </p>
                      <span className="block text-[10px] font-bold text-[#8A8A8A]">
                        {o.invoiceNumber ? `${o.invoiceNumber} • ` : ""}
                        {o.paymentMethod} • {o.source}
                      </span>
                      <div className="flex flex-wrap items-center justify-end gap-1.5 pt-0.5">
                        <Link
                          href={`/invoice/${encodeURIComponent(
                            o.invoiceNumber || o.id
                          )}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#141414] hover:bg-black text-white text-[11px] font-bold whitespace-nowrap"
                        >
                          <FileText className="w-3 h-3 text-[#F96D24]" />
                          Invoice
                        </Link>
                        <a
                          href={(() => {
                            const clean = toWaPhone(o.customerPhone);
                            const origin =
                              typeof window !== "undefined"
                                ? window.location.origin
                                : "";
                            const invKey = o.invoiceNumber || o.id;
                            const invoiceUrl = `${origin}/invoice/${encodeURIComponent(
                              invKey
                            )}`;
                            const msg = `Hi ${o.customerName}, thank you for shopping at Jai Unisex Salon! Invoice ${invKey}: ${itemsSummary} | Total: ₹${o.total} (${o.paymentMethod}). View Bill: ${invoiceUrl}`;
                            return clean
                              ? `https://wa.me/${clean}?text=${encodeURIComponent(msg)}`
                              : `https://wa.me/?text=${encodeURIComponent(msg)}`;
                          })()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold whitespace-nowrap"
                        >
                          <MessageCircle className="w-3 h-3" />
                          WhatsApp Bill
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* 1-Click Status Flow */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {SHIPPING_FLOW.map((step) => {
                      const active = o.shippingStatus === step;
                      return (
                        <button
                          key={step}
                          onClick={() => updateShipping(o.id, step, noteVal)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer transition ${
                            active
                              ? "bg-[#F96D24] text-white"
                              : "bg-[#F6F6F6] text-[#8A8A8A] hover:text-[#141414]"
                          }`}
                        >
                          {step}
                        </button>
                      );
                    })}
                  </div>

                  {/* Tracking Note */}
                  <div className="flex gap-2">
                    <input
                      value={noteVal}
                      onChange={(e) =>
                        setNoteDrafts((p) => ({ ...p, [o.id]: e.target.value }))
                      }
                      placeholder="Tracking note / courier AWB..."
                      className="flex-1 rounded-2xl bg-[#F6F6F6] px-3.5 py-2 text-xs font-semibold outline-none"
                    />
                    <button
                      onClick={() =>
                        updateShipping(o.id, o.shippingStatus, noteVal)
                      }
                      className="px-4 py-2 rounded-2xl bg-[#141414] text-white text-xs font-bold cursor-pointer"
                    >
                      Save Note
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* + Add Product Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs px-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#141414]">
                Add New Beauty Product
              </h3>
              <button
                onClick={() => setAddModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F6F6F6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateProduct} className="space-y-3">
              <input
                required
                placeholder="Product Name"
                value={newProd.name}
                onChange={(e) =>
                  setNewProd((p) => ({ ...p, name: e.target.value }))
                }
                className="w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs font-semibold outline-none"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  required
                  placeholder="Category"
                  value={newProd.category}
                  onChange={(e) =>
                    setNewProd((p) => ({ ...p, category: e.target.value }))
                  }
                  className="rounded-2xl bg-[#F6F6F6] px-3 py-2.5 text-xs font-semibold outline-none"
                />
                <input
                  type="number"
                  required
                  placeholder="Price ₹"
                  value={newProd.price}
                  onChange={(e) =>
                    setNewProd((p) => ({ ...p, price: Number(e.target.value) }))
                  }
                  className="rounded-2xl bg-[#F6F6F6] px-3 py-2.5 text-xs font-bold outline-none"
                />
                <input
                  type="number"
                  required
                  placeholder="Stock"
                  value={newProd.stock}
                  onChange={(e) =>
                    setNewProd((p) => ({ ...p, stock: Number(e.target.value) }))
                  }
                  className="rounded-2xl bg-[#F6F6F6] px-3 py-2.5 text-xs font-bold outline-none"
                />
              </div>
              <input
                value={newProd.image}
                onChange={(e) =>
                  setNewProd((p) => ({ ...p, image: e.target.value }))
                }
                placeholder="Image URL"
                className="w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs font-semibold outline-none"
              />
              <textarea
                rows={2}
                value={newProd.description}
                onChange={(e) =>
                  setNewProd((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="Short description"
                className="w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs font-semibold outline-none"
              />
              <button
                type="submit"
                className="w-full h-11 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white text-xs font-bold cursor-pointer"
              >
                Create Product
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
