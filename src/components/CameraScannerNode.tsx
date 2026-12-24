"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Camera,
  CameraOff,
  ChevronLeft,
  Eye,
  EyeOff,
  Lock,
  Minus,
  Pause,
  Play,
  Plus,
  Users,
  Zap,
} from "lucide-react";
import { MobileShell } from "@/components/MobileShell";
import { formatSalonHoursRange, isWithinSalonHours } from "@/lib/salonHours";

interface DetectionBox {
  bbox: [number, number, number, number];
  score: number;
}

export default function CameraScannerNode({
  cameraPin,
  onLock,
}: {
  cameraPin: string;
  onLock: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modelRef = useRef<{
    detect: (
      input: HTMLVideoElement
    ) => Promise<
      Array<{
        class: string;
        score: number;
        bbox: [number, number, number, number];
      }>
    >;
  } | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  const [isPaused, setIsPaused] = useState(false);
  const [batterySaverDim, setBatterySaverDim] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [modelStatus, setModelStatus] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [wakeLockActive, setWakeLockActive] = useState(false);

  const [rawCount, setRawCount] = useState<number>(4);
  const [waitingCount, setWaitingCount] = useState<number>(2);
  const [staffCount, setStaffCount] = useState<number>(2);
  const [lastSync, setLastSync] = useState<string>("Not synced yet");
  const [syncing, setSyncing] = useState(false);
  const [boxes, setBoxes] = useState<DetectionBox[]>([]);
  const [salonHours, setSalonHours] = useState({
    openingTime: "07:00",
    closingTime: "21:00",
  });
  const [withinActiveHours, setWithinActiveHours] = useState(() =>
    isWithinSalonHours("07:00", "21:00")
  );

  useEffect(() => {
    fetch("/api/crowd", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setRawCount(data.rawCount);
          setWaitingCount(data.waiting);
          setStaffCount(data.staffCount);
        }
      })
      .catch(() => {});

    fetch("/api/config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const cfg = data?.config;
        if (cfg?.openingTime && cfg?.closingTime) {
          setSalonHours({
            openingTime: cfg.openingTime,
            closingTime: cfg.closingTime,
          });
          setWithinActiveHours(
            isWithinSalonHours(cfg.openingTime, cfg.closingTime)
          );
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setWithinActiveHours(
        isWithinSalonHours(salonHours.openingTime, salonHours.closingTime)
      );
    }, 30_000);
    return () => clearInterval(id);
  }, [salonHours]);

  const pushCrowdCount = useCallback(
    async (count: number, activeFlag: boolean) => {
      if (!cameraPin) return;
      setSyncing(true);
      try {
        const res = await fetch("/api/crowd", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CAMERA-SECRET": cameraPin,
          },
          body: JSON.stringify({
            rawCount: Math.max(0, count),
            cameraActive: activeFlag,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setRawCount(data.rawCount);
          setWaitingCount(data.waiting);
          setStaffCount(data.staffCount);
          setLastSync(
            new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })
          );
        }
      } catch {
        // ignore network hiccup
      } finally {
        setSyncing(false);
      }
    },
    [cameraPin]
  );

  const requestWakeLock = useCallback(async () => {
    try {
      if ("wakeLock" in navigator) {
        wakeLockRef.current = await navigator.wakeLock.request("screen");
        setWakeLockActive(true);
        wakeLockRef.current.addEventListener("release", () => {
          setWakeLockActive(false);
        });
      }
    } catch {
      setWakeLockActive(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void requestWakeLock();
    }, 0);
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && !isPaused) {
        void requestWakeLock();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
      wakeLockRef.current?.release().catch(() => {});
    };
  }, [requestWakeLock, isPaused]);

  // Lazy-loaded TensorFlow.js + COCO-SSD inside client-only chunk
  useEffect(() => {
    let cancelled = false;

    async function initNode() {
      try {
        if (navigator.mediaDevices?.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: "environment" },
              width: { ideal: 640 },
              height: { ideal: 480 },
            },
            audio: false,
          });
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            await videoRef.current.play().catch(() => {});
          }
          setCameraReady(true);
          setCameraError(null);
        } else {
          setCameraError("Camera API unavailable — use +1 / -1 demo controls.");
        }
      } catch {
        setCameraError(
          "Camera permission denied or no webcam found. Use +1 / -1 demo buttons below."
        );
      }

      try {
        setModelStatus("loading");
        const tf = await import("@tensorflow/tfjs");
        await tf.ready();
        const cocoSsd = await import("@tensorflow-models/coco-ssd");
        const model = await cocoSsd.load({ base: "lite_mobilenet_v2" });
        if (!cancelled) {
          modelRef.current = model;
          setModelStatus("ready");
        }
      } catch (err) {
        console.error("TF.js COCO-SSD load failed:", err);
        if (!cancelled) {
          setModelStatus("error");
        }
      }
    }

    initNode();

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (isPaused || !withinActiveHours) return;

    const runDetection = async () => {
      const video = videoRef.current;
      const model = modelRef.current;
      if (!video || !model || !cameraReady || video.readyState < 2) return;

      try {
        const predictions = await model.detect(video);
        const people = predictions.filter(
          (p) => p.class === "person" && p.score > 0.5
        );
        setBoxes(people.map((p) => ({ bbox: p.bbox, score: p.score })));
        await pushCrowdCount(people.length, true);
      } catch (err) {
        console.warn("Detection cycle skipped:", err);
      }
    };

    const interval = setInterval(runDetection, 5000);
    return () => clearInterval(interval);
  }, [isPaused, withinActiveHours, cameraReady, pushCrowdCount]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    if (batterySaverDim) return;

    for (const box of boxes) {
      const [x, y, w, h] = box.bbox;
      ctx.strokeStyle = "#F96D24";
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);

      const label = `person ${Math.round(box.score * 100)}%`;
      ctx.fillStyle = "#F96D24";
      ctx.fillRect(x, Math.max(0, y - 22), 110, 22);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 12px sans-serif";
      ctx.fillText(label, x + 6, Math.max(15, y - 7));
    }
  }, [boxes, batterySaverDim]);

  const handleManualDelta = async (delta: number) => {
    const next = Math.max(0, rawCount + delta);
    setRawCount(next);
    await pushCrowdCount(next, false);
  };

  return (
    <MobileShell className="!bg-[#0B0B0B] text-white">
      <div className="min-h-screen flex flex-col justify-between p-5 bg-[#0B0B0B] text-white">
        <header className="flex items-center justify-between">
          <Link
            href="/"
            className="w-10 h-10 rounded-full bg-[#1C1C1C] border border-white/10 flex items-center justify-center text-white"
          >
            <ChevronLeft className="w-5 h-5" />
          </Link>

          <div className="text-center">
            <p className="text-[10px] uppercase tracking-widest text-[#F96D24] font-bold">
              Zero-Cost AI Node
            </p>
            <h1 className="text-sm font-extrabold tracking-tight">
              Salon Crowd Counter
            </h1>
          </div>

          <button
            onClick={onLock}
            aria-label="Lock Camera Node"
            title="Lock Camera Node"
            className="w-10 h-10 rounded-full bg-[#1C1C1C] border border-white/10 flex items-center justify-center text-white cursor-pointer"
          >
            <Lock className="w-4 h-4 text-[#F96D24]" />
          </button>
        </header>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
              isPaused || !withinActiveHours
                ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
                : "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
            }`}
          >
            <Activity className="w-3 h-3" />
            {isPaused
              ? "Paused"
              : !withinActiveHours
              ? `After-Hours Standby (${formatSalonHoursRange(
                  salonHours.openingTime,
                  salonHours.closingTime
                )} IST)`
              : `Active 5s (${formatSalonHoursRange(
                  salonHours.openingTime,
                  salonHours.closingTime
                )} IST)`}
          </span>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#1A1A1A] border border-white/10 text-white/80">
            <Lock className="w-3 h-3 text-[#F96D24]" />
            Wake Lock: {wakeLockActive ? "Active" : "Standby"}
          </span>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#1A1A1A] border border-white/10 text-white/80">
            <Zap className="w-3 h-3 text-[#F96D24]" />
            COCO-SSD:{" "}
            {modelStatus === "ready"
              ? "Ready"
              : modelStatus === "loading"
              ? "Loading..."
              : modelStatus === "error"
              ? "Demo Mode"
              : "Init"}
          </span>
        </div>

        <div className="mt-4 relative rounded-3xl overflow-hidden bg-[#141414] border border-white/10 aspect-[4/3] flex items-center justify-center">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`w-full h-full object-cover transition-opacity duration-300 ${
              batterySaverDim || !cameraReady ? "opacity-15" : "opacity-100"
            }`}
          />
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />

          {(!cameraReady || batterySaverDim) && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center">
              {batterySaverDim ? (
                <>
                  <EyeOff className="w-8 h-8 text-[#F96D24] mb-2" />
                  <p className="text-xs font-bold text-white">
                    OLED Battery Saver Active
                  </p>
                  <p className="text-[11px] text-white/50 mt-1">
                    Detection continues in background every 5 seconds.
                  </p>
                </>
              ) : (
                <>
                  <CameraOff className="w-8 h-8 text-white/40 mb-2" />
                  <p className="text-xs font-semibold text-white/75">
                    {cameraError || "Requesting 640×480 rear camera..."}
                  </p>
                </>
              )}
            </div>
          )}

          <button
            onClick={() => setBatterySaverDim((v) => !v)}
            className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-black/70 border border-white/15 text-[11px] font-semibold text-white flex items-center gap-1.5 cursor-pointer"
          >
            {batterySaverDim ? (
              <>
                <Eye className="w-3.5 h-3.5 text-[#F96D24]" /> Show Feed
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5 text-[#F96D24]" /> Dim Feed
              </>
            )}
          </button>
        </div>

        <div className="mt-4 rounded-3xl bg-[#141414] border border-white/10 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/50 font-bold">
                People Detected (rawCount)
              </p>
              <div className="flex items-baseline gap-3 mt-1">
                <span className="text-5xl font-extrabold text-white tracking-tight">
                  {rawCount}
                </span>
                <span className="text-xs font-semibold text-[#F96D24]">
                  {waitingCount} waiting (~{waitingCount * 5}m)
                </span>
              </div>
              <p className="text-[11px] text-white/45 mt-1">
                Staff offset: {staffCount} • Last sync: {lastSync}
                {syncing ? " (syncing...)" : ""}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#F96D24]/15 border border-[#F96D24]/30 flex items-center justify-center">
              <Users className="w-6 h-6 text-[#F96D24]" />
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <button
              onClick={() => handleManualDelta(-1)}
              className="h-12 rounded-full bg-[#222222] hover:bg-[#2C2C2C] border border-white/10 text-white font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
            >
              <Minus className="w-4 h-4 text-[#F96D24]" />1
            </button>

            <button
              onClick={() => setIsPaused((p) => !p)}
              className={`h-12 rounded-full font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform ${
                isPaused
                  ? "bg-emerald-500 text-white"
                  : "bg-[#F96D24] hover:bg-[#E55B14] text-white"
              }`}
            >
              {isPaused ? (
                <>
                  <Play className="w-4 h-4 fill-white" /> Resume
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4 fill-white" /> Pause
                </>
              )}
            </button>

            <button
              onClick={() => handleManualDelta(1)}
              className="h-12 rounded-full bg-[#222222] hover:bg-[#2C2C2C] border border-white/10 text-white font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
            >
              <Plus className="w-4 h-4 text-[#F96D24]" />1
            </button>
          </div>
        </div>

        <p className="mt-4 text-center text-[11px] text-white/35 flex items-center justify-center gap-1.5">
          <Camera className="w-3.5 h-3.5" />
          Mount old Android phone near waiting lounge • 640×480 • On-device
          TF.js
        </p>
      </div>
    </MobileShell>
  );
}
