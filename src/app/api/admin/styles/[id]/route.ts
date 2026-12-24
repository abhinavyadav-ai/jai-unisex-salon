import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { logCrash } from "@/lib/crashLogger";
import {
  deleteStyleDesign,
  updateStyleDesign,
} from "@/modules/styles/service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const style = await updateStyleDesign(id, body, auth.user.email, request);
    return NextResponse.json({ style });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid style update", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "PATCH /api/admin/styles/[id]",
      route: "/api/admin/styles/[id]",
      error,
    });
    return NextResponse.json(
      { error: "Failed to update style design" },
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
    await deleteStyleDesign(id, auth.user.email, request);
    return NextResponse.json({ ok: true });
  } catch (error) {
    await logCrash({
      source: "DELETE /api/admin/styles/[id]",
      route: "/api/admin/styles/[id]",
      error,
    });
    return NextResponse.json(
      { error: "Failed to delete style design" },
      { status: 500 }
    );
  }
}
