"use client";
import { useEffect, useRef, useState } from "react";
import TokenCard from "./TokenCard";
import { money } from "@/lib/format";
import { useGame } from "@/lib/game";
import type { Blip } from "@/lib/types";

const METRICS = [{ key: "liquidityUsd", label: "liquidity" }, { key: "volume24h", label: "24h volume" }] as const;
type Metric = (typeof METRICS)[number];
const rand = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

function newPair(blips: Blip[], keep?: Blip): { a: Blip; b: Blip; m: Metric } | null {
  for (let i = 0; i < 40; i++) {
    const a = keep ?? rand(blips), b = rand(blips), m = rand(METRICS);
    const x = a[m.key], y = b[m.key];
    if (a.id !== b.id && Math.abs(x - y) / Math.max(x, y, 1) > 0.08) return { a, b, m };
  }
  return null;
}

export default function HigherLower({ blips }: { blips: Blip[] }) {
  const addXp = useGame((s) => s.addXp);
  const best = useGame((s) => s.best.hol);
  const setBest = useGame((s) => s.setBest);
  const [pair, setPair] = useState<{ a: Blip; b: Blip; m: Metric } | null>(null);
  const [phase, setPhase] = useState<"idle" | "guess" | "right" | "over">("idle");
  const [streak, setStreak] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);

  const begin = () => { const p = newPair(blips); if (!p) return; setStreak(0); setPair(p); setPhase("guess"); };
  const guess = (higher: boolean) => {
    if (!pair || phase !== "guess") return;
    const truth = pair.b[pair.m.key] > pair.a[pair.m.key];
    if (truth === higher) {
      const n = streak + 1;
      setStreak(n); setBest("hol", n); addXp(10); setPhase("right");
      timer.current = setTimeout(() => { const p = newPair(blips, pair.b); if (p) { setPair(p); setPhase("guess"); } else setPhase("over"); }, 1300);
    } else { setBest("hol", streak); setPhase("over"); }
  };

  return (
    <section className="panel" aria-label="Higher or Lower">
      <h2>Higher or Lower</h2>
      {blips.length < 4 && <p className="note">Not enough tokens on the radar yet. Try another chain.</p>}
      {phase === "idle" && blips.length >= 4 && (
        <>
          <p className="note">Is the hidden token's value higher or lower than the first? Build a streak. Best streak: {best}.</p>
          <div className="btnrow"><button className="chip primary" onClick={begin}>Start</button></div>
        </>
      )}
      {pair && phase !== "idle" && (
        <>
          <p className="note">Streak {streak} · Compare {pair.m.label}</p>
          <div className="hol">
            <div><TokenCard blip={pair.a} size="sm" hideStats /><p className="big">{money(pair.a[pair.m.key])}</p></div>
            <div><TokenCard blip={pair.b} size="sm" hideStats /><p className="big">{phase === "guess" ? "?" : money(pair.b[pair.m.key])}</p></div>
          </div>
          {phase === "guess" && <div className="btnrow"><button className="chip" onClick={() => guess(true)}>Higher</button><button className="chip" onClick={() => guess(false)}>Lower</button></div>}
          {phase === "right" && <p className="verdict">Correct! Next token coming up.</p>}
          {phase === "over" && (
            <>
              <p className="verdict">Wrong. Final streak: {streak}. Best: {Math.max(best, streak)}.</p>
              <div className="btnrow"><button className="chip primary" onClick={begin}>Play again</button></div>
            </>
          )}
        </>
      )}
    </section>
  );
}
