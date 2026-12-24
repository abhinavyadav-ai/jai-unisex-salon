"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, Mail, Phone, Scissors, User } from "lucide-react";
import { MobileShell } from "@/components/MobileShell";

export default function CustomerAuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint =
        mode === "signup" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "signup"
          ? { name, phone, email, password }
          : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed");
        return;
      }

      if (data.user?.name) {
        try {
          localStorage.setItem("salon_user_name", data.user.name);
        } catch {}
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Network error signing in");
    } finally {
      setLoading(false);
    }
  };

  return (
    <MobileShell>
      <div className="min-h-screen px-6 py-10 flex flex-col justify-between bg-[#F6F6F6]">
        <div>
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="text-xs font-bold text-[#8A8A8A] hover:text-[#111111]"
            >
              ← Customer App
            </Link>
            <div className="flex rounded-full bg-white p-1 shadow-sm text-[11px] font-bold">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`px-3 py-1 rounded-full cursor-pointer ${
                  mode === "login"
                    ? "bg-[#F96D24] text-white"
                    : "text-[#8A8A8A]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                }}
                className={`px-3 py-1 rounded-full cursor-pointer ${
                  mode === "signup"
                    ? "bg-[#F96D24] text-white"
                    : "text-[#8A8A8A]"
                }`}
              >
                Sign Up
              </button>
            </div>
          </div>

          <div className="mt-8 flex items-center gap-3">
            <span className="w-12 h-12 rounded-2xl bg-[#141414] flex items-center justify-center shadow-md">
              <Scissors className="w-6 h-6 text-[#F96D24] -rotate-45" />
            </span>
            <div>
              <h1 className="text-xl font-extrabold text-[#111111] tracking-tight">
                Jai Unisex Salon
              </h1>
              <p className="text-xs text-[#8A8A8A]">
                {mode === "signup"
                  ? "Create your Customer Account"
                  : "Customer Account Sign In"}
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-8 bg-white rounded-3xl p-6 shadow-sm space-y-4"
          >
            {mode === "signup" && (
              <>
                <div>
                  <label className="text-xs font-bold text-[#111111]">
                    Full Name
                  </label>
                  <div className="mt-1.5 flex items-center gap-2.5 rounded-2xl bg-[#F6F6F6] px-4 py-3">
                    <User className="w-4 h-4 text-[#8A8A8A]" />
                    <input
                      type="text"
                      required
                      placeholder="Aarav Sharma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-transparent text-sm font-semibold text-[#111111] outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#111111]">
                    WhatsApp / Phone
                  </label>
                  <div className="mt-1.5 flex items-center gap-2.5 rounded-2xl bg-[#F6F6F6] px-4 py-3">
                    <Phone className="w-4 h-4 text-[#8A8A8A]" />
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-transparent text-sm font-semibold text-[#111111] outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="text-xs font-bold text-[#111111]">
                Email Address
              </label>
              <div className="mt-1.5 flex items-center gap-2.5 rounded-2xl bg-[#F6F6F6] px-4 py-3">
                <Mail className="w-4 h-4 text-[#8A8A8A]" />
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-[#111111] outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-[#111111]">
                Password
              </label>
              <div className="mt-1.5 flex items-center gap-2.5 rounded-2xl bg-[#F6F6F6] px-4 py-3">
                <Lock className="w-4 h-4 text-[#8A8A8A]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-[#111111] outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-2xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-bold text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-13 rounded-full bg-[#F96D24] hover:bg-[#E55B14] text-white font-bold text-sm shadow-lg shadow-[#F96D24]/25 cursor-pointer disabled:opacity-60"
            >
              {loading
                ? "Please wait..."
                : mode === "signup"
                ? "Create Customer Account"
                : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    </MobileShell>
  );
}
