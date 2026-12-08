import { createHash } from "node:crypto";
import type { CallLog } from "./types";

// CMC_BASE_URL lets you point the app at a local mock (scripts/mock-cmc.mjs) for offline testing.
const BASE = process.env.CMC_BASE_URL || "https://pro-api.coinmarketcap.com";
type Logged = CallLog & { o: string };
const cache = new Map<string, { t: number; v: unknown }>();
const ring: Logged[] = [];

/** Short, non-reversible id of whose key made a call. Keeps caches and call logs separate per key. */
export const ownerId = (key?: string) => {
  const k = key ?? process.env.CMC_API_KEY ?? "";
  return k ? createHash("sha256").update(k).digest("hex").slice(0, 10) : "none";
};
/** Recent live CMC calls for one key, newest first (proof of live API use). Never includes the key. */
export const callLog = (key?: string): CallLog[] => {
  const o = ownerId(key);
  return ring.filter((e) => e.o === o).slice(-40).reverse().map((e) => ({ t: e.t, method: e.method, path: e.path, status: e.status, ms: e.ms, cached: e.cached }));
};
export const hasKey = () => Boolean(process.env.CMC_API_KEY);
/** CMC keys are letters, numbers and dashes. Anything else is rejected before it reaches a header. */
export const validKey = (k?: string | null) => { const t = k?.trim(); return t && /^[A-Za-z0-9-]{16,64}$/.test(t) ? t : undefined; };

export class CmcError extends Error {
  constructor(public status: number, msg: string) { super(msg); }
}

interface Opts { method?: "GET" | "POST"; query?: Record<string, string | number | undefined>; body?: unknown; ttl?: number; key?: string }

/** Server-side CMC call with a short TTL cache. Keys never leave the server and are never logged or stored. */
export async function cmc(path: string, opts: Opts = {}, trace?: CallLog[]): Promise<any> {
  const method = opts.method ?? "GET";
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(opts.query ?? {})) if (v !== undefined && v !== "") qs.set(k, String(v));
  const shown = path + (qs.toString() ? `?${qs}` : "");
  const owner = ownerId(opts.key);
  const cacheKey = `${owner}|${method}${shown}${opts.body ? JSON.stringify(opts.body) : ""}`;
  const t0 = Date.now();
  const log = (status: number, cached: boolean) => {
    const e: CallLog = { t: t0, method, path: shown, status, ms: Date.now() - t0, cached };
    ring.push({ ...e, o: owner }); if (ring.length > 400) ring.shift();
    trace?.push(e);
  };
  const hit = cache.get(cacheKey);
  if (hit && t0 - hit.t < (opts.ttl ?? 45) * 1000) { log(200, true); return hit.v; }

  const res = await fetch(BASE + shown, {
    method, cache: "no-store",
    headers: { "X-CMC_PRO_API_KEY": opts.key ?? process.env.CMC_API_KEY ?? "", Accept: "application/json", ...(opts.body ? { "Content-Type": "application/json" } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  log(res.status, false);
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new CmcError(res.status, json?.status?.error_message ?? res.statusText);
  cache.set(cacheKey, { t: Date.now(), v: json });
  if (cache.size > 600) cache.delete(cache.keys().next().value as string);
  return json;
}
