import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json({ limit: "64kb" }));

const PORT = Number(process.env.PORT || 4010);
const CAMERA_SECRET = process.env.CAMERA_SECRET || "jai-camera-secret-2026";
const WATCHDOG_MS = 90_000;

/**
 * In-memory branch occupancy store (stateless per-branch SSE fanout;
 * scale horizontally behind sticky/Redis pubsub when running >1 crowd replica).
 */
const branches = new Map();
const sseClients = new Map();

function getBranch(branchId = "jai-main") {
  if (!branches.has(branchId)) {
    branches.set(branchId, {
      branchId,
      rawCount: 2,
      staffCount: 2,
      manualOverride: false,
      overrideWaiting: 0,
      cameraActive: false,
      updatedAt: new Date(0).toISOString(),
    });
  }
  return branches.get(branchId);
}

function summarizeBranch(state) {
  const waiting = state.manualOverride
    ? Math.max(0, state.overrideWaiting)
    : Math.max(0, state.rawCount - state.staffCount);
  const estWaitMinutes = waiting * 5;
  const level = waiting >= 8 ? "busy" : waiting >= 4 ? "moderate" : "low";
  const label =
    level === "busy" ? "Busy" : level === "moderate" ? "Moderate" : "Low Crowd";
  const ageMs = Date.now() - new Date(state.updatedAt).getTime();
  const cameraStatus = state.cameraActive
    ? ageMs > WATCHDOG_MS
      ? "OFFLINE"
      : "ONLINE"
    : "STANDBY";

  return {
    ...state,
    waiting,
    estWaitMinutes,
    level,
    label,
    cameraStatus,
  };
}

function broadcast(branchId, payload) {
  const clients = sseClients.get(branchId);
  if (!clients) return;
  const frame = `event: crowd\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) {
    res.write(frame);
  }
}

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    service: "crowd-service",
    branches: Array.from(branches.values()).map(summarizeBranch),
    timestamp: new Date().toISOString(),
  });
});

app.get("/crowd", (req, res) => {
  const branchId = String(req.query.branchId || "jai-main");
  res.json(summarizeBranch(getBranch(branchId)));
});

app.post("/crowd", (req, res) => {
  const secret = req.headers["x-camera-secret"];
  if (secret !== CAMERA_SECRET) {
    return res.status(401).json({ error: "Invalid X-CAMERA-SECRET header" });
  }

  const branchId = String(req.body?.branchId || "jai-main");
  const prev = getBranch(branchId);
  const next = {
    branchId,
    rawCount:
      typeof req.body?.rawCount === "number"
        ? Math.max(0, Math.round(req.body.rawCount))
        : prev.rawCount,
    staffCount:
      typeof req.body?.staffCount === "number"
        ? Math.max(1, Math.round(req.body.staffCount))
        : prev.staffCount,
    manualOverride:
      typeof req.body?.manualOverride === "boolean"
        ? req.body.manualOverride
        : prev.manualOverride,
    overrideWaiting:
      typeof req.body?.overrideWaiting === "number"
        ? Math.max(0, Math.round(req.body.overrideWaiting))
        : prev.overrideWaiting,
    cameraActive:
      typeof req.body?.cameraActive === "boolean"
        ? req.body.cameraActive
        : prev.cameraActive,
    updatedAt: new Date().toISOString(),
  };

  branches.set(branchId, next);
  const summary = summarizeBranch(next);
  broadcast(branchId, summary);
  return res.json(summary);
});

app.get("/crowd/stream", (req, res) => {
  const branchId = String(req.query.branchId || "jai-main");
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  if (!sseClients.has(branchId)) sseClients.set(branchId, new Set());
  sseClients.get(branchId).add(res);

  res.write(
    `event: crowd\ndata: ${JSON.stringify(summarizeBranch(getBranch(branchId)))}\n\n`
  );

  const ping = setInterval(() => {
    res.write(`: ping ${Date.now()}\n\n`);
  }, 15_000);

  req.on("close", () => {
    clearInterval(ping);
    sseClients.get(branchId)?.delete(res);
  });
});

app.listen(PORT, () => {
  console.log(`[crowd-service] listening on port ${PORT}`);
});
