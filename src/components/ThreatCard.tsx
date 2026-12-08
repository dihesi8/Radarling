"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import TokenCard from "./TokenCard";
import { getJson } from "@/lib/api";
import { assess, pct } from "@/lib/danger";
import { useGame } from "@/lib/game";
import { useKey } from "@/lib/keystore";
import { threatQ } from "@/lib/queries";
import type { Blip, Swap, Wrapped } from "@/lib/types";

type Tone = "mint" | "butter" | "coral" | "off";
function Meter({ label, value, tone, text }: { label: string; value: number | null; tone: Tone; text: string }) {
  return (
    <div className="meter">
      <div className="meter-top"><span>{label}</span><span>{text}</span></div>
      <div className="meter-bar"><motion.div className={`fill ${tone}`} initial={{ width: 0 }} animate={{ width: `${Math.round(Math.min(1, value ?? 0) * 100)}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} /></div>
    </div>
  );
}
const toneUp = (v: number | null, lo: number, hi: number): Tone => (v === null ? "off" : v < lo ? "mint" : v < hi ? "butter" : "coral");
const WHALE_USD = 5000;

export default function ThreatCard({ blip, demo, onDuel }: { blip: Blip; demo: boolean; onDuel: (b: Blip) => void }) {
  const q = `chain=${blip.chain}&address=${encodeURIComponent(blip.address)}&sym=${encodeURIComponent(blip.symbol)}&liq=${Math.round(blip.liquidityUsd)}${demo ? "&demo=1" : ""}`;
  const keyId = useKey((s) => s.masked);
  const threat = useQuery(threatQ(blip, demo));
  const swaps = useQuery({ queryKey: ["swaps", blip.id, demo, keyId], queryFn: () => getJson<Wrapped<Swap[]>>(`/api/swaps?${q}`), refetchInterval: 15000 });
  const t = threat.data?.data;
  const d = useMemo(() => (t ? assess(t) : null), [t]);
  const list = useMemo(() => swaps.data?.data ?? [], [swaps.data]);
  const scout = useGame((s) => s.scout);
  const watching = useGame((s) => s.watch.some((w) => w.id === blip.id));
  const toggle = useGame((s) => s.toggleWatch);
  useEffect(() => { if (d) scout(blip, d.rank, d.score); }, [d, blip, scout]);

  // Whale shockwave: a new big swap sends a ring across the card.
  const [shock, setShock] = useState(0);
  const lastBig = useRef("");
  useEffect(() => {
    const big = [...list].filter((x) => x.usd >= WHALE_USD).sort((a, b) => b.ts - a.ts)[0];
    if (!big) return;
    const id = `${big.maker}:${big.usd}`;
    if (lastBig.current && lastBig.current !== id) setShock((n) => n + 1);
    lastBig.current = id;
  }, [list]);

  const buys = list.filter((x) => x.side === "buy").reduce((n, x) => n + x.usd, 0);
  const sells = list.filter((x) => x.side === "sell").reduce((n, x) => n + x.usd, 0);
  const flow = buys + sells > 0 ? buys / (buys + sells) : null;

  return (
    <section className="sheet card" aria-live="polite">
      {shock > 0 && <motion.span key={shock} className="shock" initial={{ scale: 0.2, opacity: 0.7 }} animate={{ scale: 6, opacity: 0 }} transition={{ duration: 0.9 }} />}
      <motion.div className="cardwrap" initial={{ rotateY: -70, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 160, damping: 18 }} style={{ transformPerspective: 900 }}>
        <TokenCard blip={blip} threat={t} />
      </motion.div>

      {threat.isError && <p className="note">Couldn't load this token. Pick another blip or try again.</p>}
      {!t && !threat.isError && <div className="skeleton-lines" aria-busy="true"><i /><i /><i /></div>}

      {t && d && (
        <>
          <div className="score">
            <span>Danger score</span><strong className={d.score >= 60 ? "bad" : ""}>{d.score}<small>/100</small></strong>
          </div>
          <div className="meter-bar big"><motion.div className={`fill ${d.score < 30 ? "mint" : d.score < 60 ? "butter" : "coral"}`} initial={{ width: 0 }} animate={{ width: `${d.score}%` }} transition={{ type: "spring", stiffness: 90, damping: 18 }} /></div>
          <div className="meters">
            <Meter label="Top 10 wallets" value={t.top10} tone={toneUp(t.top10, 0.35, 0.55)} text={t.top10 === null ? "n/a" : pct(t.top10)} />
            <Meter label="Snipers" value={t.sniperPct} tone={toneUp(t.sniperPct, 0.08, 0.2)} text={t.sniperPct === null ? "n/a" : pct(t.sniperPct)} />
            <Meter label="Dev wallet" value={t.devPct} tone={toneUp(t.devPct, 0.05, 0.15)} text={t.devPct === null ? "n/a" : pct(t.devPct)} />
            <Meter label="Liquidity depth" value={Math.min(1, t.liquidityUsd / 250000)} tone={t.liquidityUsd > 100000 ? "mint" : t.liquidityUsd > 20000 ? "butter" : "coral"} text={`$${Math.round(t.liquidityUsd).toLocaleString()}`} />
          </div>
          <div className="chips-row">
            {!t.scanned && <span className="tag off">Security scan unavailable</span>}
            {t.scanned && t.flags.length === 0 && <span className="tag good">No red flags found</span>}
            {t.flags.map((f) => <span key={f.key} className="tag bad">{f.label}</span>)}
          </div>
        </>
      )}

      <div className="flow">
        <div className="meter-top"><span>Buy and sell flow</span><span>{flow === null ? "no swaps yet" : `${Math.round(flow * 100)}% buying`}</span></div>
        <div className="flow-bar"><motion.i className="buy" animate={{ width: `${Math.round((flow ?? 0.5) * 100)}%` }} transition={{ type: "spring", stiffness: 100, damping: 20 }} /></div>
        <ul className="swaps">
          {list.slice(0, 5).map((s, i) => (
            <li key={`${s.maker}-${i}`} className={s.side}>
              <span>{s.side === "buy" ? "Buy" : "Sell"}</span><span>${Math.round(s.usd).toLocaleString()}</span>
              {s.usd >= WHALE_USD ? <span className="tag whale">whale</span> : <span />}
            </li>
          ))}
        </ul>
      </div>

      <div className="btnrow">
        <button className="chip" aria-pressed={watching} onClick={() => toggle({ id: blip.id, chain: blip.chain, address: blip.address, symbol: blip.symbol })}>{watching ? "On your watchlist" : "Add to watchlist"}</button>
        <button className="chip" onClick={() => onDuel(blip)}>Send to duel</button>
      </div>
    </section>
  );
}
