import { NextResponse } from "next/server";
import { z } from "zod";
import { logCrash } from "@/lib/crashLogger";
import {
  getSpecialistDetail,
  toggleSpecialistFavorite,
} from "@/modules/booking/service";

const patchFavSchema = z.object({
  isFavorite: z.boolean().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const specialist = await getSpecialistDetail(id);

    if (!specialist) {
      return NextResponse.json(
        { error: "Specialist not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { specialist },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    );
  } catch (error) {
    await logCrash({
      source: "GET /api/specialists/[id]",
      route: "/api/specialists/[id]",
      error,
    });
    return NextResponse.json(
      { error: "Failed to fetch specialist" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const parsed = patchFavSchema.parse(body);

    const updated = await toggleSpecialistFavorite(id, parsed.isFavorite);
    if (!updated) {
      return NextResponse.json(
        { error: "Specialist not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ specialist: updated });
  } catch (error) {
    await logCrash({
      source: "PATCH /api/specialists/[id]",
      route: "/api/specialists/[id]",
      error,
    });
    return NextResponse.json(
      { error: "Failed to update specialist" },
      { status: 500 }
    );
  }
}
