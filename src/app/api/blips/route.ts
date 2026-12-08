import { NextRequest, NextResponse } from "next/server";
import { limited } from "@/lib/limit";
import { keyOf } from "@/lib/key";
import { getBlips, parseChain, wantsDemo } from "@/lib/data";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
export async function GET(req: NextRequest) {
  if (limited(req, "data", 120)) return NextResponse.json({ error: "Too many requests. Slow down a little." }, { status: 429 });
  const sp = req.nextUrl.searchParams;
  return NextResponse.json(await getBlips(parseChain(sp.get("chain")), wantsDemo(sp, keyOf(req)), keyOf(req)));
}
