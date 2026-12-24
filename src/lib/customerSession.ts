import { prismaRead, prismaWrite } from "@/lib/db";
import { getServerSession } from "@/lib/auth";

export function formatTenDigitPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  const ten = digits.length >= 10 ? digits.slice(-10) : "";
  if (!/^\d{10}$/.test(ten)) return null;
  return `+91 ${ten.slice(0, 5)} ${ten.slice(5)}`;
}

export async function resolveCustomerFromSession() {
  const session = await getServerSession();
  const hasActiveSession = Boolean(session);

  if (session) {
    // 1. Try lookup by Customer ID (quick-onboard sets sub = customer.id)
    let found = await prismaRead.customer.findUnique({
      where: { id: session.sub },
    });

    // 2. Try lookup by session phone
    if (!found && session.phone) {
      found = await prismaRead.customer.findUnique({
        where: { phone: session.phone },
      });
    }

    // 3. Fallback by email if registered via /login email signup
    if (!found && session.email && !session.email.endsWith("@guest.jaiunisex.com")) {
      found = await prismaRead.customer.findFirst({
        where: { email: session.email },
      });
    }

    if (found) {
      return { hasActiveSession, customer: found };
    }
  }

  // Fallback preview customer when not yet onboarded (gate modal overlays /)
  const defaultCust = await prismaWrite.customer.upsert({
    where: { phone: "+91 98765 43210" },
    update: {},
    create: {
      name: "Guest Visitor",
      phone: "+91 98765 43210",
      birthMonth: new Date().getMonth() + 1,
      referralCode: "SALON100",
    },
  });

  return { hasActiveSession, customer: defaultCust };
}
