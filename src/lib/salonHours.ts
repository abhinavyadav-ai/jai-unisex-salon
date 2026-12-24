export interface SalonTimeSlot {
  start24: string; // e.g. "07:00"
  label: string; // e.g. "07:00 AM"
  endLabel: string; // e.g. "07:30 AM"
  minutes: number; // minutes since midnight
  period: "Morning" | "Afternoon" | "Evening";
}

export type SlotPeriod = "Morning" | "Afternoon" | "Evening";

export function parseTimeToMinutes(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const clean = raw.trim().toUpperCase();
  const match = clean.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/);
  if (!match) return null;

  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const ampm = match[3];

  if (ampm === "PM" && hour < 12) hour += 12;
  else if (ampm === "AM" && hour === 12) hour = 0;
  else if (!ampm && hour >= 1 && hour <= 6) {
    // Legacy un-suffixed afternoon short-form (01:30..06:30 -> 13:30..18:30)
    hour += 12;
  }

  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return hour * 60 + minute;
}

export function formatMinutesTo12h(totalMinutes: number, padHour = true): string {
  const clamped = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(clamped / 60);
  const mins = clamped % 60;
  const ampm = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const hourStr = padHour ? String(h12).padStart(2, "0") : String(h12);
  return `${hourStr}:${String(mins).padStart(2, "0")} ${ampm}`;
}

export function formatMinutesTo24h(totalMinutes: number): string {
  const clamped = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function normalizeConfigTime24(
  raw: string | null | undefined,
  fallback24: string
): string {
  const mins = parseTimeToMinutes(raw);
  if (mins === null) return fallback24;
  return formatMinutesTo24h(mins);
}

export function formatSalonHoursRange(
  openingTime?: string | null,
  closingTime?: string | null
): string {
  const openMins = parseTimeToMinutes(openingTime) ?? 7 * 60;
  const closeMins = parseTimeToMinutes(closingTime) ?? 21 * 60;
  return `${formatMinutesTo12h(openMins, false)} – ${formatMinutesTo12h(
    closeMins,
    false
  )}`;
}

export function getIstNowParts(now: Date = new Date()): {
  dateStr: string;
  hour: number;
  minute: number;
  totalMinutes: number;
} {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  const year = get("year");
  const month = get("month");
  const day = get("day");
  let hour = Number(get("hour"));
  if (hour === 24) hour = 0;
  const minute = Number(get("minute"));

  return {
    dateStr: `${year}-${month}-${day}`,
    hour,
    minute,
    totalMinutes: hour * 60 + minute,
  };
}

export function isWithinSalonHours(
  openingTime?: string | null,
  closingTime?: string | null,
  now: Date = new Date()
): boolean {
  const openMins = parseTimeToMinutes(openingTime) ?? 7 * 60;
  const closeMins = parseTimeToMinutes(closingTime) ?? 21 * 60;
  const { totalMinutes } = getIstNowParts(now);
  return totalMinutes >= openMins && totalMinutes <= closeMins;
}

export function generateHalfHourSlots(
  openingTime?: string | null,
  closingTime?: string | null
): SalonTimeSlot[] {
  const openMins = parseTimeToMinutes(openingTime) ?? 7 * 60;
  const rawCloseMins = parseTimeToMinutes(closingTime) ?? 21 * 60;
  const closeMins = Math.max(openMins, rawCloseMins);

  const slots: SalonTimeSlot[] = [];
  for (let m = openMins; m <= closeMins; m += 30) {
    const period: SlotPeriod =
      m < 12 * 60 ? "Morning" : m < 17 * 60 ? "Afternoon" : "Evening";
    slots.push({
      start24: formatMinutesTo24h(m),
      label: formatMinutesTo12h(m, true),
      endLabel: formatMinutesTo12h(m + 30, true),
      minutes: m,
      period,
    });
  }
  return slots;
}
