"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { spring, useTempoTransition } from "@animate-ui/react/utils/motion";
import {
  Bell,
  BellRing,
  Cake,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Gift,
  Heart,
  Home,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Phone,
  Plus,
  Scissors,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  User,
  X,
  Zap,
} from "lucide-react";
import { MobileShell } from "@/components/MobileShell";
import { SalonImage } from "@/components/SalonImage";
import { SalonBreadcrumb } from "@/components/SalonBreadcrumb";
import { SalonFaqAccordion } from "@/components/SalonFaqAccordion";
import { MasterStylistsSection } from "@/components/MasterStylistsSection";
import { SalonFooter } from "@/components/SalonFooter";
import {
  AnimateButton,
  AnimateToast,
  CopyButton,
  CopyButtonIcon,
  SlidingNumber,
} from "@/components/ui/AnimatePrimitives";
import type { CrowdSummary } from "@/lib/crowd";
import { useLiveCrowd } from "@/lib/useLiveCrowd";
import { formatSalonHoursRange } from "@/lib/salonHours";
import type { SalonConfigDTO } from "@/modules/config/service";
import type { StyleDesignDTO } from "@/modules/styles/service";

export interface SpecialistItem {
  id: string;
  name: string;
  serviceName: string;
  category: string;
  price: number;
  duration?: string;
  rating: number;
  reviewCount: number;
  shopName: string;
  image: string;
  bio: string;
  experience: string;
  isFavorite: boolean;
}

export interface ProductItem {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  image: string;
  description: string;
}

export interface ComboItem {
  id: string;
  title: string;
  description: string;
  price: number;
  originalPrice: number;
  imageUrl: string;
}

export interface CustomerProfile {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  avatarUrl?: string;
  gender?: string;
  birthMonth: number;
  preferredSpecialistId?: string | null;
  groomingNotes?: string | null;
  deliveryAddress?: string | null;
  loyaltyPoints?: number;
  referralCode: string;
  isVipMember: boolean;
  vipExpiresAt: string | null;
}

export interface SalonSettingsItem {
  googleReviewUrl: string;
  happyHourDiscount: number;
}

export interface BookingSummary {
  id: string;
  date: string;
  timeSlot: string;
  price: number;
  status: string;
  customerName: string;
  specialist: {
    id: string;
    name: string;
    serviceName: string;
    image: string;
  };
}

interface CartEntry {
  product: ProductItem;
  qty: number;
}

const CATEGORIES = [
  "All",
  "Hair & Beard",
  "Facial & Skin",
  "Hair Spa & Colour",
  "Ladies & Unisex",
  "Combos",
  "Beauty Products",
] as const;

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

export function HomeClient({
  initialSpecialists,
  initialProducts,
  initialCombos,
  initialStyles = [],
  initialCrowd,
  initialBookings,
  initialSettings,
  initialConfig,
  initialCustomer,
  initialHasSession = true,
  initialTab = "Home",
}: {
  initialSpecialists: SpecialistItem[];
  initialProducts: ProductItem[];
  initialCombos: ComboItem[];
  initialStyles?: StyleDesignDTO[];
  initialCrowd: CrowdSummary;
  initialBookings: BookingSummary[];
  initialSettings: SalonSettingsItem;
  initialConfig?: SalonConfigDTO;
  initialCustomer: CustomerProfile;
  initialHasSession?: boolean;
  initialTab?: "Home" | "Shop" | "Favorites" | "Profile";
}) {
  const [deliveryAddress, setDeliveryAddress] = useState(
    initialCustomer.deliveryAddress || ""
  );
  const selectionTransition = useTempoTransition(spring.selection);
  const config: SalonConfigDTO = initialConfig ?? {
    id: "default",
    salonName: "Jai Unisex Salon",
    tagline:
      "Walk in or book 7 AM–9 PM daily • Fresh blades, clear prices from ₹60",
    welcomeHeadline: "Sharp Cuts, Glowing Skin & Zero Waiting",
    logoUrl: "/images/icon-512.jpg",
    welcomeHeroImage: "/images/welcome-bg.jpg",
    promoBannerEnabled: true,
    promoBannerText: "Get 20% Off Your Next Haircut!",
    promoBannerImage: "/images/promo-banner.jpg",
    accentColor: "#F96D24",
    phone: "+91 98765 43210",
    whatsappNumber: "+91 98765 00001",
    address: "Shop 12, Main Market Road, Sector 14",
    openingTime: "07:00",
    closingTime: "21:00",
    googleReviewUrl: initialSettings.googleReviewUrl,
    categories: [...CATEGORIES.filter((c) => c !== "Beauty Products")],
    upsells: [],
    happyHourEnabled: true,
    happyHourDiscount: initialSettings.happyHourDiscount,
    happyHourThreshold: 3,
    vipEnabled: true,
    vipPrice: 299,
    vipPerks:
      "4 Boys Haircuts + 2 Beard Trims + 1 Face Massage + 10% Off Facials & Products",
    referralEnabled: true,
    referralAmount: 100,
    birthdayEnabled: true,
    birthdayDiscount: 25,
    autoCancelMins: 15,
    advanceAbove: 500,
    requireAdvance: false,
    founderName: "Jai Verma",
    founderRole: "Founder & Master Stylist",
    founderBio:
      "With 12+ years behind the chair in Sector 14, Jai Verma leads Jai Unisex Salon with sterilized instruments, fresh single-use blades for every guest, and transparent pricing starting at ₹60.",
    founderYearsExp: 12,
  };
  const dynamicCategories = useMemo(() => {
    const base = config.categories?.length
      ? config.categories
      : CATEGORIES.filter((c) => c !== "Beauty Products");
    return base.includes("Beauty Products")
      ? base
      : [...base, "Beauty Products"];
  }, [config.categories]);
  const [specialists, setSpecialists] =
    useState<SpecialistItem[]>(initialSpecialists);
  const [products] = useState<ProductItem[]>(initialProducts);
  const [combos] = useState<ComboItem[]>(initialCombos);
  const { crowd, connectionMode } = useLiveCrowd(initialCrowd);
  const [bookings, setBookings] = useState<BookingSummary[]>(initialBookings);
  const [orders, setOrders] = useState<
    Array<{
      id: string;
      itemsJson: string;
      total: number;
      paymentMethod: string;
      shippingStatus: string;
      trackingNote: string | null;
      createdAt: string;
    }>
  >([]);
  const [settings] = useState<SalonSettingsItem>(initialSettings);
  const [customer, setCustomer] = useState<CustomerProfile>(initialCustomer);
  const [hasSession] = useState(initialHasSession);

  const [activeTab, setActiveTab] = useState<
    "Home" | "Shop" | "Favorites" | "Profile"
  >(initialTab);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [showAllServices, setShowAllServices] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Filter sheet
  const [filterOpen, setFilterOpen] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(3500);
  const [sortBy, setSortBy] = useState<"default" | "price-asc" | "rating-desc">(
    "default"
  );

  // Notifications popover
  const [notifOpen, setNotifOpen] = useState(false);

  // Notify Me When Free modal + alert watcher
  const [notifyModalOpen, setNotifyModalOpen] = useState(false);
  const [notifyPhone, setNotifyPhone] = useState(initialCustomer.phone);
  const [notifySubmitting, setNotifySubmitting] = useState(false);
  const [watchingAlert, setWatchingAlert] = useState(false);

  // VIP Pass checkout state
  const [activatingVip, setActivatingVip] = useState(false);

  // Cart drawer
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartCoupon, setCartCoupon] = useState("");
  const [appliedCartCoupon, setAppliedCartCoupon] = useState<string | null>(
    null
  );
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "Card" | "Cash">(
    "UPI"
  );
  const [checkingOut, setCheckingOut] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Customer profile fields
  const [userName, setUserName] = useState(initialCustomer.name);
  const [userPhone, setUserPhone] = useState(initialCustomer.phone);
  const [birthMonth, setBirthMonth] = useState(initialCustomer.birthMonth);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const savedAlert = localStorage.getItem("salon_crowd_alert_phone");
        if (savedAlert) setWatchingAlert(true);
        if (initialHasSession) {
          localStorage.setItem("salon_user_name", initialCustomer.name);
          localStorage.setItem("salon_user_phone", initialCustomer.phone);
        }
      } catch {
        // ignore storage errors
      }
    });
    return () => cancelAnimationFrame(id);
  }, [initialHasSession, initialCustomer.name, initialCustomer.phone]);

  // Watch live SSE crowd updates for CrowdAlert drop-to-Low notifications
  useEffect(() => {
    if (crowd.waiting > 3 || crowd.cameraStatus === "OFFLINE") return;

    const watchedPhone = (() => {
      try {
        return localStorage.getItem("salon_crowd_alert_phone");
      } catch {
        return null;
      }
    })();

    if (!watchedPhone) return;

    fetch(`/api/crowd-alerts?phone=${encodeURIComponent(watchedPhone)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((alertJson) => {
        if (alertJson?.triggered && alertJson.triggered.length > 0) {
          try {
            localStorage.removeItem("salon_crowd_alert_phone");
          } catch {}
          setWatchingAlert(false);
          const msg = `🟢 Salon is free now (${crowd.waiting} waiting)! Happy Hour ${settings.happyHourDiscount}% off active.`;
          setToast(msg);
          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            new Notification("Salon Crowd is Low!", { body: msg });
          }
        }
      })
      .catch(() => {
        // ignore transient errors
      });
  }, [crowd.waiting, crowd.cameraStatus, settings.happyHourDiscount]);

  const refreshOrders = async (phoneOverride?: string) => {
    const targetPhone = (phoneOverride ?? customer.phone)?.trim();
    if (!targetPhone) return;
    try {
      const res = await fetch(
        `/api/orders?phone=${encodeURIComponent(targetPhone)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const json = await res.json();
        setOrders(json.orders ?? []);
      }
    } catch {
      // ignore transient error
    }
  };

  useEffect(() => {
    if (activeTab === "Profile" && customer.phone) {
      fetch(`/api/orders?phone=${encodeURIComponent(customer.phone)}`, {
        cache: "no-store",
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (json?.orders) setOrders(json.orders);
        })
        .catch(() => {});
    }
  }, [activeTab, customer.phone]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const syncCustomerProfile = async (
    nextName: string,
    nextPhone: string,
    nextBirthMonth: number
  ) => {
    try {
      const res = await fetch("/api/customers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nextName,
          phone: nextPhone,
          birthMonth: nextBirthMonth,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.customer) setCustomer(json.customer);
      }
    } catch {
      // ignore
    }
  };

  const handleSaveNotifyAlert = async () => {
    if (!notifyPhone.trim() || notifySubmitting) return;
    setNotifySubmitting(true);
    try {
      if (typeof window !== "undefined" && "Notification" in window) {
        if (Notification.permission === "default") {
          await Notification.requestPermission().catch(() => {});
        }
      }
      const res = await fetch("/api/crowd-alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: notifyPhone.trim() }),
      });
      if (res.ok) {
        try {
          localStorage.setItem("salon_crowd_alert_phone", notifyPhone.trim());
        } catch {}
        setWatchingAlert(true);
        setNotifyModalOpen(false);
        showToast("Alert saved! We'll notify you as soon as crowd drops.");
      } else {
        showToast("Enter a valid phone number.");
      }
    } catch {
      showToast("Failed to save crowd alert.");
    } finally {
      setNotifySubmitting(false);
    }
  };

  const handleActivateVip = async () => {
    if (activatingVip || customer.isVipMember) return;
    setActivatingVip(true);
    try {
      const res = await fetch("/api/vip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: userName,
          phone: userPhone,
          paymentMethod: "UPI",
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setCustomer(json.customer);
        showToast("VIP Pass Activated! 10% off products unlocked.");
      } else {
        showToast("Could not activate VIP Pass.");
      }
    } catch {
      showToast("Network error activating VIP Pass.");
    } finally {
      setActivatingVip(false);
    }
  };

  const addToCart = (product: ProductItem) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      if (existing) {
        return prev.map((c) =>
          c.product.id === product.id ? { ...c, qty: c.qty + 1 } : c
        );
      }
      return [...prev, { product, qty: 1 }];
    });
    showToast(`Added ${product.name} to bag`);
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.product.id === productId ? { ...c, qty: c.qty + delta } : c
        )
        .filter((c) => c.qty > 0)
    );
  };

  const toggleFavorite = async (
    e: React.MouseEvent,
    specialist: SpecialistItem
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const nextVal = !specialist.isFavorite;
    setSpecialists((prev) =>
      prev.map((s) =>
        s.id === specialist.id ? { ...s, isFavorite: nextVal } : s
      )
    );
    try {
      await fetch(`/api/specialists/${specialist.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFavorite: nextVal }),
      });
    } catch {
      setSpecialists((prev) =>
        prev.map((s) =>
          s.id === specialist.id ? { ...s, isFavorite: !nextVal } : s
        )
      );
    }
  };

  const cartSubtotal = cart.reduce((s, c) => s + c.product.price * c.qty, 0);
  const vipProductDiscount = customer.isVipMember
    ? Math.round(cartSubtotal * 0.1)
    : 0;
  const couponCartDiscount = useMemo(() => {
    if (!appliedCartCoupon) return 0;
    const code = appliedCartCoupon.toUpperCase();
    if (code === "BDAY25" && config.birthdayEnabled) {
      return Math.round(cartSubtotal * ((config.birthdayDiscount || 25) / 100));
    }
    if (!config.referralEnabled) return 0;
    return Math.min(cartSubtotal, config.referralAmount || 100);
  }, [
    appliedCartCoupon,
    cartSubtotal,
    config.birthdayEnabled,
    config.birthdayDiscount,
    config.referralEnabled,
    config.referralAmount,
  ]);

  const cartDiscountTotal = Math.min(
    cartSubtotal,
    vipProductDiscount + couponCartDiscount
  );
  const cartFinalTotal = Math.max(0, cartSubtotal - cartDiscountTotal);

  const handleCheckout = async () => {
    if (cart.length === 0 || checkingOut) return;
    setCheckingOut(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: userName,
          customerPhone: userPhone,
          deliveryAddress: deliveryAddress.trim() || undefined,
          paymentMethod,
          couponCode: appliedCartCoupon ?? undefined,
          discount: cartDiscountTotal,
          source: "PWA_SHOP",
          items: cart.map((c) => ({
            id: c.product.id,
            name: c.product.name,
            type: "product",
            price: c.product.price,
            qty: c.qty,
          })),
        }),
      });
      if (res.ok) {
        setCart([]);
        setAppliedCartCoupon(null);
        setCartCoupon("");
        setCartOpen(false);
        void refreshOrders(userPhone);
        showToast("Order placed! Track status in Profile.");
      } else {
        showToast("Could not place order. Please try again.");
      }
    } catch {
      showToast("Network error placing order.");
    } finally {
      setCheckingOut(false);
    }
  };

  const refreshBookings = async () => {
    try {
      const res = await fetch("/api/bookings", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setBookings(data.bookings || []);
      }
    } catch {
      // ignore
    }
  };

  const isProductsMode =
    activeTab === "Shop" || activeCategory === "Beauty Products";
  const isCombosMode = activeTab === "Home" && activeCategory === "Combos";

  const filteredSpecialists = useMemo(() => {
    let list = specialists.filter((s) => s.price <= maxPrice);

    if (activeTab === "Favorites") {
      list = list.filter((s) => s.isFavorite);
    } else if (
      activeCategory !== "All" &&
      !showAllServices &&
      !searchQuery.trim()
    ) {
      list = list.filter((s) => s.category === activeCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.serviceName.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          s.shopName.toLowerCase().includes(q)
      );
    }

    if (sortBy === "price-asc") {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === "rating-desc") {
      list = [...list].sort((a, b) => b.rating - a.rating);
    }

    return list;
  }, [
    specialists,
    activeTab,
    activeCategory,
    showAllServices,
    searchQuery,
    maxPrice,
    sortBy,
  ]);

  const filteredProducts = useMemo(() => {
    let list = products.filter((p) => p.price <= maxPrice);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }
    if (sortBy === "price-asc") {
      list = [...list].sort((a, b) => a.price - b.price);
    }
    return list;
  }, [products, searchQuery, maxPrice, sortBy]);

  const filteredCombos = useMemo(() => {
    if (!searchQuery.trim()) return combos;
    const q = searchQuery.toLowerCase();
    return combos.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    );
  }, [combos, searchQuery]);

  const cartCount = cart.reduce((s, c) => s + c.qty, 0);

  const crowdDotClass =
    crowd.level === "busy"
      ? "bg-red-500"
      : crowd.level === "moderate"
      ? "bg-amber-400"
      : "bg-emerald-500";

  const crowdBadgeText =
    crowd.level === "busy"
      ? "Busy"
      : crowd.level === "moderate"
      ? "Moderate"
      : "Low Crowd";

  const isLowCrowdHappyHour =
    config.happyHourEnabled &&
    crowd.waiting <= (config.happyHourThreshold ?? 3);
  const isBusyCrowd = crowd.waiting >= 8;
  const currentMonth = new Date().getMonth() + 1;
  const isBirthdayMonth =
    config.birthdayEnabled && birthMonth === currentMonth;

  const greeting = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return "Good Morning!";
    if (hr < 17) return "Good Afternoon!";
    return "Good Evening!";
  }, []);

  const referralShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Hey! Book your next haircut or facial at ${config.salonName} using my code ${customer.referralCode} and we both get ₹${config.referralAmount} off!`
  )}`;
  const salonWaDigits = config.whatsappNumber.replace(/\D/g, "");
  const salonWhatsAppHref = `https://wa.me/${
    salonWaDigits.length === 10 ? `91${salonWaDigits}` : salonWaDigits
  }?text=${encodeURIComponent(`Hi ${config.salonName}, I'd like to inquire about an appointment.`)}`;
  const accent = config.accentColor || "#F96D24";

  return (
    <MobileShell>
      {accent.toLowerCase() !== "#f96d24" && (
        <style>{`
          .bg-\\[\\#F96D24\\] { background-color: ${accent} !important; }
          .text-\\[\\#F96D24\\] { color: ${accent} !important; }
          .border-\\[\\#F96D24\\] { border-color: ${accent} !important; }
        `}</style>
      )}
      <div className="px-5 pt-6 pb-32 min-h-screen flex flex-col">
        {/* 1. Top Header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/profile" className="shrink-0">
              <SalonImage
                src={customer.avatarUrl || "/images/avatar-user.jpg"}
                alt={`${userName} profile avatar at ${config.salonName}`}
                width={44}
                height={44}
                priority
                className="w-11 h-11 rounded-full object-cover ring-2 ring-white shadow-sm"
              />
            </Link>
            <div>
              <p className="text-xs text-[#8A8A8A] font-medium">
                {greeting} •{" "}
                <span style={{ color: accent }} className="font-semibold">
                  {config.salonName}
                </span>
              </p>
              <div className="flex items-center gap-1.5">
                <p className="text-[16px] font-bold text-[#111111] leading-tight tracking-tight">
                  {hasSession ? userName : "Welcome Guest"}
                </p>
                {customer.isVipMember && (
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#141414] text-[#F96D24] text-[10px] font-extrabold">
                    <Crown className="w-2.5 h-2.5" />
                    VIP
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {cartCount > 0 && (
              <button
                onClick={() => setCartOpen(true)}
                aria-label="Open Cart"
                className="w-11 h-11 rounded-full bg-[#141414] text-white shadow-sm flex items-center justify-center relative cursor-pointer"
              >
                <ShoppingBag className="w-[18px] h-[18px]" />
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#F96D24] text-white text-[10px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              </button>
            )}

            <button
              onClick={() => {
                setNotifOpen(true);
                refreshBookings();
              }}
              aria-label="Notifications"
              className="w-11 h-11 rounded-full bg-white shadow-[0_4px_16px_rgba(0,0,0,0.06)] flex items-center justify-center relative cursor-pointer"
            >
              <Bell className="w-[19px] h-[19px] text-[#111111]" />
              <span className="absolute top-2.5 right-3 w-2 h-2 rounded-full bg-[#F96D24] ring-2 ring-white" />
            </button>
          </div>
        </header>

        {/* 2. Live Crowd Status Pill (+ Notify Me when Busy >= 8) */}
        <div className="mt-4">
          <div className="bg-white rounded-full px-4 py-2.5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${crowdDotClass}`}
                />
                <span
                  className={`relative inline-flex rounded-full h-2.5 w-2.5 ${crowdDotClass}`}
                />
              </span>
              <p className="text-[13px] font-semibold text-[#111111] truncate">
                {crowdBadgeText}{" "}
                <span className="text-[#8A8A8A] font-medium inline-flex items-center gap-0.5">
                  •{" "}
                  <SlidingNumber
                    number={crowd.waiting}
                    initiallyStable
                    className="inline-block"
                  />{" "}
                  waiting (~
                  <SlidingNumber
                    number={crowd.estWaitMinutes}
                    initiallyStable
                    className="inline-block"
                  />
                  m) • {formatSalonHoursRange(config.openingTime, config.closingTime)}
                </span>
              </p>
            </div>

            {isBusyCrowd ? (
              <button
                onClick={() => setNotifyModalOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white text-[11px] font-bold shrink-0 cursor-pointer shadow-sm"
              >
                <BellRing className="w-3 h-3" />
                {watchingAlert ? "Alert On" : "Notify Me"}
              </button>
            ) : crowd.cameraStatus === "OFFLINE" ? (
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 shrink-0">
                OFFLINE
              </span>
            ) : (
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#F1F1F1] text-[#8A8A8A] shrink-0">
                {crowd.cameraActive
                  ? connectionMode === "sse"
                    ? "AI SSE"
                    : "AI Live"
                  : connectionMode === "sse"
                  ? "SSE Live"
                  : "Live"}
              </span>
            )}
          </div>
        </div>

        {/* Dynamic Happy Hour Banner when Crowd is Low (<= 3) */}
        {isLowCrowdHappyHour && activeTab === "Home" && (
          <Link
            href="/book/spec-1?happyHour=1"
            className="mt-3 rounded-2xl bg-[#F96D24]/10 border border-[#F96D24]/25 px-4 py-2.5 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-full bg-[#F96D24] text-white flex items-center justify-center shrink-0">
                <Zap className="w-3.5 h-3.5" />
              </span>
              <p className="text-xs font-extrabold text-[#111111] truncate">
                Happy Hour Active: Flat {config.happyHourDiscount}% Off Right
                Now!
              </p>
            </div>
            <span className="text-[11px] font-extrabold text-[#F96D24] shrink-0">
              Claim →
            </span>
          </Link>
        )}

        {/* Profile Tab View */}
        {activeTab === "Profile" ? (
          <section className="mt-5 space-y-4">
            {/* VIP Membership Status Badge */}
            {config.vipEnabled && (
              <div className="rounded-3xl bg-[#141414] text-white p-5 relative overflow-hidden shadow-md">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Crown className="w-5 h-5 text-[#F96D24]" />
                    <span className="text-sm font-extrabold">
                      {customer.isVipMember
                        ? "VIP Membership Active"
                        : "Upgrade to VIP Pass"}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      customer.isVipMember
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "bg-[#F96D24] text-white"
                    }`}
                  >
                    {customer.isVipMember ? "ACTIVE" : `₹${config.vipPrice}/mo`}
                  </span>
                </div>
                <p className="text-xs text-white/70 mt-2">{config.vipPerks}</p>
                {!customer.isVipMember && (
                  <button
                    onClick={handleActivateVip}
                    disabled={activatingVip}
                    className="mt-3.5 px-4 py-2 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white text-xs font-bold cursor-pointer"
                  >
                    {activatingVip
                      ? "Activating..."
                      : `Activate VIP Pass • ₹${config.vipPrice}`}
                  </button>
                )}
              </div>
            )}

            {/* Refer & Earn Card (Feature 7) */}
            {config.referralEnabled && (
              <div className="bg-white rounded-3xl p-5 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-[#F96D24]/10 text-[#F96D24] flex items-center justify-center">
                    <Gift className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="text-[15px] font-extrabold text-[#111111]">
                      Refer &amp; Earn ₹{config.referralAmount}
                    </h2>
                    <p className="text-[11px] text-[#8A8A8A]">
                      Both you and your friend get ₹{config.referralAmount} off
                      at checkout
                    </p>
                  </div>
                </div>

              <div className="mt-3.5 flex items-center justify-between rounded-2xl bg-[#F6F6F6] px-4 py-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#8A8A8A]">
                    Your Referral Code
                  </p>
                  <p className="text-base font-extrabold tracking-wider text-[#111111]">
                    {customer.referralCode}
                  </p>
                </div>
                <CopyButton
                  content={customer.referralCode}
                  onCopiedChange={(copied) => {
                    if (copied) showToast(`Copied ${customer.referralCode}!`);
                  }}
                  className="px-3 py-1.5 rounded-full bg-white text-xs font-bold text-[#111111] shadow-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CopyButtonIcon
                    icon={<Copy className="w-3.5 h-3.5 text-[#F96D24]" />}
                    copiedIcon={<Check className="w-3.5 h-3.5 text-emerald-600" />}
                  />
                  <span>Copy</span>
                </CopyButton>
              </div>

              <a
                href={referralShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 w-full h-11 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                Share on WhatsApp
              </a>
              </div>
            )}

            {/* Profile & Birth Month Settings (Feature 8) */}
            <div className="bg-white rounded-3xl p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-bold text-[#111111]">
                  Your Profile
                </h2>
                <Link
                  href="/welcome"
                  className="text-xs font-semibold text-[#F96D24]"
                >
                  Replay Intro
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                <div>
                  <label className="text-xs font-medium text-[#8A8A8A]">
                    Full Name
                  </label>
                  <input
                    value={userName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setUserName(val);
                      try {
                        localStorage.setItem("salon_user_name", val);
                      } catch {}
                    }}
                    onBlur={() =>
                      syncCustomerProfile(userName, userPhone, birthMonth)
                    }
                    className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-sm font-semibold text-[#111111] outline-none focus:ring-2 focus:ring-[#F96D24]/30"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#8A8A8A]">
                    Mobile Number
                  </label>
                  <input
                    value={userPhone}
                    onChange={(e) => {
                      const val = e.target.value;
                      setUserPhone(val);
                      setNotifyPhone(val);
                      try {
                        localStorage.setItem("salon_user_phone", val);
                      } catch {}
                    }}
                    onBlur={() =>
                      syncCustomerProfile(userName, userPhone, birthMonth)
                    }
                    className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-sm font-semibold text-[#111111] outline-none focus:ring-2 focus:ring-[#F96D24]/30"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#8A8A8A]">
                    Birthday Month (Unlocks 25% Off BDAY25)
                  </label>
                  <select
                    value={birthMonth}
                    onChange={(e) => {
                      const m = Number(e.target.value);
                      setBirthMonth(m);
                      syncCustomerProfile(userName, userPhone, m);
                      showToast(`Birth month updated to ${MONTHS[m - 1]}`);
                    }}
                    className="mt-1 w-full rounded-2xl bg-[#F6F6F6] px-4 py-2.5 text-sm font-semibold text-[#111111] outline-none focus:ring-2 focus:ring-[#F96D24]/30 cursor-pointer"
                  >
                    {MONTHS.map((label, idx) => (
                      <option key={label} value={idx + 1}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Salon Visit Info & Direct Support */}
            <div className="bg-white rounded-3xl p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-bold text-[#111111]">
                  {config.salonName}
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F6F6F6] text-[11px] font-bold text-[#111111]">
                  <Clock className="w-3 h-3 text-[#F96D24]" />
                  {formatSalonHoursRange(config.openingTime, config.closingTime)}
                </span>
              </div>
              <p className="text-xs text-[#8A8A8A] flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#F96D24] shrink-0 mt-0.5" />
                <span>{config.address}</span>
              </p>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <a
                  href={`tel:${config.phone.replace(/\s+/g, "")}`}
                  className="h-10 rounded-full bg-[#F6F6F6] text-[#111111] text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5 text-[#F96D24]" />
                  Call Salon
                </a>
                <a
                  href={salonWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp Us
                </a>
              </div>
            </div>

            {/* Recent Bookings */}
            <div className="bg-white rounded-3xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[16px] font-bold text-[#111111]">
                  Recent Appointments
                </h3>
                <button
                  onClick={refreshBookings}
                  className="text-xs font-semibold text-[#F96D24] cursor-pointer"
                >
                  Refresh
                </button>
              </div>
              {bookings.length === 0 ? (
                <p className="text-sm text-[#8A8A8A]">No bookings yet.</p>
              ) : (
                <div className="space-y-3">
                  {bookings.slice(0, 5).map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between rounded-2xl bg-[#F6F6F6] p-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <SalonImage
                          src={b.specialist.image}
                          alt={b.specialist.name}
                          width={44}
                          height={44}
                          className="w-11 h-11 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#111111] truncate">
                            {b.specialist.name}
                          </p>
                          <p className="text-xs text-[#8A8A8A] truncate">
                            {b.date} • {b.timeSlot}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0 ml-2">
                        <p className="text-sm font-bold text-[#111111]">
                          ₹{b.price}
                        </p>
                        <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#F96D24]">
                          {b.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Product Orders & Shipping Tracker */}
            <div className="bg-white rounded-3xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#F96D24]" />
                  <h3 className="text-[16px] font-bold text-[#111111]">
                    Order &amp; Shipping Tracker
                  </h3>
                </div>
                <button
                  onClick={() => refreshOrders()}
                  className="text-xs font-semibold text-[#F96D24] cursor-pointer"
                >
                  Refresh
                </button>
              </div>
              {orders.length === 0 ? (
                <p className="text-sm text-[#8A8A8A]">
                  No beauty product orders found for {customer.phone}.
                </p>
              ) : (
                <div className="space-y-3">
                  {orders.slice(0, 5).map((o) => {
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
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-[#F96D24] shrink-0">
                              <Package className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#111111] truncate">
                                {itemText}
                              </p>
                              <p className="text-[11px] text-[#8A8A8A] truncate">
                                {o.trackingNote || `${o.paymentMethod} • Paid`}
                              </p>
                            </div>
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
          </section>
        ) : (
          <>
            {/* Primary SEO Heading & Breadcrumb (Strictly One H1) */}
            {activeTab === "Shop" && (
              <div className="mt-3">
                <SalonBreadcrumb
                  variant="compact"
                  items={[{ label: "Home", href: "/" }, { label: "Shop" }]}
                />
              </div>
            )}
            <h1 className="mt-3 text-[19px] font-extrabold text-[#111111] tracking-tight leading-snug">
              {activeTab === "Shop"
                ? `${config.salonName} Hair & Skincare Shop`
                : activeTab === "Favorites"
                ? `Saved Salon Specialists — ${config.salonName}`
                : `${config.salonName} — Haircuts ₹60, Grooming & Skin Care`}
            </h1>

            {/* 3. Search Row */}
            <div className="mt-4 flex items-center gap-2.5">
              <div className="flex-1 h-12 bg-white rounded-full px-4 flex items-center gap-2.5 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
                <Search className="w-[18px] h-[18px] text-[#8A8A8A] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Salon, Specialist, Products"
                  className="w-full bg-transparent text-[13px] font-medium text-[#111111] placeholder:text-[#8A8A8A] outline-none"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="text-[#8A8A8A] hover:text-[#111111]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                onClick={() => setFilterOpen(true)}
                aria-label="Filter options"
                className="w-12 h-12 rounded-full bg-white shadow-[0_2px_12px_rgba(0,0,0,0.04)] flex items-center justify-center shrink-0 cursor-pointer hover:bg-[#F96D24] hover:text-white transition-colors group"
              >
                <SlidersHorizontal className="w-[18px] h-[18px] text-[#111111] group-hover:text-white" />
              </button>
            </div>

            {/* Birthday Month Special Card (Feature 8) */}
            {isBirthdayMonth && activeTab === "Home" && (
              <div className="mt-4 rounded-3xl bg-white p-4 shadow-sm border border-[#F96D24]/25 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-2xl bg-[#F96D24]/15 text-[#F96D24] flex items-center justify-center shrink-0">
                    <Cake className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-extrabold text-[#111111] truncate">
                      🎂 Birthday Month! {config.birthdayDiscount}% Off Unlocked
                    </p>
                    <p className="text-[11px] text-[#8A8A8A]">
                      Use code <strong className="text-[#F96D24]">BDAY25</strong>{" "}
                      at checkout
                    </p>
                  </div>
                </div>
                <Link
                  href="/book/spec-1?coupon=BDAY25"
                  className="px-3.5 py-2 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white text-[11px] font-bold shrink-0"
                >
                  Apply
                </Link>
              </div>
            )}

            {/* 4. Promo Banner (shown on Home tab, explicit height prevents CLS) */}
            {activeTab === "Home" && config.promoBannerEnabled && (
              <div className="mt-4 rounded-3xl bg-[#141414] overflow-hidden relative h-[154px] p-5 flex items-center shadow-md group">
                <SalonImage
                  src={config.promoBannerImage || "/images/promo-banner.jpg"}
                  alt={`${config.promoBannerText} at ${config.salonName}`}
                  fill
                  priority
                  fetchPriority="high"
                  sizes="(max-width: 430px) 100vw, 390px"
                  className="object-cover object-right group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#141414] via-[#141414]/92 to-transparent" />
                <div className="relative z-10 max-w-[205px]">
                  <h2 className="text-[19px] font-extrabold leading-[1.2] text-white tracking-tight">
                    {config.promoBannerText}
                  </h2>
                  <Link
                    href="/book/spec-1?promo=20"
                    className="inline-flex items-center justify-center mt-3.5 px-5 py-2.5 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white text-xs font-bold shadow-md shadow-[#F96D24]/30 transition-all active:scale-95"
                  >
                    Book Now
                  </Link>
                </div>
              </div>
            )}

            {/* 5. Category Pills + Style Lookbook Quick Pill (shown on Home tab) */}
            {activeTab === "Home" && (
              <div className="mt-5 flex items-center gap-2.5 overflow-x-auto no-scrollbar py-0.5">
                <Link
                  href="/styles"
                  className="px-4 py-2.5 rounded-full text-[13px] whitespace-nowrap bg-[#141414] text-white font-bold shadow-sm hover:bg-black active:scale-95 transition-all inline-flex items-center gap-1.5"
                >
                  <Scissors className="w-3.5 h-3.5 text-[#F96D24]" />
                  Hair &amp; Beard Looks
                </Link>
                {dynamicCategories.map((category) => {
                  const active =
                    !showAllServices && activeCategory === category;
                  return (
                    <button
                      key={category}
                      onClick={() => {
                        setShowAllServices(false);
                        setActiveCategory(category);
                      }}
                      className={`relative px-4 py-2.5 rounded-full text-[13px] whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? "text-white font-semibold"
                          : "bg-white text-[#8A8A8A] font-medium hover:text-[#111111]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="home-category-pill"
                          transition={selectionTransition}
                          className="absolute inset-0 rounded-full bg-[#F96D24] shadow-sm shadow-[#F96D24]/25"
                        />
                      )}
                      <span className="relative z-10">{category}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* 5b. Trending Hair & Beard Designs Carousel (Home only) */}
            {activeTab === "Home" && initialStyles.length > 0 && (
              <section className="mt-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-[16px] font-extrabold text-[#111111] tracking-tight">
                    Trending Hair &amp; Beard Designs
                  </h2>
                  <Link
                    href="/styles"
                    className="text-xs font-bold text-[#F96D24] hover:underline"
                  >
                    See All →
                  </Link>
                </div>
                <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1">
                  {initialStyles.slice(0, 8).map((st) => (
                    <Link
                      key={st.id}
                      href={`/styles?open=${encodeURIComponent(st.id)}`}
                      className="w-[138px] shrink-0 rounded-3xl bg-white p-2 shadow-[0_4px_16px_rgba(0,0,0,0.03)] group hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] transition-all"
                    >
                      <div className="aspect-[4/4.2] w-full overflow-hidden rounded-2xl bg-[#141414] relative">
                        <SalonImage
                          src={st.imageUrl}
                          alt={`${st.name} ${st.category.toLowerCase()} style for ${st.faceShape} at ${config.salonName}`}
                          fill
                          sizes="138px"
                          className="object-cover object-top group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-full bg-[#141414]/85 text-white text-[9px] font-extrabold">
                          ₹{st.linkedServicePrice}
                        </span>
                      </div>
                      <p className="mt-2 px-1 text-[12px] font-extrabold text-[#111111] truncate">
                        {st.name}
                      </p>
                      <p className="px-1 text-[10px] font-semibold text-[#F96D24] truncate">
                        {st.faceShape}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* 6. Grid Section: Combos / Products / Specialists */}
            <section id="services" className="mt-5">
              <div className="flex items-center justify-between mb-3.5">
                <h2 className="text-[17px] font-bold text-[#111111] tracking-tight">
                  {activeTab === "Shop"
                    ? "Beauty Products"
                    : activeTab === "Favorites"
                    ? "Saved Specialists"
                    : isCombosMode
                    ? "Value Combos"
                    : showAllServices || activeCategory === "All"
                    ? "All Salon Services"
                    : activeCategory}
                </h2>
                {activeTab === "Home" &&
                  !isProductsMode &&
                  !isCombosMode &&
                  activeCategory !== "All" && (
                    <button
                      onClick={() => setActiveCategory("All")}
                      className="text-xs font-semibold text-[#F96D24] cursor-pointer"
                    >
                      See All
                    </button>
                  )}
                {isProductsMode && cartCount > 0 && (
                  <button
                    onClick={() => setCartOpen(true)}
                    className="text-xs font-bold text-[#F96D24] cursor-pointer"
                  >
                    View Bag ({cartCount})
                  </button>
                )}
              </div>

              {isCombosMode ? (
                <div className="grid grid-cols-2 gap-3.5">
                  {filteredCombos.map((combo) => (
                    <Link
                      key={combo.id}
                      href={`/book/spec-1?combo=${combo.id}`}
                      className="rounded-3xl bg-white p-2.5 shadow-[0_4px_16px_rgba(0,0,0,0.03)] flex flex-col justify-between group transition-all duration-200 hover:-translate-y-1 hover:shadow-lg active:scale-[0.98]"
                    >
                      <div>
                        <div className="aspect-[4/3.4] w-full overflow-hidden rounded-2xl bg-[#F1F1F1] relative">
                          <SalonImage
                            src={combo.imageUrl}
                            alt={`${combo.title} salon combo package at ${config.salonName}`}
                            fill
                            sizes="(max-width: 430px) 45vw, 185px"
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#F96D24] text-white text-[10px] font-bold">
                            SAVE ₹{combo.originalPrice - combo.price}
                          </span>
                        </div>
                        <h3 className="mt-2.5 px-1 text-[13px] font-bold text-[#111111] leading-snug line-clamp-2">
                          {combo.title}
                        </h3>
                        <p className="mt-0.5 px-1 text-[10px] text-[#8A8A8A] line-clamp-2">
                          {combo.description}
                        </p>
                      </div>

                      <div className="mt-2.5 px-1 pb-0.5 flex items-center justify-between">
                        <div>
                          <span className="text-[11px] line-through text-[#8A8A8A] mr-1">
                            ₹{combo.originalPrice}
                          </span>
                          <span className="text-[15px] font-extrabold text-[#111111]">
                            ₹{combo.price}
                          </span>
                        </div>
                        <span className="w-8 h-8 rounded-full bg-[#F96D24] text-white flex items-center justify-center shadow-sm transition-transform active:scale-95">
                          <Plus className="w-4 h-4 stroke-[2.5]" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : isProductsMode ? (
                <div className="grid grid-cols-2 gap-3.5">
                  {filteredProducts.map((product) => (
                    <div
                      key={product.id}
                      className="rounded-3xl bg-white p-2.5 shadow-[0_4px_16px_rgba(0,0,0,0.03)] flex flex-col justify-between group transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
                    >
                      <div>
                        <div className="aspect-[4/3.6] w-full overflow-hidden rounded-2xl bg-[#F6F6F6] relative">
                          <SalonImage
                            src={product.image}
                            alt={`${product.name} ${product.category.toLowerCase()} product at ${config.salonName}`}
                            fill
                            sizes="(max-width: 430px) 45vw, 185px"
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/90 text-[10px] font-semibold text-[#111111]">
                            {product.category}
                          </span>
                        </div>
                        <h3 className="mt-2.5 px-1 text-[13px] font-bold text-[#111111] leading-snug line-clamp-2">
                          {product.name}
                        </h3>
                      </div>

                      <div className="mt-2.5 px-1 pb-0.5 flex items-center justify-between">
                        <span className="text-[15px] font-extrabold text-[#111111]">
                          ₹{product.price}
                        </span>
                        <button
                          onClick={() => addToCart(product)}
                          aria-label={`Add ${product.name} to bag`}
                          className="w-8 h-8 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white flex items-center justify-center shadow-sm shadow-[#F96D24]/25 cursor-pointer transition-transform active:scale-95"
                        >
                          <Plus className="w-4 h-4 stroke-[2.5]" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredSpecialists.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center shadow-sm">
                  <Sparkles className="w-8 h-8 text-[#F96D24] mx-auto mb-2" />
                  <p className="text-sm font-bold text-[#111111]">
                    {activeTab === "Favorites"
                      ? "No saved specialists yet"
                      : "No matching specialists"}
                  </p>
                  <p className="text-xs text-[#8A8A8A] mt-1">
                    {activeTab === "Favorites"
                      ? "Tap the heart icon on any specialist to save them here."
                      : "Try clearing your search or adjusting price filters."}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3.5">
                  {filteredSpecialists.map((spec) => (
                    <Link
                      key={spec.id}
                      href={`/book/${spec.id}`}
                      className="rounded-3xl bg-white p-2.5 shadow-[0_4px_16px_rgba(0,0,0,0.03)] flex flex-col justify-between group transition-all duration-200 hover:-translate-y-1 hover:shadow-lg active:scale-[0.98]"
                    >
                      <div>
                        <div className="aspect-[4/3.6] w-full overflow-hidden rounded-2xl bg-[#F1F1F1] relative">
                          <SalonImage
                            src={spec.image}
                            alt={`${spec.serviceName} by ${spec.name} at ${config.salonName}`}
                            fill
                            sizes="(max-width: 430px) 45vw, 185px"
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          {activeTab === "Favorites" && (
                            <button
                              onClick={(e) => toggleFavorite(e, spec)}
                              aria-label="Toggle favorite"
                              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 flex items-center justify-center transition-transform active:scale-90"
                            >
                              <Heart className="w-3.5 h-3.5 fill-red-500 text-red-500" />
                            </button>
                          )}
                        </div>
                        <h3 className="mt-2.5 px-1 text-[13px] font-bold text-[#111111] leading-snug line-clamp-2">
                          {spec.serviceName}
                        </h3>
                        <p className="mt-0.5 px-1 text-[11px] font-medium text-[#8A8A8A] line-clamp-1">
                          {spec.name} • {spec.duration || "30 mins"}
                        </p>
                      </div>

                      <div className="mt-2.5 px-1 pb-0.5 flex items-center justify-between">
                        <span className="text-[15px] font-extrabold text-[#111111]">
                          ₹{spec.price}
                        </span>
                        <span className="w-8 h-8 rounded-full bg-[#F96D24] group-hover:bg-[#E55B14] text-white flex items-center justify-center shadow-sm shadow-[#F96D24]/25 transition-all active:scale-95">
                          <Plus className="w-4 h-4 stroke-[2.5]" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* 7. Monthly VIP Membership Pass Card (Feature 5 on Home & Shop) */}
            {(activeTab === "Home" || activeTab === "Shop") && (
              <section className="mt-6">
                <div className="rounded-3xl bg-[#141414] text-white p-5 shadow-lg relative overflow-hidden">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F96D24]/20 text-[#F96D24] text-[10px] font-extrabold uppercase tracking-wider">
                        <Crown className="w-3 h-3" />
                        Monthly VIP Pass
                      </span>
                      <h3 className="mt-2.5 text-[17px] font-extrabold tracking-tight">
                        ₹299/month VIP Club
                      </h3>
                      <p className="mt-1 text-xs text-white/75 leading-relaxed">
                        4 Boys Haircuts + 2 Beard Trims + 1 Face Massage + 10% Off Facials &amp; Products
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    {customer.isVipMember ? (
                      <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold">
                        <CheckCircle2 className="w-4 h-4" />
                        VIP Active • 10% Off Products
                      </span>
                    ) : (
                      <button
                        onClick={handleActivateVip}
                        disabled={activatingVip}
                        className="px-5 py-2.5 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white text-xs font-bold shadow-md shadow-[#F96D24]/30 cursor-pointer disabled:opacity-60"
                      >
                        {activatingVip ? "Activating..." : "Join VIP • ₹299/mo"}
                      </button>
                    )}
                    <button
                      onClick={() => setActiveTab("Profile")}
                      className="text-[11px] font-semibold text-white/60 hover:text-white cursor-pointer"
                    >
                      Refer &amp; Earn →
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* 8. E-E-A-T Master Stylists & Founder Bio + FAQ (Home tab) */}
            {activeTab === "Home" && (
              <>
                <MasterStylistsSection
                  config={config}
                  stylists={specialists}
                  showAboutLink
                />
                <SalonFaqAccordion />
              </>
            )}

            {/* 9. Lightweight SEO Footer (Links all public routes) */}
            <SalonFooter
              salonName={config.salonName}
              address={config.address}
              hoursLabel={`${formatSalonHoursRange(
                config.openingTime,
                config.closingTime
              )} IST`}
            />
          </>
        )}
      </div>

      {/* Floating Cart Bar when items exist in Shop */}
      {cartCount > 0 && !cartOpen && isProductsMode && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-[calc(100%-40px)] max-w-[390px] z-30">
          <AnimateButton
            onClick={() => setCartOpen(true)}
            className="w-full rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white px-5 py-3.5 shadow-xl flex items-center justify-between cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-4 h-4" />
              <span className="text-xs font-bold inline-flex items-center gap-1">
                <SlidingNumber number={cartCount} initiallyStable />{" "}
                {cartCount === 1 ? "item" : "items"} in bag
              </span>
            </div>
            <span className="text-sm font-extrabold inline-flex items-center gap-0.5">
              Checkout • ₹
              <SlidingNumber number={cartFinalTotal} initiallyStable />
            </span>
          </AnimateButton>
        </div>
      )}

      {/* Floating Dark Pill Bottom Navigation */}
      <nav
        aria-label="Primary Bottom Navigation"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[398px] z-40"
      >
        <div className="bg-[#141414] rounded-full p-2 shadow-[0_14px_34px_rgba(0,0,0,0.28)] flex items-center justify-between gap-1.5">
          {(
            [
              { key: "Home", icon: Home },
              { key: "Shop", icon: ShoppingBag },
              { key: "Favorites", icon: Heart },
              { key: "Profile", icon: User },
            ] as const
          ).map(({ key, icon: Icon }) => {
            const isActive = activeTab === key;
            if (isActive) {
              return (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className="relative rounded-full py-1.5 pl-1.5 pr-4 flex items-center gap-2 cursor-pointer"
                >
                  <motion.span
                    layoutId="home-bottom-nav-pill"
                    transition={selectionTransition}
                    className="absolute inset-0 rounded-full bg-white"
                  />
                  <span className="relative z-10 w-9 h-9 rounded-full bg-[#F96D24] text-white flex items-center justify-center shadow-sm">
                    <Icon className="w-[17px] h-[17px]" />
                  </span>
                  <span className="relative z-10 text-[#F96D24] text-[13px] font-bold">
                    {key}
                  </span>
                </button>
              );
            }
            return (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                aria-label={key}
                className="w-11 h-11 rounded-full bg-[#222222] text-[#9E9E9E] hover:text-white flex items-center justify-center transition-colors cursor-pointer relative"
              >
                <Icon className="w-[18px] h-[18px]" />
                {key === "Shop" && cartCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#F96D24]" />
                )}
              </button>
            );
          }).map((node, idx) =>
            idx === 3 ? (
              <Link
                key="Profile-link"
                href="/profile"
                aria-label="Profile"
                className="w-11 h-11 rounded-full bg-[#222222] text-[#9E9E9E] hover:text-white flex items-center justify-center transition-colors"
              >
                <User className="w-[18px] h-[18px]" />
              </Link>
            ) : (
              node
            )
          )}
        </div>
      </nav>

      {/* Notify Me When Free Modal (Feature 2) */}
      {notifyModalOpen && (
        <div
          data-lenis-prevent
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-[430px] bg-white rounded-t-[32px] p-6 pb-8 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-full bg-[#F96D24]/15 text-[#F96D24] flex items-center justify-center">
                  <BellRing className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-[#111111]">
                    Notify Me When Free
                  </h3>
                  <p className="text-xs text-[#8A8A8A]">
                    Currently {crowd.waiting} waiting (~{crowd.estWaitMinutes}{" "}
                    min)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setNotifyModalOpen(false)}
                className="w-9 h-9 rounded-full bg-[#F1F1F1] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-[#111111]" />
              </button>
            </div>

            <p className="text-xs text-[#555555] leading-relaxed">
              Enter your phone number below. As soon as our AI camera detects
              crowd dropping to 🟢 Low (≤ 3 waiting), we&apos;ll alert you
              instantly.
            </p>

            <input
              type="tel"
              value={notifyPhone}
              onChange={(e) => setNotifyPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="mt-4 w-full rounded-2xl bg-[#F6F6F6] px-4 py-3 text-sm font-bold text-[#111111] outline-none focus:ring-2 focus:ring-[#F96D24]/30"
            />

            <button
              onClick={handleSaveNotifyAlert}
              disabled={notifySubmitting}
              className="mt-4 w-full h-13 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white font-bold text-sm shadow-lg shadow-[#F96D24]/25 cursor-pointer disabled:opacity-60"
            >
              {notifySubmitting ? "Saving Alert..." : "Alert Me When Crowd Drops"}
            </button>
          </div>
        </div>
      )}

      {/* Filter Bottom Sheet */}
      {filterOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px]">
          <div className="w-full max-w-[430px] bg-white rounded-t-[32px] p-6 pb-8 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-extrabold text-[#111111]">
                Filter &amp; Sort
              </h3>
              <button
                onClick={() => setFilterOpen(false)}
                className="w-9 h-9 rounded-full bg-[#F1F1F1] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-[#111111]" />
              </button>
            </div>

            <div className="space-y-5">
              <div>
                <div className="flex justify-between text-sm font-bold text-[#111111]">
                  <span>Maximum Price</span>
                  <span className="text-[#F96D24]">₹{maxPrice}</span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={3500}
                  step={50}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="mt-3 w-full accent-[#F96D24]"
                />
              </div>

              <div>
                <p className="text-sm font-bold text-[#111111] mb-2.5">
                  Sort By
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "default", label: "Recommended" },
                    { id: "price-asc", label: "Lowest Price" },
                    { id: "rating-desc", label: "Top Rated" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() =>
                        setSortBy(
                          opt.id as "default" | "price-asc" | "rating-desc"
                        )
                      }
                      className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                        sortBy === opt.id
                          ? "bg-[#F96D24] text-white"
                          : "bg-[#F1F1F1] text-[#8A8A8A]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setFilterOpen(false)}
                className="w-full h-12 rounded-full bg-[#141414] text-white font-bold text-sm cursor-pointer"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notifications Sheet */}
      {notifOpen && (
        <div
          data-lenis-prevent
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-[430px] bg-white rounded-t-[32px] p-6 pb-8 shadow-2xl max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-[#111111]">
                Salon Updates
              </h3>
              <button
                onClick={() => setNotifOpen(false)}
                className="w-9 h-9 rounded-full bg-[#F1F1F1] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-[#111111]" />
              </button>
            </div>
            <div className="space-y-3">
              {isLowCrowdHappyHour && (
                <div className="rounded-2xl bg-[#F96D24]/10 p-3.5 flex items-start gap-3">
                  <span className="w-8 h-8 rounded-full bg-[#F96D24] text-white flex items-center justify-center shrink-0">
                    <Zap className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#111111]">
                      Happy Hour Active ({config.happyHourDiscount}% Off)
                    </p>
                    <p className="text-xs text-[#555555] mt-0.5">
                      Low crowd right now! Book any specialist for instant
                      savings.
                    </p>
                  </div>
                </div>
              )}
              {isBirthdayMonth && (
                <div className="rounded-2xl bg-[#F6F6F6] p-3.5 flex items-start gap-3">
                  <span className="w-8 h-8 rounded-full bg-[#F96D24]/15 text-[#F96D24] flex items-center justify-center shrink-0">
                    <Cake className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#111111]">
                      Birthday Month Perk: BDAY25
                    </p>
                    <p className="text-xs text-[#8A8A8A] mt-0.5">
                      25% off bookings and beauty products this month.
                    </p>
                  </div>
                </div>
              )}
              <div className="rounded-2xl bg-[#F6F6F6] p-3.5 flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-600 flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-[#111111]">
                    Live Wait Time: ~{crowd.estWaitMinutes} min
                  </p>
                  <p className="text-xs text-[#8A8A8A] mt-0.5">
                    {crowd.waiting} guests waiting ({crowd.rawCount} detected on
                    floor).
                  </p>
                </div>
              </div>
              {bookings.slice(0, 3).map((b) => (
                <div
                  key={b.id}
                  className="rounded-2xl bg-[#F6F6F6] p-3.5 flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-bold text-[#111111]">
                      {b.specialist.serviceName} with {b.specialist.name}
                    </p>
                    <p className="text-[11px] text-[#8A8A8A]">
                      {b.date} at {b.timeSlot}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-[#F96D24]">
                    {b.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Beauty Products Cart Drawer (with VIP 10% + Referral/Coupon Code) */}
      {cartOpen && (
        <div
          data-lenis-prevent
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-[430px] bg-white rounded-t-[32px] p-6 pb-8 shadow-2xl max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-[#111111]">
                Your Beauty Bag
              </h3>
              <button
                onClick={() => setCartOpen(false)}
                className="w-9 h-9 rounded-full bg-[#F1F1F1] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-[#111111]" />
              </button>
            </div>

            {cart.length === 0 ? (
              <p className="text-sm text-[#8A8A8A] py-8 text-center">
                Your bag is empty. Add shampoos, serums, or facial kits!
              </p>
            ) : (
              <>
                <div className="space-y-3 overflow-y-auto pr-1 flex-1">
                  {cart.map(({ product, qty }) => (
                    <div
                      key={product.id}
                      className="flex items-center justify-between rounded-2xl bg-[#F6F6F6] p-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <SalonImage
                          src={product.image}
                          alt={product.name}
                          width={56}
                          height={56}
                          className="w-14 h-14 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#111111] truncate">
                            {product.name}
                          </p>
                          <p className="text-xs font-extrabold text-[#F96D24] mt-0.5">
                            ₹{product.price * qty}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-2">
                        <button
                          onClick={() => updateCartQty(product.id, -1)}
                          className="w-7 h-7 rounded-full bg-white flex items-center justify-center shadow-sm cursor-pointer"
                        >
                          {qty === 1 ? (
                            <Trash2 className="w-3.5 h-3.5 text-red-500" />
                          ) : (
                            <Minus className="w-3.5 h-3.5 text-[#111111]" />
                          )}
                        </button>
                        <span className="text-xs font-bold w-4 text-center">
                          {qty}
                        </span>
                        <button
                          onClick={() => updateCartQty(product.id, 1)}
                          className="w-7 h-7 rounded-full bg-[#F96D24] text-white flex items-center justify-center shadow-sm cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 pt-4 border-t border-black/5 space-y-3">
                  {/* Referral / Coupon Code Input */}
                  <div className="flex items-center gap-2">
                    <div className="flex-1 flex items-center gap-2 rounded-2xl bg-[#F6F6F6] px-3 py-2">
                      <Tag className="w-3.5 h-3.5 text-[#F96D24] shrink-0" />
                      <input
                        value={cartCoupon}
                        onChange={(e) => setCartCoupon(e.target.value)}
                        placeholder="Referral / Coupon (e.g. SALON100, BDAY25)"
                        className="w-full bg-transparent text-xs font-semibold text-[#111111] outline-none"
                      />
                    </div>
                    <button
                      onClick={() => {
                        const code = cartCoupon.trim().toUpperCase();
                        if (!code) return;
                        setAppliedCartCoupon(code);
                        showToast(`Applied ${code}`);
                      }}
                      className="px-3.5 py-2 rounded-2xl bg-[#141414] text-white text-xs font-bold cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>

                  {/* Auto-filled Delivery Address */}
                  <input
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Delivery Address (or leave blank for Salon Pickup)"
                    className="w-full rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5 text-xs font-semibold text-[#111111] outline-none focus:ring-2 focus:ring-[#F96D24]/30"
                  />

                  <div className="flex items-center gap-2">
                    {(["UPI", "Card", "Cash"] as const).map((method) => (
                      <button
                        key={method}
                        onClick={() => setPaymentMethod(method)}
                        className={`flex-1 py-2 rounded-full text-xs font-bold cursor-pointer ${
                          paymentMethod === method
                            ? "bg-[#141414] text-white"
                            : "bg-[#F1F1F1] text-[#8A8A8A]"
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>

                  {cartDiscountTotal > 0 && (
                    <div className="flex items-center justify-between text-xs font-bold text-emerald-600">
                      <span>
                        Savings (
                        {[
                          customer.isVipMember ? "VIP 10%" : null,
                          appliedCartCoupon,
                        ]
                          .filter(Boolean)
                          .join(" + ")}
                        )
                      </span>
                      <span>-₹{cartDiscountTotal}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-sm font-bold">
                    <span className="text-[#8A8A8A]">Total Payable</span>
                    <span className="text-lg font-extrabold text-[#111111]">
                      ₹{cartFinalTotal}
                    </span>
                  </div>
                  <button
                    onClick={handleCheckout}
                    disabled={checkingOut}
                    className="w-full h-13 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white font-bold text-sm shadow-lg shadow-[#F96D24]/30 cursor-pointer disabled:opacity-60"
                  >
                    {checkingOut
                      ? "Processing Order..."
                      : `Complete Order • ₹${cartFinalTotal}`}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <AnimateToast message={toast} />
    </MobileShell>
  );
}
