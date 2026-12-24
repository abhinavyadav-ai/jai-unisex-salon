export type CrowdLevel = "low" | "moderate" | "busy";
export type CameraNodeStatus = "ONLINE" | "STANDBY" | "OFFLINE";

export const CAMERA_WATCHDOG_MS = 90_000;

export interface CrowdSummary {
  rawCount: number;
  staffCount: number;
  manualOverride: boolean;
  overrideWaiting: number;
  cameraActive: boolean;
  cameraStatus: CameraNodeStatus;
  waiting: number;
  estWaitMinutes: number;
  level: CrowdLevel;
  label: string;
  updatedAt: string;
}

export function computeCrowdSummary(state: {
  rawCount: number;
  staffCount: number;
  manualOverride: boolean;
  overrideWaiting: number;
  cameraActive: boolean;
  updatedAt: Date | string;
}): CrowdSummary {
  const waiting = state.manualOverride
    ? Math.max(0, state.overrideWaiting)
    : Math.max(0, state.rawCount - state.staffCount);

  const estWaitMinutes = waiting * 5;

  let level: CrowdLevel = "low";
  let label = "Low Crowd";
  if (waiting >= 8) {
    level = "busy";
    label = "Busy";
  } else if (waiting >= 4) {
    level = "moderate";
    label = "Moderate";
  }

  const updatedMs =
    typeof state.updatedAt === "string"
      ? new Date(state.updatedAt).getTime()
      : state.updatedAt.getTime();
  const stale = Date.now() - updatedMs > CAMERA_WATCHDOG_MS;

  let cameraStatus: CameraNodeStatus = "STANDBY";
  if (state.cameraActive) {
    cameraStatus = stale ? "OFFLINE" : "ONLINE";
  }

  return {
    rawCount: state.rawCount,
    staffCount: state.staffCount,
    manualOverride: state.manualOverride,
    overrideWaiting: state.overrideWaiting,
    cameraActive: state.cameraActive && !stale,
    cameraStatus,
    waiting,
    estWaitMinutes,
    level,
    label,
    updatedAt:
      typeof state.updatedAt === "string"
        ? state.updatedAt
        : state.updatedAt.toISOString(),
  };
}
