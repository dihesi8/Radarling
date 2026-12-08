"use client";
import { useState } from "react";
import { useKey } from "@/lib/keystore";

type Status = "ok" | "plan" | "fail" | "skipped";
interface Res { id: string; label: string; feature: string; status: Status; detail?: string }
interface Test { valid: boolean; level?: "full" | "partial" | "none"; message: string; results: Res[] }
const MARK: Record<Status, string> = { ok: "✓", plan: "–", fail: "✕", skipped: "·" };

/** Paste a CoinMarketCap key, see exactly which features it unlocks, then use it for live data. */
export default function KeyBox() {
  const { key, masked, remember, use, clear } = useKey();
  const [input, setInput] = useState("");
  const [rem, setRem] = useState(false);
  const [busy, setBusy] = useState(false);
  const [test, setTest] = useState<Test | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const run = async (k: string) => {
    setBusy(true); setErr(null); setTest(null);
    try {
      const r = await fetch("/api/key/test", { method: "POST", headers: { "x-cmc-key": k } });
      const j = await r.json();
      if (!r.ok) setErr(j.error ?? "The test failed. Try again."); else setTest(j);
    } catch { setErr("Could not run the test. Check your connection."); }
    setBusy(false);
  };
  const apply = () => { use(input.trim(), rem); setInput(""); setTest(null); };

  return (
    <details className="panel keybox">
      <summary>{key ? `Using your CMC key ${masked}` : "Test or use your own CoinMarketCap API key"}</summary>
      <p className="note">Paste a key to see live data. It is sent only to this app's server to call CoinMarketCap, is never saved or logged there, and stays in this browser tab unless you tick Remember.</p>

      {key ? (
        <div className="btnrow left">
          <button className="chip" disabled={busy} onClick={() => run(key)}>{busy ? "Testing…" : "Re-test key"}</button>
          <button className="chip" onClick={() => { clear(); setTest(null); }}>Remove key</button>
        </div>
      ) : (
        <>
          <label className="keyfield">
            <span>CMC API key</span>
            <input type="password" autoComplete="off" spellCheck={false} placeholder="Paste your key here" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && input.trim()) run(input.trim()); }} />
          </label>
          <label className="remember"><input type="checkbox" checked={rem} onChange={(e) => setRem(e.target.checked)} /> Remember on this device</label>
          <div className="btnrow left">
            <button className="chip primary" disabled={busy || input.trim().length < 16} onClick={() => run(input.trim())}>{busy ? "Testing…" : "Test key"}</button>
            {test?.valid && test.level !== "none" && <button className="chip" onClick={apply}>Use this key</button>}
            <a className="chip" href="https://coinmarketcap.com/api/" target="_blank" rel="noopener noreferrer">Get a key</a>
          </div>
        </>
      )}

      {err && <p className="note warn" role="alert">{err}</p>}
      {test && (
        <div aria-live="polite">
          <p className={`verdict${test.valid ? "" : " warn"}`}>{test.message}</p>
          {test.results.length > 0 && (
            <ul className="checks">
              {test.results.map((r) => (
                <li key={r.id} className={r.status}>
                  <span className="ck" aria-label={r.status}>{MARK[r.status]}</span>
                  <span><b>{r.label}</b> <small>{r.feature}{r.detail ? ` · ${r.detail}` : ""}</small></span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </details>
  );
}
