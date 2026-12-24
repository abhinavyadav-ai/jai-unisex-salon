import { NextResponse } from "next/server";
import { z } from "zod";
import { prismaWrite } from "@/lib/db";
import { getClientIp, logAdminAudit, requireAdmin } from "@/lib/auth";
import { invalidateCache } from "@/lib/cache";
import { logCrash } from "@/lib/crashLogger";

const updateProductSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  category: z.string().min(2).max(60).optional(),
  price: z.number().int().min(1).max(100000).optional(),
  stock: z.number().int().min(0).max(10000).optional(),
  image: z.string().min(1).max(300000).optional(),
  description: z.string().min(2).max(400).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const input = updateProductSchema.parse(body);

    const product = await prismaWrite.product.update({
      where: { id },
      data: input,
    });

    await Promise.all([
      invalidateCache(["catalog:products"]),
      logAdminAudit({
        action: "PRODUCT_UPDATED",
        adminEmail: auth.user.email,
        ip: getClientIp(request),
        details: `${product.name} (stock ${product.stock}, ₹${product.price})`,
      }),
    ]);

    return NextResponse.json({ product });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid product update", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "PATCH /api/admin/products/[id]",
      route: "/api/admin/products/[id]",
      error,
    });
    return NextResponse.json(
      { error: "Failed to update product" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    await prismaWrite.product.delete({ where: { id } });

    await Promise.all([
      invalidateCache(["catalog:products"]),
      logAdminAudit({
        action: "PRODUCT_DELETED",
        adminEmail: auth.user.email,
        ip: getClientIp(request),
        details: `Deleted product ${id}`,
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    await logCrash({
      source: "DELETE /api/admin/products/[id]",
      route: "/api/admin/products/[id]",
      error,
    });
    return NextResponse.json(
      { error: "Failed to delete product" },
      { status: 500 }
    );
  }
}
