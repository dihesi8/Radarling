"use client";
import { useEffect, useMemo, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { motion } from "framer-motion";
import Character from "./Character";
import TokenCard from "./TokenCard";
import { assess, rankIdx } from "@/lib/danger";
import { money } from "@/lib/format";
import { powerOf, simulate, statsOf, tierFor } from "@/lib/power";
import { threatQ } from "@/lib/queries";
import type { Blip } from "@/lib/types";

type Fx = { from: "A" | "B"; dmg: number; crit: boolean; n: number };
const STAT_TEXT = { atk: "Bigger market cap", def: "Deeper liquidity", hp: "More trading volume", spd: "Fresher launch" } as const;

export default function Duel({ blips, demo, preset }: { blips: Blip[]; demo: boolean; preset: Blip | null }) {
  const [a, setA] = useState<Blip | null>(null);
  const [b, setB] = useState<Blip | null>(null);
  const [phase, setPhase] = useState<"pick" | "fight" | "done">("pick");
  const [step, setStep] = useState(0);
  const [fx, setFx] = useState<Fx | null>(null);
  useEffect(() => { if (preset) { setA(preset); setPhase("pick"); } }, [preset]);

  const [qa, qb] = useQueries({ queries: [threatQ(a, demo), threatQ(b, demo)] });
  const ta = qa.data?.data ?? null, tb = qb.data?.data ?? null;
  const sa = a ? statsOf(a, ta) : null, sb = b ? statsOf(b, tb) : null;
  const battle = useMemo(() => (a && b && ta && tb ? simulate({ seed: a.id, s: statsOf(a, ta) }, { seed: b.id, s: statsOf(b, tb) }) : null), [a, b, ta, tb]);

  const pick = (x: Blip) => {
    if (phase !== "pick") return;
    if (a?.id === x.id) return setA(null);
    if (b?.id === x.id) return setB(null);
    if (!a) setA(x); else if (!b) setB(x); else setB(x);
  };
  const start = () => { setStep(0); setFx(null); setPhase("fight"); };
  const reset = () => { setPhase("pick"); setStep(0); setFx(null); };

  useEffect(() => {
    if (phase !== "fight" || !battle) return;
    if (step >= battle.hits.length) { const t = setTimeout(() => setPhase("done"), 700); return () => clearTimeout(t); }
    const t = setTimeout(() => { setFx({ ...battle.hits[step], n: step }); setStep((s) => s + 1); }, step === 0 ? 600 : 1000);
    return () => clearTimeout(t);
  }, [phase, step, battle]);

  const hp = (side: "A" | "B") => {
    if (!battle) return 100;
    const max = side === "A" ? battle.maxA : battle.maxB;
    const cur = step > 0 ? battle.hits[step - 1][side === "A" ? "hpA" : "hpB"] : max;
    return Math.round((cur / max) * 100);
  };
  const hpColor = (v: number) => (v < 30 ? "#FF7A6B" : v < 60 ? "#FFD479" : "#7CE3B2");
  const tierA = a ? tierFor(a) : 1, tierB = b ? tierFor(b) : 1;
  const inArena = phase !== "pick" && a && b && battle;

  const winner = battle?.winner === "A" ? a : battle?.winner === "B" ? b : null;
  const wStats = battle?.winner === "A" ? sa : sb;
  const lStats = battle?.winner === "A" ? sb : sa;
  const why = winner && wStats && lStats
    ? (["hp", "atk", "def", "spd"] as const).map((k) => ({ k, diff: wStats[k] - lStats[k] })).filter((x) => x.diff > 0).sort((x, y) => y.diff - x.diff).slice(0, 2).map((x) => STAT_TEXT[x.k])
    : [];
  const da = ta ? assess(ta) : null, db = tb ? assess(tb) : null;
  const dw = battle?.winner === "A" ? da : db, dl = battle?.winner === "A" ? db : da;
  const risky = dw ? rankIdx(dw.rank) >= 4 : false;
  const riskier = dw && dl && !risky ? dw.score - dl.score >= 25 : false;
  const ranked = [...blips].sort((x, y) => powerOf(statsOf(y)) - powerOf(statsOf(x)));

  return (
    <section className="panel" aria-label="Duel">
      <h2>Duel</h2>
      <p className="note">Pick two tokens. They fight with stats from real data to show which looks stronger to watch.</p>

      {!inArena && (
        <>
          <div className="duel-slots">
            {a ? <button className="slotbtn" onClick={() => setA(null)} aria-label={`Remove ${a.symbol}`}><TokenCard blip={a} threat={ta} size="sm" /></button> : <div className="slot">Pick fighter A</div>}
            <span className="vs-mark">VS</span>
            {b ? <button className="slotbtn" onClick={() => setB(null)} aria-label={`Remove ${b.symbol}`}><TokenCard blip={b} threat={tb} size="sm" /></button> : <div className="slot">Pick fighter B</div>}
          </div>
          <div className="tokens" role="list" aria-label="Fighters">
            {ranked.slice(0, 24).map((x) => <button key={x.id} role="listitem" className="chip small" aria-pressed={a?.id === x.id || b?.id === x.id} onClick={() => pick(x)}>{x.symbol}</button>)}
          </div>
          <div className="btnrow"><button className="chip primary" disabled={!battle} onClick={start}>{a && b && !battle ? "Scanning fighters…" : "Start duel"}</button></div>
        </>
      )}

      {inArena && (
        <>
          <div className="arena">
            {([["A", a, tierA], ["B", b, tierB]] as const).map(([side, tok, tier]) => {
              const v = hp(side);
              const hitMe = fx && fx.from !== side, hitting = fx && fx.from === side;
              return (
                <div key={side} className={`fighter ${side === "B" ? "b" : ""}${phase === "done" && battle.winner !== "draw" ? (battle.winner === side ? " win" : " lose") : ""}`}>
                  <div className="hp"><span>{tok.symbol}</span><i><motion.b animate={{ width: `${v}%`, backgroundColor: hpColor(v) }} transition={{ duration: 0.4 }} /></i></div>
                  <motion.div key={`${side}${fx?.n}`} className="sprite"
                    animate={hitting ? { x: side === "A" ? [0, 70, 0] : [0, -70, 0] } : hitMe ? { x: [0, -8, 8, -5, 0], filter: ["brightness(1)", "brightness(2.4)", "brightness(1)"] } : { x: 0 }}
                    transition={{ duration: 0.5 }}>
                    <Character seed={tok.address} tier={tier} size={110} />
                  </motion.div>
                  {hitMe && fx && <motion.span key={`d${fx.n}`} className={`dmg${fx.crit ? " crit" : ""}`} initial={{ y: 0, opacity: 1 }} animate={{ y: -44, opacity: 0 }} transition={{ duration: 0.9 }}>{fx.crit ? "CRIT " : ""}-{fx.dmg}</motion.span>}
                </div>
              );
            })}
          </div>
          {phase === "fight" && <div className="btnrow"><button className="chip small" onClick={() => setStep(battle.hits.length)}>Skip</button></div>}
          {phase === "done" && (
            <motion.div className="result" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <h3>{winner ? `${winner.symbol} wins` : "Too close to call"}</h3>
              <p className="verdict">{winner ? `${winner.symbol} looks stronger to watch right now.` : "Both tokens are evenly matched right now."}</p>
              {why.length > 0 && <ul>{why.map((w) => <li key={w}>{w}</li>)}</ul>}
              {sa && sb && ([["atk", "ATK · Market cap", (x: typeof sa) => `${money(x.mcap)}${x.estMcap ? "~" : ""}`], ["def", "DEF · Liquidity", (x: typeof sa) => money(x.liq)], ["hp", "HP · Volume", (x: typeof sa) => money(x.vol)], ["spd", "SPD · Freshness", (x: typeof sa) => String(x.spd)]] as const).map(([k, label, fmt]) => (
                <div className="vsrow" key={k}>
                  <span className={sa[k] > sb[k] ? "win" : ""}>{fmt(sa)}</span>
                  <small>{label}</small>
                  <span className={sb[k] > sa[k] ? "win" : ""}>{fmt(sb)}</span>
                </div>
              ))}
              {da && db && (
                <div className="vsrow">
                  <span className={da.score < db.score ? "win" : ""}>Gate {da.rank}</span>
                  <small>Danger (lower is safer)</small>
                  <span className={db.score < da.score ? "win" : ""}>Gate {db.rank}</span>
                </div>
              )}
              {risky && <p className="note warn">Even the winner has a high-risk gate. Check its security flags before anything else.</p>}
              {riskier && <p className="note warn">Stronger on market data, but riskier: check its gate rank before you trust it.</p>}
              <p className="note">A game result from current data. Not a price prediction or financial advice.</p>
              <div className="btnrow"><button className="chip" onClick={start}>Rematch</button><button className="chip primary" onClick={reset}>New duel</button></div>
            </motion.div>
          )}
        </>
      )}
    </section>
  );
}
