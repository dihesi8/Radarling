"use client";
import { useEffect, useRef } from "react";
import type { Blip } from "@/lib/types";
import { PALETTE as P } from "@/lib/palette";
import { unit } from "@/lib/rand";
import { powerOf, statsOf, tierOf } from "@/lib/power";
import { getSprite } from "@/lib/sprite";

interface Pt { x: number; y: number; tx: number; ty: number; sz: number; tsz: number; col: string; ping: number; seed: number; sym: string; addr: string; tier: number }
interface St { pts: Map<string, Pt>; blips: Blip[]; sel: string | null; hover: string | null; size: number; sweep: number }
const TAU = Math.PI * 2;
const SZ = [26, 32, 38, 44, 52]; // character size by tier: stronger tokens are bigger
const colorFor = (b: Blip) => (b.buyRatio > 0.55 ? P.mint : b.buyRatio < 0.45 ? P.coral : P.butter);

/** Place characters by age, then push overlapping ones apart so nobody hides behind a neighbour. */
function relayout(s: St) {
  const R = s.size / 2 - 6, scale = Math.max(0.6, Math.min(1, s.size / 460));
  const items = s.blips.map((b) => {
    const tier = tierOf(powerOf(statsOf(b)));
    const sz = SZ[tier - 1] * scale;
    const a = unit(b.address + "a") * TAU;
    const d = b.ageHours === null ? 0.3 + unit(b.id + "d") * 0.55 : Math.min(0.85, 0.2 + (Math.log10(1 + b.ageHours) / 2.2) * 0.65);
    return { b, tier, sz, x: Math.cos(a) * d, y: Math.sin(a) * d, rN: ((sz / 2) / R) * 0.85 };
  });
  for (let it = 0; it < 60; it++) {
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const A = items[i], B = items[j];
      let dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy);
      const min = A.rN + B.rN;
      if (d < min) {
        if (d < 1e-4) { dx = Math.cos(i); dy = Math.sin(i); d = 1; }
        const push = (min - d) / 2, ux = dx / d, uy = dy / d;
        A.x -= ux * push; A.y -= uy * push; B.x += ux * push; B.y += uy * push;
      }
    }
    for (const A of items) { const d = Math.hypot(A.x, A.y), lim = 0.96 - A.rN; if (d > lim) { A.x *= lim / d; A.y *= lim / d; } }
  }
  const keep = new Set(items.map((i) => i.b.id));
  for (const id of Array.from(s.pts.keys())) if (!keep.has(id)) s.pts.delete(id);
  for (const it of items) {
    const col = colorFor(it.b), p = s.pts.get(it.b.id);
    if (p) { p.tx = it.x; p.ty = it.y; p.tsz = it.sz; p.col = col; p.sym = it.b.symbol; p.tier = it.tier; }
    else s.pts.set(it.b.id, { x: it.x, y: it.y, tx: it.x, ty: it.y, sz: 0, tsz: it.sz, col, ping: 0, seed: unit(it.b.id) * TAU, sym: it.b.symbol, addr: it.b.address, tier: it.tier });
  }
}

export default function Radar({ blips, selectedId, onSelect }: { blips: Blip[]; selectedId: string | null; onSelect: (b: Blip) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const S = useRef<St>({ pts: new Map(), blips: [], sel: null, hover: null, size: 360, sweep: 0 });

  // Targets only change here; the frame loop glides characters toward them so refreshes never "jump".
  useEffect(() => { const s = S.current; s.blips = blips; s.sel = selectedId; relayout(s); }, [blips, selectedId]);

  useEffect(() => {
    const c = cv.current!, w = wrap.current!;
    const ctx = c.getContext("2d")!;
    const s = S.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fit = () => {
      const size = Math.max(240, Math.min(w.clientWidth, 560));
      const dpr = window.devicePixelRatio || 1;
      c.style.width = c.style.height = `${size}px`;
      c.width = c.height = Math.round(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      s.size = size; relayout(s);
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(w);
    let raf = 0, last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const size = s.size, R = size / 2 - 6, cx = size / 2, cy = size / 2;
      const prev = s.sweep;
      s.sweep = (s.sweep + (reduce ? 0 : dt * 0.9)) % TAU;
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = P.disc; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
      ctx.strokeStyle = P.grid; ctx.lineWidth = 1;
      for (const f of [1, 0.66, 0.33]) { ctx.beginPath(); ctx.arc(cx, cy, R * f, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke(); ctx.globalAlpha = 1;
      for (let i = 0; i < 16; i++) {
        const a1 = s.sweep - i * 0.05;
        ctx.fillStyle = `rgba(140,200,255,${0.2 * (1 - i / 16)})`;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a1 - 0.05, a1); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = P.sky; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(s.sweep) * R, cy + Math.sin(s.sweep) * R); ctx.stroke();

      const k = 1 - Math.exp(-dt * 5);
      const order = Array.from(s.pts.entries()).sort((a, b) => a[1].tier - b[1].tier || a[1].y - b[1].y); // small first, big on top
      for (const [id, p] of order) {
        p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.sz += (p.tsz - p.sz) * Math.min(1, k * 1.4);
        const half = p.sz / 2;
        const px = cx + p.x * R, py = cy + p.y * R + (reduce ? 0 : Math.sin(now / 700 + p.seed) * 1.6);
        let a = Math.atan2(p.y, p.x); if (a < 0) a += TAU;
        const hit = prev <= s.sweep ? a > prev && a <= s.sweep : a > prev || a <= s.sweep;
        if (hit && !reduce) p.ping = 1;
        p.ping = Math.max(0, p.ping - dt * 1.2);
        const pulse = reduce ? 0.5 : Math.sin(now / 500 + p.seed) * 0.5 + 0.5;
        ctx.strokeStyle = p.col; ctx.lineWidth = 2; ctx.globalAlpha = 0.5 + pulse * 0.4; // buy/sell ring under the feet
        ctx.beginPath(); ctx.ellipse(px, py + half * 0.86, half * 0.8, half * 0.2, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
        const img = getSprite(p.addr, p.tier);
        if (img.complete && img.naturalWidth > 0) ctx.drawImage(img, px - half, py - half, p.sz, p.sz);
        if (p.ping > 0) { ctx.strokeStyle = p.col; ctx.globalAlpha = p.ping; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, half + (1 - p.ping) * 18, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
        const isSel = id === s.sel;
        if (isSel) { ctx.strokeStyle = P.text; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, half + 4, 0, TAU); ctx.stroke(); }
        if (isSel || id === s.hover || p.tier >= 4) {
          ctx.font = "700 11px ui-rounded, system-ui, sans-serif"; ctx.textAlign = "center";
          ctx.lineWidth = 3; ctx.strokeStyle = P.disc; ctx.strokeText(p.sym, px, py + half + 12);
          ctx.fillStyle = P.text; ctx.fillText(p.sym, px, py + half + 12); ctx.textAlign = "left";
        }
      }
      ctx.fillStyle = P.sky; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, TAU); ctx.fill();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  const nearest = (e: React.PointerEvent<HTMLCanvasElement>): string | null => {
    const s = S.current, rect = e.currentTarget.getBoundingClientRect(), R = s.size / 2 - 6;
    const mx = e.clientX - rect.left - s.size / 2, my = e.clientY - rect.top - s.size / 2;
    let best: string | null = null, bd = 1e9;
    for (const [id, p] of Array.from(s.pts.entries())) {
      const d = Math.hypot(p.x * R - mx, p.y * R - my);
      if (d < Math.max(18, p.sz / 2 + 6) && d < bd) { bd = d; best = id; }
    }
    return best;
  };

  return (
    <div ref={wrap} className="radar">
      <canvas
        ref={cv} role="img" aria-label="Radar of tokens shown as sci-fi characters. Use the token chips below to pick one with the keyboard."
        onPointerMove={(e) => { S.current.hover = nearest(e); e.currentTarget.style.cursor = S.current.hover ? "pointer" : "default"; }}
        onPointerLeave={() => { S.current.hover = null; }}
        onPointerDown={(e) => { const id = nearest(e); const b = id ? S.current.blips.find((x) => x.id === id) : null; if (b) onSelect(b); }}
      />
    </div>
  );
}
