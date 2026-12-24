"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, Mail, Scissors, ShieldAlert, ShieldCheck } from "lucide-react";
import { MobileShell } from "@/components/MobileShell";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, adminOnly: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid administrator credentials");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error verifying credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <MobileShell className="!bg-[#141414]">
      <div className="min-h-screen px-6 py-10 flex flex-col justify-between bg-[#141414] text-white">
        <div>
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="text-xs font-bold text-white/60 hover:text-white"
            >
              ← Return to Salon
            </Link>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 text-[#F96D24] text-[10px] font-extrabold uppercase">
              <ShieldCheck className="w-3.5 h-3.5" />
              Strict Admin Gate
            </span>
          </div>

          <div className="mt-10 flex items-center gap-3">
            <span className="w-12 h-12 rounded-2xl bg-[#F96D24] flex items-center justify-center shadow-lg shadow-[#F96D24]/30">
              <Scissors className="w-6 h-6 text-white -rotate-45" />
            </span>
            <div>
              <h1 className="text-xl font-extrabold text-white tracking-tight">
                Jai Unisex Salon
              </h1>
              <p className="text-xs text-white/60">
                Owner &amp; Administrator Control Access
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-8 bg-[#1F1F1F] border border-white/10 rounded-3xl p-6 shadow-xl space-y-4"
          >
            <div>
              <label className="text-xs font-bold text-white/80">
                Admin Email
              </label>
              <div className="mt-1.5 flex items-center gap-2.5 rounded-2xl bg-[#141414] border border-white/10 px-4 py-3">
                <Mail className="w-4 h-4 text-[#F96D24]" />
                <input
                  type="email"
                  required
                  placeholder="admin@jaiunisex.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-white placeholder:text-white/30 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-white/80">
                Password
              </label>
              <div className="mt-1.5 flex items-center gap-2.5 rounded-2xl bg-[#141414] border border-white/10 px-4 py-3">
                <Lock className="w-4 h-4 text-[#F96D24]" />
                <input
                  type="password"
                  required
                  placeholder="Enter admin password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-white placeholder:text-white/30 outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-2xl bg-red-500/15 border border-red-500/30 px-3.5 py-2.5 text-xs font-bold text-red-300 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-13 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white font-bold text-sm shadow-lg shadow-[#F96D24]/30 cursor-pointer disabled:opacity-60"
            >
              {loading ? "Verifying Admin..." : "Unlock Admin Dashboard"}
            </button>
          </form>

          <p className="mt-4 text-center text-[11px] text-white/45">
            Protected by 5-attempt / 15-min lockout &amp; DB audit logging
          </p>
        </div>
      </div>
    </MobileShell>
  );
}
