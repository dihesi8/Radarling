// Smoke test for a running app (npm run dev or npm start). Checks demo data end to end on every chain.
//   npm run smoke            (APP_URL defaults to http://localhost:3000)
import process from "node:process";
const BASE = process.env.APP_URL || "http://localhost:3000";
let fails = 0;
const check = (cond, msg) => { console.log(`${cond ? "PASS" : "FAIL"}  ${msg}`); if (!cond) fails++; };
const get = async (p) => { const r = await fetch(BASE + p); return { s: r.status, j: await r.json().catch(() => null) }; };
const post = async (p, b) => { const r = await fetch(BASE + p, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }); return { s: r.status, j: await r.json().catch(() => null) }; };

check((await fetch(BASE)).status === 200, "home page loads");
const st = await get("/api/status"); check(st.s === 200, "/api/status");
const macro = await get("/api/macro?demo=1");
check(macro.j?.source === "demo" && typeof macro.j?.data?.fearGreed === "number", "demo market mood");

for (const chain of ["solana", "base", "bsc"]) {
  const b = await get(`/api/blips?chain=${chain}&demo=1`);
  const list = b.j?.data ?? [];
  check(b.j?.source === "demo" && list.length >= 10, `${chain}: demo radar has ${list.length} tokens`);
  const t = list[0]; if (!t) continue;
  const q = `chain=${chain}&address=${encodeURIComponent(t.address)}&sym=${t.symbol}&liq=${Math.round(t.liquidityUsd)}&demo=1`;
  const th = await get(`/api/token?${q}`);
  check(th.j?.data && Array.isArray(th.j.data.flags) && typeof th.j.data.liquidityUsd === "number", `${chain}: threat scan for ${t.symbol}`);
  const sw = await get(`/api/swaps?${q}`);
  check(Array.isArray(sw.j?.data) && sw.j.data.length > 0, `${chain}: swap feed`);
  for (const agent of ["rug", "whale", "macro"]) {
    const a = await post("/api/agent", { agent, chain, address: t.address, symbol: t.symbol, liq: t.liquidityUsd, demo: true });
    check(a.s === 200 && typeof a.j?.verdict === "string" && a.j.verdict.length > 5, `${chain}: ${agent} agent answers`);
  }
}
const bad = await post("/api/agent", {}); check(bad.s === 400, "bad agent request is rejected");
const noKey = await fetch(BASE + "/api/key/test", { method: "POST" }); check(noKey.status === 400, "key test rejects a missing key");
console.log(fails ? `\n${fails} check(s) failed.` : "\nAll checks passed.");
process.exit(fails ? 1 : 0);
