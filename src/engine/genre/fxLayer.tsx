// Genre effects layers (weather, lightning, fog, smoke, fire, mood grade, scares, impacts, shot modifiers).
// Pure SVG + pure functions of (timeline, frame) so the Remotion production renderer (Episode.tsx), the
// SVG compositor used for stills / sheets (scripts/lib/prod.tsx) and QA all draw the exact same thing.
import React from "react";
import type { Pt } from "../types";
import type { Timeline } from "../timeline";
import type { FrameData } from "../perform";
import { FONT } from "../fonts";
import { headCenterY } from "../skeleton";
import type { FxRec } from "./model";

const W = 1920;
const H = 1080;
const sm = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ───────────────────────── resolved persistent state ─────────────────────────
export interface FxState {
  rain: number; // 0..1 intensity
  wind: number; // -1..1 slant
  fog: number;
  smoke: number;
  fire: number;
  mood: { mode: string; amt: number };
  moodPrev: { mode: string; amt: number };
}
const WEATHER: Record<string, { rain: number; wind: number }> = {
  clear: { rain: 0, wind: 0 }, drizzle: { rain: 0.22, wind: 0.08 }, rain: { rain: 0.55, wind: 0.15 }, storm: { rain: 1, wind: 0.35 }, windrain: { rain: 0.8, wind: 0.95 },
};
const persistent = (tl: Timeline, kind: string, f: number): { cur?: FxRec; prev?: FxRec; w: number } => {
  let cur: FxRec | undefined;
  let prev: FxRec | undefined;
  for (const r of tl.fx) {
    if (r.kind !== kind || r.f0 > f) continue;
    prev = cur;
    cur = r;
  }
  if (!cur) return { w: 0 };
  return { cur, prev, w: sm((f - cur.f0) / Math.max(1, cur.extra ?? 40)) };
};
export function fxStateAt(tl: Timeline, f: number): FxState {
  const wx = persistent(tl, "weather", f);
  const tgt = WEATHER[wx.cur?.mode ?? "clear"] ?? WEATHER.clear;
  const src = wx.prev ? WEATHER[wx.prev.mode] ?? WEATHER.clear : WEATHER.clear;
  const lv = wx.cur?.level ?? 1;
  const rain = (src.rain + (tgt.rain * (tgt.rain > 0 ? lv : 1) - src.rain) * wx.w) * 1;
  const wind = src.wind + (tgt.wind - src.wind) * wx.w;
  const amt = (kind: string) => {
    const p = persistent(tl, kind, f);
    if (!p.cur) return 0;
    const m = p.cur.mode === "off" ? 0 : p.cur.level;
    const pm = p.prev ? (p.prev.mode === "off" ? 0 : p.prev.level) : 0;
    return pm + (m - pm) * p.w;
  };
  const mo = persistent(tl, "mood", f);
  return {
    rain: clamp(rain, 0, 1), wind, fog: amt("fog"), smoke: amt("smoke"), fire: amt("fire"),
    mood: { mode: mo.cur?.mode ?? "calm", amt: mo.cur ? (mo.cur.mode === "calm" ? 0 : mo.cur.level * mo.w) : 0 },
    moodPrev: { mode: mo.prev?.mode ?? "calm", amt: mo.prev ? (mo.prev.mode === "calm" ? 0 : mo.prev.level * (1 - mo.w)) : 0 },
  };
}

export const lightningAt = (tl: Timeline, f: number) => {
  let v = 0;
  for (const e of tl.events) {
    if (e.name !== "lightning") continue;
    const d = f - e.f;
    if (d >= 0 && d < 34) v = Math.max(v, Math.exp(-d / 7) * (0.62 + 0.38 * Math.pow(Math.sin(d * 2.1), 2)));
  }
  return v;
};

// ───────────────────────── shot modifiers ─────────────────────────
export interface ShotMod { cx: number; cy: number; z: number; rot: number; blurX: number }
export function applyShot(tl: Timeline, f: number, cam: { cx: number; cy: number; z: number }, fd: FrameData): ShotMod {
  let { cx, cy, z } = cam;
  let rot = 0;
  let blurX = 0;
  for (const r of tl.fx) {
    if (r.kind !== "shot") continue;
    const dd = f - r.f0;
    const dur = Math.max(1, r.f1 - r.f0);
    if (dd < -2 || dd > dur + 16) continue;
    const outW = 1 - sm((dd - dur) / 14);
    const inW = sm((dd + 2) / 10);
    const w = clamp(inW * outW, 0, 1);
    const a = r.who ? fd.actors.find((x) => x.id === r.who) : undefined;
    const head = a ? { x: a.x + a.px * a.s, y: a.y + headCenterY(a.d, a.P) * a.s } : { x: cx, y: cy };
    const chest = a ? { x: a.x + a.px * a.s, y: a.y - (a.P + 120) * a.s } : { x: cx, y: cy };
    const lv = r.level || 1;
    switch (r.mode) {
      case "dutch": rot += 7 * lv * w; break;
      case "crash-zoom": {
        const k = sm(dd / 5) * outW;
        z *= 1 + 0.85 * k;
        cx += (head.x - cx) * k;
        cy += (head.y - cy) * k;
        break;
      }
      case "creep": {
        const k = sm(dd / dur) * outW;
        z *= 1 + 0.2 * lv * k;
        cx += (head.x - cx) * 0.5 * k;
        cy += (head.y - cy) * 0.5 * k;
        break;
      }
      case "whip": {
        const k = dd < 9 ? 1 - sm(dd / 9) : 0;
        cx += -1100 * lv * k;
        blurX = Math.max(blurX, 14 * k);
        break;
      }
      case "reveal": {
        const k = (1 - sm(dd / dur)) * outW;
        z *= 1 + 0.22 * k;
        cx += (head.x - cx) * 0.4 * k;
        cy += (head.y - cy) * 0.4 * k;
        break;
      }
      case "shake":
        cx += (hash(f * 1.3) - 0.5) * 30 * lv * w;
        cy += (hash(f * 2.7 + 5) - 0.5) * 22 * lv * w;
        rot += (hash(f * 3.9) - 0.5) * 1.4 * lv * w;
        break;
      case "low": cy += 60 * w; z *= 1 + 0.08 * w; rot += -1.5 * w; break;
      case "high": cy -= 60 * w; z *= 1 + 0.04 * w; break;
      case "heartbeat": {
        const ph = (dd % 30) / 30;
        const beat = (ph < 0.12 ? Math.sin((ph / 0.12) * Math.PI) : 0) + (ph > 0.2 && ph < 0.3 ? 0.6 * Math.sin(((ph - 0.2) / 0.1) * Math.PI) : 0);
        z *= 1 + 0.03 * lv * beat * w;
        break;
      }
      case "hero": {
        const k = sm(dd / dur) * outW;
        z *= 1 + 0.12 * k;
        cx += (chest.x - cx) * 0.35 * k;
        cy += (chest.y - cy) * 0.35 * k;
        rot += -1.2 * k;
        break;
      }
      case "insert": {
        z *= 1 + 0.9 * w;
        cx += (chest.x - cx) * w;
        cy += (chest.y - cy) * w;
        break;
      }
    }
  }
  return { cx, cy, z, rot, blurX };
}

// ───────────────────────── defs (ghost glow, invisibility shimmer, motion blur) ─────────────────────────
export const GenreDefs: React.FC<{ blurX?: number }> = ({ blurX = 0 }) => (
  <defs>
    <filter id="ghost-f" x="-30%" y="-20%" width="160%" height="140%">
      <feColorMatrix in="SourceGraphic" type="matrix" values="0.5 0.28 0.2 0 0.06  0.3 0.55 0.28 0 0.1  0.28 0.32 0.66 0 0.2  0 0 0 1 0" result="c" />
      <feGaussianBlur in="c" stdDeviation="9" result="b" />
      <feColorMatrix in="b" type="matrix" values="0.8 0 0 0 0.1  0 0.9 0 0 0.2  0 0 1 0 0.35  0 0 0 0.9 0" result="g" />
      <feMerge>
        <feMergeNode in="g" />
        <feMergeNode in="c" />
      </feMerge>
    </filter>
    <filter id="invis-f" x="-20%" y="-10%" width="140%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.018 0.03" numOctaves="2" seed="4" result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G" />
    </filter>
    <radialGradient id="ghost-aura" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#bfe8ff" stopOpacity="0.3" />
      <stop offset="1" stopColor="#bfe8ff" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="fx-fog" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#dfe6ee" stopOpacity="0.55" />
      <stop offset="1" stopColor="#dfe6ee" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="fx-fire" cx="0.5" cy="0.6" r="0.5">
      <stop offset="0" stopColor="#ffb347" stopOpacity="0.6" />
      <stop offset="1" stopColor="#ff6a1a" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="fx-smoke" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#6e6a74" stopOpacity="0.55" />
      <stop offset="1" stopColor="#6e6a74" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="fx-vig" cx="0.5" cy="0.5" r="0.72">
      <stop offset="0.35" stopColor="#000" stopOpacity="0" />
      <stop offset="1" stopColor="#000" stopOpacity="1" />
    </radialGradient>
    <linearGradient id="fx-fogband" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#dfe6ee" stopOpacity="0" />
      <stop offset="1" stopColor="#dfe6ee" stopOpacity="0.5" />
    </linearGradient>
    {blurX > 0.2 && (
      <filter id="whip-f" x="-10%" y="-10%" width="120%" height="120%">
        <feGaussianBlur stdDeviation={`${blurX} 0`} />
      </filter>
    )}
  </defs>
);

// ───────────────────────── world-space effects (inside the camera transform) ─────────────────────────
const anchorOf = (tl: Timeline, fd: FrameData, r: FxRec | undefined, mode?: string): Pt => {
  const a = r?.who ? fd.actors.find((x) => x.id === r.who) : undefined;
  if (a) return { x: a.x + a.px * a.s, y: a.y };
  const pt = mode ? tl.scene.points[mode] : undefined;
  if (pt) return pt;
  const s = tl.scene;
  return { x: (s.bounds.x0 + s.bounds.x1) / 2, y: s.floor.y0 + (s.floor.y1 - s.floor.y0) * 0.55 };
};
const lastRec = (tl: Timeline, kind: string, f: number) => {
  let r: FxRec | undefined;
  for (const x of tl.fx) if (x.kind === kind && x.f0 <= f) r = x;
  return r;
};

const ONO: Record<string, string> = { slap: "चटाक!", punch: "धड़ाम!", shove: "धप्प!", strap: "सटाक!", kick: "धम्म!", grab: "झपट!" };

export const WorldFx: React.FC<{ tl: Timeline; fd: FrameData; f: number; st: FxState }> = ({ tl, fd, f, st }) => {
  const s = tl.scene;
  const out: React.ReactNode[] = [];
  // rain ripples + wet sheen on the floor
  if (st.rain > 0.04) {
    const n = Math.round(10 + st.rain * 46);
    for (let i = 0; i < n; i++) {
      const ph = (f * 0.7 + i * 17) % 26;
      const seedI = i + Math.floor((f * 0.7 + i * 17) / 26) * 101;
      const x = s.bounds.x0 + hash(seedI * 1.7) * (s.bounds.x1 - s.bounds.x0);
      const y = s.floor.y0 + 10 + hash(seedI * 2.9 + 3) * (s.floor.y1 - s.floor.y0 - 10);
      const k = 0.5 + 0.5 * (y - s.floor.y0) / (s.floor.y1 - s.floor.y0);
      out.push(<ellipse key={"rp" + i} cx={x} cy={y} rx={(3 + ph * 1.7) * k} ry={(3 + ph * 1.7) * 0.28 * k} fill="none" stroke="#dbe9f5" strokeWidth={2 * k} opacity={(1 - ph / 26) * 0.55 * Math.min(1, st.rain * 1.4)} />);
    }
    out.push(<rect key="sheen" x={s.bounds.x0} y={s.floor.y0} width={s.bounds.x1 - s.bounds.x0} height={s.floor.y1 - s.floor.y0} fill="#9ab8d4" opacity={0.08 * st.rain} />);
  }
  // fog banks
  if (st.fog > 0.02) {
    const y0 = s.floor.y0;
    for (let i = 0; i < 9; i++) {
      const x = s.bounds.x0 + ((i + 0.5) / 9) * (s.bounds.x1 - s.bounds.x0) + Math.sin(f / 90 + i * 1.9) * 90;
      const y = y0 + 40 + (i % 3) * 70 + Math.sin(f / 70 + i) * 14;
      out.push(<ellipse key={"fg" + i} cx={x} cy={y} rx={380 + (i % 3) * 90} ry={86 + (i % 2) * 30} fill="url(#fx-fog)" opacity={Math.min(1, st.fog) * 0.8} />);
    }
  }
  // fire (anchored) + embers
  if (st.fire > 0.02) {
    const r = lastRec(tl, "fire", f);
    const p = anchorOf(tl, fd, r, r?.mode);
    const k = st.fire;
    out.push(<ellipse key="fglow" cx={p.x} cy={p.y - 70 * k} rx={230 * k} ry={190 * k} fill="url(#fx-fire)" opacity={0.75 + 0.25 * Math.sin(f / 2.3)} />);
    for (let t = 0; t < 5; t++) {
      const sway = Math.sin(f / (3 + t) + t * 2) * (10 + t * 3) * k;
      const hgt = (110 - t * 14) * k * (0.9 + 0.12 * Math.sin(f / 2.1 + t));
      const wid = (34 - t * 4) * k;
      const x = p.x + (t - 2) * 22 * k;
      out.push(
        <g key={"fl" + t} transform={`translate(${x},${p.y})`}>
          <path d={`M ${-wid},0 C ${-wid * 1.1},${-hgt * 0.4} ${sway - wid * 0.4},${-hgt * 0.7} ${sway},${-hgt} C ${sway + wid * 0.4},${-hgt * 0.7} ${wid * 1.1},${-hgt * 0.4} ${wid},0 Z`} fill="#e8541c" stroke="#7a2412" strokeWidth={3} strokeLinejoin="round" />
          <path d={`M ${-wid * 0.55},0 C ${-wid * 0.6},${-hgt * 0.3} ${sway * 0.8},${-hgt * 0.5} ${sway * 0.8},${-hgt * 0.72} C ${sway * 0.8 + wid * 0.3},${-hgt * 0.45} ${wid * 0.6},${-hgt * 0.3} ${wid * 0.55},0 Z`} fill="#ffb02e" />
          <path d={`M ${-wid * 0.25},0 C ${-wid * 0.3},${-hgt * 0.15} ${sway * 0.5},${-hgt * 0.3} ${sway * 0.5},${-hgt * 0.4} C ${wid * 0.3},${-hgt * 0.2} ${wid * 0.3},${-hgt * 0.1} ${wid * 0.25},0 Z`} fill="#fff1a8" />
        </g>
      );
    }
    for (let e = 0; e < 14; e++) {
      const life = ((f * 1.6 + e * 23) % 70) / 70;
      out.push(<circle key={"em" + e} cx={p.x + (hash(e * 3.3) - 0.5) * 120 * k + Math.sin(f / 9 + e) * 14 * life} cy={p.y - 40 - life * 280 * k} r={3.2 * (1 - life)} fill="#ffcf5a" opacity={(1 - life) * 0.9} />);
    }
  }
  // smoke (anchored)
  if (st.smoke > 0.02) {
    const r = lastRec(tl, "smoke", f);
    const p = anchorOf(tl, fd, r, r?.mode);
    for (let i = 0; i < 12; i++) {
      const life = ((f * 0.9 + i * 11) % 130) / 130;
      const rr = 40 + life * 120;
      out.push(<circle key={"sk" + i} cx={p.x + Math.sin(f / 31 + i * 2.1) * 40 * life + (hash(i * 7.1) - 0.5) * 40} cy={p.y - 30 - life * 420 * st.smoke} r={rr} fill="url(#fx-smoke)" opacity={(1 - life) * Math.min(1, st.smoke) * 0.9} />);
    }
  }
  // dust motes (dust fx)
  const dust = lastRec(tl, "dust", f);
  if (dust && f < dust.f1 + 20) {
    const a = clamp(1 - Math.abs(f - (dust.f0 + (dust.f1 - dust.f0) / 2)) / Math.max(1, (dust.f1 - dust.f0) / 2 + 10), 0, 1);
    const p = anchorOf(tl, fd, dust, dust.mode);
    for (let i = 0; i < 26; i++) {
      const life = ((f - dust.f0) * 0.04 + hash(i) ) % 1;
      out.push(<circle key={"du" + i} cx={p.x + (hash(i * 4.1) - 0.5) * 360 + life * 60} cy={p.y - 20 - life * 180} r={4 + hash(i * 9) * 8} fill="#bfae94" opacity={a * (1 - life) * 0.45} />);
    }
  }
  // impact burst + onomatopoeia at the victim's head
  for (const r of tl.fx) {
    if (r.kind !== "impact") continue;
    const dd = f - r.f0;
    if (dd < 0 || dd > 12) continue;
    const a = fd.actors.find((x) => x.id === r.who);
    if (!a) continue;
    const hx = a.x + a.px * a.s + (r.extra ?? 1) * 40 * a.s;
    const hy = a.y + headCenterY(a.d, a.P) * a.s;
    const k = sm(dd / 4);
    const fade = 1 - sm((dd - 6) / 6);
    out.push(
      <g key={"imp" + r.f0} opacity={fade} transform={`translate(${hx},${hy})`}>
        {Array.from({ length: 12 }, (_, i) => {
          const ang = (i / 12) * Math.PI * 2 + 0.2;
          const r0 = (46 + (i % 2) * 14) * a.s + k * 14 * a.s;
          const r1 = (96 + (i % 2) * 40) * a.s * k + r0;
          return <line key={i} x1={Math.cos(ang) * r0} y1={Math.sin(ang) * r0} x2={Math.cos(ang) * r1} y2={Math.sin(ang) * r1} stroke="#fff3b0" strokeWidth={9 * a.s} strokeLinecap="round" />;
        })}
        <circle r={36 * a.s * k} fill="#fffbe0" opacity={0.7} />
        <text x={-(r.extra ?? 1) * 150 * a.s} y={-120 * a.s} fontFamily={FONT} fontWeight={700} fontSize={74 * a.s} fill="#ffd23f" stroke="#2b1d33" strokeWidth={9 * a.s} paintOrder="stroke" textAnchor="middle" transform={`rotate(${-8 * (r.extra ?? 1)} ${-(r.extra ?? 1) * 150 * a.s} ${-120 * a.s})`}>
          {ONO[r.mode] ?? "धड़ाम!"}
        </text>
      </g>
    );
  }
  return <g>{out}</g>;
};

// ───────────────────────── screen-space effects ─────────────────────────
const MOODS: Record<string, { tint: string; a: number; vig: number }> = {
  dread: { tint: "#04121c", a: 0.52, vig: 0.95 },
  grief: { tint: "#26324f", a: 0.34, vig: 0.6 },
  crime: { tint: "#241f08", a: 0.3, vig: 0.7 },
  noir: { tint: "#03040a", a: 0.55, vig: 0.95 },
  fever: { tint: "#7a1c10", a: 0.2, vig: 0.6 },
};

export const FxScreen: React.FC<{ tl: Timeline; f: number; st: FxState; fd: FrameData }> = ({ tl, f, st }) => {
  const out: React.ReactNode[] = [];
  // fog haze over the lower half
  if (st.fog > 0.02) out.push(<rect key="fhaze" x={0} y={H * 0.3} width={W} height={H * 0.7} fill="url(#fx-fogband)" opacity={Math.min(1, st.fog) * 0.7} />);
  // rain streaks (two parallax layers) in screen space
  if (st.rain > 0.03) {
    const slant = st.wind * 0.55 + 0.06;
    const layer = (n: number, len: number, speed: number, op: number, sw: number, seed: number) => {
      let d = "";
      const cnt = Math.round(n * st.rain);
      for (let i = 0; i < cnt; i++) {
        const x0 = hash(i * 3.1 + seed) * (W + 500) - 250;
        const y0 = hash(i * 7.7 + seed) * (H + 300);
        const yy = ((y0 + f * speed) % (H + 300)) - 150;
        const xx = x0 + slant * (yy - y0) - ((f * speed * slant) % 1) * 0 + (((y0 + f * speed) / (H + 300)) | 0) * 0;
        const L = len * (0.7 + hash(i * 1.9 + seed) * 0.6);
        d += `M${xx.toFixed(1)} ${yy.toFixed(1)}l${(-slant * L).toFixed(1)} ${(-L).toFixed(1)}`;
      }
      return <path key={"r" + seed} d={d} stroke="#dbe8f4" strokeWidth={sw} strokeLinecap="round" opacity={op * Math.min(1, st.rain * 1.6)} />;
    };
    out.push(layer(260, 34, 46, 0.3, 1.6, 1), layer(130, 78, 62, 0.5, 2.8, 50));
  }
  // mood grade (cross-fades between consecutive moods)
  for (const [key, m] of [["mp", st.moodPrev], ["mc", st.mood]] as const) {
    const g = MOODS[m.mode];
    if (!g || m.amt < 0.01) continue;
    const pulse = m.mode === "fever" ? 0.75 + 0.25 * Math.sin(f / 8) : m.mode === "dread" ? 0.9 + 0.1 * Math.sin(f / 21) : 1;
    out.push(
      <g key={key}>
        <rect width={W} height={H} fill={g.tint} opacity={g.a * m.amt} />
        <rect width={W} height={H} fill="url(#fx-vig)" opacity={g.vig * m.amt * pulse} />
      </g>
    );
  }
  // lightning
  const lt = lightningAt(tl, f);
  if (lt > 0.01) {
    for (const e of tl.events) {
      if (e.name !== "lightning") continue;
      const d = f - e.f;
      if (d >= 0 && d < 7) {
        const x0 = 300 + hash(e.f * 1.1) * 1300;
        let p = `M ${x0} -20`;
        let x = x0;
        for (let i = 1; i <= 9; i++) {
          x += (hash(e.f + i * 5.3) - 0.5) * 140;
          p += ` L ${x.toFixed(1)} ${i * 62}`;
        }
        out.push(<path key={"bolt" + e.f} d={p} stroke="#f5f8ff" strokeWidth={7} fill="none" strokeLinejoin="round" opacity={1 - d / 8} />);
        out.push(<path key={"boltg" + e.f} d={p} stroke="#9fc4ff" strokeWidth={22} fill="none" strokeLinejoin="round" opacity={(1 - d / 8) * 0.35} />);
      }
    }
    out.push(<rect key="lt" width={W} height={H} fill="#dfe9ff" opacity={lt * 0.62} />);
  }
  // scares
  for (const r of tl.fx) {
    if (r.kind !== "scare") continue;
    const dd = f - r.f0;
    const dur = Math.max(6, r.f1 - r.f0);
    if (dd < 0 || dd > dur) continue;
    if (r.mode === "flash") out.push(<rect key={"sf" + r.f0} width={W} height={H} fill="#fff" opacity={Math.exp(-dd / 3.2) * 0.92} />);
    else if (r.mode === "slam") {
      out.push(<rect key={"ss" + r.f0} width={W} height={H} fill={dd % 4 < 2 ? "#000" : "#8e1020"} opacity={dd < 8 ? 0.55 : 0.55 * (1 - (dd - 8) / (dur - 8 + 1e-3))} />);
      out.push(<rect key={"sv" + r.f0} width={W} height={H} fill="url(#fx-vig)" opacity={0.9} />);
    } else if (r.mode === "shadow") {
      const x = -260 + (dd / dur) * (W + 520);
      out.push(
        <g key={"sh" + r.f0} transform={`translate(${x},${H})`} opacity={0.94}>
          <path d="M -120,0 C -110,-300 -90,-480 -60,-560 C -90,-600 -80,-760 0,-770 C 80,-760 90,-600 60,-560 C 90,-480 110,-300 120,0 Z" fill="#05030a" />
          <path d="M -60,-480 C -200,-420 -260,-300 -280,-200 M 60,-480 C 200,-420 260,-300 280,-200" stroke="#05030a" strokeWidth={34} fill="none" strokeLinecap="round" />
        </g>
      );
    }
  }
  return <g>{out}</g>;
};
