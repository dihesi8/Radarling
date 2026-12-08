export const NAME = "Radarlings";
export const TAGLINE = "Scout new tokens. Dodge the traps.";
export const DESCRIPTION = "Every new token on Solana, Base and BNB Chain becomes a sci-fi character on a live radar. Open its trading card, check its danger score, and duel two tokens to see which looks stronger to watch. Powered by the CoinMarketCap API.";
export const SITE =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
