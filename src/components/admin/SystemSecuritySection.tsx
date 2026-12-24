"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  Camera,
  Database,
  KeyRound,
  LogOut,
  Server,
  ShieldCheck,
} from "lucide-react";
import type { AdminAnalyticsResponse } from "./types";

export function SystemSecuritySection({
  data,
  onUpdated,
  showToast,
}: {
  data: AdminAnalyticsResponse;
  onUpdated: () => void;
  showToast: (msg: string) => void;
}) {
  const router = useRouter();
  const { systemHealth, crashLogs, auditLogs, crowd, cameraPin } = data;

  const [subTab, setSubTab] = useState<"health" | "security">("health");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pinInput, setPinInput] = useState(cameraPin);
  const [saving, setSaving] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "change_password",
          currentPassword,
          newPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Password update failed");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      showToast("Admin password updated & older sessions revoked");
      onUpdated();
    } finally {
      setSaving(false);
    }
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set_camera_pin",
          pin: pinInput.trim(),
        }),
      });
      if (res.ok) {
        showToast("Camera PIN updated");
        onUpdated();
      } else {
        showToast("Failed to update Camera PIN");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleLogoutAll = async () => {
    const res = await fetch("/api/admin/security", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout_all" }),
    });
    if (res.ok) {
      router.push("/admin-login");
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setSubTab("health")}
          className={`px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
            subTab === "health"
              ? "bg-[#F96D24] text-white shadow-sm"
              : "bg-white text-[#8A8A8A] border border-gray-100"
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          Health &amp; Crash Box ({crashLogs.length})
        </button>
        <button
          onClick={() => setSubTab("security")}
          className={`px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
            subTab === "security"
              ? "bg-[#F96D24] text-white shadow-sm"
              : "bg-white text-[#8A8A8A] border border-gray-100"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          Security &amp; Audit ({auditLogs.length})
        </button>
      </div>

      {/* 1. Health & Crash Box */}
      {subTab === "health" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-[#8A8A8A]">
                <Database className="w-4 h-4 text-[#F96D24]" />
                DB Latency
              </div>
              <p className="text-2xl font-extrabold text-[#141414] mt-2">
                {systemHealth.dbLatencyMs} ms
              </p>
              <p className="text-[11px] text-[#8A8A8A] mt-1">
                {systemHealth.replicated ? "Read Replica Active" : "Local Primary"}
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-[#8A8A8A]">
                <Server className="w-4 h-4 text-[#F96D24]" />
                Cache Status
              </div>
              <p className="text-2xl font-extrabold text-[#141414] mt-2">
                {systemHealth.cache.memoryEntries} keys
              </p>
              <p className="text-[11px] text-[#8A8A8A] mt-1">
                {systemHealth.cache.redisConfigured ? "Redis + SqlCache" : "SqlCache L2"}
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-[#8A8A8A]">
                <Camera className="w-4 h-4 text-[#F96D24]" />
                Camera Heartbeat
              </div>
              <p className="text-2xl font-extrabold text-[#141414] mt-2">
                {systemHealth.cameraStatus}
              </p>
              <p className="text-[11px] text-[#8A8A8A] mt-1">
                Updated {new Date(crowd.updatedAt).toLocaleTimeString()}
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-[#8A8A8A]">
                <Activity className="w-4 h-4 text-[#F96D24]" />
                Event Queue
              </div>
              <p className="text-2xl font-extrabold text-[#141414] mt-2">
                {systemHealth.pendingEvents} pending
              </p>
              <p className="text-[11px] text-[#8A8A8A] mt-1">
                3x Retry Backoff Outbox
              </p>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
            <h3 className="text-sm font-extrabold text-[#141414]">
              CrashLog Monitor
            </h3>
            {crashLogs.length === 0 ? (
              <div className="rounded-2xl bg-emerald-50 text-emerald-700 p-4 text-xs font-semibold">
                Zero unhandled application crashes recorded.
              </div>
            ) : (
              <div className="overflow-x-auto max-h-72 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-[11px] uppercase text-[#8A8A8A]">
                      <th className="py-2 pr-4">Source</th>
                      <th className="py-2 pr-4">Route</th>
                      <th className="py-2 pr-4">Message</th>
                      <th className="py-2">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {crashLogs.map((c) => (
                      <tr key={c.id} className="hover:bg-[#F9F9F9] transition-colors">
                        <td className="py-2.5 pr-4 font-bold text-red-600">
                          {c.source}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-[11px]">
                          {c.route || "/"}
                        </td>
                        <td className="py-2.5 pr-4 text-[#555555]">
                          {c.message}
                        </td>
                        <td className="py-2.5 text-[11px] text-[#8A8A8A] whitespace-nowrap">
                          {new Date(c.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Security & Audit */}
      {subTab === "security" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleChangePassword}
              className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-3"
            >
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#F96D24]" />
                <h3 className="text-sm font-extrabold">Change Password</h3>
              </div>
              <input
                type="password"
                required
                placeholder="Current Password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5 text-xs outline-none"
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder="New Password (8+ chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5 text-xs outline-none"
              />
              <button
                type="submit"
                disabled={saving}
                className="w-full h-10 rounded-full bg-[#F96D24] text-white text-xs font-bold cursor-pointer"
              >
                Update Password
              </button>
            </form>

            <form
              onSubmit={handleSavePin}
              className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Camera className="w-4 h-4 text-[#F96D24]" />
                  <h3 className="text-sm font-extrabold">Camera PIN</h3>
                </div>
                <p className="text-[11px] text-[#8A8A8A]">
                  Required to unlock <code>/camera</code> crowd counter node.
                </p>
                <input
                  required
                  minLength={4}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  className="w-full rounded-2xl bg-[#F6F6F6] px-3.5 py-2.5 text-xs font-mono font-bold outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full h-10 rounded-full bg-[#141414] text-white text-xs font-bold cursor-pointer"
              >
                Save Camera PIN
              </button>
            </form>

            <div className="bg-[#141414] text-white rounded-3xl p-6 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <h3 className="text-sm font-extrabold flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#F96D24]" />
                  Logout All Devices
                </h3>
                <p className="text-xs text-white/70">
                  Increments <code>tokenVersion</code> in SQL to immediately
                  revoke every active Admin JWT session.
                </p>
              </div>
              <button
                onClick={handleLogoutAll}
                className="w-full h-10 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Revoke All Sessions
              </button>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm overflow-x-auto">
            <h3 className="text-sm font-extrabold text-[#141414] mb-3">
              AdminAuditLog ({auditLogs.length})
            </h3>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-100 text-[11px] uppercase text-[#8A8A8A]">
                  <th className="py-2.5 pr-4">Action</th>
                  <th className="py-2.5 pr-4">Admin</th>
                  <th className="py-2.5 pr-4">IP</th>
                  <th className="py-2.5 pr-4">Details</th>
                  <th className="py-2.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {auditLogs.map((a) => (
                  <tr key={a.id} className="hover:bg-[#F9F9F9] transition-colors">
                    <td className="py-2.5 pr-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F6F6F6] font-bold text-[10px]">
                        {a.action}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-semibold">
                      {a.adminEmail}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-[#8A8A8A]">
                      {a.ip}
                    </td>
                    <td className="py-2.5 pr-4 text-[#555555]">
                      {a.details || "—"}
                    </td>
                    <td className="py-2.5 text-[11px] text-[#8A8A8A] whitespace-nowrap">
                      {new Date(a.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
