import { CmcError, cmc, hasKey } from "./cmc";
import { demoBlips, demoMacro, demoSwaps, demoThreat } from "./demo";
import { listFrom, toBlip, toMacro, toSwaps, toThreat } from "./normalize";
import type { Blip, CallLog, Chain, Macro, Swap, Threat, Wrapped } from "./types";

export const parseChain = (v: string | null): Chain => (v === "base" || v === "bsc" ? v : "solana");
/** Demo when asked for, or when there is no key anywhere. A visitor's own key always means live. */
export const wantsDemo = (sp: URLSearchParams, key?: string) =>
  sp.get("demo") === "1" || (!key && (process.env.DEMO_MODE === "true" || !hasKey()));
const isDemoToken = (address: string) => address.startsWith("demo-");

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

// CMC's exact POST body for the discovery lists is not documented in the pages we could read,
// so try the likely shapes and remember the one that works.
const workingBody = new Map<string, number>();
export async function postList(path: string, chain: Chain, key: string | undefined, t: CallLog[]) {
  const variants = [{ network_slug: chain, limit: 25 }, { network_slug: chain, page: 1, limit: 25 }, { network_slug: chain }];
  const start = workingBody.get(path) ?? 0;
  let last: unknown;
  for (let i = 0; i < variants.length; i++) {
    const idx = (start + i) % variants.length;
    try { const j = await cmc(path, { method: "POST", body: variants[idx], ttl: 60, key }, t); workingBody.set(path, idx); return j; }
    catch (e) { last = e; if (!(e instanceof CmcError) || (e.status !== 400 && e.status !== 422)) throw e; }
  }
  throw last;
}

export const getBlips = (chain: Chain, demo: boolean, key?: string): Promise<Wrapped<Blip[]>> =>
  run(demo, async (t) => {
    const res = await Promise.allSettled([postList("/v1/dex/new/list", chain, key, t), postList("/v1/dex/tokens/trending/list", chain, key, t)]);
    if (res.every((r) => r.status === "rejected")) throw (res[0] as PromiseRejectedResult).reason;
    const seen = new Set<string>();
    const out: Blip[] = [];
    for (const r of res) for (const raw of listFrom(val(r))) {
      const b = toBlip(raw, chain);
      if (b && !seen.has(b.id)) { seen.add(b.id); out.push(b); }
    }
    return out.length ? out.slice(0, 40) : null;
  }, () => demoBlips(chain));

export const getThreat = (chain: Chain, address: string, symbol: string, liq: number, demo: boolean, key?: string): Promise<Wrapped<Threat>> =>
  run(demo || isDemoToken(address), async (t) => {
    const q = { network_slug: chain, contract_address: address };
    const res = await Promise.allSettled([
      cmc("/v1/dex/security/detail", { query: q, ttl: 120, key }, t),
      cmc("/v1/dex/token", { query: q, ttl: 60, key }, t),
      cmc("/v1/dex/holders/tag_count", { query: q, ttl: 120, key }, t),
      cmc("/v1/dex/holders/trend/list", { query: q, ttl: 120, key }, t),
    ]);
    if (res.every((r) => r.status === "rejected")) throw (res[0] as PromiseRejectedResult).reason;
    return toThreat({ sec: val(res[0]), token: val(res[1]), tags: val(res[2]), trend: val(res[3]) }, { symbol, liq });
  }, () => demoThreat(chain, address, symbol, liq));

export const getSwaps = (chain: Chain, address: string, demo: boolean, key?: string): Promise<Wrapped<Swap[]>> =>
  run(demo || isDemoToken(address), async (t) => {
    const j = await cmc("/v1/dex/tokens/transactions", { query: { network_slug: chain, contract_address: address, limit: 30 }, ttl: 15, key }, t);
    return toSwaps(j);
  }, () => demoSwaps(chain, address));

export const getMacro = (demo: boolean, key?: string): Promise<Wrapped<Macro>> =>
  run(demo, async (t) => {
    const res = await Promise.allSettled([cmc("/v3/fear-and-greed/latest", { ttl: 600, key }, t), cmc("/v1/altcoin-season-index/latest", { ttl: 600, key }, t)]);
    if (res.every((r) => r.status === "rejected")) throw (res[0] as PromiseRejectedResult).reason;
    return toMacro(val(res[0]), val(res[1]));
  }, () => demoMacro());
