import { NextRequest, NextResponse } from "next/server";
import { limited } from "@/lib/limit";
import { keyOf } from "@/lib/key";
import { getThreat, parseChain, wantsDemo } from "@/lib/data";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
export async function GET(req: NextRequest) {
  if (limited(req, "data", 120)) return NextResponse.json({ error: "Too many requests. Slow down a little." }, { status: 429 });
  const sp = req.nextUrl.searchParams;
  const address = sp.get("address") ?? "";
  if (!address) return NextResponse.json({ error: "address is required" }, { status: 400 });
  return NextResponse.json(await getThreat(parseChain(sp.get("chain")), address, sp.get("sym") ?? "TOKEN", Number(sp.get("liq")) || 0, wantsDemo(sp, keyOf(req)), keyOf(req)));
}
