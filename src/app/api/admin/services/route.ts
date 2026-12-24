import { NextResponse } from "next/server";
import { z } from "zod";
import { prismaWrite } from "@/lib/db";
import { getClientIp, logAdminAudit, requireAdmin } from "@/lib/auth";
import { invalidateCache } from "@/lib/cache";
import { logCrash } from "@/lib/crashLogger";

const createServiceSchema = z.object({
  name: z.string().min(2).max(80),
  serviceName: z.string().min(2).max(100),
  category: z.string().min(2).max(60),
  price: z.number().int().min(1).max(100000),
  duration: z.string().min(2).max(40).default("30 mins"),
  rating: z.number().min(1).max(5).default(4.8),
  image: z.string().min(1).max(300000).default("/images/spec-1.jpg"),
  bio: z.string().min(2).max(500).default("Signature salon treatment"),
  experience: z.string().min(1).max(40).default("5 yrs"),
  workingHours: z.string().min(3).max(60).default("09:00 AM – 09:00 PM"),
  sortOrder: z.number().int().min(0).max(999).default(100),
  isVisible: z.boolean().default(true),
  lookbookJson: z.string().optional(),
});

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const input = createServiceSchema.parse(body);

    const id = `spec-${Date.now()}`;
    const service = await prismaWrite.specialist.create({
      data: {
        id,
        name: input.name,
        serviceName: input.serviceName,
        category: input.category,
        price: input.price,
        duration: input.duration,
        rating: input.rating,
        reviewCount: 1,
        image: input.image,
        bio: input.bio,
        experience: input.experience,
        workingHours: input.workingHours,
        sortOrder: input.sortOrder,
        isVisible: input.isVisible,
        lookbookJson: input.lookbookJson ?? "[]",
      },
    });

    await Promise.all([
      invalidateCache(["catalog:specialists"]),
      logAdminAudit({
        action: "SERVICE_CREATED",
        adminEmail: auth.user.email,
        ip: getClientIp(request),
        details: `${service.serviceName} (₹${service.price})`,
      }),
    ]);

    return NextResponse.json({ service }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid service payload", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "POST /api/admin/services",
      route: "/api/admin/services",
      error,
    });
    return NextResponse.json(
      { error: "Failed to create service" },
      { status: 500 }
    );
  }
}
