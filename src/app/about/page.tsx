import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { CheckCircle2, Clock, MapPin, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { MobileShell } from "@/components/MobileShell";
import { SalonImage } from "@/components/SalonImage";
import { SalonBreadcrumb } from "@/components/SalonBreadcrumb";
import { MasterStylistsSection } from "@/components/MasterStylistsSection";
import { SalonFooter } from "@/components/SalonFooter";
import AboutLoading from "@/app/about/loading";
import { getSalonConfig } from "@/modules/config/service";
import { listSpecialists } from "@/modules/booking/service";
import { formatSalonHoursRange } from "@/lib/salonHours";
import {
  buildBreadcrumbSchema,
  buildHairSalonSchema,
  buildStylistPersonSchemas,
} from "@/lib/seoSchema";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const config = await getSalonConfig();
  return {
    title: `About & Master Stylists — ${config.salonName}`,
    description:
      "Meet Founder Jai Verma and our master stylists at Jai Unisex Salon. Open 7 AM–9 PM daily with transparent prices, strict hygiene, and live wait times.",
    alternates: {
      canonical: "/about",
    },
  };
}

async function AboutContent() {
  await connection();
  const [config, specialists] = await Promise.all([
    getSalonConfig(),
    listSpecialists(),
  ]);

  const hoursLabel = `${formatSalonHoursRange(
    config.openingTime,
    config.closingTime
  )} IST`;
  const waDigits = config.whatsappNumber.replace(/\D/g, "");
  const waHref = `https://wa.me/${
    waDigits.length === 10 ? `91${waDigits}` : waDigits
  }?text=${encodeURIComponent(`Hi ${config.salonName}, I'd like to ask about an appointment.`)}`;

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "About", path: "/about" },
  ]);
  const salonSchema = buildHairSalonSchema(config, specialists);
  const personSchemas = buildStylistPersonSchemas(config, specialists);

  return (
    <MobileShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([breadcrumbSchema, salonSchema, ...personSchemas]),
        }}
      />

      <main className="min-h-screen pb-8">
        <div className="pt-4">
          <SalonBreadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "About & Master Stylists" },
            ]}
          />
        </div>

        {/* Hero Card with High-Priority LCP Image */}
        <section className="px-5 pt-2">
          <div className="relative h-52 rounded-3xl overflow-hidden bg-[#141414] shadow-md">
            <SalonImage
              src={config.welcomeHeroImage || "/images/welcome-bg.jpg"}
              alt={`${config.salonName} studio — sterilized grooming and skin care in ${config.address}`}
              fill
              priority
              fetchPriority="high"
              sizes="(max-width: 430px) 100vw, 390px"
              className="object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/65 to-transparent" />
            <div className="relative z-10 h-full p-5 flex flex-col justify-end text-white">
              <span className="self-start px-3 py-1 rounded-full bg-[#F96D24] text-white text-[10px] font-extrabold uppercase tracking-wider">
                Est. Sector 14 • {hoursLabel}
              </span>
              <h1 className="mt-2 text-2xl font-extrabold leading-tight tracking-tight">
                About {config.salonName}
              </h1>
              <p className="mt-1 text-xs text-white/80">
                {config.tagline}
              </p>
            </div>
          </div>
        </section>

        {/* Hygiene, Pricing & Timings Guarantees */}
        <section className="px-5 mt-5 space-y-3">
          <h2 className="text-[17px] font-extrabold text-[#111111] tracking-tight">
            Why Guests Trust Our Chair
          </h2>
          <div className="grid grid-cols-1 gap-2.5">
            {[
              {
                title: "Single-Use Blades & UV Sterilization",
                text: "Every clipper guard, comb, and razor is sanitized before each session, with a fresh blade unsealed in front of you.",
              },
              {
                title: "Printed Rate Card From ₹30",
                text: "No surprise add-ons at billing: Boys Haircut ₹60, Beard Trim ₹40, D-Tan ₹300, Hair Spa ₹650, Gold Facial ₹1000.",
              },
              {
                title: "Live Wait Counter & 30-Min Slots",
                text: "Check real-time floor wait minutes on the home screen or reserve any open slot between 7:00 AM and 9:00 PM IST.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex items-start gap-3"
              >
                <CheckCircle2 className="w-4 h-4 text-[#F96D24] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-xs font-extrabold text-[#111111]">
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-[#555555] mt-0.5 leading-relaxed">
                    {item.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Master Stylists & Founder E-E-A-T */}
        <div className="px-5">
          <MasterStylistsSection
            config={config}
            stylists={specialists}
            showAboutLink={false}
          />
        </div>

        {/* Visit & Contact Box */}
        <section className="px-5 mt-6">
          <div className="rounded-3xl bg-white p-5 shadow-sm space-y-3">
            <h2 className="text-[15px] font-extrabold text-[#111111] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#F96D24]" />
              Visit {config.salonName}
            </h2>
            <p className="text-xs text-[#555555] flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#F96D24] shrink-0 mt-0.5" />
              <span>{config.address}</span>
            </p>
            <p className="text-xs text-[#555555] flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-[#F96D24] shrink-0" />
              <span>Open Daily: {hoursLabel}</span>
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
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </a>
            </div>
            <Link
              href="/book/spec-1"
              className="w-full h-11 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white text-xs font-bold flex items-center justify-center shadow-sm"
            >
              Book Haircut or Skin Session →
            </Link>
          </div>
        </section>

        <div className="px-5">
          <SalonFooter
            salonName={config.salonName}
            address={config.address}
            hoursLabel={hoursLabel}
          />
        </div>
      </main>
    </MobileShell>
  );
}

export default function AboutPage() {
  return (
    <Suspense fallback={<AboutLoading />}>
      <AboutContent />
    </Suspense>
  );
}
