import { NextResponse } from "next/server";
import { z } from "zod";
import { prismaWrite } from "@/lib/db";
import { getClientIp, logAdminAudit, requireAdmin } from "@/lib/auth";
import { invalidateCache } from "@/lib/cache";
import { logCrash } from "@/lib/crashLogger";

const createProductSchema = z.object({
  name: z.string().min(2).max(100),
  category: z.string().min(2).max(60).default("Hair Care"),
  price: z.number().int().min(1).max(100000),
  stock: z.number().int().min(0).max(10000).default(20),
  image: z.string().min(1).max(300000).default("/images/prod-1.jpg"),
  description: z.string().min(2).max(400).default("Salon quality care product"),
});

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const input = createProductSchema.parse(body);

    const product = await prismaWrite.product.create({
      data: {
        id: `prod-${Date.now()}`,
        ...input,
      },
    });

    await Promise.all([
      invalidateCache(["catalog:products"]),
      logAdminAudit({
        action: "PRODUCT_CREATED",
        adminEmail: auth.user.email,
        ip: getClientIp(request),
        details: `${product.name} (₹${product.price})`,
      }),
    ]);

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid product payload", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "POST /api/admin/products",
      route: "/api/admin/products",
      error,
    });
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}
