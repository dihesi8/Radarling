"use client";
import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import Radar from "@/components/Radar";
import Sky from "@/components/Sky";
import ThreatCard from "@/components/ThreatCard";
import AgentDock from "@/components/AgentDock";
import CallLog from "@/components/CallLog";
import Duel from "@/components/Duel";
import Hunter from "@/components/Hunter";
import HigherLower from "@/components/HigherLower";
import Binder from "@/components/Binder";
import KeyBox from "@/components/KeyBox";
import { useKey } from "@/lib/keystore";
import { getJson } from "@/lib/api";
import { levelOf, useGame } from "@/lib/game";
import { powerOf, statsOf } from "@/lib/power";
import { CHAINS, type Blip, type Chain, type Macro, type Wrapped } from "@/lib/types";

interface Status { hasKey: boolean; hasNvidia: boolean; demoForced: boolean }
type Mode = "radar" | "duel" | "hunter" | "hol" | "binder";
const MODES: [Mode, string][] = [["radar", "Radar"], ["duel", "Duel"], ["hunter", "Trap Hunter"], ["hol", "Higher or Lower"], ["binder", "Binder"]];

export default function Scout() {
  const [chain, setChain] = useState<Chain>("solana");
  const [sel, setSel] = useState<Blip | null>(null);
  const [forceDemo, setForceDemo] = useState(false);
  const [mode, setMode] = useState<Mode>("radar");
  const [duelPreset, setDuelPreset] = useState<Blip | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); useKey.getState().hydrate(); }, []);
  const keyId = useKey((s) => s.masked);

  const dq = forceDemo ? "&demo=1" : "";
  const status = useQuery({ queryKey: ["status"], queryFn: () => getJson<Status>("/api/status") });
  const blips = useQuery({ queryKey: ["blips", chain, forceDemo, keyId], queryFn: () => getJson<Wrapped<Blip[]>>(`/api/blips?chain=${chain}${dq}`), refetchInterval: 30000, placeholderData: keepPreviousData });
  const macro = useQuery({ queryKey: ["macro", forceDemo, keyId], queryFn: () => getJson<Wrapped<Macro>>(`/api/macro?x=1${dq}`), refetchInterval: 300000 });
  const list = useMemo(() => blips.data?.data ?? [], [blips.data]);
  const ranked = useMemo(() => [...list].sort((a, b) => powerOf(statsOf(b)) - powerOf(statsOf(a))), [list]);
  const radarList = useMemo(() => ranked.slice(0, 30), [ranked]);
  const chips = radarList.slice(0, 14);
  const live = blips.data?.source === "live";

  const xp = useGame((s) => s.xp);
  const watch = useGame((s) => s.watch);
  const lv = levelOf(xp);
  const pickChain = (c: Chain) => { setChain(c); setSel(null); };
  const fromWatch = (w: (typeof watch)[number]) => { setChain(w.chain); setSel({ id: w.id, chain: w.chain, address: w.address, symbol: w.symbol, name: w.symbol, liquidityUsd: 0, volume24h: 0, marketCap: null, change24h: 0, buyRatio: 0.5, ageHours: null }); };

  return (
    <div className="app">
      <header className="top">
        <span className="top-label">Pick a chain</span>
        <div className="chains" role="group" aria-label="Chain">
          {CHAINS.map((c) => <button key={c.id} className="chip" aria-pressed={chain === c.id} onClick={() => pickChain(c.id)}>{c.label}</button>)}
        </div>
      </header>

      <div className="meta">
        <Sky macro={macro.data?.data} />
        {mounted && (
          <div className="level" title="Scout XP">
            <b>Level {lv.lvl}</b>
            <span className="meter-bar"><motion.i className="fill mint" animate={{ width: `${Math.round(lv.pct * 100)}%` }} /></span>
          </div>
        )}
      </div>

      <KeyBox />

      <nav className="tabs" aria-label="Game modes">
        {MODES.map(([id, label]) => <button key={id} className="chip" aria-pressed={mode === id} onClick={() => setMode(id)}>{label}</button>)}
      </nav>

      {mode === "radar" && (
      <div className="grid">
        <section className="stage" aria-label="Radar">
          <Radar blips={radarList} selectedId={sel?.id ?? null} onSelect={setSel} />
          <div className="status-row">
            <span className={`pill ${live ? "live" : "demo"}`}>{blips.isLoading ? "Scanning…" : `Tokens: ${live ? "live" : "demo"}`}</span>
            <span className={`pill ${macro.data?.source === "live" ? "live" : "demo"}`}>Mood: {macro.data?.source === "live" ? "live" : "demo"}</span>
            <button className="chip small" aria-pressed={forceDemo} onClick={() => setForceDemo((v) => !v)}>Use demo data</button>
          </div>
          {!live && !blips.isLoading && !forceDemo && <p className="note">{/plan|subscription/i.test(blips.data?.note ?? "") ? "Live tokens need a CMC plan with DEX access, so the radar is showing demo tokens. Open the key box above to test a key." : status.data && !status.data.hasKey && !keyId ? "No CMC key is set on this site, so you are seeing demo data. Paste your own key above to go live." : blips.data?.note ? "Live token data is unavailable right now, so the radar is showing demo tokens." : ""}</p>}
          <div className="tokens" role="list" aria-label="Tokens on the radar">
            {chips.map((b) => <button key={b.id} role="listitem" className="chip small" aria-pressed={sel?.id === b.id} onClick={() => setSel(b)}>{b.symbol}</button>)}
          </div>
          {watch.length > 0 && (
            <div className="tokens" aria-label="Watchlist">
              <small>Watchlist</small>
              {watch.map((w) => <button key={w.id} className="chip small" onClick={() => fromWatch(w)}>{w.symbol}</button>)}
            </div>
          )}
        </section>

        <div className="side">
          <AnimatePresence mode="wait">
            {sel ? (
              <motion.div key={sel.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
                <ThreatCard blip={sel} demo={forceDemo} onDuel={(b) => { setDuelPreset(b); setMode("duel"); }} />
              </motion.div>
            ) : (
              <motion.section key="intro" className="sheet intro" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <h2>Tap a blip to inspect it</h2>
                <ul>
                  <li><i className="dot mint" /> Leans buying <i className="dot coral" /> Leans selling <i className="dot butter" /> Even</li>
                  <li>Stronger tokens are bigger characters with more armor, wings and crowns. Closer to the center means newer.</li>
                  <li>Strength is not safety: gate rank runs from E (calm) to S (deadly). Spotting an A or S gate earns bonus XP.</li>
                </ul>
              </motion.section>
            )}
          </AnimatePresence>
          <AgentDock blip={sel} demo={forceDemo} />
        </div>
      </div>
      )}
      {mode === "duel" && <Duel blips={ranked} demo={forceDemo} preset={duelPreset} />}
      {mode === "hunter" && <Hunter blips={ranked} demo={forceDemo} />}
      {mode === "hol" && <HigherLower blips={ranked} />}
      {mode === "binder" && <Binder onOpen={(b) => { setChain(b.chain); setSel(b); setMode("radar"); }} />}
      <CallLog />
      <p className="fine">Data from the CoinMarketCap API. Games and scores are not predictions or financial advice.</p>
    </div>
  );
}
