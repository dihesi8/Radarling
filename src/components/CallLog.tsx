"use client";
import { useQuery } from "@tanstack/react-query";
import { getJson } from "@/lib/api";
import { useKey } from "@/lib/keystore";
import type { CallLog as Call } from "@/lib/types";

export default function CallLog() {
  const keyId = useKey((s) => s.masked);
  const q = useQuery({ queryKey: ["calls", keyId], queryFn: () => getJson<Call[]>("/api/calls"), refetchInterval: 8000 });
  const rows = q.data ?? [];
  return (
    <details className="log">
      <summary>Live CMC call log ({rows.length})</summary>
      <ul className="calls">
        {rows.slice(0, 12).map((c, i) => <li key={i}>{new Date(c.t).toLocaleTimeString()} · {c.method} {c.path.split("?")[0]} · {c.status}{c.cached ? " · cached" : ""} · {c.ms}ms</li>)}
        {rows.length === 0 && <li>No live calls yet. Add a CMC key to see them here.</li>}
      </ul>
    </details>
  );
}
