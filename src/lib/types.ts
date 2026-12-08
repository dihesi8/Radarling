export type Chain = "solana" | "base" | "bsc";
export const CHAINS: { id: Chain; label: string }[] = [
  { id: "solana", label: "Solana" },
  { id: "base", label: "Base" },
  { id: "bsc", label: "BNB Chain" },
];
export type Source = "live" | "demo";

export interface Blip {
  id: string;
  chain: Chain;
  address: string;
  symbol: string;
  name: string;
  liquidityUsd: number;
  volume24h: number;
  marketCap: number | null;
  change24h: number;
  buyRatio: number; // 0..1, share of buying
  ageHours: number | null;
}
export interface Flag { key: string; label: string; bad: boolean }
export interface Threat {
  symbol: string;
  scanned: boolean;
  flags: Flag[];
  top10: number | null; // 0..1
  sniperPct: number | null;
  devPct: number | null;
  liquidityUsd: number;
  holders: number | null;
  buyTax: number | null;
  sellTax: number | null;
}
export interface Swap { side: "buy" | "sell"; usd: number; maker: string; ts: number }
export interface Macro { fearGreed: number | null; label: string; altSeason: number | null }
export interface CallLog { t: number; method: string; path: string; status: number; ms: number; cached: boolean }
export interface Wrapped<T> { data: T; source: Source; calls: CallLog[]; note?: string }

export type AgentId = "rug" | "whale" | "macro";
export interface AgentResult {
  agent: AgentId;
  verdict: string;
  mood: "safe" | "careful" | "danger";
  bullets: string[];
  model: string;
  source: Source;
  calls: CallLog[];
}
