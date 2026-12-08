import { NextRequest, NextResponse } from "next/server";
import { limited } from "@/lib/limit";
import { keyOf } from "@/lib/key";
import { getMacro, wantsDemo } from "@/lib/data";
export const dynamic = "force-dynamic";
export const maxDuration = 20;
export async function GET(req: NextRequest) {
  if (limited(req, "data", 120)) return NextResponse.json({ error: "Too many requests. Slow down a little." }, { status: 429 });
  return NextResponse.json(await getMacro(wantsDemo(req.nextUrl.searchParams, keyOf(req)), keyOf(req)));
}
