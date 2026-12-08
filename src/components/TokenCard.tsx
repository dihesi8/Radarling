"use client";
import type { CSSProperties } from "react";
import Character from "./Character";
import { assess } from "@/lib/danger";
import { money } from "@/lib/format";
import { statsOf, tierFor } from "@/lib/power";
import { TIERS } from "@/lib/sprite";
import type { Blip, Threat } from "@/lib/types";

const CHAIN = { solana: { label: "Solana", orb: "SOL" }, base: { label: "Base", orb: "BASE" }, bsc: { label: "BNB Chain", orb: "BNB" } } as const;

interface Props { blip: Blip; threat?: Threat | null; size?: "md" | "sm"; mystery?: boolean; hideStats?: boolean; badge?: { text: string; tone: "mint" | "butter" | "coral" }; selected?: boolean }

/** Sci-fi trading card: tier sets the frame colour, stars and holo shine; stats come from real CMC data. */
export default function TokenCard({ blip, threat, size = "md", mystery, hideStats, badge, selected }: Props) {
  const st = statsOf(blip, threat);
  const tier = tierFor(blip); // tier = market strength; the gate rank shows danger
  const T = TIERS[tier - 1];
  const d = threat ? assess(threat) : null;
  const effect = mystery ? "Intel hidden. Is this the trap?" : d ? (d.reasons.length ? `${d.reasons.join(". ")}.` : "No warning signs found.") : "Scanning this token…";
  const c = CHAIN[blip.chain];
  return (
    <div className={`tcard t${tier} ${size}${selected ? " sel" : ""}`} style={{ "--tc": T.color } as CSSProperties} aria-label={`${blip.symbol}, ${T.name}, attack (market cap) ${money(st.mcap)}, defense (liquidity) ${money(st.liq)}, health (volume) ${money(st.vol)}`}>
      <div className="tc-head"><b>{blip.symbol}</b><span className={`orb ${blip.chain}`}>{c.orb}</span></div>
      <div className="tc-stars" aria-hidden="true">{"★".repeat(tier)}</div>
      <div className="tc-art"><Character seed={blip.address} tier={tier} className="tc-img" />{badge && <span className={`tc-badge ${badge.tone}`}>{badge.text}</span>}</div>
      <div className="tc-type"><span>{T.name} · {c.label}</span>{d && <em className={`gate rank-${d.rank}`}>Gate {d.rank}</em>}</div>
      <p className="tc-effect">{effect}</p>
      <div className="tc-stats">
        {([["ATK", "MCap", st.mcap, st.estMcap], ["DEF", "Liq", st.liq, false], ["HP", "Vol", st.vol, false]] as const).map(([k, l, v, est]) => (
          <span key={k}><small>{k}<i> · {l}</i></small><b>{hideStats ? "?" : `${money(v)}${est ? "~" : ""}`}</b></span>
        ))}
      </div>
      {badge && <div className={`tc-badge ${badge.tone}`}>{badge.text}</div>}
    </div>
  );
}
