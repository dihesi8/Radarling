import { NextRequest, NextResponse } from "next/server";
import { limited } from "@/lib/limit";
import { keyOf } from "@/lib/key";
import { z } from "zod";
import { runAgent } from "@/lib/agent";
import { parseChain } from "@/lib/data";
import { hasKey } from "@/lib/cmc";
export const dynamic = "force-dynamic";
export const maxDuration = 45;
const Body = z.object({ agent: z.enum(["rug", "whale", "macro"]), chain: z.string(), address: z.string().max(100), symbol: z.string().max(40), liq: z.number().default(0), demo: z.boolean().default(false) });
export async function POST(req: NextRequest) {
  if (limited(req, "agent", 12)) return NextResponse.json({ error: "Too many requests. Slow down a little." }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const b = p.data;
  const key = keyOf(req);
  const demo = b.demo || (!key && (process.env.DEMO_MODE === "true" || !hasKey()));
  return NextResponse.json(await runAgent({ id: b.agent, chain: parseChain(b.chain), address: b.address, symbol: b.symbol, liq: b.liq, demo, key }));
}
