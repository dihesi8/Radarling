import { rnd } from "./rand";
import type { Blip, Threat } from "./types";

export interface Stats { atk: number; def: number; hp: number; spd: number; mcap: number; liq: number; vol: number; estMcap: boolean }
export type Tier = 1 | 2 | 3 | 4 | 5;
const clamp = (n: number) => Math.max(0, Math.min(99, Math.round(n)));

/** Card stats from market data. ATK = market cap, DEF = liquidity, HP = 24h volume, SPD = freshness (sets turn order). */
export function statsOf(b: Blip, t?: Threat | null): Stats {
  const liq = b.liquidityUsd > 0 ? b.liquidityUsd : t?.liquidityUsd ?? 0;
  const vol = b.volume24h;
  const real = b.marketCap && b.marketCap > 0 ? b.marketCap : null;
  const mcap = real ?? liq * 10; // estimate when CMC has no market cap for a fresh token (shown with ~)
  const atk = clamp(((Math.log10(Math.max(1, mcap)) - 3.5) / 4.5) * 99);
  const def = clamp(((Math.log10(Math.max(1, liq)) - 3.3) / 3.2) * 99);
  const hp = clamp(((Math.log10(Math.max(1, vol)) - 3.3) / 3.7) * 99);
  const spd = b.ageHours === null ? 50 : clamp(99 - (Math.log10(1 + b.ageHours) / 2.2) * 99);
  return { atk, def, hp, spd, mcap, liq, vol, estMcap: real === null };
}
export const powerOf = (s: Stats) => s.atk * 0.3 + s.def * 0.3 + s.hp * 0.25 + s.spd * 0.15;
export const tierOf = (p: number): Tier => (p < 28 ? 1 : p < 40 ? 2 : p < 54 ? 3 : p < 66 ? 4 : 5);
export const tierFor = (b: Blip, t?: Threat | null): Tier => tierOf(powerOf(statsOf(b, t)));

export interface Hit { from: "A" | "B"; dmg: number; crit: boolean; hpA: number; hpB: number }
export interface Battle { hits: Hit[]; winner: "A" | "B" | "draw"; maxA: number; maxB: number }
interface Fighter { seed: string; s: Stats }

/** Deterministic duel: the same pair always fights the same way, so results are explainable. */
export function simulate(a: Fighter, b: Fighter): Battle {
  const r = rnd(`${a.seed}|${b.seed}`);
  const maxA = 100 + a.s.hp * 2, maxB = 100 + b.s.hp * 2;
  let hpA = maxA, hpB = maxB;
  const hits: Hit[] = [];
  const order: ("A" | "B")[] = a.s.spd >= b.s.spd ? ["A", "B"] : ["B", "A"];
  for (let round = 0; round < 10 && hpA > 0 && hpB > 0; round++) {
    for (const side of order) {
      if (hpA <= 0 || hpB <= 0) break;
      const att = side === "A" ? a.s : b.s, def = side === "A" ? b.s : a.s;
      const crit = r() < 0.12;
      const dmg = Math.max(5, Math.round(att.atk * 0.9 * (1 - def.def / 160) * (0.85 + r() * 0.3) * (crit ? 1.5 : 1)));
      if (side === "A") hpB = Math.max(0, hpB - dmg); else hpA = Math.max(0, hpA - dmg);
      hits.push({ from: side, dmg, crit, hpA, hpB });
    }
  }
  const fa = hpA / maxA, fb = hpB / maxB;
  return { hits, winner: Math.abs(fa - fb) < 0.02 ? "draw" : fa > fb ? "A" : "B", maxA, maxB };
}
