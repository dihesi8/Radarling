import { NextRequest, NextResponse } from "next/server";
import { CmcError, cmc } from "@/lib/cmc";
import { postList } from "@/lib/data";
import { keyOf } from "@/lib/key";
import { limited } from "@/lib/limit";
import { listFrom, toBlip } from "@/lib/normalize";
export const dynamic = "force-dynamic";
export const maxDuration = 45;

type Status = "ok" | "plan" | "fail" | "skipped";
interface Res { id: string; label: string; feature: string; status: Status; detail?: string }

const judge = (e: unknown): { status: Status; detail: string } => {
  if (e instanceof CmcError) {
    if (e.status === 401) return { status: "fail", detail: "Key was rejected" };
    if (e.status === 403 || /plan|subscription/i.test(e.message)) return { status: "plan", detail: "Not included in this plan" };
    if (e.status === 429) return { status: "fail", detail: "Rate limited, try again in a minute" };
    return { status: "fail", detail: e.message.slice(0, 90) };
  }
  return { status: "fail", detail: "Could not reach CoinMarketCap" };
};
async function check(id: string, label: string, feature: string, fn: () => Promise<any>): Promise<{ r: Res; value: any }> {
  try { return { r: { id, label, feature, status: "ok" }, value: await fn() }; }
  catch (e) { return { r: { id, label, feature, ...judge(e) }, value: null }; }
}

/** Tests a visitor's key against the endpoints the app uses. The key is used for these calls only and is never stored. */
export async function POST(req: NextRequest) {
  if (limited(req, "keytest", 8)) return NextResponse.json({ error: "Too many tests. Try again in a minute." }, { status: 429 });
  const key = keyOf(req);
  if (!key) return NextResponse.json({ error: "Paste a valid CoinMarketCap API key (letters, numbers and dashes)." }, { status: 400 });

  const first = await Promise.all([
    check("chains", "Chain list", "Network names", () => cmc("/v1/dex/platform/list", { key, ttl: 0 })),
    check("mood", "Fear and Greed", "Market mood sky", () => cmc("/v3/fear-and-greed/latest", { key, ttl: 0 })),
    check("alt", "Altcoin season", "Market mood sky", () => cmc("/v1/altcoin-season-index/latest", { key, ttl: 0 })),
    check("new", "New tokens", "Radar", () => postList("/v1/dex/new/list", "solana", key, [])),
    check("trending", "Trending tokens", "Radar", () => postList("/v1/dex/tokens/trending/list", "solana", key, [])),
  ]);
  const rejected = first.filter((x) => x.r.detail === "Key was rejected").length;
  if (rejected === first.length) return NextResponse.json({ valid: false, message: "CoinMarketCap rejected this key. Check it and try again.", results: [] });

  const raw = listFrom(first[3].value ?? first[4].value)[0];
  const tok = raw ? toBlip(raw, "solana") : null;
  const skipped = (id: string, label: string, feature: string): Res => ({ id, label, feature, status: "skipped", detail: "Needs the token list first" });
  let second: Res[];
  if (tok) {
    const q = { network_slug: "solana", contract_address: tok.address };
    second = (await Promise.all([
      check("security", "Security scan", "Danger score and flags", () => cmc("/v1/dex/security/detail", { query: q, key, ttl: 0 })),
      check("token", "Token details", "Market cap, liquidity, volume", () => cmc("/v1/dex/token", { query: q, key, ttl: 0 })),
      check("holders", "Holder breakdown", "Snipers, dev, top wallets", () => cmc("/v1/dex/holders/tag_count", { query: q, key, ttl: 0 })),
      check("swaps", "Swap feed", "Buy and sell flow, whales", () => cmc("/v1/dex/tokens/transactions", { query: { ...q, limit: 5 }, key, ttl: 0 })),
    ])).map((x) => x.r);
  } else second = [skipped("security", "Security scan", "Danger score and flags"), skipped("token", "Token details", "Market cap, liquidity, volume"), skipped("holders", "Holder breakdown", "Snipers, dev, top wallets"), skipped("swaps", "Swap feed", "Buy and sell flow, whales")];

  const results = [...first.map((x) => x.r), ...second];
  const ok = (id: string) => results.find((r) => r.id === id)?.status === "ok";
  const radar = ok("new") || ok("trending"), mood = ok("mood") || ok("alt"), intel = ok("security") || ok("token");
  const level = radar && intel ? "full" : radar || mood ? "partial" : "none";
  const message = level === "full" ? "All set. Radarlings can run fully live with this key."
    : level === "partial" ? `Key works. ${mood ? "Market mood will be live. " : ""}${!radar ? "The token radar needs a plan with DEX access, so tokens will use demo data." : "Some token details are not in this plan and will use demo data."}`
    : "This key is valid but none of the endpoints Radarlings needs are in its plan.";
  return NextResponse.json({ valid: true, level, message, results });
}
