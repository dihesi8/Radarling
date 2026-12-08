import type { CallLog } from "./types";

const BASE = "https://pro-api.coinmarketcap.com";
const cache = new Map<string, { t: number; v: unknown }>();
const ring: CallLog[] = [];

/** Last live CMC calls, newest first. Used by the in-app call log (proof of live API use). */
export const callLog = () => ring.slice(-40).reverse();
export const hasKey = () => Boolean(process.env.CMC_API_KEY);

export class CmcError extends Error {
  constructor(public status: number, msg: string) { super(msg); }
}

interface Opts { method?: "GET" | "POST"; query?: Record<string, string | number | undefined>; body?: unknown; ttl?: number }

/** Server-side CMC call with a short TTL cache. The API key never leaves the server. */
export async function cmc(path: string, opts: Opts = {}, trace?: CallLog[]): Promise<any> {
  const method = opts.method ?? "GET";
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(opts.query ?? {})) if (v !== undefined && v !== "") qs.set(k, String(v));
  const shown = path + (qs.toString() ? `?${qs}` : "");
  const key = method + shown + (opts.body ? JSON.stringify(opts.body) : "");
  const t0 = Date.now();
  const log = (status: number, cached: boolean) => {
    const e: CallLog = { t: t0, method, path: shown, status, ms: Date.now() - t0, cached };
    ring.push(e); if (ring.length > 200) ring.shift();
    trace?.push(e);
  };
  const hit = cache.get(key);
  if (hit && t0 - hit.t < (opts.ttl ?? 45) * 1000) { log(200, true); return hit.v; }

  const res = await fetch(BASE + shown, {
    method, cache: "no-store",
    headers: { "X-CMC_PRO_API_KEY": process.env.CMC_API_KEY ?? "", Accept: "application/json", ...(opts.body ? { "Content-Type": "application/json" } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  log(res.status, false);
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new CmcError(res.status, json?.status?.error_message ?? res.statusText);
  cache.set(key, { t: Date.now(), v: json });
  return json;
}
