/* eslint-disable @typescript-eslint/no-explicit-any */
// CMC response shapes are mapped defensively. Run `npm run probe`, look at fixtures/raw/*.json,
// and tighten these mappers once you have seen real payloads.
import type { Blip, Chain, Flag, Macro, Swap, Threat } from "./types";
type Any = any;

export const pick = (o: Any, keys: string[]): Any => {
  if (!o || typeof o !== "object") return undefined;
  for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k];
  return undefined;
};
export const num = (v: Any): number | null => {
  const n = typeof v === "string" ? parseFloat(v) : v;
  return typeof n === "number" && isFinite(n) ? n : null;
};
/** Ratios may arrive as 0..1 or as percents. */
export const frac = (v: Any): number | null => { const n = num(v); return n === null ? null : n > 1 ? n / 100 : n; };

export function findKey(o: Any, key: string, depth = 0): Any {
  if (!o || typeof o !== "object" || depth > 6) return undefined;
  if (!Array.isArray(o) && o[key] !== undefined && o[key] !== null) return o[key];
  for (const v of Object.values(o)) { const r = findKey(v, key, depth + 1); if (r !== undefined) return r; }
  return undefined;
}
const first = (objs: Any[], key: string): Any => { for (const o of objs) { const r = findKey(o, key); if (r !== undefined) return r; } return undefined; };

export function listFrom(json: Any): Any[] {
  const d = json?.data ?? json;
  if (Array.isArray(d)) return d;
  if (d && typeof d === "object") {
    for (const k of ["list", "items", "tokens", "records", "data", "pairs"]) if (Array.isArray(d[k])) return d[k];
    for (const v of Object.values(d)) if (Array.isArray(v)) return v as Any[];
  }
  return [];
}
const flatten = (raw: Any): Any => {
  const q = Array.isArray(raw?.quote) ? raw.quote[0] : raw?.quote?.USD ?? raw?.quote;
  return q && typeof q === "object" ? { ...raw, ...q } : raw;
};
function hoursSince(v: Any): number | null {
  if (v === undefined || v === null) return null;
  let ms: number;
  if (typeof v === "number" || /^\d+$/.test(String(v))) { const n = Number(v); ms = n < 1e12 ? n * 1000 : n; }
  else ms = Date.parse(String(v));
  return isFinite(ms) ? Math.max(0, (Date.now() - ms) / 3.6e6) : null;
}
export const labelFor = (v: number | null) =>
  v === null ? "Unknown" : v < 25 ? "Extreme fear" : v < 45 ? "Fear" : v < 55 ? "Neutral" : v < 75 ? "Greed" : "Extreme greed";

export function toBlip(raw: Any, chain: Chain): Blip | null {
  const r = flatten(raw);
  const address = pick(r, ["contract_address", "contractAddress", "address", "token_address", "tokenAddress"]);
  const symbol = pick(r, ["symbol", "token_symbol", "tokenSymbol"]);
  if (!address || !symbol) return null;
  const change = num(pick(r, ["percent_change_24h", "price_change_24h", "priceChange24h", "change_24h"])) ?? 0;
  const b = num(pick(r, ["buy_count_24h", "buys_24h", "buy_txns_24h", "buys", "buy_count"]));
  const s = num(pick(r, ["sell_count_24h", "sells_24h", "sell_txns_24h", "sells", "sell_count"]));
  let buyRatio = b !== null && s !== null && b + s > 0 ? b / (b + s) : null;
  if (buyRatio === null) buyRatio = 0.5 + Math.max(-0.3, Math.min(0.3, change / 200));
  return {
    id: `${chain}:${address}`, chain, address: String(address), symbol: String(symbol),
    name: String(pick(r, ["name", "token_name", "tokenName"]) ?? symbol),
    liquidityUsd: num(pick(r, ["liquidity", "liquidity_usd", "liquidityUsd", "total_liquidity"])) ?? 0,
    volume24h: num(pick(r, ["volume_24h", "volume24h", "volume_usd_24h", "volumeUsd24h"])) ?? 0,
    marketCap: num(pick(r, ["market_cap", "marketCap", "fully_diluted_market_cap", "fdv", "fdv_usd"])),
    change24h: change, buyRatio,
    ageHours: hoursSince(pick(r, ["created_at", "pool_created_at", "launch_time", "creation_time", "createTime", "date_launched"])),
  };
}

export function toSwaps(json: Any): Swap[] {
  return listFrom(json).map((x: Any) => {
    const r = flatten(x);
    const side = String(pick(r, ["type", "side", "trade_type", "tradeType"]) ?? "").toLowerCase().includes("sell") ? "sell" : "buy";
    const t = pick(r, ["timestamp", "time", "block_time", "created_at"]);
    const h = hoursSince(t);
    return {
      side, usd: num(pick(r, ["amount_usd", "volume_usd", "value_usd", "usd", "total_usd", "amountUsd"])) ?? 0,
      maker: String(pick(r, ["maker", "maker_address", "wallet", "trader"]) ?? "unknown"),
      ts: h === null ? Date.now() : Date.now() - h * 3.6e6,
    } as Swap;
  });
}

const FLAG_DEFS: Record<string, { label: string; badWhen: "1" | "0" }> = {
  is_honeypot: { label: "Honeypot risk", badWhen: "1" },
  is_mintable: { label: "Mintable supply", badWhen: "1" },
  can_take_back_ownership: { label: "Owner can reclaim control", badWhen: "1" },
  hidden_owner: { label: "Hidden owner", badWhen: "1" },
  owner_change_balance: { label: "Owner can change balances", badWhen: "1" },
  transfer_pausable: { label: "Transfers can be paused", badWhen: "1" },
  is_blacklisted: { label: "Has a blacklist", badWhen: "1" },
  cannot_sell_all: { label: "Can't sell everything", badWhen: "1" },
  is_proxy: { label: "Upgradeable proxy", badWhen: "1" },
  is_open_source: { label: "Code not verified", badWhen: "0" },
};

function tagShare(j: Any, re: RegExp, depth = 0): number | null {
  if (!j || typeof j !== "object" || depth > 6) return null;
  if (!Array.isArray(j) && Object.values(j).some((v) => typeof v === "string" && re.test(v))) {
    const n = frac(pick(j, ["ratio", "percent", "percentage", "holding_ratio", "holdingRatio", "rate"]));
    if (n !== null) return n;
  }
  for (const v of Object.values(j)) { const r = tagShare(v, re, depth + 1); if (r !== null) return r; }
  return null;
}

export function toThreat(p: { sec: Any; token: Any; tags: Any; trend: Any }, fb: { symbol: string; liq: number }): Threat {
  const flags: Flag[] = [];
  let scanned = false;
  for (const [key, def] of Object.entries(FLAG_DEFS)) {
    const raw = findKey(p.sec, key);
    if (raw === undefined) continue;
    scanned = true;
    const v = String(raw);
    if (v === def.badWhen || (def.badWhen === "1" && v === "true")) flags.push({ key, label: def.label, bad: true });
  }
  const all = [p.token, p.tags, p.trend, p.sec];
  return {
    symbol: fb.symbol, scanned, flags,
    top10: frac(first(all, "holdingRatioOfTop10") ?? first(all, "holding_ratio_of_top10")),
    sniperPct: tagShare(p.tags, /sniper/i) ?? tagShare(p.trend, /sniper/i),
    devPct: tagShare(p.tags, /(^|[^a-z])dev/i) ?? tagShare(p.trend, /(^|[^a-z])dev/i),
    liquidityUsd: num(first([p.token], "liquidity") ?? first([p.token], "liquidity_usd") ?? first([p.token], "liquidityUsd")) ?? fb.liq,
    holders: num(first(all, "holder_count") ?? first(all, "holders_count") ?? first(all, "holders")),
    buyTax: frac(first(all, "buy_tax")), sellTax: frac(first(all, "sell_tax")),
  };
}

export function toMacro(fg: Any, alt: Any): Macro {
  const v = num(findKey(fg, "value"));
  return {
    fearGreed: v, label: String(findKey(fg, "value_classification") ?? labelFor(v)),
    altSeason: num(findKey(alt, "altcoin_index") ?? findKey(alt, "value")),
  };
}
