"use client";
import TokenCard from "./TokenCard";
import { useGame } from "@/lib/game";
import { tierFor } from "@/lib/power";
import { TIERS } from "@/lib/sprite";
import type { Blip } from "@/lib/types";

export default function Binder({ onOpen }: { onOpen: (b: Blip) => void }) {
  const binder = useGame((s) => s.binder);
  const items = Object.values(binder).map((o) => ({ ...o, tier: tierFor(o.blip) })).sort((x, y) => y.tier - x.tier || y.at - x.at);
  const counts = TIERS.map((t, i) => ({ name: t.name, n: items.filter((x) => x.tier === i + 1).length })).reverse();
  return (
    <section className="panel" aria-label="Binder">
      <h2>Binder</h2>
      {items.length === 0 ? (
        <p className="note">Your binder is empty. Open a token on the radar to add its card here.</p>
      ) : (
        <>
          <p className="note">Collected {items.length} · {counts.filter((c) => c.n).map((c) => `${c.n} ${c.name}`).join(", ")}</p>
          <div className="binder">
            {items.map((o) => (
              <button key={o.blip.id} className="pick" onClick={() => onOpen(o.blip)} aria-label={`Open ${o.blip.symbol}`}>
                <TokenCard blip={o.blip} size="sm" badge={{ text: `Gate ${o.rank}`, tone: o.score < 30 ? "mint" : o.score < 60 ? "butter" : "coral" }} />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
