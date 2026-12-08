import { ImageResponse } from "next/og";
import { NAME, TAGLINE } from "@/lib/brand";
import { characterSVG } from "@/lib/sprite";

export const alt = `${NAME}: ${TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  const uri = (seed: string, tier: number) => `data:image/svg+xml;utf8,${encodeURIComponent(characterSVG(seed, tier))}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#17163A", color: "#EDEBFF" }}>
        <div style={{ fontSize: 112, fontWeight: 800 }}>{NAME}</div>
        <div style={{ fontSize: 44, color: "#A9A6D9", marginTop: 8 }}>{TAGLINE}</div>
        <div style={{ display: "flex", marginTop: 56, gap: 24 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={uri(`hero-${i}`, i + 1)} width={150} height={150} alt="" />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
