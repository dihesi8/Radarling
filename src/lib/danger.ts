import type { Threat } from "./types";

export type Rank = "E" | "D" | "C" | "B" | "A" | "S";
export interface Danger { score: number; rank: Rank; reasons: string[] }
export const RANKS: Rank[] = ["E", "D", "C", "B", "A", "S"];
export const rankIdx = (r: Rank) => RANKS.indexOf(r);
export const pct = (v: number) => `${Math.round(v * 100)}%`;

/** One 0-100 number from security flags, holder concentration, crew share, liquidity and taxes. */
export function assess(t: Threat): Danger {
  let s = 0;
  const why: string[] = [];
  const bad = t.flags.filter((f) => f.bad);
  if (bad.some((f) => f.key === "is_honeypot")) { s += 40; why.push("Looks like a honeypot"); }
  const others = bad.filter((f) => f.key !== "is_honeypot");
  if (others.length) { s += Math.min(30, others.length * 10); why.push(others.slice(0, 2).map((f) => f.label).join(", ")); }
  if (t.top10 !== null && t.top10 > 0.4) { s += Math.min(20, Math.round((t.top10 - 0.4) * 50)); why.push(`Top 10 wallets hold ${pct(t.top10)}`); }
  const crew = (t.sniperPct ?? 0) + (t.devPct ?? 0);
  if (crew > 0.15) { s += Math.min(15, Math.round(crew * 40)); why.push(`Snipers and dev hold ${pct(crew)}`); }
  if (t.liquidityUsd < 20000) { s += 15; why.push("Very thin liquidity"); }
  else if (t.liquidityUsd < 100000) { s += 7; why.push("Thin liquidity"); }
  if ((t.sellTax ?? 0) > 0.1) { s += 10; why.push(`Sell tax ${pct(t.sellTax ?? 0)}`); }
  s = Math.max(0, Math.min(100, s));
  const rank: Rank = s < 15 ? "E" : s < 30 ? "D" : s < 45 ? "C" : s < 60 ? "B" : s < 80 ? "A" : "S";
  return { score: s, rank, reasons: why };
}
