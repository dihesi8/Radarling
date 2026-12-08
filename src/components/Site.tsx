import Character from "./Character";
import Reveal from "./Reveal";
import { NAME, TAGLINE } from "@/lib/brand";
import { TIERS } from "@/lib/sprite";

const LINKS = [["Scout", "#scout"], ["How it works", "#how"], ["Modes", "#modes"], ["Read a card", "#cards"], ["Data", "#data"], ["About", "#about"]] as const;

export function SiteNav() {
  return (
    <header className="sitenav">
      <div className="wrap sitenav-in">
        <a href="#top" className="logo"><Character seed="logo" tier={3} size={28} />{NAME}</a>
        <nav aria-label="Sections">{LINKS.map(([l, h]) => <a key={h} href={h}>{l}</a>)}</nav>
        <a href="#scout" className="chip primary launch">Launch</a>
      </div>
    </header>
  );
}

export function Hero() {
  return (
    <section id="top" className="hero wrap">
      <p className="kicker">Built for the Build with CMC: API Hackathon</p>
      <h1>{NAME}</h1>
      <p className="tagline">{TAGLINE}</p>
      <p className="lede">Every new token on Solana, Base and BNB Chain shows up as a sci-fi character on a live radar. Tap one to see its trading card, its danger score and who really holds it. Then pit two tokens against each other to see which looks stronger to watch.</p>
      <div className="btnrow left"><a href="#scout" className="chip primary big">Start scouting</a><a href="#how" className="chip big">How it works</a></div>
      <div className="hero-line" aria-hidden="true">
        {TIERS.map((t, i) => (
          <div key={t.name} className="hero-char" style={{ animationDelay: `${i * 0.35}s` }}>
            <Character seed={`hero-${i}`} tier={i + 1} />
            <span style={{ color: t.color }}>{t.name}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Head({ kicker, title, lede }: { kicker: string; title: string; lede?: string }) {
  return <Reveal className="sec-head"><p className="kicker">{kicker}</p><h2>{title}</h2>{lede && <p className="lede">{lede}</p>}</Reveal>;
}
export const Section = ({ id, kicker, title, lede, children }: { id: string; kicker: string; title: string; lede?: string; children?: React.ReactNode }) => (
  <section id={id} className="band"><div className="wrap"><Head kicker={kicker} title={title} lede={lede} />{children}</div></section>
);

const STEPS = [
  ["Scan", "The radar pulls new and trending DEX tokens from CoinMarketCap and places each one as a character. Newer tokens sit closer to the center, and a sweeping beam pings them as it passes."],
  ["Inspect", "Tap a character to flip its trading card. A security scan, holder breakdown and live swap feed become a 0 to 100 danger score and a gate rank from E to S."],
  ["Ask", "Three scout agents, the Rug Inspector, Whale Tracker and Macro Navigator, explain what the data means in plain words and show exactly which CMC calls they used."],
  ["Play", "Duel two tokens, hunt traps, chase streaks and fill your binder. Learning to read the data becomes a game instead of a chore."],
] as const;
export const How = () => (
  <Section id="how" kicker="How it works" title="From raw market data to something you can read at a glance">
    <ol className="steps">{STEPS.map(([t, d], i) => <Reveal key={t} delay={i * 0.06}><li><span className="num">{i + 1}</span><h3>{t}</h3><p>{d}</p></li></Reveal>)}</ol>
  </Section>
);

const MODES = [
  ["Radar", "Discover tokens as characters. Size and armor show strength, the ring under their feet shows buying or selling."],
  ["Duel", "Pick two tokens and watch them fight with real stats. The result explains why one looks stronger to watch, and flags it when the winner is risky."],
  ["Trap Hunter", "Three cards, one trap. Judge by strength and liquidity, pick the most dangerous token, then see the scan reveal the truth."],
  ["Higher or Lower", "Is the hidden token's liquidity or volume higher than the first? Build a streak and sharpen your instincts."],
  ["Binder", "Every token you open is collected as a card, sorted by tier. Spot a Gate A or S trap and earn bonus XP."],
] as const;
export const Modes = () => (
  <Section id="modes" kicker="Five ways to play" title="Learn the market by playing with it" lede="Everything runs on live data when it is available, and on recorded real data when it is not.">
    <div className="modegrid">{MODES.map(([t, d], i) => <Reveal key={t} delay={i * 0.05}><article className="modecard"><h3>{t}</h3><p>{d}</p></article></Reveal>)}</div>
  </Section>
);

const RANKS = [["E", "mint", "Calm. No loud alarms."], ["D", "mint", "Small warning signs."], ["C", "butter", "A few warning signs. Go slowly."], ["B", "butter", "Several warning signs."], ["A", "coral", "Heavy warning signs. Likely a trap."], ["S", "coral", "Deadly. Strong signs of a rug or honeypot."]] as const;
export const Cards = () => (
  <Section id="cards" kicker="Read a card" title="Four numbers set a token's power" lede="Each trading card turns market data into game stats. The tier shows how strong a token is. The gate rank shows how dangerous it is.">
    <div className="legend">
      {[["ATK", "Market cap", "How big the project is valued. A bigger number hits harder."], ["DEF", "Liquidity", "How deep the pools are. Deep liquidity absorbs big trades."], ["HP", "24h volume", "How much trading is happening. More activity means more staying power."], ["SPD", "Freshness", "How new the token is. Newer tokens strike first in a duel."]].map(([k, n, d]) => (
        <Reveal key={k}><div className="stat"><b>{k}</b><h3>{n}</h3><p>{d}</p></div></Reveal>
      ))}
    </div>
    <Reveal><div className="tierstrip">{TIERS.map((t, i) => <div key={t.name}><Character seed={`tier-${i}`} tier={i + 1} size={72} /><b style={{ color: t.color }}>{t.name}</b><small>{"★".repeat(i + 1)}</small></div>)}</div></Reveal>
    <Reveal><div className="ranks">{RANKS.map(([r, tone, d]) => <div key={r}><span className={`gate rank-${r} ${tone}`}>Gate {r}</span><small>{d}</small></div>)}</div></Reveal>
    <Reveal><p className="callout"><b>Strong is not safe.</b> A Sovereign can still be a Gate S trap. The danger score weighs security flags, how concentrated the top wallets are, snipers and dev holdings, thin liquidity and sell taxes.</p></Reveal>
  </Section>
);

const DATA = [
  ["Radar blips", "POST /v1/dex/new/list, POST /v1/dex/tokens/trending/list"],
  ["Security flags", "GET /v1/dex/security/detail"],
  ["Token and liquidity", "GET /v1/dex/token"],
  ["Holder cohorts and concentration", "GET /v1/dex/holders/tag_count, GET /v1/dex/holders/trend/list"],
  ["Buy and sell flow, whale swaps", "GET /v1/dex/tokens/transactions"],
  ["Market mood (the sky)", "GET /v3/fear-and-greed/latest, GET /v1/altcoin-season-index/latest"],
] as const;
export const Data = () => (
  <Section id="data" kicker="The data" title="Powered by the CoinMarketCap API" lede="Every card, score and scan comes from CMC's DEX and market endpoints.">
    <Reveal><div className="tablewrap"><table><thead><tr><th>Feature</th><th>CMC endpoints</th></tr></thead><tbody>{DATA.map(([f, e]) => <tr key={f}><td>{f}</td><td><code>{e}</code></td></tr>)}</tbody></table></div></Reveal>
    <Reveal><ul className="facts">
      <li><b>Your key stays on the server.</b> The browser only talks to this app's own API, which adds a short cache so animations never burn through rate limits.</li>
      <li><b>Proof of live calls.</b> The call log under the scout lists each request with its status and latency, and every agent shows the calls it used.</li>
      <li><b>Bring your own key.</b> Anyone can paste a CoinMarketCap key in the scout, test which features it unlocks, and switch the app to live data with it. Keys are used per request and never stored or logged on the server.</li>
      <li><b>Never a broken screen.</b> If live data is unavailable the app switches to recorded demo data and says so with a badge.</li>
    </ul></Reveal>
  </Section>
);

const FAQ = [
  ["Is the data live?", "Yes when the CoinMarketCap API is reachable. A badge above the radar says Live data or Demo data so you always know."],
  ["Does a duel predict which token will go up?", "No. A duel compares today's market cap, liquidity, volume and freshness as a game. It is not a forecast and not financial advice."],
  ["Which chains are covered?", "Solana, Base and BNB Chain."],
  ["Why can a strong token still be a trap?", "Strength comes from size and activity. Danger comes from contract flags, concentrated wallets and snipers. A token can be large and still risky, so read both the tier and the gate rank."],
] as const;
export const About = () => (
  <Section id="about" kicker="About" title={`Why ${NAME}`}>
    <div className="about">
      <Reveal><div>
        <p>New-token markets move fast and all look the same: tables of tickers and numbers. That makes it hard for newcomers to tell a thriving launch from a trap, even when the warning signs are in the data.</p>
        <p>{NAME} turns the same data into something you can read at a glance. Size and armor mean strength, the ring under a character means buying or selling, and the gate rank means danger. The agents then say in plain words what the numbers add up to.</p>
        <h3>Built with</h3>
        <p className="chips-row"><span className="tag">Next.js</span><span className="tag">React</span><span className="tag">TypeScript</span><span className="tag">Canvas 2D</span><span className="tag">Framer Motion</span><span className="tag">TanStack Query</span><span className="tag">Zustand</span><span className="tag">NVIDIA models</span><span className="tag">CoinMarketCap API</span></p>
        <h3>Roadmap</h3>
        <ul className="plain"><li>More chains and a real-world-asset island</li><li>Price and whale alerts</li><li>Sound and haptics</li><li>Shareable card images</li></ul>
      </div></Reveal>
      <Reveal delay={0.08}><div className="faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></Reveal>
    </div>
    <p className="fine disclaimer">{NAME} is a game and an educational tool. Scores and duels use current data and are not predictions or financial advice. Always do your own research.</p>
  </Section>
);

export const Footer = () => (
  <footer className="foot"><div className="wrap foot-in">
    <span className="logo"><Character seed="logo" tier={3} size={24} />{NAME}</span>
    <span>Built for the Build with CMC: API Hackathon. Data from <a href="https://coinmarketcap.com/api/" rel="noopener noreferrer" target="_blank">CoinMarketCap</a>.</span>
  </div></footer>
);
