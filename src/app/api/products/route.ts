import { NextResponse } from "next/server";
import { logCrash } from "@/lib/crashLogger";
import { listProducts } from "@/modules/inventory-shipping/service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search");

  try {
    const products = await listProducts(search);
    return NextResponse.json(
      { products },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    );
  } catch (error) {
    await logCrash({
      source: "GET /api/products",
      route: "/api/products",
      error,
    });
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}
