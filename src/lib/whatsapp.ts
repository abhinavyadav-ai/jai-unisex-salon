import crypto from "node:crypto";
import { getSalonConfig } from "@/modules/config/service";

export interface WhatsAppSendResult {
  sent: boolean;
  channel: "cloud_api" | "wa_me_fallback";
  waUrl: string;
  error?: string;
}

export function normalizeWaPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function isWhatsAppCloudConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID);
}

function getActionSigningSecret(): string {
  return process.env.JWT_SECRET || "jai_salon_owner_action_fallback_secret";
}

/**
 * Generates an opaque, HMAC-signed owner action token (`raw.hmac`).
 * Both parts are stored verbatim in Booking.ownerActionToken so verification checks
 * cryptographic integrity AND single DB lookup match.
 */
export function generateSignedOwnerToken(): string {
  const raw = crypto.randomBytes(16).toString("hex");
  const sig = crypto
    .createHmac("sha256", getActionSigningSecret())
    .update(raw)
    .digest("hex")
    .slice(0, 24);
  return `${raw}.${sig}`;
}

export function verifySignedOwnerToken(token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [raw, sig] = parts;
  if (!raw || !sig) return false;

  const expected = crypto
    .createHmac("sha256", getActionSigningSecret())
    .update(raw)
    .digest("hex")
    .slice(0, 24);

  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function buildOwnerActionLinks(baseOrigin: string, token: string) {
  const cleanOrigin = baseOrigin.replace(/\/$/, "");
  const encoded = encodeURIComponent(token);
  return {
    confirmUrl: `${cleanOrigin}/api/bookings/owner-action?token=${encoded}&action=CONFIRMED`,
    rejectUrl: `${cleanOrigin}/api/bookings/owner-action?token=${encoded}&action=REJECTED`,
  };
}

export function generateSignedCancelToken(): string {
  const raw = crypto.randomBytes(16).toString("hex");
  const sig = crypto
    .createHmac("sha256", getActionSigningSecret())
    .update(`cancel:${raw}`)
    .digest("hex")
    .slice(0, 24);
  return `${raw}.${sig}`;
}

export function verifySignedCancelToken(token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [raw, sig] = parts;
  if (!raw || !sig) return false;

  const expected = crypto
    .createHmac("sha256", getActionSigningSecret())
    .update(`cancel:${raw}`)
    .digest("hex")
    .slice(0, 24);

  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function buildBookingCancelUrl(baseOrigin: string, cancelToken: string): string {
  const cleanOrigin = baseOrigin.replace(/\/$/, "");
  return `${cleanOrigin}/api/bookings/cancel?token=${encodeURIComponent(cancelToken)}`;
}

export async function sendWhatsAppMessage(input: {
  to: string | null | undefined;
  text: string;
}): Promise<WhatsAppSendResult> {
  const cleanPhone = normalizeWaPhone(input.to);
  const waUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(input.text)}`
    : `https://wa.me/?text=${encodeURIComponent(input.text)}`;

  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_ID;

  if (!token || !phoneId || !cleanPhone) {
    return {
      sent: false,
      channel: "wa_me_fallback",
      waUrl,
    };
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneId)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: cleanPhone,
          type: "text",
          text: {
            preview_url: false,
            body: input.text,
          },
        }),
      }
    );

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      return {
        sent: false,
        channel: "wa_me_fallback",
        waUrl,
        error: `WhatsApp Cloud HTTP ${res.status}: ${errBody.slice(0, 200)}`,
      };
    }

    return {
      sent: true,
      channel: "cloud_api",
      waUrl,
    };
  } catch (error) {
    return {
      sent: false,
      channel: "wa_me_fallback",
      waUrl,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function sendOwnerBookingAlert(input: {
  baseOrigin: string;
  token: string;
  customerName: string;
  customerPhone: string;
  serviceName: string;
  specialistName: string;
  date: string;
  timeSlot: string;
  price: number;
  selectedStyleName?: string | null;
}) {
  const config = await getSalonConfig();
  const { confirmUrl, rejectUrl } = buildOwnerActionLinks(
    input.baseOrigin,
    input.token
  );

  const text = [
    `🔔 *New Booking Alert — ${config.salonName}*`,
    `👤 Customer: ${input.customerName} (${input.customerPhone})`,
    `✂️ Service: ${input.serviceName} (${input.specialistName})`,
    input.selectedStyleName
      ? `📸 Chosen Style: ${input.selectedStyleName}`
      : null,
    `🗓 Slot: ${input.date} at ${input.timeSlot}`,
    `💰 Total: ₹${input.price}`,
    ``,
    `✅ Confirm 1-Tap: ${confirmUrl}`,
    `❌ Reject 1-Tap: ${rejectUrl}`,
  ]
    .filter((line) => line !== null)
    .join("\n");

  const delivery = await sendWhatsAppMessage({
    to: config.whatsappNumber || config.phone,
    text,
  });

  return {
    ...delivery,
    confirmUrl,
    rejectUrl,
    ownerPhone: config.whatsappNumber || config.phone,
  };
}

export async function sendCustomerStatusNotification(input: {
  customerName: string;
  customerPhone: string;
  serviceName: string;
  specialistName: string;
  date: string;
  timeSlot: string;
  action: "CONFIRMED" | "REJECTED";
  salonName?: string;
  cancelUrl?: string | null;
}) {
  const config = input.salonName ? null : await getSalonConfig();
  const salonName = input.salonName || config?.salonName || "Jai Unisex Salon";

  const text =
    input.action === "CONFIRMED"
      ? `Hi ${input.customerName}! Your booking at *${salonName}* for *${input.serviceName}* (${input.specialistName}) on *${input.date}* at *${input.timeSlot}* is CONFIRMED. We'll send a reminder 10 mins before your turn!${
          input.cancelUrl
            ? `\n\nNeed to cancel? 1-Tap Cancel: ${input.cancelUrl}`
            : ""
        }`
      : `Hi ${input.customerName}, unfortunately your requested slot at *${salonName}* for *${input.serviceName}* on *${input.date}* at *${input.timeSlot}* is unavailable right now. Please reply or rebook another time slot.`;

  return sendWhatsAppMessage({
    to: input.customerPhone,
    text,
  });
}

export async function sendCustomerReminder(input: {
  customerName: string;
  customerPhone: string;
  serviceName: string;
  specialistName: string;
  date: string;
  timeSlot: string;
  salonName?: string;
  cancelUrl?: string | null;
}) {
  const config = input.salonName ? null : await getSalonConfig();
  const salonName = input.salonName || config?.salonName || "Jai Unisex Salon";

  const text = [
    `⏰ *10-Min Reminder — ${salonName}*`,
    `Hi ${input.customerName}! Your *${input.serviceName}* session with *${input.specialistName}* starts soon at *${input.timeSlot}* (${input.date}). Please arrive at the salon counter on time!`,
    input.cancelUrl
      ? `Can't make it? Cancel in 1 tap to free your slot: ${input.cancelUrl}`
      : null,
  ]
    .filter(Boolean)
    .join("\n\n");

  return sendWhatsAppMessage({
    to: input.customerPhone,
    text,
  });
}
