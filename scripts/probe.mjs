// Probe the CMC endpoints this app uses, with YOUR key. Shows which return data and which are plan-gated.
// Usage: npm run probe [solana|base|bsc]   (reads CMC_API_KEY from env or .env.local)
import fs from "node:fs";
try {
  for (const l of fs.readFileSync(".env.local", "utf8").split("\n")) {
    const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {}
const KEY = process.env.CMC_API_KEY;
if (!KEY) { console.error("Set CMC_API_KEY in .env.local first."); process.exit(1); }
const CHAIN = process.argv[2] || "solana";
const BASE = "https://pro-api.coinmarketcap.com";
fs.mkdirSync("fixtures/raw", { recursive: true });
const tally = { OK: 0, PLAN: 0, FAIL: 0 };

async function hit(name, method, path, { query, body } = {}) {
  const qs = query ? "?" + new URLSearchParams(query) : "";
  const t = Date.now();
  let status = 0, json = null, err = "";
  try {
    const r = await fetch(BASE + path + qs, { method, headers: { "X-CMC_PRO_API_KEY": KEY, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    status = r.status; json = await r.json().catch(() => null); err = json?.status?.error_message || "";
  } catch (e) { err = String(e); }
  const plan = /plan|subscription|upgrade/i.test(err) || status === 403;
  const v = status === 200 ? "OK" : plan ? "PLAN" : "FAIL";
  tally[v]++;
  console.log(`${v.padEnd(5)} ${String(status).padEnd(4)} ${String(Date.now() - t).padStart(5)}ms  ${method} ${path}${err ? "  -> " + err.slice(0, 100) : ""}`);
  if (json) fs.writeFileSync(`fixtures/raw/${name}.json`, JSON.stringify(json, null, 1).slice(0, 40000));
  return { status, json };
}
function findAddr(o, d = 0) {
  if (!o || typeof o !== "object" || d > 6) return null;
  for (const k of ["contract_address", "contractAddress", "address", "token_address"]) if (typeof o[k] === "string" && o[k].length > 20) return o[k];
  for (const v of Object.values(o)) { const r = findAddr(v, d + 1); if (r) return r; }
  return null;
}

console.log(`Probing CMC on "${CHAIN}"\n`);
await hit("platform_list", "GET", "/v1/dex/platform/list");
await hit("fear_greed", "GET", "/v3/fear-and-greed/latest");
await hit("altcoin_season", "GET", "/v1/altcoin-season-index/latest");
await hit("community_trending_token", "GET", "/v1/community/trending/token");

let address = null;
const variants = [{ network_slug: CHAIN, limit: 10 }, { network_slug: CHAIN, page: 1, limit: 10 }, { network_slug: CHAIN }];
for (const [name, path] of [["new_list", "/v1/dex/new/list"], ["trending_list", "/v1/dex/tokens/trending/list"], ["meme_list", "/v1/dex/meme/list"], ["gainer_loser", "/v1/dex/gainer-loser/list"]]) {
  for (const body of variants) {
    const { status, json } = await hit(name, "POST", path, { body });
    if (status === 200) { address ||= findAddr(json); break; }
  }
}
if (!address) { console.log("\nNo token address found in discovery responses. Check fixtures/raw/*.json."); }
else {
  console.log(`\nUsing token ${address}\n`);
  const q = { network_slug: CHAIN, contract_address: address };
  await hit("security_detail", "GET", "/v1/dex/security/detail", { query: q });
  await hit("token", "GET", "/v1/dex/token", { query: q });
  await hit("token_pools", "GET", "/v1/dex/token/pools", { query: q });
  await hit("transactions", "GET", "/v1/dex/tokens/transactions", { query: { ...q, limit: 20 } });
  await hit("holders_tag_count", "GET", "/v1/dex/holders/tag_count", { query: q });
  await hit("holders_trend", "GET", "/v1/dex/holders/trend/list", { query: q });
  await hit("holders_list", "GET", "/v1/dex/holders/list", { query: q });
  await hit("pairs_quotes", "GET", "/v4/dex/pairs/quotes/latest", { query: { ...q, aux: "holders,security_scan,buy_tax,sell_tax" } });
}
console.log(`\nSummary: ${tally.OK} ok, ${tally.PLAN} plan-gated, ${tally.FAIL} failed.`);
console.log("Raw responses are in fixtures/raw/. If a mapper in src/lib/normalize.ts looks wrong, share those files.");
