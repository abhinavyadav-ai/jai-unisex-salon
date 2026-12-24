import Link from "next/link";
import { Scissors, Home, Sparkles, ShoppingBag, Users } from "lucide-react";
import { MobileShell } from "@/components/MobileShell";

export default function NotFoundPage() {
  return (
    <MobileShell className="!bg-[#141414]">
      <main className="min-h-screen px-6 py-12 flex flex-col justify-center items-center text-center bg-[#141414] text-white">
        <span className="w-16 h-16 rounded-3xl bg-[#F96D24] flex items-center justify-center shadow-lg shadow-[#F96D24]/30 mb-6">
          <Scissors className="w-8 h-8 text-white -rotate-45" />
        </span>

        <p className="text-xs font-extrabold uppercase tracking-widest text-[#F96D24]">
          Jai Unisex Salon • 404
        </p>

        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white">
          Page Not Found
        </h1>

        <p className="mt-2.5 text-xs text-white/70 max-w-[300px] leading-relaxed">
          That appointment page or link has moved. Pick where you&apos;d like to
          go next — open daily 7:00 AM – 9:00 PM IST.
        </p>

        <nav
          aria-label="404 Recovery Navigation"
          className="mt-7 w-full space-y-2.5"
        >
          <Link
            href="/"
            className="w-full h-12 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#F96D24]/25 transition"
          >
            <Home className="w-4 h-4" />
            Go to Salon Home
          </Link>

          <Link
            href="/#services"
            className="w-full h-11 rounded-full bg-white/10 hover:bg-white/15 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
          >
            <Sparkles className="w-4 h-4 text-[#F96D24]" />
            Browse All Services (from ₹30)
          </Link>

          <div className="grid grid-cols-3 gap-2">
            <Link
              href="/styles"
              className="h-11 rounded-full bg-white/10 hover:bg-white/15 text-white font-bold text-[11px] flex items-center justify-center gap-1 transition"
            >
              Styles
            </Link>
            <Link
              href="/shop"
              className="h-11 rounded-full bg-white/10 hover:bg-white/15 text-white font-bold text-[11px] flex items-center justify-center gap-1 transition"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#F96D24]" />
              Shop
            </Link>
            <Link
              href="/about"
              className="h-11 rounded-full bg-white/10 hover:bg-white/15 text-white font-bold text-[11px] flex items-center justify-center gap-1 transition"
            >
              <Users className="w-3.5 h-3.5 text-[#F96D24]" />
              About
            </Link>
          </div>
        </nav>
      </main>
    </MobileShell>
  );
}
