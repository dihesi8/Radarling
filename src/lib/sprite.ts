import { rnd } from "./rand";

export const TIERS = [
  { name: "Drone", color: "#9AA3C7" }, { name: "Ranger", color: "#7CE3B2" }, { name: "Vanguard", color: "#8CC8FF" },
  { name: "Warlord", color: "#C29BFF" }, { name: "Sovereign", color: "#FFD479" },
] as const;
// [body, shade, highlight]
const PAL = [["#7C8CFF", "#4A55C9", "#B9C2FF"], ["#FF8FB1", "#C94C79", "#FFC7D9"], ["#5FD6C0", "#2A9A86", "#A9F0E3"], ["#FFB86B", "#C77A2A", "#FFDDB0"], ["#B58CFF", "#7448C9", "#DCC7FF"], ["#6FC3FF", "#2D86C9", "#BDE3FF"]];

/** One vector character per token. The seed picks the look; the tier adds armor, wings, aura and crown. */
export function characterSVG(seed: string, tier: number): string {
  const r = rnd("sprite:" + seed);
  const [main, dark, light] = PAL[Math.floor(r() * PAL.length)];
  const head = Math.floor(r() * 4), eyes = Math.floor(r() * 3), ant = Math.floor(r() * 4), arms = Math.floor(r() * 2), legs = Math.floor(r() * 2);
  const tc = TIERS[Math.max(1, Math.min(5, tier)) - 1].color;
  const top = [17, 18, 14, 18][head];
  const o: string[] = [`<ellipse cx="50" cy="92" rx="22" ry="4" fill="#000" opacity=".28"/>`];
  if (tier >= 5) o.push(`<circle cx="50" cy="52" r="47" fill="${tc}" opacity=".14"/>`);
  if (tier >= 4) o.push(`<circle cx="50" cy="52" r="45" fill="none" stroke="${tc}" stroke-width="1.5" stroke-dasharray="4 4" opacity=".5"/>`, `<path d="M34 50 L5 32 L13 62 L30 66Z M66 50 L95 32 L87 62 L70 66Z" fill="${tc}" fill-opacity=".55" stroke="${tc}"/>`);
  if (tier >= 3) o.push(`<path d="M34 52 L17 80 L34 76Z M66 52 L83 80 L66 76Z" fill="${dark}"/>`);
  o.push(legs
    ? `<path d="M40 74 H60 L56 88 H44Z" fill="${dark}"/><ellipse cx="50" cy="90" rx="6" ry="3" fill="${tc}" opacity=".85"/>`
    : `<rect x="38" y="72" width="9" height="17" rx="4" fill="${dark}"/><rect x="53" y="72" width="9" height="17" rx="4" fill="${dark}"/>`);
  o.push(`<rect x="34" y="47" width="32" height="30" rx="11" fill="${main}"/><rect x="42" y="56" width="16" height="12" rx="4" fill="${light}" opacity=".45"/>`);
  o.push(arms
    ? `<circle cx="27" cy="64" r="7" fill="${dark}"/><circle cx="73" cy="64" r="7" fill="${dark}"/>`
    : `<rect x="25" y="51" width="9" height="20" rx="4.5" fill="${dark}"/><rect x="66" y="51" width="9" height="20" rx="4.5" fill="${dark}"/>`);
  if (tier >= 2) o.push(`<circle cx="31" cy="52" r="7" fill="${tc}" stroke="${dark}" stroke-width="1.5"/><circle cx="69" cy="52" r="7" fill="${tc}" stroke="${dark}" stroke-width="1.5"/>`);
  if (tier >= 3) o.push(`<circle cx="50" cy="62" r="8" fill="${tc}" opacity=".35"/><circle cx="50" cy="62" r="4" fill="${tc}"/>`);
  if (ant === 1) o.push(`<path d="M50 ${top} V6" stroke="${dark}" stroke-width="2.5"/><circle cx="50" cy="6" r="3.5" fill="${tc}"/>`);
  if (ant === 2) o.push(`<path d="M42 ${top + 2} L36 8 M58 ${top + 2} L64 8" stroke="${dark}" stroke-width="2.5"/><circle cx="36" cy="8" r="3" fill="${tc}"/><circle cx="64" cy="8" r="3" fill="${tc}"/>`);
  if (ant === 3) o.push(`<path d="M38 ${top + 5} L33 6 L46 ${top}Z M62 ${top + 5} L67 6 L54 ${top}Z" fill="${dark}"/>`);
  o.push([`<circle cx="50" cy="34" r="17" fill="${main}"/>`, `<rect x="33" y="18" width="34" height="26" rx="8" fill="${main}"/>`, `<ellipse cx="50" cy="33" rx="15" ry="19" fill="${main}"/>`, `<circle cx="50" cy="34" r="16" fill="${main}"/>`][head]);
  if (head === 0 || head === 1) {
    o.push(`<rect x="37" y="28" width="26" height="12" rx="6" fill="#14133A"/>`);
    o.push([`<circle cx="44" cy="34" r="3" fill="${tc}"/><circle cx="56" cy="34" r="3" fill="${tc}"/>`, `<circle cx="42" cy="34" r="2.2" fill="${tc}"/><circle cx="50" cy="34" r="2.2" fill="${tc}"/><circle cx="58" cy="34" r="2.2" fill="${tc}"/>`, `<rect x="41" y="32" width="18" height="4" rx="2" fill="${tc}"/>`][eyes]);
  } else if (head === 2) {
    o.push(`<ellipse cx="43" cy="33" rx="5" ry="3.6" fill="#14133A"/><ellipse cx="57" cy="33" rx="5" ry="3.6" fill="#14133A"/><circle cx="44" cy="32" r="1.4" fill="${tc}"/><circle cx="58" cy="32" r="1.4" fill="${tc}"/>`);
  } else o.push(`<circle cx="50" cy="34" r="8" fill="#fff"/><circle cx="50" cy="34" r="4" fill="${tc}"/>`);
  if (tier >= 5) o.push(`<path d="M36 19 L39 7 L45 14 L50 4 L55 14 L61 7 L64 19Z" fill="#FFD479" stroke="#C79A2A"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${o.join("")}</svg>`;
}

const urls = new Map<string, string>();
export function spriteURL(seed: string, tier: number): string {
  const k = `${seed}|${tier}`;
  let u = urls.get(k);
  if (!u) { u = "data:image/svg+xml;utf8," + encodeURIComponent(characterSVG(seed, tier)); urls.set(k, u); }
  return u;
}
const imgs = new Map<string, HTMLImageElement>();
/** For canvas drawing (browser only). */
export function getSprite(seed: string, tier: number): HTMLImageElement {
  const k = `${seed}|${tier}`;
  let i = imgs.get(k);
  if (!i) { i = new Image(); i.src = spriteURL(seed, tier); imgs.set(k, i); }
  return i;
}
