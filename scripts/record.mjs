// Record live responses (already normalised by the app) into fixtures/recorded.json for demo mode.
// Usage: start the app with a CMC key (npm run dev), then: npm run record
import fs from "node:fs";
const BASE = process.env.APP_URL || "http://localhost:3000";
const get = async (p) => (await fetch(BASE + p)).json();
const out = { macro: undefined, blips: {}, threats: {}, swaps: {} };
const m = await get("/api/macro");
if (m.source === "live") out.macro = m.data; else console.log("Macro is not live, skipping.");
for (const chain of ["solana", "base", "bsc"]) {
  const b = await get(`/api/blips?chain=${chain}`);
  if (b.source !== "live") { console.log(`${chain}: not live, skipping.`); continue; }
  out.blips[chain] = b.data;
  for (const x of [...b.data].sort((a, c) => c.liquidityUsd - a.liquidityUsd).slice(0, 6)) {
    const q = `chain=${chain}&address=${encodeURIComponent(x.address)}&sym=${encodeURIComponent(x.symbol)}&liq=${Math.round(x.liquidityUsd)}`;
    const t = await get(`/api/token?${q}`); if (t.source === "live") out.threats[x.id] = t.data;
    const s = await get(`/api/swaps?${q}`); if (s.source === "live") out.swaps[x.id] = s.data;
  }
  console.log(`${chain}: recorded ${out.blips[chain].length} blips`);
}
fs.writeFileSync("fixtures/recorded.json", JSON.stringify(out, null, 1));
console.log("Wrote fixtures/recorded.json. Commit it so demo mode shows real data after your plan reverts.");
