"use client";
import { useMemo } from "react";
import { spriteURL } from "@/lib/sprite";

export default function Character({ seed, tier, size, className }: { seed: string; tier: number; size?: number | string; className?: string }) {
  const url = useMemo(() => spriteURL(seed, tier), [seed, tier]);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" draggable={false} className={className} style={size ? { width: size, height: size } : undefined} />;
}
