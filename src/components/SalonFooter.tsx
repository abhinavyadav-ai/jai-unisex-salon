import Link from "next/link";
import { Clock, MapPin, Scissors } from "lucide-react";

const TOP_SERVICE_LINKS = [
  { href: "/book/spec-1", label: "Boys Haircut (₹60)" },
  { href: "/book/spec-2", label: "Beard Trim (₹40)" },
  { href: "/book/spec-9", label: "D-Tan Pack (₹300)" },
  { href: "/book/spec-13", label: "Hair Spa (₹650)" },
  { href: "/book/spec-10", label: "Gold Facial (₹1000)" },
];

export function SalonFooter({
  salonName = "Jai Unisex Salon",
  address = "Shop 12, Main Market Road, Sector 14",
  hoursLabel = "7:00 AM – 9:00 PM IST",
  withBottomNavPadding = false,
}: {
  salonName?: string;
  address?: string;
  hoursLabel?: string;
  withBottomNavPadding?: boolean;
}) {
  return (
    <footer
      aria-label="Salon Footer Navigation"
      className={`mt-8 rounded-3xl bg-[#141414] text-white p-5 space-y-4 ${
        withBottomNavPadding ? "mb-24" : "mb-6"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xl bg-[#F96D24] flex items-center justify-center shrink-0">
              <Scissors className="w-3.5 h-3.5 text-white -rotate-45" />
            </span>
            <h2 className="text-sm font-extrabold tracking-tight text-white">
              {salonName}
            </h2>
          </div>
          <p className="mt-1.5 text-[11px] text-white/65 flex items-center gap-1.5">
            <MapPin className="w-3 h-3 text-[#F96D24] shrink-0" />
            <span>{address}</span>
          </p>
          <p className="mt-1 text-[11px] text-white/65 flex items-center gap-1.5">
            <Clock className="w-3 h-3 text-[#F96D24] shrink-0" />
            <span>Open Daily: {hoursLabel}</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 pt-3 border-t border-white/10 text-[11px]">
        <div className="space-y-1.5">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#F96D24]">
            Explore Salon
          </p>
          <ul className="space-y-1 text-white/80 font-medium">
            <li>
              <Link href="/" className="hover:text-white">
                Home &amp; Live Crowd
              </Link>
            </li>
            <li>
              <Link href="/#services" className="hover:text-white">
                Salon Services Menu
              </Link>
            </li>
            <li>
              <Link href="/styles" className="hover:text-white">
                Haircut &amp; Beard Styles
              </Link>
            </li>
            <li>
              <Link href="/shop" className="hover:text-white">
                Beauty Products Shop
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-white">
                About &amp; Master Stylists
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-1.5">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#F96D24]">
            Popular Bookings
          </p>
          <ul className="space-y-1 text-white/80 font-medium">
            {TOP_SERVICE_LINKS.map((svc) => (
              <li key={svc.href}>
                <Link href={svc.href} className="hover:text-white">
                  {svc.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="pt-2 border-t border-white/10 text-[10px] text-white/45 text-center">
        © {new Date().getFullYear()} {salonName} • Sterilized Tools &amp; Transparent Pricing
      </p>
    </footer>
  );
}
