import React from "react";
import type { Layer, SceneCtx, SceneDef, SceneId } from "../engine/types";
import { SCENES } from "../engine/scenes";
import { INK } from "../engine/furniture";
import { Haystack } from "../engine/assets";
import { Cow } from "../engine/india/animals";
import { Sky } from "../engine/india/common";
import { NeemTree, PlasterWall, ThatchLeanTo } from "../engine/india/kit";
import { upBackN } from "../engine/india/scenesA";
import type { UpTod } from "../engine/india/scenesA";

// ═════════════════════════════════════════════════════════════════════════
//  Film-specific locations (Karaikheda, Bundelkhand, Madhya Pradesh – see docs/PRODUCTION_BIBLE.md)
//  · aangan : the Mohan family's mud-house courtyard (the supplied up-courtyard, made time-of-day aware)
//  · bada   : the buffalo yard (बाड़ा) – 20 buffaloes on 20 wooden stakes + the 21st, empty stake (खूँटा)
// ═════════════════════════════════════════════════════════════════════════
export type Tod = UpTod | "rain-eve";
const lay = (key: string, y: number, node: React.ReactNode): Layer => ({ key, y, node });

/** multiply-darkness + warm screen glows. Painted in the engine's face-safe Overlay pass so faces stay readable. */
const Dark: React.FC<{ k: number; tint?: string; glows?: { x: number; y: number; r: number; a?: number }[]; f: number }> = ({ k, tint = "20,26,66", glows = [], f }) => (
  <g>
    <defs>
      {glows.map((g, i) => (
        <radialGradient id={`glow-${i}`} key={i}>
          <stop offset="0" stopColor="#ffd37a" stopOpacity={g.a ?? 0.55} />
          <stop offset="0.5" stopColor="#ff9a3c" stopOpacity={(g.a ?? 0.55) * 0.38} />
          <stop offset="1" stopColor="#ff9a3c" stopOpacity={0} />
        </radialGradient>
      ))}
    </defs>
    <rect x={-600} y={-400} width={3200} height={2000} fill={`rgba(${tint},${k})`} style={{ mixBlendMode: "multiply" }} />
    <g style={{ mixBlendMode: "screen" }}>
      {glows.map((g, i) => (
        <circle key={i} cx={g.x} cy={g.y} r={g.r * (1 + Math.sin(f * 0.35 + i) * 0.015)} fill={`url(#glow-${i})`} />
      ))}
    </g>
  </g>
);

// ───────────────────────────── aangan ─────────────────────────────
export interface AanganOpts {
  /** item-index window [from,to]: muddy bare footprints appear one by one across the yard */
  prints?: [number, number];
  /** item indices: brass bell lies at the door (bell), mud seeps under the door (mud), a mud-written line appears on the door (write) */
  door?: { bell?: number; mud?: number; write?: number };
}
const Footprint: React.FC<{ x: number; y: number; flip?: boolean }> = ({ x, y, flip }) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -1 : 1},1)`} opacity={0.85}>
    <ellipse rx={13} ry={7} fill="#3b2a1a" />
    <ellipse cx={14} cy={-1} rx={6} ry={4} fill="#3b2a1a" />
    {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={20 + k * 3} cy={-6 + k * 2.6} r={1.8} fill="#3b2a1a" />)}
  </g>
);
export function makeAangan(id: string, tod: UpTod, o: AanganOpts = {}, rel: (i: number) => number = () => 0): SceneDef {
  const base = SCENES["up-courtyard"];
  const night = tod === "night";
  const p0 = o.prints ? rel(o.prints[0]) : 0;
  const p1 = o.prints ? rel(o.prints[1]) : 0;
  const dBell = o.door?.bell != null ? rel(o.door.bell) : Infinity;
  const dMud = o.door?.mud != null ? rel(o.door.mud) : Infinity;
  const dWrite = o.door?.write != null ? rel(o.door.write) : Infinity;
  return {
    ...base,
    id: id as SceneId,
    time: night ? "रात" : tod === "dusk" ? "शाम" : "दिन",
    spots: [...base.spots, { id: "charpai-b", kind: "sit", seatKind: "charpai", x: 1370, y: 962, seatH: 50, face: -1, why: "चारपाई के दूसरे सिरे पर बैठा है", roles: ["*"] }],
    points: { ...base.points, handle: { x: 330, y: 870 } },
    layers: (ctx) => {
      const ls = [...base.layers(ctx)];
      const f = ctx.f;
      if (o.prints) {
        const n = Math.max(0, Math.min(14, Math.floor(((f - p0) / Math.max(1, p1 - p0)) * 14)));
        ls.push(lay("prints", 1002, <g>{Array.from({ length: n }).map((_, k) => <Footprint key={k} x={520 + k * 52} y={1004 + (k % 2) * 14} flip={k % 2 === 1} />)}</g>));
      }
      if (f >= dBell) ls.push(lay("door-bell", 990, <g transform="translate(372,988) rotate(-12)"><path d="M -12,12 Q -13,-6 0,-9 Q 13,-6 12,12 Z" fill="#d9a63b" stroke={INK} strokeWidth={3.4} strokeLinejoin="round" /><path d="M -6,2 Q 0,-1 6,2" stroke="#fff1b0" strokeWidth={2.4} fill="none" /><ellipse cx={0} cy={13} rx={13} ry={3.6} fill="#3b2a1a" opacity={0.8} /></g>));
      if (f >= dMud) ls.push(lay("door-mud", 985, <ellipse cx={310} cy={884 + Math.min(90, (f - dMud) * 1.3) * 0.3} rx={Math.min(150, 40 + (f - dMud) * 1.6)} ry={Math.min(26, 8 + (f - dMud) * 0.3)} fill="#4a3322" opacity={0.9} />));
      if (f >= dWrite) ls.push(lay("door-write", 884, <path d="M 262,700 q 12,-26 24,0 t 24,0 t 24,0 t 24,0 M 266,742 q 10,-20 20,0 t 20,0 t 20,0 t 20,0 t 20,0" stroke="#4a3322" strokeWidth={7} fill="none" strokeLinecap="round" opacity={Math.min(1, (f - dWrite) / 24)} strokeDasharray={`${Math.min(400, (f - dWrite) * 14)} 600`} />));
      return ls;
    },
    Back: ({ ctx }) => upBackN(tod, ctx),
    Overlay: ({ ctx }) =>
      night ? (
        <Dark k={0.74 - ctx.blackout * 0.1} f={ctx.f} glows={[{ x: 332, y: 840, r: 340, a: 0.5 }, { x: 520, y: 770, r: 300, a: 0.3 }]} />
      ) : tod === "dusk" ? (
        <Dark k={0.28} tint="120,60,70" f={ctx.f} glows={[]} />
      ) : (
        base.Overlay?.({ ctx }) ?? null
      ),
    grade: night ? { warm: "rgba(255,190,110,0.06)", dark: 0.34 } : base.grade,
  };
}

// ───────────────────────────── bada ─────────────────────────────
export interface BadaOpts {
  id: string;
  tod: Tod;
  /** last (21st) stake rope: slack on the stake, fallen on the ground, or swinging by itself from frame `swayFrom` */
  rope?: "up" | "down" | "sway";
  swayFrom?: number;
  /** brass bell on the last stake: none / hanging / rings once at `ringAt` */
  bell?: "none" | "hang" | "ring";
  ringAt?: number[];
  bellAt?: number; // frame from which the brass bell hangs on the last stake
  fallAt?: number; // frame at which the last rope is found fallen
  buffaloes?: number;
  allBells?: number; // frame from which every buffalo's bell shakes
  ghostPad?: boolean; // disturbed earth around the last stake
}

const STAKE_BACK = Array.from({ length: 10 }, (_, i) => ({ x: 120 + i * 96, y: 902, s: 0.5 }));
const STAKE_FRONT = Array.from({ length: 10 }, (_, i) => ({ x: 168 + i * 96, y: 948, s: 0.56 }));
export const LAST_STAKE = { x: 1560, y: 940 };

const Stake: React.FC<{ x: number; y: number; h?: number; ropeColor?: string }> = ({ x, y, h = 84, ropeColor = "#b9894a" }) => (
  <g transform={`translate(${x},${y})`}>
    <ellipse cy={2} rx={16} ry={4} fill="rgba(43,29,51,0.25)" />
    <path d={`M -9,0 L -7,${-h} L 7,${-h + 4} L 9,0 Z`} fill="#8a6338" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <path d={`M -3,-6 L -3,${-h + 8} M 3,-10 L 3,${-h + 12}`} stroke={INK} strokeOpacity={0.3} strokeWidth={2} />
    <ellipse cy={-h + 2} rx={7.5} ry={3} fill="#b78650" stroke={INK} strokeWidth={2.6} />
    <path d={`M -8,${-h + 20} q 8,6 16,0`} stroke={ropeColor} strokeWidth={4} fill="none" />
  </g>
);

const Bell: React.FC<{ x: number; y: number; swing: number }> = ({ x, y, swing }) => (
  <g transform={`translate(${x},${y}) rotate(${swing})`}>
    <path d="M 0,-14 V 0" stroke={INK} strokeWidth={3} />
    <path d="M -8,16 Q -9,0 0,-2 Q 9,0 8,16 Z" fill="#d9a63b" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
    <path d="M -5,6 Q 0,3 5,6" stroke="#fff1b0" strokeWidth={2} fill="none" />
    <circle cy={18} r={2.6} fill="#8a5a18" stroke={INK} strokeWidth={1.5} />
  </g>
);

export function makeBada(o: BadaOpts): SceneDef {
  const night = o.tod === "night";
  const dusk = o.tod === "dusk" || o.tod === "rain-eve";
  const nBuff = o.buffaloes ?? 20;
  const back: SceneDef["Back"] = ({ ctx }) => {
    const f = ctx.f;
    return (
      <g>
        <Sky id="bd-sky" top={night ? "#070b22" : dusk ? "#4c4580" : "#9fd0ea"} bottom={night ? "#26305e" : o.tod === "rain-eve" ? "#9a98ad" : dusk ? "#f2a25b" : "#fbe7c2"} y1={640} />
        {night && Array.from({ length: 40 }).map((_, i) => <circle key={i} cx={(i * 443) % 1900 + 10} cy={(i * 97) % 300 + 12} r={i % 6 === 0 ? 2.6 : 1.5} fill="#fff6d8" opacity={0.45 + 0.4 * Math.sin(f / 16 + i)} />)}
        <path d="M -100,560 Q 300,500 700,548 T 1500,540 T 2100,556 V 700 H -100 Z" fill={night ? "#1c2a3a" : "#7e9a5a"} stroke={INK} strokeWidth={5} />
        <NeemTree x={1750} y={700} s={1.2} f={f} />
        <NeemTree x={90} y={700} s={0.9} f={f} ph={2} />
        <PlasterWall x={-100} y={600} w={2200} h={290} tone="#cfa77a" peel={0.6} damp={0.7} />
        <path d="M -100,600 h 2200" stroke={INK} strokeWidth={8} />
        <ThatchLeanTo x={20} y={470} w={1500} h={110} />
        {[60, 480, 900, 1320, 1500].map((px) => (
          <g key={px}>
            <rect x={px - 9} y={560} width={18} height={330} fill="#7a5a36" stroke={INK} strokeWidth={4} />
            <path d={`M ${px - 3},580 V 880`} stroke={INK} strokeOpacity={0.22} strokeWidth={2} />
          </g>
        ))}
        <rect x={40} y={650} width={1470} height={12} fill="#7a5a36" stroke={INK} strokeWidth={3.6} />
        <Haystack x={1760} y={890} s={0.9} />
        <Haystack x={1860} y={900} s={0.7} />
        <rect x={-500} y={880} width={2920} height={420} fill={night ? "#7c6247" : "#c39a69"} stroke={INK} strokeWidth={5} />
        <rect x={-500} y={970} width={2920} height={330} fill={night ? "#6a5238" : "#b58a5a"} opacity={0.5} />
        {Array.from({ length: 16 }).map((_, i) => (
          <path key={i} d={`M ${-300 + i * 150},${925 + (i % 3) * 38} q 30,-6 56,2`} stroke={INK} strokeOpacity={0.14} strokeWidth={3} fill="none" />
        ))}
        {o.tod === "rain-eve" && Array.from({ length: 7 }).map((_, i) => <ellipse key={i} cx={260 + i * 230} cy={1000 + (i % 3) * 20} rx={84} ry={11} fill="#8fb0c6" opacity={0.5} stroke={INK} strokeOpacity={0.25} strokeWidth={2} />)}
        {o.ghostPad && <ellipse cx={LAST_STAKE.x} cy={LAST_STAKE.y + 12} rx={120} ry={22} fill="#4a3826" opacity={0.45} />}
        <path d="M 40,880 V 620" stroke={INK} strokeWidth={14} />
        <path d="M 40,880 V 620" stroke="#7a5a36" strokeWidth={8} />
      </g>
    );
  };

  const layers = (ctx: SceneCtx): Layer[] => {
    const f = ctx.f;
    const ls: Layer[] = [];
    const rg = (o.ringAt ?? []).filter((r) => f >= r).pop();
    const ring = rg != null ? Math.exp(-(f - rg) / 26) * Math.sin((f - rg) * 0.9) * 22 : 0;
    const all = o.allBells != null && f >= o.allBells ? Math.sin(f * 1.3) * 9 : 0;
    [...STAKE_BACK, ...STAKE_FRONT].slice(0, nBuff).forEach((p, i) => {
      ls.push(lay(`bd-b${i}`, p.y + 3, <Cow x={p.x} y={p.y} f={f + i * 7} kind="buffalo" mode={i % 5 === 2 ? "rest" : "stand"} s={p.s} ph={i % 4} />));
      ls.push(lay(`bd-bell${i}`, p.y + 4, <Bell x={p.x + 36 * p.s} y={p.y - 96 * p.s} swing={all * (i % 2 ? 1 : -1)} />));
      ls.push(lay(`bd-s${i}`, p.y - 1, <Stake x={p.x - 70 * p.s} y={p.y + 4} h={70} />));
    });
    const sway = o.rope === "sway" && o.swayFrom != null && f >= o.swayFrom ? Math.sin((f - o.swayFrom) * 0.22) * Math.min(1, (f - o.swayFrom) / 20) * 16 : 0;
    ls.push(lay("bd-last", LAST_STAKE.y, <Stake x={LAST_STAKE.x} y={LAST_STAKE.y} h={128} ropeColor="#d8c9a6" />));
    if (o.rope === "down" && (o.fallAt == null || f >= o.fallAt)) {
      const d = `M ${LAST_STAKE.x - 4},${LAST_STAKE.y - 100} q -40,70 -60,100 q 30,24 90,10 q 40,-14 70,10`;
      ls.push(lay("bd-rope-down", LAST_STAKE.y + 6, (
        <g>
          <path d={d} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
          <path d={d} stroke="#c9a96a" strokeWidth={5} fill="none" strokeLinecap="round" />
          <ellipse cx={LAST_STAKE.x + 40} cy={LAST_STAKE.y + 16} rx={26} ry={6} fill="#4a3826" opacity={0.8} />
        </g>
      )));
    } else {
      const d = `M ${LAST_STAKE.x},${LAST_STAKE.y - 108} q 18,46 4,92`;
      ls.push(lay("bd-rope", LAST_STAKE.y + 2, (
        <g transform={`rotate(${sway} ${LAST_STAKE.x} ${LAST_STAKE.y - 108})`}>
          <path d={d} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
          <path d={d} stroke="#d8c9a6" strokeWidth={5} fill="none" strokeLinecap="round" />
        </g>
      )));
    }
    if (o.bell && o.bell !== "none" && (o.bellAt == null || f >= o.bellAt)) ls.push(lay("bd-lastbell", LAST_STAKE.y + 3, <Bell x={LAST_STAKE.x + 14} y={LAST_STAKE.y - 84} swing={ring} />));
    if (night || o.tod === "rain-eve") {
      ls.push(lay("bd-lantern", 700, (
        <g transform="translate(900,640)">
          <path d="M 0,0 V 30" stroke={INK} strokeWidth={3} />
          <g transform="translate(0,34) scale(0.8)">
            <path d="M -13,-2 Q -15,-14 -9,-18 L 9,-18 Q 15,-14 13,-2 Z" fill="#6b6f78" stroke={INK} strokeWidth={3.4} />
            <path d="M -9,-18 L -8,-52 L 8,-52 L 9,-18 Z" fill="#ffe6a0" stroke={INK} strokeWidth={3} />
            <path d={`M 0,-24 q ${3 + Math.sin(f * 0.5) * 1.6},-8 0,-20 q -4,10 0,20 Z`} fill="#ff9a2a" />
          </g>
        </g>
      )));
    }
    return ls;
  };

  const sc: SceneDef = {
    id: o.id as SceneId,
    name: "भैंसों का बाड़ा",
    en: "Buffalo yard with twenty-one wooden stakes (Bundelkhand village)",
    blurb: "बीस भैंसें बीस खूँटों पर, और इक्कीसवाँ खूँटा हमेशा खाली — फूस का छप्पर, बाँस के खंभे, मिट्टी की दीवार",
    time: night ? "रात" : dusk ? "शाम" : "दिन",
    floor: { y0: 975, y1: 1040, s0: 1.0, s1: 1.08 },
    bounds: { x0: 0, x1: 1920 },
    spots: [
      { id: "gate", kind: "stand", x: 170, y: 1010, face: 1, why: "बाड़े के फाटक पर खड़ा है", roles: ["*"] },
      { id: "mid", kind: "stand", x: 760, y: 1018, face: 1, why: "भैंसों की कतार के सामने खड़ा है", roles: ["*"] },
      { id: "tied", kind: "stand", x: 1000, y: 1012, face: -1, why: "भैंस की रस्सी देख रहा है", roles: ["*"] },
      { id: "near-last", kind: "stand", x: 1370, y: 1020, face: 1, why: "आखिरी खूँटे के पास है", roles: ["*"] },
      { id: "at-last", kind: "stand", x: 1480, y: 1006, face: 1, why: "आखिरी खूँटे के पास है", roles: ["*"] },
      { id: "far", kind: "stand", x: 1740, y: 1018, face: -1, why: "बाड़े के दूसरे सिरे पर खड़ा है", roles: ["*"] },
      { id: "last-sit", kind: "sit", seatKind: "stool", x: 1640, y: 1000, seatH: 30, face: 1, why: "आखिरी खूँटे के पास बैठा है", roles: ["*"] },
    ],
    blocked: [{ x: 60, y: 880, w: 1050, h: 80 }, { x: 1510, y: 900, w: 100, h: 50 }],
    points: { sky: { x: 960, y: 120 }, door: { x: 60, y: 760 }, last: { x: LAST_STAKE.x, y: 800 }, rope: { x: LAST_STAKE.x, y: 830 } },
    entrances: { left: { x: -140, y: 1010 }, right: { x: 2060, y: 1018 } },
    Back: back,
    layers,
    Overlay: ({ ctx }) =>
      night ? (
        <Dark k={0.72 - ctx.blackout * 0.1} f={ctx.f} glows={[{ x: 900, y: 700, r: 430, a: 0.5 }, { x: LAST_STAKE.x, y: 860, r: 220, a: 0.12 }]} />
      ) : o.tod === "rain-eve" ? (
        <Dark k={0.4} tint="40,48,80" f={ctx.f} glows={[{ x: 900, y: 700, r: 330, a: 0.28 }]} />
      ) : dusk ? (
        <Dark k={0.3} tint="120,60,70" f={ctx.f} glows={[]} />
      ) : null,
    grade: night ? { warm: "rgba(255,190,110,0.06)", dark: 0.38 } : { warm: "rgba(255,214,150,0.1)", dark: 0.14 },
  };
  return sc;
}

export function registerScene(sc: SceneDef): string {
  (SCENES as Record<string, SceneDef>)[sc.id] = sc;
  return sc.id;
}
