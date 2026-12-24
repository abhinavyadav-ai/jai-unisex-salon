"use client";

import { useEffect, useRef, useState } from "react";
import type { CrowdSummary } from "@/lib/crowd";

export function useLiveCrowd(initialCrowd: CrowdSummary) {
  const [crowd, setCrowd] = useState<CrowdSummary>(initialCrowd);
  const [connectionMode, setConnectionMode] = useState<
    "sse" | "polling" | "reconnecting"
  >("sse");

  const retryDelayRef = useRef(1500);

  useEffect(() => {
    let closed = false;
    let es: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const pollOnce = async () => {
      try {
        const res = await fetch("/api/crowd", { cache: "no-store" });
        if (res.ok && !closed) {
          const data = (await res.json()) as CrowdSummary;
          setCrowd(data);
        }
      } catch {
        // ignore transient polling failure
      }
    };

    const connectSse = () => {
      if (closed || typeof window === "undefined" || !("EventSource" in window)) {
        setConnectionMode("polling");
        return;
      }

      es = new EventSource("/api/crowd/stream");

      es.onopen = () => {
        if (closed) return;
        retryDelayRef.current = 1500;
        setConnectionMode("sse");
      };

      es.addEventListener("crowd", (evt) => {
        if (closed) return;
        try {
          const parsed = JSON.parse((evt as MessageEvent).data) as CrowdSummary;
          setCrowd(parsed);
        } catch {
          // ignore malformed payload
        }
      });

      es.onerror = () => {
        if (closed) return;
        es?.close();
        es = null;
        setConnectionMode("reconnecting");

        const delay = retryDelayRef.current;
        retryDelayRef.current = Math.min(15_000, delay * 2);
        reconnectTimer = setTimeout(connectSse, delay);
      };
    };

    connectSse();

    // 10-second polling fallback ensures freshness even behind strict proxies
    const pollInterval = setInterval(pollOnce, 10_000);

    return () => {
      closed = true;
      es?.close();
      if (reconnectTimer) clearTimeout(reconnectTimer);
      clearInterval(pollInterval);
    };
  }, []);

  return { crowd, setCrowd, connectionMode };
}
