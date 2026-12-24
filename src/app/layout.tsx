import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";
import { PwaRegistrar } from "@/components/PwaRegistrar";
import { AppMotionProvider } from "@/components/AppMotionProvider";
import { SITE_URL } from "@/lib/seoSchema";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Jai Unisex Salon — Haircuts ₹60, Live Crowd & 7 AM–9 PM Booking",
    template: "%s",
  },
  description:
    "Visit Jai Unisex Salon open 7 AM–9 PM daily. Boys Haircut ₹60, facials, hair spa, live AI chair wait tracker, and instant online slot booking.",
  openGraph: {
    type: "website",
    siteName: "Jai Unisex Salon",
    title: "Jai Unisex Salon — Haircuts ₹60, Live Crowd & 7 AM–9 PM Booking",
    description:
      "Open 7 AM–9 PM daily. Haircuts ₹60, Beard Trim ₹40, Facials, Hair Spa, real-time wait counter & online booking.",
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Jai Unisex Salon",
  },
  icons: {
    icon: "/images/icon-192.png",
    apple: "/images/icon-512.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#141414",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full font-sans text-[#111111] bg-[#EAEAEA]">
        <AppMotionProvider>
          <PwaRegistrar />
          {children}
        </AppMotionProvider>
      </body>
    </html>
  );
}
