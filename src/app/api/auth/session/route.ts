import { NextResponse, connection } from "next/server";
import { getServerSession } from "@/lib/auth";

export async function GET() {
  await connection();
  const user = await getServerSession();
  return NextResponse.json({ user });
}
