"use client";
import { create } from "zustand";

const LS = "radarlings-key";
const mask = (k: string | null) => (k ? `${k.slice(0, 4)}…${k.slice(-4)}` : "");
interface K {
  key: string | null; masked: string; remember: boolean;
  hydrate: () => void; use: (k: string, remember: boolean) => void; clear: () => void;
}
/** The visitor's own CMC key. Held in memory; saved to this browser only if they tick "Remember". */
export const useKey = create<K>((set) => ({
  key: null, masked: "", remember: false,
  hydrate: () => { try { const k = localStorage.getItem(LS); if (k) set({ key: k, masked: mask(k), remember: true }); } catch {} },
  use: (k, remember) => { try { if (remember) localStorage.setItem(LS, k); else localStorage.removeItem(LS); } catch {} set({ key: k, masked: mask(k), remember }); },
  clear: () => { try { localStorage.removeItem(LS); } catch {} set({ key: null, masked: "", remember: false }); },
}));
