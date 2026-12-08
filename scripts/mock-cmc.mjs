// A tiny local stand-in for the CoinMarketCap API, for testing key handling and fallbacks offline.
//   node scripts/mock-cmc.mjs            (listens on :4010)
//   CMC_BASE_URL=http://localhost:4010 npm run dev
// Keys: anything containing "full" gets every endpoint, "bad..." is rejected (401),
// any other valid-looking key gets market mood only (DEX endpoints return 403, like a Basic plan).
// Payload shapes here are best guesses, not CMC's real ones: this tests wiring, not field names.
import http from "node:http";

const PORT = Number(process.env.PORT || 4010);
const send = (res, code, obj) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };
const err = (code, msg) => ({ status: { error_code: code, error_message: msg } });
const NAMES = ["MOCKA", "BLIPZ", "NOVA", "ZETA", "KIRA", "PLUMB", "ORBIT", "GLINT", "RUNE", "VOLT", "ASHEN", "TIDAL"];
const tokens = (chain) => NAMES.map((s, i) => ({
  contract_address: `${chain}Mock${String(i).padStart(2, "0")}AbCdEfGhIjKlMnOpQrSt`, symbol: s, name: `${s} Coin`,
  liquidity: 8000 + i * 41000, volume_24h: 5000 + i * 66000, market_cap: 40000 + i * 380000,
  percent_change_24h: (i % 5) * 9 - 14, buy_count_24h: 120 + i * 7, sell_count_24h: 90 + (i % 4) * 30,
  created_at: new Date(Date.now() - (i + 1) * 3 * 3600e3).toISOString(),
}));

http.createServer(async (req, res) => {
  const key = String(req.headers["x-cmc_pro_api_key"] || "");
  const u = new URL(req.url, "http://mock");
  let raw = ""; for await (const c of req) raw += c;
  const body = raw ? JSON.parse(raw) : {};
  console.log(`${req.method} ${u.pathname}${u.search} key=${key.slice(0, 4)}…`);
  if (key.startsWith("bad")) return send(res, 401, err(1001, "This API Key is invalid."));
  const p = u.pathname;
  if (p === "/v1/dex/platform/list") return send(res, 200, { data: [{ id: 1, name: "Solana", network_slug: "solana" }, { id: 2, name: "Base", network_slug: "base" }, { id: 3, name: "BNB Chain", network_slug: "bsc" }] });
  if (p === "/v3/fear-and-greed/latest") return send(res, 200, { data: { value: 34, value_classification: "Fear" } });
  if (p === "/v1/altcoin-season-index/latest") return send(res, 200, { data: { altcoin_index: 41 } });
  if (!key.includes("full")) return send(res, 403, err(1006, "Your API Key subscription plan doesn't support this endpoint."));
  const chain = body.network_slug || u.searchParams.get("network_slug") || "solana";
  if (p === "/v1/dex/new/list") { if (!body.page) return send(res, 400, err(400, "Invalid value for 'page'")); return send(res, 200, { data: tokens(chain).slice(0, 8) }); }
  if (p === "/v1/dex/tokens/trending/list") return send(res, 200, { data: { list: tokens(chain).slice(4) } });
  if (p === "/v1/dex/security/detail") return send(res, 200, { data: { is_honeypot: "0", is_mintable: "1", hidden_owner: "0", is_open_source: "1", buy_tax: "0.02", sell_tax: "0.05" } });
  if (p === "/v1/dex/token") return send(res, 200, { data: { liquidity: 120000, market_cap: 900000 } });
  if (p === "/v1/dex/holders/tag_count") return send(res, 200, { data: [{ tag: "tag_sniper", ratio: 0.06 }, { tag: "tag_dev", ratio: 0.03 }] });
  if (p === "/v1/dex/holders/trend/list") return send(res, 200, { data: { holdingRatioOfTop10: 0.41 } });
  if (p === "/v1/dex/tokens/transactions") return send(res, 200, { data: Array.from({ length: 10 }, (_, i) => ({ type: i % 3 ? "buy" : "sell", amount_usd: 200 + i * 900, maker: `maker${i}`, timestamp: Date.now() - i * 8000 })) });
  send(res, 404, err(404, "Not found"));
}).listen(PORT, () => console.log(`Mock CMC on http://localhost:${PORT}`));
