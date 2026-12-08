import type { Blip, Chain, Flag, Macro, Swap, Threat } from "./types";
import { labelFor } from "./normalize";
import { hash, rnd } from "./rand";
import recordedRaw from "../../fixtures/recorded.json";

// Demo data keeps the app alive without a key or when live calls fail (e.g. after the hackathon plan ends).
// Run `npm run record` against a live server to replace this with real recorded responses.
type Recorded = { macro?: Macro; blips?: Partial<Record<Chain, Blip[]>>; threats?: Record<string, Threat>; swaps?: Record<string, Swap[]> };
const rec = recordedRaw as Recorded;

const NAMES = ["PEPEX", "MOONB", "SOLCAT", "RUGGY", "DOGEN", "FROGO", "BONKA", "WIFZ", "NYAN", "PUMPY", "GIGA", "ZAPZ", "KIRBO", "TOADY", "MEWO", "SHIBX", "BLORP", "WAGMI", "HODLR", "SNEK", "PLUSH", "GLORP", "BEANZ", "FLUFF"];

export function demoBlips(chain: Chain): Blip[] {
  const saved = rec.blips?.[chain];
  if (saved?.length) return saved;
  const bucket = Math.floor(Date.now() / 20000);
  const off = hash(chain) % NAMES.length;
  return Array.from({ length: 20 }, (_, i) => {
    const symbol = NAMES[(i + off) % NAMES.length];
    const address = `demo-${chain}-${i}`;
    const r = rnd(address), j = rnd(address, bucket);
    const liq = Math.pow(10, 3.6 + r() * 2.4);
    const age = r() < 0.5 ? r() * 6 : r() * 90;
    return {
      id: `${chain}:${address}`, chain, address, symbol, name: `${symbol} Coin`,
      liquidityUsd: liq, volume24h: liq * (0.4 + r() * 5), marketCap: liq * (2 + r() * 18), change24h: (r() - 0.45) * 80,
      buyRatio: Math.max(0.1, Math.min(0.9, 0.2 + r() * 0.6 + (j() - 0.5) * 0.14)), ageHours: age,
    };
  });
}

export function demoThreat(chain: Chain, address: string, symbol: string, liq: number): Threat {
  const saved = rec.threats?.[`${chain}:${address}`];
  if (saved) return saved;
  const r = rnd(address);
  const risky = hash(address) % 4 === 0;
  const flags: Flag[] = [];
  if (risky) {
    flags.push({ key: "is_mintable", label: "Mintable supply", bad: true });
    if (r() < 0.6) flags.push({ key: "hidden_owner", label: "Hidden owner", bad: true });
    if (hash(address) % 8 === 0) flags.push({ key: "is_honeypot", label: "Honeypot risk", bad: true });
  }
  return {
    symbol, scanned: true, flags,
    top10: risky ? 0.5 + r() * 0.3 : 0.12 + r() * 0.25,
    sniperPct: risky ? 0.1 + r() * 0.2 : r() * 0.07,
    devPct: risky ? 0.05 + r() * 0.15 : r() * 0.04,
    liquidityUsd: liq || Math.round(5000 + r() * 400000),
    holders: Math.round(200 + r() * 9000),
    buyTax: risky ? 0.05 + r() * 0.1 : 0, sellTax: risky ? 0.08 + r() * 0.2 : 0,
  };
}

export function demoSwaps(chain: Chain, address: string): Swap[] {
  const saved = rec.swaps?.[`${chain}:${address}`];
  if (saved) return saved;
  const r = rnd(address, Math.floor(Date.now() / 15000));
  const now = Date.now();
  return Array.from({ length: 14 }, (_, i) => ({
    side: r() < 0.55 ? "buy" : "sell",
    usd: Math.round(Math.pow(10, 2 + r() * 2.3)),
    maker: `${Math.floor(r() * 1e8).toString(16)}…${Math.floor(r() * 65535).toString(16)}`,
    ts: now - i * (4000 + r() * 9000),
  }));
}

export function demoMacro(): Macro {
  if (rec.macro) return rec.macro;
  const v = 28 + (Math.floor(Date.now() / 3.6e6) % 45);
  return { fearGreed: v, label: labelFor(v), altSeason: 30 + (v % 40) };
}
