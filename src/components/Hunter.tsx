"use client";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import TokenCard from "./TokenCard";
import { assess, type Rank } from "@/lib/danger";
import { useGame } from "@/lib/game";
import { threatQ } from "@/lib/queries";
import type { Blip, Threat } from "@/lib/types";

const ROUNDS = 5;
type Intel = Record<string, { score: number; rank: Rank; threat: Threat }>;

export default function Hunter({ blips, demo }: { blips: Blip[]; demo: boolean }) {
  const qc = useQueryClient();
  const addXp = useGame((s) => s.addXp);
  const best = useGame((s) => s.best.hunter);
  const setBest = useGame((s) => s.setBest);
  const [phase, setPhase] = useState<"idle" | "guess" | "reveal" | "end">("idle");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [cards, setCards] = useState<Blip[]>([]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [intel, setIntel] = useState<Intel | null>(null);
  const [failed, setFailed] = useState(false);
  const scoreRef = useRef(0);

  const deal = (r: number) => {
    const pool = [...blips].sort(() => Math.random() - 0.5).slice(0, 3);
    setCards(pool); setChosen(null); setIntel(null); setFailed(false); setRound(r); setPhase("guess");
  };
  const begin = () => { scoreRef.current = 0; setScore(0); setStreak(0); deal(0); };

  const choose = async (id: string) => {
    if (phase !== "guess") return;
    setChosen(id); setPhase("reveal");
    try {
      const res = await Promise.all(cards.map((c) => qc.fetchQuery(threatQ(c, demo))));
      const map: Intel = {};
      cards.forEach((c, i) => { const d = assess(res[i].data); map[c.id] = { score: d.score, rank: d.rank, threat: res[i].data }; });
      setIntel(map);
      const trap = cards.reduce((m, c) => (map[c.id].score > map[m.id].score ? c : m), cards[0]);
      if (trap.id === id) { scoreRef.current += 1; setScore(scoreRef.current); addXp(20 + streak * 5); setStreak(streak + 1); } else setStreak(0);
    } catch { setFailed(true); }
  };
  const next = () => {
    if (round + 1 >= ROUNDS) { setBest("hunter", scoreRef.current); setPhase("end"); } else deal(round + 1);
  };

  const trapId = intel ? cards.reduce((m, c) => (intel[c.id].score > intel[m.id].score ? c : m), cards[0]).id : null;
  const tone = (s: number) => (s < 30 ? "mint" : s < 60 ? "butter" : "coral");

  return (
    <section className="panel" aria-label="Trap Hunter">
      <h2>Trap Hunter</h2>
      {blips.length < 3 && <p className="note">Not enough tokens on the radar yet. Try another chain.</p>}
      {phase === "idle" && blips.length >= 3 && (
        <>
          <p className="note">Three tokens, one is the most dangerous. Judge by size, liquidity and strength, then pick the trap. Best score: {best}/{ROUNDS}.</p>
          <div className="btnrow"><button className="chip primary" onClick={begin}>Start hunting</button></div>
        </>
      )}
      {(phase === "guess" || phase === "reveal") && (
        <>
          <p className="note">Round {round + 1} of {ROUNDS} · Score {score} · Streak {streak}</p>
          <div className="row3">
            {cards.map((c) => (
              <button key={c.id} className={`pick${chosen === c.id ? " chosen" : ""}${trapId === c.id ? " trap" : ""}`} disabled={phase !== "guess"} onClick={() => choose(c.id)} aria-label={`Pick ${c.symbol} as the trap`}>
                <TokenCard blip={c} size="sm" mystery={!intel} threat={intel?.[c.id]?.threat} badge={intel ? { text: `Danger ${intel[c.id].score}`, tone: tone(intel[c.id].score) } : undefined} />
              </button>
            ))}
          </div>
          {phase === "guess" && <p className="note">Tap the token you think is the trap.</p>}
          {phase === "reveal" && !intel && !failed && <p className="note" aria-busy="true">Scanning all three…</p>}
          {failed && <p className="note">Couldn't scan these tokens. Try the next round.</p>}
          {intel && chosen && (
            <p className="verdict">{trapId === chosen ? "Spotted it! The trap was your pick." : `Missed. The trap was ${cards.find((c) => c.id === trapId)?.symbol}.`}</p>
          )}
          {(intel || failed) && <div className="btnrow"><button className="chip primary" onClick={next}>{round + 1 >= ROUNDS ? "See results" : "Next round"}</button></div>}
        </>
      )}
      {phase === "end" && (
        <>
          <h3>{score} of {ROUNDS} traps spotted</h3>
          <p className="note">Best score: {Math.max(best, score)}/{ROUNDS}. Correct picks earn XP, more with a streak.</p>
          <div className="btnrow"><button className="chip primary" onClick={begin}>Play again</button></div>
        </>
      )}
    </section>
  );
}
