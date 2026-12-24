"use client";

import React, { useMemo, useState } from "react";
import {
  Camera,
  Eye,
  EyeOff,
  Palette,
  Plus,
  Save,
  Scissors,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { SalonConfigDTO } from "@/modules/config/service";
import type { StyleDesignDTO } from "@/modules/styles/service";
import type { AdminSpecialist } from "./types";
import { SalonImage } from "@/components/SalonImage";
import {
  formatSalonHoursRange,
  normalizeConfigTime24,
} from "@/lib/salonHours";

interface LookbookPair {
  beforeImg: string;
  afterImg: string;
  label: string;
}

const SERVICE_GROUPS = [
  "Hair & Beard",
  "Facial & Skin",
  "Hair Spa & Colour",
  "Ladies & Unisex",
];

function parseLookbook(raw: string): LookbookPair[] {
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CustomizeSalonSection({
  salonConfig,
  specialists,
  styles = [],
  onUpdated,
  showToast,
}: {
  salonConfig: SalonConfigDTO;
  specialists: AdminSpecialist[];
  styles?: StyleDesignDTO[];
  onUpdated: () => void;
  showToast: (msg: string) => void;
}) {
  const [subTab, setSubTab] = useState<
    "branding" | "services" | "lookbook" | "styles"
  >("branding");

  // 1. Branding & Theme form
  const [form, setForm] = useState<SalonConfigDTO>(salonConfig);
  const [savingBrand, setSavingBrand] = useState(false);

  // 2. Services modal & inline editor
  const [addSvcOpen, setAddSvcOpen] = useState(false);
  const [newSvc, setNewSvc] = useState({
    name: "Jai Verma",
    serviceName: "",
    category: "Hair & Beard",
    price: 100,
    duration: "25 mins",
    bio: "",
  });
  const [editingSvc, setEditingSvc] = useState<AdminSpecialist | null>(null);

  // 3. Lookbook manager state per specialist
  const [newPairBySpec, setNewPairBySpec] = useState<
    Record<string, { beforeImg: string; afterImg: string; label: string }>
  >({});
  const [hoursDraft, setHoursDraft] = useState<Record<string, string>>({});

  // 4. Style Designs CRUD state
  const [styleCatFilter, setStyleCatFilter] = useState<
    "ALL" | "HAIRCUT" | "BEARD"
  >("ALL");
  const [addStyleOpen, setAddStyleOpen] = useState(false);
  const [editingStyle, setEditingStyle] = useState<StyleDesignDTO | null>(null);
  const [newStyle, setNewStyle] = useState({
    name: "",
    category: "HAIRCUT" as "HAIRCUT" | "BEARD",
    imageUrl:
      "https://images.unsplash.com/photo-1593702275687-f8b402bf1fb5?auto=format&fit=crop&w=800&q=80",
    barberNotes: "",
    faceShape: "Oval / Square",
    linkedServicePrice: 60,
    isTrending: false,
  });

  const groupedServices = useMemo(() => {
    const groups = new Map<string, AdminSpecialist[]>();
    for (const cat of SERVICE_GROUPS) groups.set(cat, []);
    for (const s of specialists) {
      const list = groups.get(s.category) ?? [];
      list.push(s);
      groups.set(s.category, list);
    }
    return Array.from(groups.entries());
  }, [specialists]);

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: "logoUrl" | "welcomeHeroImage" | "promoBannerImage"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200 * 1024) {
      showToast("Choose an image under 200 KB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || "");
      if (url) {
        setForm((p) => ({ ...p, [field]: url }));
        showToast("Image ready — click Save Branding");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBrand(true);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          salonName: form.salonName,
          tagline: form.tagline,
          welcomeHeadline: form.welcomeHeadline,
          logoUrl: form.logoUrl,
          welcomeHeroImage: form.welcomeHeroImage,
          promoBannerEnabled: form.promoBannerEnabled,
          promoBannerText: form.promoBannerText,
          promoBannerImage: form.promoBannerImage,
          accentColor: form.accentColor,
          phone: form.phone,
          whatsappNumber: form.whatsappNumber,
          address: form.address,
          openingTime: form.openingTime,
          closingTime: form.closingTime,
          googleReviewUrl: form.googleReviewUrl,
          founderName: form.founderName,
          founderRole: form.founderRole,
          founderBio: form.founderBio,
          founderYearsExp: Number(form.founderYearsExp) || 12,
        }),
      });
      if (res.ok) {
        showToast("Branding saved & SqlCache invalidated!");
        onUpdated();
      } else {
        showToast("Failed to save branding");
      }
    } finally {
      setSavingBrand(false);
    }
  };

  const updateService = async (id: string, patch: Partial<AdminSpecialist>) => {
    const res = await fetch(`/api/admin/services/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      showToast("Service updated");
      setEditingSvc(null);
      onUpdated();
    } else {
      showToast("Failed to update service");
    }
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newSvc,
        price: Number(newSvc.price),
        sortOrder: specialists.length + 1,
      }),
    });
    if (res.ok) {
      showToast("Service added");
      setAddSvcOpen(false);
      setNewSvc({
        name: "Jai Verma",
        serviceName: "",
        category: "Hair & Beard",
        price: 100,
        duration: "25 mins",
        bio: "",
      });
      onUpdated();
    }
  };

  const addLookbookPair = async (spec: AdminSpecialist) => {
    const draft = newPairBySpec[spec.id];
    if (!draft?.label.trim()) {
      showToast("Enter a lookbook label");
      return;
    }
    const existing = parseLookbook(spec.lookbookJson);
    const updated = [
      ...existing,
      {
        beforeImg: draft.beforeImg.trim() || "/images/look-before-1.jpg",
        afterImg: draft.afterImg.trim() || spec.image,
        label: draft.label.trim(),
      },
    ];
    await updateService(spec.id, { lookbookJson: JSON.stringify(updated) });
    setNewPairBySpec((p) => ({
      ...p,
      [spec.id]: { beforeImg: "", afterImg: "", label: "" },
    }));
  };

  const removeLookbookPair = async (spec: AdminSpecialist, idx: number) => {
    const updated = parseLookbook(spec.lookbookJson).filter(
      (_, i) => i !== idx
    );
    await updateService(spec.id, { lookbookJson: JSON.stringify(updated) });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSubTab("branding")}
            className={`px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === "branding"
                ? "bg-[#F96D24] text-white shadow-sm"
                : "bg-white text-[#8A8A8A] border border-gray-100"
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            Branding &amp; Theme
          </button>
          <button
            onClick={() => setSubTab("services")}
            className={`px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === "services"
                ? "bg-[#F96D24] text-white shadow-sm"
                : "bg-white text-[#8A8A8A] border border-gray-100"
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            Services &amp; Menu ({specialists.length})
          </button>
          <button
            onClick={() => setSubTab("lookbook")}
            className={`px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === "lookbook"
                ? "bg-[#F96D24] text-white shadow-sm"
                : "bg-white text-[#8A8A8A] border border-gray-100"
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            Specialists &amp; Lookbook
          </button>
          <button
            onClick={() => setSubTab("styles")}
            className={`px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === "styles"
                ? "bg-[#F96D24] text-white shadow-sm"
                : "bg-white text-[#8A8A8A] border border-gray-100"
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            Style Designs ({styles.length})
          </button>
        </div>

        {subTab === "services" && (
          <button
            onClick={() => setAddSvcOpen(true)}
            className="px-4 py-2.5 rounded-full bg-[#141414] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#F96D24]" />
            Add Service
          </button>
        )}
        {subTab === "styles" && (
          <button
            onClick={() => setAddStyleOpen(true)}
            className="px-4 py-2.5 rounded-full bg-[#141414] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#F96D24]" />
            Add Design
          </button>
        )}
      </div>

      {/* 1. Branding & Theme + Live Mini Preview */}
      {subTab === "branding" && (
        <form
          onSubmit={handleSaveBranding}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold">Salon Name</label>
                <input
                  value={form.salonName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, salonName: e.target.value }))
                  }
                  className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs font-semibold outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold">Accent Color</label>
                <div className="mt-1 flex items-center gap-2 rounded-2xl bg-[#F6F6F6] px-3 py-1.5">
                  <input
                    type="color"
                    value={form.accentColor}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, accentColor: e.target.value }))
                    }
                    className="w-8 h-7 border-0 bg-transparent cursor-pointer"
                  />
                  <input
                    value={form.accentColor}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, accentColor: e.target.value }))
                    }
                    className="w-full bg-transparent text-xs font-mono font-bold outline-none"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold">Tagline</label>
                <input
                  value={form.tagline}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, tagline: e.target.value }))
                  }
                  className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs font-semibold outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold">Logo URL / Upload</label>
                <div className="mt-1 flex gap-2">
                  <input
                    value={form.logoUrl}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, logoUrl: e.target.value }))
                    }
                    className="flex-1 rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs outline-none"
                  />
                  <label className="px-3 py-2 rounded-2xl bg-[#141414] text-white cursor-pointer flex items-center">
                    <Upload className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, "logoUrl")}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold">
                  Welcome Hero Image / Upload
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    value={form.welcomeHeroImage}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        welcomeHeroImage: e.target.value,
                      }))
                    }
                    className="flex-1 rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs outline-none"
                  />
                  <label className="px-3 py-2 rounded-2xl bg-[#141414] text-white cursor-pointer flex items-center">
                    <Upload className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, "welcomeHeroImage")}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold">Promo Banner Text</label>
                <input
                  value={form.promoBannerText}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, promoBannerText: e.target.value }))
                  }
                  className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs font-semibold outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold flex items-center justify-between">
                  <span>Promo Banner Image</span>
                  <span className="inline-flex items-center gap-1 text-[11px]">
                    <input
                      type="checkbox"
                      checked={form.promoBannerEnabled}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          promoBannerEnabled: e.target.checked,
                        }))
                      }
                      className="accent-[#F96D24]"
                    />
                    Enabled
                  </span>
                </label>
                <input
                  value={form.promoBannerImage}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      promoBannerImage: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold">Phone</label>
                <input
                  value={form.phone}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold">WhatsApp Number</label>
                <input
                  value={form.whatsappNumber}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, whatsappNumber: e.target.value }))
                  }
                  className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold">
                  Opening / Closing (IST)
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="time"
                    value={normalizeConfigTime24(form.openingTime, "07:00")}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        openingTime: e.target.value || "07:00",
                      }))
                    }
                    className="w-1/2 rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-bold outline-none"
                  />
                  <input
                    type="time"
                    value={normalizeConfigTime24(form.closingTime, "21:00")}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        closingTime: e.target.value || "21:00",
                      }))
                    }
                    className="w-1/2 rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-bold outline-none"
                  />
                </div>
                <p className="mt-1 text-[10px] font-semibold text-[#F96D24]">
                  Shown to customers:{" "}
                  {formatSalonHoursRange(form.openingTime, form.closingTime)}
                </p>
              </div>
              <div>
                <label className="text-xs font-bold">Google Review URL</label>
                <input
                  value={form.googleReviewUrl}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, googleReviewUrl: e.target.value }))
                  }
                  className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold">Founder / Owner Name</label>
                <input
                  value={form.founderName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, founderName: e.target.value }))
                  }
                  className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold">
                  Founder Title &amp; Years Experience
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    value={form.founderRole}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, founderRole: e.target.value }))
                    }
                    className="flex-1 rounded-2xl bg-[#F6F6F6] px-3 py-2.5 text-xs outline-none"
                  />
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={form.founderYearsExp}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        founderYearsExp: Number(e.target.value) || 12,
                      }))
                    }
                    className="w-20 rounded-2xl bg-[#F6F6F6] px-3 py-2.5 text-xs font-bold outline-none"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold">
                  Founder / E-E-A-T Hygiene Bio
                </label>
                <textarea
                  rows={2}
                  value={form.founderBio}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, founderBio: e.target.value }))
                  }
                  className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingBrand}
              className="px-6 py-3 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {savingBrand ? "Saving..." : "Save Branding & Publish"}
            </button>
          </div>

          {/* Live Mini-Preview */}
          <div className="lg:col-span-4 bg-white rounded-3xl p-5 border border-gray-100 shadow-sm space-y-3">
            <p className="text-xs font-extrabold text-[#8A8A8A] uppercase tracking-wider">
              Live Customer Mini-Preview
            </p>
            <div className="rounded-3xl bg-[#F6F6F6] p-3.5 space-y-3 border border-black/5">
              <div className="flex items-center gap-2.5">
                <SalonImage
                  src={form.logoUrl}
                  alt="Logo preview"
                  width={36}
                  height={36}
                  className="w-9 h-9 rounded-full object-cover"
                />
                <div className="min-w-0">
                  <p
                    style={{ color: form.accentColor }}
                    className="text-[11px] font-extrabold truncate"
                  >
                    {form.salonName}
                  </p>
                  <p className="text-[10px] text-[#8A8A8A] truncate">
                    {form.openingTime} – {form.closingTime}
                  </p>
                </div>
              </div>

              {form.promoBannerEnabled && (
                <div className="rounded-2xl bg-[#141414] text-white p-4 relative overflow-hidden">
                  <p className="text-xs font-extrabold max-w-[160px] relative z-10">
                    {form.promoBannerText}
                  </p>
                  <span
                    style={{ backgroundColor: form.accentColor }}
                    className="inline-block mt-2 px-3 py-1 rounded-full text-[10px] font-bold relative z-10"
                  >
                    Book Now
                  </span>
                </div>
              )}

              <p className="text-[10px] text-[#555555]">{form.tagline}</p>
            </div>
          </div>
        </form>
      )}

      {/* 2. Services & Menu (Grouped by Category) */}
      {subTab === "services" && (
        <div className="space-y-6">
          {editingSvc && (
            <div className="bg-white rounded-3xl p-6 border border-[#F96D24]/30 shadow-md space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold">
                  Edit: {editingSvc.serviceName}
                </h4>
                <button
                  onClick={() => setEditingSvc(null)}
                  className="text-xs font-bold text-[#8A8A8A] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  value={editingSvc.serviceName}
                  onChange={(e) =>
                    setEditingSvc((p) =>
                      p ? { ...p, serviceName: e.target.value } : null
                    )
                  }
                  className="rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-semibold outline-none"
                />
                <input
                  type="number"
                  value={editingSvc.price}
                  onChange={(e) =>
                    setEditingSvc((p) =>
                      p ? { ...p, price: Number(e.target.value) } : null
                    )
                  }
                  className="rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-bold outline-none"
                />
                <input
                  value={editingSvc.duration}
                  onChange={(e) =>
                    setEditingSvc((p) =>
                      p ? { ...p, duration: e.target.value } : null
                    )
                  }
                  className="rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-semibold outline-none"
                />
                <button
                  onClick={() =>
                    updateService(editingSvc.id, {
                      serviceName: editingSvc.serviceName,
                      price: Number(editingSvc.price),
                      duration: editingSvc.duration,
                      bio: editingSvc.bio,
                    })
                  }
                  className="rounded-full bg-[#F96D24] text-white text-xs font-bold cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </div>
          )}

          {groupedServices.map(([category, items]) => (
            <div
              key={category}
              className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-3"
            >
              <h3 className="text-sm font-extrabold text-[#141414]">
                {category} ({items.length})
              </h3>
              <div className="divide-y divide-gray-100 text-xs">
                {items.map((s) => (
                  <div
                    key={s.id}
                    className={`py-3 flex flex-wrap items-center justify-between gap-3 ${
                      s.isVisible ? "" : "opacity-50"
                    }`}
                  >
                    <div>
                      <p className="font-bold text-[#141414]">
                        {s.serviceName}{" "}
                        <span className="text-[#F96D24] font-extrabold">
                          ₹{s.price}
                        </span>
                      </p>
                      <p className="text-[11px] text-[#8A8A8A]">
                        {s.name} • {s.duration}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          updateService(s.id, { isVisible: !s.isVisible })
                        }
                        className="px-3 py-1.5 rounded-full bg-[#F6F6F6] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        {s.isVisible ? (
                          <>
                            <Eye className="w-3 h-3 text-emerald-600" /> Visible
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3 h-3" /> Hidden
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => setEditingSvc(s)}
                        className="px-3 py-1.5 rounded-full bg-[#141414] text-white text-[11px] font-bold cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. Specialists & Lookbook */}
      {subTab === "lookbook" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {specialists.map((spec) => {
            const pairs = parseLookbook(spec.lookbookJson);
            const draft = newPairBySpec[spec.id] || {
              beforeImg: "",
              afterImg: "",
              label: "",
            };
            const hours =
              hoursDraft[spec.id] !== undefined
                ? hoursDraft[spec.id]
                : spec.workingHours;

            return (
              <div
                key={spec.id}
                className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4"
              >
                <div className="flex items-center gap-3">
                  <SalonImage
                    src={spec.image}
                    alt={spec.name}
                    width={48}
                    height={48}
                    className="w-12 h-12 rounded-2xl object-cover"
                  />
                  <div>
                    <h4 className="text-sm font-extrabold text-[#141414]">
                      {spec.name}
                    </h4>
                    <p className="text-xs text-[#8A8A8A]">{spec.serviceName}</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    value={hours}
                    onChange={(e) =>
                      setHoursDraft((p) => ({
                        ...p,
                        [spec.id]: e.target.value,
                      }))
                    }
                    className="flex-1 rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-semibold outline-none"
                  />
                  <button
                    onClick={() =>
                      updateService(spec.id, { workingHours: hours })
                    }
                    className="px-4 py-2 rounded-2xl bg-[#141414] text-white text-xs font-bold cursor-pointer"
                  >
                    Save Hours
                  </button>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase text-[#8A8A8A]">
                    Before / After Lookbook ({pairs.length})
                  </p>
                  {pairs.map((pair, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl bg-[#F6F6F6] p-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-semibold truncate">
                        {pair.label}
                      </span>
                      <button
                        onClick={() => removeLookbookPair(spec, idx)}
                        className="text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <input
                      placeholder="Style label"
                      value={draft.label}
                      onChange={(e) =>
                        setNewPairBySpec((p) => ({
                          ...p,
                          [spec.id]: { ...draft, label: e.target.value },
                        }))
                      }
                      className="rounded-xl bg-[#F6F6F6] px-2.5 py-1.5 text-[11px] outline-none"
                    />
                    <input
                      placeholder="Before Img URL"
                      value={draft.beforeImg}
                      onChange={(e) =>
                        setNewPairBySpec((p) => ({
                          ...p,
                          [spec.id]: { ...draft, beforeImg: e.target.value },
                        }))
                      }
                      className="rounded-xl bg-[#F6F6F6] px-2.5 py-1.5 text-[11px] outline-none"
                    />
                    <button
                      onClick={() => addLookbookPair(spec)}
                      className="rounded-xl bg-[#F96D24] text-white text-[11px] font-bold cursor-pointer"
                    >
                      + Add Photo
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. Style Designs CRUD Sub-tab */}
      {subTab === "styles" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "HAIRCUT", "BEARD"] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setStyleCatFilter(cat)}
                className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition ${
                  styleCatFilter === cat
                    ? "bg-[#141414] text-white"
                    : "bg-white text-[#8A8A8A] border border-gray-100"
                }`}
              >
                {cat === "ALL"
                  ? `All Designs (${styles.length})`
                  : cat === "HAIRCUT"
                  ? `Haircuts (${styles.filter((s) => s.category === "HAIRCUT").length})`
                  : `Beards (${styles.filter((s) => s.category === "BEARD").length})`}
              </button>
            ))}
          </div>

          {editingStyle && (
            <div className="bg-white rounded-3xl p-6 border-2 border-[#F96D24]/30 shadow-md space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold">
                  Edit Style: {editingStyle.name}
                </h4>
                <button
                  onClick={() => setEditingStyle(null)}
                  className="text-xs font-bold text-[#8A8A8A] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  value={editingStyle.name}
                  onChange={(e) =>
                    setEditingStyle((p) =>
                      p ? { ...p, name: e.target.value } : null
                    )
                  }
                  placeholder="Style Name"
                  className="rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-semibold outline-none"
                />
                <input
                  value={editingStyle.faceShape}
                  onChange={(e) =>
                    setEditingStyle((p) =>
                      p ? { ...p, faceShape: e.target.value } : null
                    )
                  }
                  placeholder="Face Shape"
                  className="rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-semibold outline-none"
                />
                <input
                  type="number"
                  value={editingStyle.linkedServicePrice}
                  onChange={(e) =>
                    setEditingStyle((p) =>
                      p
                        ? { ...p, linkedServicePrice: Number(e.target.value) }
                        : null
                    )
                  }
                  placeholder="Price (₹)"
                  className="rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-bold outline-none"
                />
                <label className="inline-flex items-center gap-2 rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingStyle.isTrending}
                    onChange={(e) =>
                      setEditingStyle((p) =>
                        p ? { ...p, isTrending: e.target.checked } : null
                      )
                    }
                    className="accent-[#F96D24]"
                  />
                  Trending
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                <input
                  value={editingStyle.imageUrl}
                  onChange={(e) =>
                    setEditingStyle((p) =>
                      p ? { ...p, imageUrl: e.target.value } : null
                    )
                  }
                  placeholder="Image URL or Base64"
                  className="sm:col-span-5 rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-semibold outline-none"
                />
                <input
                  value={editingStyle.barberNotes}
                  onChange={(e) =>
                    setEditingStyle((p) =>
                      p ? { ...p, barberNotes: e.target.value } : null
                    )
                  }
                  placeholder="Barber Guide Notes"
                  className="sm:col-span-5 rounded-2xl bg-[#F6F6F6] px-3 py-2 text-xs font-semibold outline-none"
                />
                <button
                  onClick={async () => {
                    const res = await fetch(
                      `/api/admin/styles/${editingStyle.id}`,
                      {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          name: editingStyle.name,
                          faceShape: editingStyle.faceShape,
                          linkedServicePrice: Number(
                            editingStyle.linkedServicePrice
                          ),
                          imageUrl: editingStyle.imageUrl,
                          barberNotes: editingStyle.barberNotes,
                          isTrending: editingStyle.isTrending,
                        }),
                      }
                    );
                    if (res.ok) {
                      showToast("Style design updated");
                      setEditingStyle(null);
                      onUpdated();
                    } else {
                      showToast("Failed to update design");
                    }
                  }}
                  className="sm:col-span-2 h-9 rounded-full bg-[#F96D24] text-white text-xs font-bold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {styles
              .filter(
                (s) => styleCatFilter === "ALL" || s.category === styleCatFilter
              )
              .map((s) => (
                <div
                  key={s.id}
                  className="bg-white rounded-3xl p-4 border border-gray-100 shadow-sm flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <SalonImage
                      src={s.imageUrl}
                      alt={s.name}
                      width={68}
                      height={68}
                      className="w-16 h-16 rounded-2xl object-cover shrink-0 bg-[#141414]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="px-2 py-0.5 rounded-full bg-[#F6F6F6] text-[9px] font-extrabold text-[#141414]">
                          {s.category} • ₹{s.linkedServicePrice}
                        </span>
                        {s.isTrending && (
                          <span className="px-2 py-0.5 rounded-full bg-[#F96D24]/15 text-[#F96D24] text-[9px] font-extrabold">
                            Trending
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs font-extrabold text-[#141414] mt-1 truncate">
                        {s.name}
                      </h4>
                      <p className="text-[10px] font-semibold text-[#F96D24]">
                        {s.faceShape}
                      </p>
                      <p className="text-[11px] text-[#8A8A8A] line-clamp-2 mt-1">
                        {s.barberNotes}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100">
                    <button
                      onClick={async () => {
                        const res = await fetch(`/api/admin/styles/${s.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ isTrending: !s.isTrending }),
                        });
                        if (res.ok) {
                          showToast(
                            !s.isTrending
                              ? `Marked "${s.name}" Trending`
                              : `Removed "${s.name}" from Trending`
                          );
                          onUpdated();
                        }
                      }}
                      className="px-3 py-1.5 rounded-full bg-[#F6F6F6] text-[10px] font-bold cursor-pointer"
                    >
                      {s.isTrending ? "★ Trending" : "☆ Feature"}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setEditingStyle(s)}
                        className="px-3 py-1.5 rounded-full bg-[#141414] text-white text-[10px] font-bold cursor-pointer"
                      >
                        Edit Photo / Notes
                      </button>
                      <button
                        onClick={async () => {
                          const res = await fetch(`/api/admin/styles/${s.id}`, {
                            method: "DELETE",
                          });
                          if (res.ok) {
                            showToast("Style design removed");
                            onUpdated();
                          }
                        }}
                        className="p-1.5 rounded-full hover:bg-red-50 text-red-500 cursor-pointer"
                        aria-label="Delete style"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* + Add Style Design Modal */}
      {addStyleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs px-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">
                Add Haircut / Beard Design
              </h3>
              <button
                onClick={() => setAddStyleOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F6F6F6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch("/api/admin/styles", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    ...newStyle,
                    linkedServicePrice: Number(newStyle.linkedServicePrice),
                  }),
                });
                if (res.ok) {
                  showToast("Style design added to lookbook!");
                  setAddStyleOpen(false);
                  setNewStyle({
                    name: "",
                    category: "HAIRCUT",
                    imageUrl:
                      "https://images.unsplash.com/photo-1593702275687-f8b402bf1fb5?auto=format&fit=crop&w=800&q=80",
                    barberNotes: "",
                    faceShape: "Oval / Square",
                    linkedServicePrice: 60,
                    isTrending: false,
                  });
                  onUpdated();
                } else {
                  showToast("Failed to add design");
                }
              }}
              className="space-y-3"
            >
              <input
                required
                placeholder="Design Name (e.g., High Skin Fade)"
                value={newStyle.name}
                onChange={(e) =>
                  setNewStyle((p) => ({ ...p, name: e.target.value }))
                }
                className="w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs font-semibold outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newStyle.category}
                  onChange={(e) => {
                    const cat = e.target.value as "HAIRCUT" | "BEARD";
                    setNewStyle((p) => ({
                      ...p,
                      category: cat,
                      linkedServicePrice: cat === "BEARD" ? 40 : 60,
                    }));
                  }}
                  className="rounded-2xl bg-[#F6F6F6] px-3 py-2.5 text-xs font-semibold outline-none"
                >
                  <option value="HAIRCUT">HAIRCUT (₹60)</option>
                  <option value="BEARD">BEARD (₹40)</option>
                </select>
                <input
                  type="number"
                  required
                  value={newStyle.linkedServicePrice}
                  onChange={(e) =>
                    setNewStyle((p) => ({
                      ...p,
                      linkedServicePrice: Number(e.target.value),
                    }))
                  }
                  className="rounded-2xl bg-[#F6F6F6] px-3 py-2.5 text-xs font-bold outline-none"
                />
              </div>
              <input
                required
                placeholder="Face Shape (e.g., Oval / Square)"
                value={newStyle.faceShape}
                onChange={(e) =>
                  setNewStyle((p) => ({ ...p, faceShape: e.target.value }))
                }
                className="w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs font-semibold outline-none"
              />
              <input
                required
                placeholder="Photo URL (https://...)"
                value={newStyle.imageUrl}
                onChange={(e) =>
                  setNewStyle((p) => ({ ...p, imageUrl: e.target.value }))
                }
                className="w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs font-semibold outline-none"
              />
              <textarea
                required
                rows={2}
                placeholder="Barber Guide Notes (clipper guard mm, scissor texture...)"
                value={newStyle.barberNotes}
                onChange={(e) =>
                  setNewStyle((p) => ({ ...p, barberNotes: e.target.value }))
                }
                className="w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs font-semibold outline-none resize-none"
              />
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={newStyle.isTrending}
                  onChange={(e) =>
                    setNewStyle((p) => ({ ...p, isTrending: e.target.checked }))
                  }
                  className="accent-[#F96D24]"
                />
                Show in Home Trending Carousel
              </label>
              <button
                type="submit"
                className="w-full h-11 rounded-full bg-[#F96D24] text-white text-xs font-bold cursor-pointer"
              >
                Save Style Design
              </button>
            </form>
          </div>
        </div>
      )}

      {/* + Add Service Modal */}
      {addSvcOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs px-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Add New Service</h3>
              <button
                onClick={() => setAddSvcOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F6F6F6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateService} className="space-y-3">
              <input
                required
                placeholder="Service Title"
                value={newSvc.serviceName}
                onChange={(e) =>
                  setNewSvc((p) => ({ ...p, serviceName: e.target.value }))
                }
                className="w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-xs font-semibold outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Specialist Name"
                  value={newSvc.name}
                  onChange={(e) =>
                    setNewSvc((p) => ({ ...p, name: e.target.value }))
                  }
                  className="rounded-2xl bg-[#F6F6F6] px-3 py-2.5 text-xs font-semibold outline-none"
                />
                <select
                  value={newSvc.category}
                  onChange={(e) =>
                    setNewSvc((p) => ({ ...p, category: e.target.value }))
                  }
                  className="rounded-2xl bg-[#F6F6F6] px-3 py-2.5 text-xs font-semibold outline-none"
                >
                  {SERVICE_GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  value={newSvc.price}
                  onChange={(e) =>
                    setNewSvc((p) => ({ ...p, price: Number(e.target.value) }))
                  }
                  className="rounded-2xl bg-[#F6F6F6] px-3 py-2.5 text-xs font-bold outline-none"
                />
                <input
                  required
                  value={newSvc.duration}
                  onChange={(e) =>
                    setNewSvc((p) => ({ ...p, duration: e.target.value }))
                  }
                  className="rounded-2xl bg-[#F6F6F6] px-3 py-2.5 text-xs font-semibold outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full h-11 rounded-full bg-[#F96D24] text-white text-xs font-bold cursor-pointer"
              >
                Create Service
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
