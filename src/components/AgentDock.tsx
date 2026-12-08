"use client";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { postJson } from "@/lib/api";
import type { AgentId, AgentResult, Blip } from "@/lib/types";

const AGENTS: { id: AgentId; name: string; hint: string }[] = [
  { id: "rug", name: "Rug Inspector", hint: "Explains the security scan" },
  { id: "whale", name: "Whale Tracker", hint: "Reads buy and sell flow" },
  { id: "macro", name: "Macro Navigator", hint: "Checks the market mood" },
];

export default function AgentDock({ blip, demo }: { blip: Blip | null; demo: boolean }) {
  const [active, setActive] = useState<AgentId | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const m = useMutation({
    mutationFn: (id: AgentId) => postJson<AgentResult>("/api/agent", { agent: id, chain: blip?.chain ?? "solana", address: blip?.address ?? "", symbol: blip?.symbol ?? "", liq: blip?.liquidityUsd ?? 0, demo }),
  });
  const run = (id: AgentId) => {
    setActive(id);
    if (id !== "macro" && !blip) { setMsg("Pick a token on the radar first."); return; }
    setMsg(null); m.mutate(id);
  };
  const r = m.data && m.data.agent === active ? m.data : null;

  return (
    <section className="sheet dock" aria-label="Scout squad">
      <h3>Scout squad</h3>
      <div className="agents">
        {AGENTS.map((a) => (
          <button key={a.id} className="agent" aria-pressed={active === a.id} onClick={() => run(a.id)}>
            <b>{a.name}</b><small>{a.hint}</small>
          </button>
        ))}
      </div>
      {msg && <p className="note">{msg}</p>}
      {m.isPending && !msg && <p className="note" aria-busy="true">Thinking…</p>}
      {m.isError && <p className="note">The agent couldn't answer. Try again.</p>}
      {r && !msg && (
        <div className={`bubble mood-${r.mood}`}>
          <p className="verdict">{r.verdict}</p>
          {r.bullets.length > 0 && <ul>{r.bullets.map((b) => <li key={b}>{b}</li>)}</ul>}
          <details>
            <summary>{r.calls.length} CMC {r.calls.length === 1 ? "call" : "calls"} · {r.model}</summary>
            <ul className="calls">
              {r.calls.map((c, i) => <li key={i}>{c.method} {c.path.split("?")[0]} · {c.status}{c.cached ? " · cached" : ""} · {c.ms}ms</li>)}
              {r.calls.length === 0 && <li>Demo data, no live calls</li>}
            </ul>
          </details>
        </div>
      )}
    </section>
  );
}
