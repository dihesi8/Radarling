import type { Macro } from "@/lib/types";

export default function Sky({ macro }: { macro?: Macro }) {
  const v = macro?.fearGreed ?? null;
  const mood = v === null ? "calm" : v < 25 ? "storm" : v < 45 ? "cloud" : v < 55 ? "calm" : v < 75 ? "clear" : "sun";
  const line = { storm: "Storm warning", cloud: "Clouds rolling in", calm: "Calm waters", clear: "Clear skies", sun: "Bright and hot" }[mood];
  return (
    <div className={`sky sky-${mood}`} aria-label="Market mood">
      <span className="sky-dot" aria-hidden="true" />
      <span className="sky-line">{line}</span>
      <span className="sky-num">{v === null ? "n/a" : Math.round(v)} <small>{macro?.label ?? ""}</small></span>
    </div>
  );
}
