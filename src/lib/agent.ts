import { z } from "zod";
import { assess, pct, rankIdx, type Rank } from "./danger";
import { getMacro, getSwaps, getThreat } from "./data";
import type { AgentId, AgentResult, CallLog, Chain } from "./types";

const NV = "https://integrate.api.nvidia.com/v1/chat/completions";
const Out = z.object({ verdict: z.string(), mood: z.enum(["safe", "careful", "danger"]), bullets: z.array(z.string()).max(4) });
const PERSONA: Record<AgentId, string> = {
  rug: "the Rug Inspector, who explains security scan flags in plain words",
  whale: "the Whale Tracker, who reads buy and sell flow and big wallets",
  macro: "the Macro Navigator, who reads overall market mood",
};

async function askModel(id: AgentId, ctx: unknown) {
  const key = process.env.NVIDIA_API_KEY;
  if (!key) return null;
  const model = process.env.NVIDIA_MODEL || "meta/llama-3.1-70b-instruct";
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 15000);
  try {
    const res = await fetch(NV, {
      method: "POST", signal: ctl.signal,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model, temperature: 0.3, max_tokens: 300,
        messages: [
          { role: "system", content: `You are ${PERSONA[id]} in a crypto scouting game. Use ONLY the JSON data you are given. Reply with ONE JSON object and nothing else: {"verdict": string (max 140 chars, plain words), "mood": "safe"|"careful"|"danger", "bullets": string[] (max 3, each max 90 chars)}. This is not financial advice.` },
          { role: "user", content: JSON.stringify(ctx) },
        ],
      }),
    });
    if (!res.ok) return null;
    const j = await res.json();
    const m = String(j?.choices?.[0]?.message?.content ?? "").match(/\{[\s\S]*\}/);
    if (!m) return null;
    const p = Out.safeParse(JSON.parse(m[0]));
    return p.success ? { ...p.data, model } : null;
  } catch { return null; } finally { clearTimeout(timer); }
}

const RUG_LINE: Record<Rank, string> = {
  E: "No loud alarms. Still check liquidity before you trust it.",
  D: "Looks fairly calm, with small warning signs.",
  C: "A few warning signs. Go slowly.",
  B: "Several warning signs. Be careful here.",
  A: "Heavy warning signs. This looks like a trap.",
  S: "Deadly gate. Strong signs of a rug or honeypot.",
};

export async function runAgent(a: { id: AgentId; chain: Chain; address: string; symbol: string; liq: number; demo: boolean; key?: string }): Promise<AgentResult> {
  const calls: CallLog[] = [];
  let ctx: Record<string, unknown> = {};
  let fb: { verdict: string; mood: AgentResult["mood"]; bullets: string[] };
  let source: AgentResult["source"] = "demo";

  if (a.id === "rug") {
    const t = await getThreat(a.chain, a.address, a.symbol, a.liq, a.demo, a.key);
    calls.push(...t.calls); source = t.source;
    const d = assess(t.data);
    ctx = { token: a.symbol, chain: a.chain, dangerScore: d.score, gateRank: d.rank, reasons: d.reasons, flags: t.data.flags.map((f) => f.label), top10: t.data.top10, liquidityUsd: Math.round(t.data.liquidityUsd), scanned: t.data.scanned };
    fb = { verdict: RUG_LINE[d.rank], mood: rankIdx(d.rank) <= 1 ? "safe" : rankIdx(d.rank) <= 3 ? "careful" : "danger", bullets: d.reasons.slice(0, 3) };
  } else if (a.id === "whale") {
    const [s, t] = await Promise.all([getSwaps(a.chain, a.address, a.demo, a.key), getThreat(a.chain, a.address, a.symbol, a.liq, a.demo, a.key)]);
    calls.push(...s.calls, ...t.calls); source = s.source;
    const buys = s.data.filter((x) => x.side === "buy").reduce((n, x) => n + x.usd, 0);
    const sells = s.data.filter((x) => x.side === "sell").reduce((n, x) => n + x.usd, 0);
    const big = [...s.data].sort((x, y) => y.usd - x.usd)[0];
    ctx = { token: a.symbol, swaps: s.data.length, buyUsd: Math.round(buys), sellUsd: Math.round(sells), biggestSwap: big ? { side: big.side, usd: Math.round(big.usd) } : null, sniperShare: t.data.sniperPct, devShare: t.data.devPct };
    const net = buys - sells;
    fb = s.data.length === 0
      ? { verdict: "No swaps seen yet for this token.", mood: "careful", bullets: [] }
      : { verdict: net >= 0 ? "Buyers are ahead of sellers right now." : "Sellers are ahead of buyers right now.", mood: net >= 0 ? "safe" : "careful",
          bullets: [`Buys $${Math.round(buys).toLocaleString()} vs sells $${Math.round(sells).toLocaleString()}`, big ? `Biggest swap: ${big.side} $${Math.round(big.usd).toLocaleString()}` : "", t.data.sniperPct !== null ? `Snipers hold ${pct(t.data.sniperPct)}` : ""].filter(Boolean) };
  } else {
    const m = await getMacro(a.demo, a.key);
    calls.push(...m.calls); source = m.source;
    const v = m.data.fearGreed;
    ctx = { chain: a.chain, fearGreed: v, label: m.data.label, altcoinSeason: m.data.altSeason };
    fb = { verdict: v === null ? "Market mood is unknown right now." : v < 40 ? "The market is nervous. Small tokens get hit first." : v > 65 ? "The market is greedy. Watch for sudden dumps." : "The market mood is balanced.", mood: v !== null && v < 25 ? "danger" : "careful",
      bullets: [`Fear and Greed: ${v === null ? "n/a" : Math.round(v)} (${m.data.label})`, m.data.altSeason !== null ? `Altcoin season index: ${Math.round(m.data.altSeason)}` : ""].filter(Boolean) };
  }

  const llm = await askModel(a.id, ctx);
  return { agent: a.id, ...(llm ?? { ...fb, model: "Built-in rules" }), source, calls };
}
