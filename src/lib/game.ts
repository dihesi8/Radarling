"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Rank } from "./danger";
import type { Blip, Chain } from "./types";

export interface WatchItem { id: string; chain: Chain; address: string; symbol: string }
export interface Owned { blip: Blip; rank: Rank; score: number; at: number }
type Mode = "hunter" | "hol";
interface G {
  xp: number; binder: Record<string, Owned>; watch: WatchItem[]; best: Record<Mode, number>;
  scout: (blip: Blip, rank: Rank, score: number) => void;
  addXp: (n: number) => void;
  setBest: (m: Mode, n: number) => void;
  toggleWatch: (w: WatchItem) => void;
}
export const useGame = create<G>()(persist((set, get) => ({
  xp: 0, binder: {}, watch: [], best: { hunter: 0, hol: 0 },
  scout: (blip, rank, score) => {
    const have = get().binder[blip.id];
    const bonus = !have ? 10 + (rank === "A" || rank === "S" ? 25 : 0) : 0; // new card pays XP; spotting a trap pays extra
    set((s) => {
      const binder = { ...s.binder, [blip.id]: { blip, rank, score, at: have?.at ?? Date.now() } };
      const ids = Object.keys(binder);
      if (ids.length > 150) delete binder[ids.sort((a, b) => binder[a].at - binder[b].at)[0]];
      return { binder, xp: s.xp + bonus };
    });
  },
  addXp: (n) => set((s) => ({ xp: s.xp + n })),
  setBest: (m, n) => set((s) => ({ best: { ...s.best, [m]: Math.max(s.best[m] ?? 0, n) } })),
  toggleWatch: (w) => set((s) => ({ watch: s.watch.some((x) => x.id === w.id) ? s.watch.filter((x) => x.id !== w.id) : [...s.watch, w] })),
}), { name: "cmc-scout" }));

export const levelOf = (xp: number) => {
  const lvl = Math.floor(Math.sqrt(xp / 40)) + 1;
  const lo = 40 * (lvl - 1) ** 2, hi = 40 * lvl ** 2;
  return { lvl, pct: (xp - lo) / (hi - lo) };
};
