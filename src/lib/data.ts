import { cmc, hasKey } from "./cmc";
import { demoBlips, demoMacro, demoSwaps, demoThreat } from "./demo";
import { listFrom, toBlip, toMacro, toSwaps, toThreat } from "./normalize";
import type { Blip, CallLog, Chain, Macro, Swap, Threat, Wrapped } from "./types";

export const parseChain = (v: string | null): Chain => (v === "base" || v === "bsc" ? v : "solana");
export const wantsDemo = (sp: URLSearchParams) => sp.get("demo") === "1" || process.env.DEMO_MODE === "true" || !hasKey();

/** Try live CMC first; fall back to demo data and say why. */
async function run<T>(demo: boolean, liveFn: (t: CallLog[]) => Promise<T | null>, demoFn: () => T): Promise<Wrapped<T>> {
  const trace: CallLog[] = [];
  let note: string | undefined;
  if (!demo) {
    try {
      const v = await liveFn(trace);
      if (v !== null) return { data: v, source: "live", calls: trace };
      note = "Live call returned nothing usable";
    } catch (e) { note = e instanceof Error ? e.message : "Live call failed"; }
  }
  return { data: demoFn(), source: "demo", calls: trace, note };
}
const val = (r: PromiseSettledResult<any>) => (r.status === "fulfilled" ? r.value : null);

export const getBlips = (chain: Chain, demo: boolean): Promise<Wrapped<Blip[]>> =>
  run(demo, async (t) => {
    const body = { network_slug: chain, limit: 25 };
    const res = await Promise.allSettled([
      cmc("/v1/dex/new/list", { method: "POST", body, ttl: 60 }, t),
      cmc("/v1/dex/tokens/trending/list", { method: "POST", body, ttl: 60 }, t),
    ]);
    if (res.every((r) => r.status === "rejected")) throw (res[0] as PromiseRejectedResult).reason;
    const seen = new Set<string>();
    const out: Blip[] = [];
    for (const r of res) for (const raw of listFrom(val(r))) {
      const b = toBlip(raw, chain);
      if (b && !seen.has(b.id)) { seen.add(b.id); out.push(b); }
    }
    return out.length ? out.slice(0, 40) : null;
  }, () => demoBlips(chain));

export const getThreat = (chain: Chain, address: string, symbol: string, liq: number, demo: boolean): Promise<Wrapped<Threat>> =>
  run(demo, async (t) => {
    const q = { network_slug: chain, contract_address: address };
    const res = await Promise.allSettled([
      cmc("/v1/dex/security/detail", { query: q, ttl: 120 }, t),
      cmc("/v1/dex/token", { query: q, ttl: 60 }, t),
      cmc("/v1/dex/holders/tag_count", { query: q, ttl: 120 }, t),
      cmc("/v1/dex/holders/trend/list", { query: q, ttl: 120 }, t),
    ]);
    if (res.every((r) => r.status === "rejected")) throw (res[0] as PromiseRejectedResult).reason;
    return toThreat({ sec: val(res[0]), token: val(res[1]), tags: val(res[2]), trend: val(res[3]) }, { symbol, liq });
  }, () => demoThreat(chain, address, symbol, liq));

export const getSwaps = (chain: Chain, address: string, demo: boolean): Promise<Wrapped<Swap[]>> =>
  run(demo, async (t) => {
    const j = await cmc("/v1/dex/tokens/transactions", { query: { network_slug: chain, contract_address: address, limit: 30 }, ttl: 15 }, t);
    return toSwaps(j);
  }, () => demoSwaps(chain, address));

export const getMacro = (demo: boolean): Promise<Wrapped<Macro>> =>
  run(demo, async (t) => {
    const res = await Promise.allSettled([
      cmc("/v3/fear-and-greed/latest", { ttl: 600 }, t),
      cmc("/v1/altcoin-season-index/latest", { ttl: 600 }, t),
    ]);
    if (res.every((r) => r.status === "rejected")) throw (res[0] as PromiseRejectedResult).reason;
    return toMacro(val(res[0]), val(res[1]));
  }, () => demoMacro());
