import { getJson } from "./api";
import { useKey } from "./keystore";
import type { Blip, Threat, Wrapped } from "./types";

/** Shared query so the card, duel and Trap Hunter reuse one cached scan per token. */
export const threatQ = (b: Blip | null, demo: boolean) => ({
  queryKey: ["threat", b?.id, demo, useKey.getState().masked] as const,
  queryFn: () => getJson<Wrapped<Threat>>(`/api/token?chain=${b!.chain}&address=${encodeURIComponent(b!.address)}&sym=${encodeURIComponent(b!.symbol)}&liq=${Math.round(b!.liquidityUsd)}${demo ? "&demo=1" : ""}`),
  staleTime: 60000,
  enabled: !!b,
});
