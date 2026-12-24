import { NextResponse, connection } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { logCrash } from "@/lib/crashLogger";
import {
  createStyleDesign,
  listStyleDesigns,
} from "@/modules/styles/service";

export async function GET() {
  await connection();
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const styles = await listStyleDesigns();
    return NextResponse.json({ styles });
  } catch (error) {
    await logCrash({
      source: "GET /api/admin/styles",
      route: "/api/admin/styles",
      error,
    });
    return NextResponse.json(
      { error: "Failed to load style designs" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const style = await createStyleDesign(body, auth.user.email, request);
    return NextResponse.json({ style }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid style design", issues: error.issues },
        { status: 400 }
      );
    }
    await logCrash({
      source: "POST /api/admin/styles",
      route: "/api/admin/styles",
      error,
    });
    return NextResponse.json(
      { error: "Failed to create style design" },
      { status: 500 }
    );
  }
}
