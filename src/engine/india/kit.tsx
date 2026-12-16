import React from "react";
import { shade } from "../math";
import { INK, Sign, Steam } from "../furniture";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  INDIAN EDITION — world kit. Flat fills + INK outlines (FIXED STYLE). Every component anchors at the
//  ground contact point (x = centre, y = floor line) unless stated otherwise. Each one is a distinct,
//  reusable design with documented variants (see docs/ASSET_CATALOG.md, generated from CATALOG below).
// ═════════════════════════════════════════════════════════════════════════════════════════
const S = (_c: string, w = 4) => ({ stroke: INK, strokeWidth: w, strokeLinejoin: "round" as const });
export const HI = (s: string) => s; // Hindi strings are written inline; helper keeps intent explicit

// ───────────────────────────── walls, roofs, openings ─────────────────────────────
/** Mud-plastered or painted plaster wall; `peel` adds patched / peeling plaster, `damp` adds monsoon stains */
export const PlasterWall: React.FC<{ x: number; y: number; w: number; h: number; tone?: string; peel?: number; damp?: number; brick?: boolean }> = ({ x, y, w, h, tone = "#d9b88e", peel = 0.4, damp = 0, brick = false }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={tone} {...S(tone, 5)} />
    {brick && (
      <g stroke={INK} strokeOpacity={0.16} strokeWidth={2.4} fill="none">
        {Array.from({ length: Math.floor(h / 34) }).map((_, r) => (
          <path key={r} d={`M ${x},${y + 34 * r + 20} H ${x + w}`} />
        ))}
      </g>
    )}
    {peel > 0.05 && (
      <g>
        <path d={`M ${x + w * 0.1},${y + 6} q 40,30 14,70 q -30,10 -48,-20 Z`} fill={shade(tone, -22)} opacity={0.7} />
        <path d={`M ${x + w * 0.62},${y + h * 0.5} q 46,10 52,48 q -34,20 -70,-6 Z`} fill={shade(tone, 24)} stroke={INK} strokeOpacity={0.25} strokeWidth={2.5} />
        {peel > 0.5 && <path d={`M ${x + w * 0.4},${y + 14} q 26,18 4,44 q -26,0 -30,-26 Z`} fill="#c98a6a" stroke={INK} strokeOpacity={0.3} strokeWidth={2.5} />}
      </g>
    )}
    {damp > 0.05 && <path d={`M ${x},${y + h} V ${y + h - 70 * damp} q 30,-24 60,0 t 70,-6 t 80,4 t 60,-2 V ${y + h} Z`} fill={shade(tone, -34)} opacity={0.35} />}
  </g>
);

/** Country-tile (khaprail) roof seen from the front: slanted terracotta tiles on a timber truss */
export const TiledRoof: React.FC<{ x: number; y: number; w: number; h?: number; color?: string }> = ({ x, y, w, h = 90, color = "#b8643a" }) => (
  <g>
    <path d={`M ${x - 24},${y} L ${x + 40},${y - h} L ${x + w - 40},${y - h} L ${x + w + 24},${y} Z`} fill={color} {...S(color, 5)} />
    {Array.from({ length: 4 }).map((_, r) => (
      <path key={r} d={`M ${x - 24 + r * 16},${y - r * (h / 4)} H ${x + w + 24 - r * 16}`} stroke={INK} strokeOpacity={0.35} strokeWidth={3} />
    ))}
    {Array.from({ length: Math.floor(w / 26) }).map((_, i) => (
      <path key={i} d={`M ${x + 14 + i * 26},${y - 2} l 10,-${h - 6}`} stroke={shade(color, -26)} strokeWidth={2.4} opacity={0.5} />
    ))}
    <rect x={x - 24} y={y - 6} width={w + 48} height={12} fill="#6b4a2f" {...S("", 4)} />
  </g>
);

export const ThatchLeanTo: React.FC<{ x: number; y: number; w: number; h?: number }> = ({ x, y, w, h = 70 }) => (
  <g>
    <path d={`M ${x - 20},${y} L ${x + 10},${y - h} L ${x + w - 10},${y - h} L ${x + w + 20},${y} Z`} fill="#c9a64a" {...S("", 4.5)} />
    {Array.from({ length: Math.floor(w / 14) }).map((_, i) => (
      <path key={i} d={`M ${x + i * 14 + 6},${y - h + 4} l ${(i % 3) * 2 - 2},${h - 8}`} stroke="#8a6f2a" strokeWidth={2.2} opacity={0.6} />
    ))}
    <path d={`M ${x - 20},${y} q 20,12 40,0 t 40,0 t 40,0 t 40,0`} fill="none" stroke="#8a6f2a" strokeWidth={3} />
    {[x, x + w].map((px, i) => (
      <rect key={i} x={px - 6} y={y} width={12} height={170} fill="#7a5a36" {...S("", 4)} />
    ))}
  </g>
);

export const Doorway: React.FC<{ x: number; y: number; w?: number; h?: number; color?: string; open?: number; curtain?: string }> = ({ x, y, w = 130, h = 250, color = "#2e7d9a", open = 0, curtain }) => (
  <g>
    <rect x={x - w / 2 - 12} y={y - h - 12} width={w + 24} height={h + 12} fill="#d8c8a8" {...S("", 5)} />
    <rect x={x - w / 2} y={y - h} width={w} height={h} fill={open > 0.1 ? "#3a2a22" : color} {...S("", 5)} />
    {open < 0.1 && (
      <g stroke={INK} strokeWidth={3} fill="none">
        <path d={`M ${x},${y - h} V ${y}`} />
        <rect x={x - w / 2 + 10} y={y - h + 16} width={w / 2 - 18} height={h * 0.38} />
        <rect x={x + 8} y={y - h + 16} width={w / 2 - 18} height={h * 0.38} />
        <circle cx={x - 10} cy={y - h * 0.46} r={5} fill="#e3b341" />
      </g>
    )}
    {curtain && <path d={`M ${x - w / 2},${y - h} H ${x + w / 2} V ${y - h * 0.4} q -20,16 -40,0 t -40,0 t -40,0 V ${y - h}`} fill={curtain} {...S("", 3.5)} />}
  </g>
);

export const BarredWindow: React.FC<{ x: number; y: number; w?: number; h?: number; frame?: string; lit?: boolean }> = ({ x, y, w = 110, h = 130, frame = "#6b8f9a", lit = false }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={lit ? "#ffe08a" : "#2b3a4a"} {...S("", 4.5)} />
    <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} fill="none" stroke={frame} strokeWidth={7} />
    {Array.from({ length: 5 }).map((_, i) => (
      <path key={i} d={`M ${x + 14 + i * ((w - 28) / 4)},${y} V ${y + h}`} stroke={INK} strokeWidth={3} />
    ))}
  </g>
);

/** carved jharokha (projecting balcony window) – Rajasthan / Old Delhi havelis */
export const Jharokha: React.FC<{ x: number; y: number; w?: number; tone?: string }> = ({ x, y, w = 160, tone = "#d9a066" }) => (
  <g>
    <path d={`M ${x - 12},${y + 130} h ${w + 24} v 18 h -${w + 24} Z`} fill={shade(tone, -14)} {...S("", 4)} />
    <rect x={x} y={y} width={w} height={130} fill={tone} {...S("", 5)} />
    <path d={`M ${x + 14},${y + 128} V ${y + 40} Q ${x + w / 2},${y - 6} ${x + w - 14},${y + 40} V ${y + 128} Z`} fill="#3a2a22" {...S("", 4)} />
    {[0.3, 0.5, 0.7].map((u) => (
      <path key={u} d={`M ${x + w * u},${y + 20} V ${y + 128}`} stroke={tone} strokeWidth={5} />
    ))}
    <path d={`M ${x - 6},${y} Q ${x + w / 2},${y - 70} ${x + w + 6},${y} Z`} fill={shade(tone, 10)} {...S("", 4.5)} />
    <circle cx={x + w / 2} cy={y - 30} r={7} fill="#c8281e" {...S("", 3)} />
  </g>
);

/** scalloped Mughal/Rajput arch opening */
export const ArchOpening: React.FC<{ x: number; y: number; w?: number; h?: number; tone?: string; inside?: string }> = ({ x, y, w = 200, h = 300, tone = "#e0b27a", inside = "#4a3328" }) => (
  <g>
    <rect x={x - w / 2 - 18} y={y - h - 16} width={w + 36} height={h + 16} fill={tone} {...S("", 5)} />
    <path d={`M ${x - w / 2},${y} V ${y - h * 0.62} Q ${x - w / 2},${y - h * 0.82} ${x - w * 0.25},${y - h * 0.9} Q ${x},${y - h * 1.08} ${x + w * 0.25},${y - h * 0.9} Q ${x + w / 2},${y - h * 0.82} ${x + w / 2},${y - h * 0.62} V ${y} Z`} fill={inside} {...S("", 5)} />
    <path d={`M ${x - w / 2 + 14},${y} V ${y - h * 0.6} Q ${x},${y - h * 0.98} ${x + w / 2 - 14},${y - h * 0.6} V ${y}`} fill="none" stroke={shade(tone, -30)} strokeWidth={3} opacity={0.6} />
  </g>
);

// ───────────────────────────── Hindi signage ─────────────────────────────
/** painted shop-board: two-line Hindi board with a coloured band (painted-sign look) */
export const ShopBoard: React.FC<{ x: number; y: number; w: number; h?: number; text: string; sub?: string; bg?: string; fg?: string }> = ({ x, y, w, h = 70, text, sub, bg = "#1f6f8b", fg = "#fff3df" }) => (
  <g>
    <Sign x={x} y={y} w={w} h={h} text={text} bg={bg} fg={fg} size={Math.min(46, h * 0.62)} />
    {sub && (
      <g>
        <rect x={x} y={y + h} width={w} height={26} fill={shade(bg, -20)} {...S("", 3.5)} />
        <text x={x + w / 2} y={y + h + 19} textAnchor="middle" fontSize={17} fontWeight={700} fill="#fff3df">
          {sub}
        </text>
      </g>
    )}
  </g>
);

/** stacked layered posters / notices on a wall – each with a reason (see scene use) */
export const WallPosters: React.FC<{ x: number; y: number; seed?: number }> = ({ x, y, seed = 0 }) => {
  const cols = ["#f0c419", "#d6336c", "#5aa545", "#f4efe6", "#1f6f8b"];
  return (
    <g>
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`rotate(${((i + seed) % 3) * 2 - 2} ${x + i * 34} ${y})`}>
          <rect x={x + i * 34} y={y + (i % 2) * 14} width={46} height={64} fill={cols[(i + seed) % cols.length]} {...S("", 3)} />
          <path d={`M ${x + i * 34 + 6},${y + 14 + (i % 2) * 14} h 34 M ${x + i * 34 + 6},${y + 26 + (i % 2) * 14} h 24`} stroke={INK} strokeOpacity={0.5} strokeWidth={3} />
        </g>
      ))}
    </g>
  );
};

// ───────────────────────────── household ─────────────────────────────
export const HandPump: React.FC<{ x: number; y: number; f: number; pump?: number }> = ({ x, y, f, pump = 0 }) => {
  const h = pump > 0 ? Math.sin(f / 6) * 14 * pump : 0;
  return (
    <g>
      <ellipse cx={x} cy={y + 2} rx={88} ry={10} fill="rgba(43,29,51,0.18)" />
      <path d={`M ${x - 80},${y} L ${x - 66},${y - 30} L ${x + 66},${y - 30} L ${x + 80},${y} Z`} fill="#b9b3a8" {...S("", 4.5)} />
      <path d={`M ${x - 46},${y - 30} q 0,-14 20,-14 h 52 q 20,0 20,14`} fill="#9d978c" {...S("", 3)} />
      <rect x={x - 12} y={y - 250} width={24} height={220} fill="#2e6aa3" {...S("", 4.5)} />
      <rect x={x - 22} y={y - 270} width={44} height={36} rx={8} fill="#2a5c8f" {...S("", 4.5)} />
      <path d={`M ${x + 22},${y - 120} q 40,2 58,22 l -4,10 q -22,-16 -54,-14 Z`} fill="#2e6aa3" {...S("", 4)} />
      <g transform={`rotate(${-24 + h} ${x} ${y - 252})`}>
        <path d={`M ${x - 4},${y - 252} L ${x - 90},${y - 282} L ${x - 90},${y - 296} L ${x + 6},${y - 262}`} fill="#d9503f" {...S("", 4)} />
        <circle cx={x} cy={y - 254} r={9} fill="#6b6b78" {...S("", 3.5)} />
      </g>
      {pump > 0 && <path d={`M ${x + 76},${y - 100} q 10,40 8,92`} stroke="#8fc4e8" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.85} />}
      <ellipse cx={x + 84} cy={y - 2} rx={30} ry={7} fill="#8fc4e8" opacity={0.6} />
    </g>
  );
};

export const Matka: React.FC<{ x: number; y: number; s?: number; lid?: boolean; tone?: string }> = ({ x, y, s = 1, lid = true, tone = "#b8643a" }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <ellipse cx={0} cy={2} rx={42} ry={7} fill="rgba(43,29,51,0.16)" />
    <path d="M -16,-92 Q -48,-70 -44,-34 Q -40,0 0,0 Q 40,0 44,-34 Q 48,-70 16,-92 Z" fill={tone} {...S("", 4.5)} />
    <path d="M -34,-52 Q 0,-40 34,-52" fill="none" stroke={shade(tone, -34)} strokeWidth={3} />
    <ellipse cx={0} cy={-92} rx={17} ry={5} fill={shade(tone, -22)} {...S("", 3.5)} />
    {lid && <path d="M -22,-98 q 22,-14 44,0 Z" fill="#8a4a28" {...S("", 3.5)} />}
  </g>
);

/** clay chulha with a pot on it: fire flicker + rising smoke (drive by f) */
export const Chulha: React.FC<{ x: number; y: number; f: number; lit?: boolean; pot?: string }> = ({ x, y, f, lit = true, pot = "#6b6b78" }) => (
  <g>
    <ellipse cx={x} cy={y + 2} rx={84} ry={10} fill="rgba(43,29,51,0.18)" />
    <path d={`M ${x - 70},${y} Q ${x - 76},${y - 60} ${x - 48},${y - 78} L ${x + 48},${y - 78} Q ${x + 76},${y - 60} ${x + 70},${y} Z`} fill="#a9825a" {...S("", 5)} />
    <path d={`M ${x - 28},${y} Q ${x - 28},${y - 44} ${x},${y - 46} Q ${x + 28},${y - 44} ${x + 28},${y} Z`} fill="#2a1c18" {...S("", 4)} />
    {lit && (
      <g>
        <path d={`M ${x - 16},${y - 4} Q ${x - 10},${y - 28 - Math.sin(f / 3) * 5} ${x},${y - 18} Q ${x + 10},${y - 36 + Math.sin(f / 2.4) * 5} ${x + 16},${y - 4} Z`} fill="#ffb347" {...S("", 2.5)} />
        <path d={`M ${x - 7},${y - 4} Q ${x},${y - 20 - Math.sin(f / 2) * 3} ${x + 7},${y - 4} Z`} fill="#fff3b0" />
      </g>
    )}
    <path d={`M ${x - 44},${y - 78} Q ${x - 56},${y - 128} ${x - 36},${y - 150} L ${x + 36},${y - 150} Q ${x + 56},${y - 128} ${x + 44},${y - 78} Z`} fill={pot} {...S("", 5)} />
    <ellipse cx={x} cy={y - 150} rx={38} ry={9} fill={shade(pot, 24)} {...S("", 4)} />
    <path d={`M ${x - 40},${y - 126} h -22 M ${x + 40},${y - 126} h 22`} stroke={INK} strokeWidth={6} strokeLinecap="round" />
    {lit && <Steam x={x} y={y - 160} f={f} n={4} color="#e9e6e1" />}
    <path d={`M ${x + 58},${y - 12} l 40,-6 l 6,10 l -42,8 Z`} fill="#8f8a95" {...S("", 3)} />
  </g>
);

export const Tulsi: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g>
    <path d={`M ${x - 40},${y} L ${x - 34},${y - 70} L ${x + 34},${y - 70} L ${x + 40},${y} Z`} fill="#e8dcc4" {...S("", 4.5)} />
    <rect x={x - 38} y={y - 82} width={76} height={14} fill="#d9c9a8" {...S("", 4)} />
    <rect x={x - 12} y={y - 130} width={24} height={50} rx={6} fill="#b8643a" {...S("", 3.5)} />
    {[-1, 0, 1].map((k) => (
      <g key={k} transform={`rotate(${k * 22 + Math.sin(f / 22 + k) * 2} ${x} ${y - 130})`}>
        <ellipse cx={x} cy={y - 168} rx={11} ry={26} fill="#4f8a4a" {...S("", 3)} />
      </g>
    ))}
    <path d={`M ${x - 20},${y - 70} h 40`} stroke="#d9503f" strokeWidth={4} />
  </g>
);

export const Diya: React.FC<{ x: number; y: number; f: number; s?: number }> = ({ x, y, f, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M -16,0 Q -18,-12 -6,-12 L 14,-12 Q 22,-12 24,-20 Q 18,-6 12,0 Z" fill="#b8643a" {...S("", 3)} />
    <ellipse cx={0} cy={-26 + Math.sin(f / 3) * 1.6} rx={5} ry={11} fill="#ffb347" {...S("", 2)} />
    <ellipse cx={0} cy={-24} rx={2.2} ry={5.5} fill="#fff3b0" />
    <circle cx={0} cy={-26} r={26} fill="#ffb347" opacity={0.12} />
  </g>
);

export const DungCakes: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    {Array.from({ length: 12 }).map((_, i) => (
      <ellipse key={i} cx={x + (i % 4) * 34 - 50 + (Math.floor(i / 4) % 2) * 14} cy={y - 14 - Math.floor(i / 4) * 17} rx={22} ry={8} fill="#8a6a4a" stroke={INK} strokeWidth={3} />
    ))}
  </g>
);

export const Almirah: React.FC<{ x: number; y: number; w?: number; h?: number; color?: string }> = ({ x, y, w = 170, h = 380, color = "#6f8a9a" }) => (
  <g>
    <ellipse cx={x} cy={y + 2} rx={w / 2 + 8} ry={8} fill="rgba(43,29,51,0.18)" />
    <rect x={x - w / 2} y={y - h} width={w} height={h - 16} fill={color} {...S("", 5)} />
    <rect x={x - w / 2 + 10} y={y - h + 12} width={w / 2 - 14} height={h - 44} fill={shade(color, 10)} {...S("", 3.5)} />
    <rect x={x + 4} y={y - h + 12} width={w / 2 - 14} height={h - 44} fill={shade(color, 10)} {...S("", 3.5)} />
    <circle cx={x - 8} cy={y - h / 2} r={5} fill="#e3b341" {...S("", 2.5)} />
    <circle cx={x + 12} cy={y - h / 2} r={5} fill="#e3b341" {...S("", 2.5)} />
    <rect x={x - w / 2 + 6} y={y - 16} width={14} height={16} fill={INK} />
    <rect x={x + w / 2 - 20} y={y - 16} width={14} height={16} fill={INK} />
  </g>
);

export const CeilingFan: React.FC<{ x: number; y: number; f: number; speed?: number }> = ({ x, y, f, speed = 1 }) => {
  const a = f * 26 * speed;
  return (
    <g>
      <rect x={x - 4} y={y - 70} width={8} height={70} fill="#6b6b78" {...S("", 2.5)} />
      {[0, 120, 240].map((r) => (
        <ellipse key={r} cx={x + Math.cos(((a + r) * Math.PI) / 180) * 110} cy={y + 6 + Math.sin(((a + r) * Math.PI) / 180) * 12} rx={86} ry={7} fill="#e9e1d3" stroke={INK} strokeWidth={3} opacity={0.92} transform={`rotate(${Math.sin(((a + r) * Math.PI) / 180) * 2} ${x} ${y})`} />
      ))}
      <ellipse cx={x} cy={y + 4} rx={26} ry={14} fill="#8f8a95" {...S("", 4)} />
    </g>
  );
};

export const OldTV: React.FC<{ x: number; y: number; f: number; on?: boolean }> = ({ x, y, f, on = true }) => (
  <g>
    <rect x={x - 90} y={y - 150} width={180} height={150} rx={14} fill="#3a2f40" {...S("", 5)} />
    <rect x={x - 76} y={y - 136} width={124} height={106} rx={10} fill={on ? (Math.floor(f / 18) % 2 ? "#9fd0f0" : "#f0c9a0") : "#1c1a22"} {...S("", 3.5)} />
    {on && <rect x={x - 76} y={y - 136 + ((f * 2) % 106)} width={124} height={6} fill="#fff" opacity={0.14} />}
    <circle cx={x + 68} cy={y - 112} r={8} fill="#b9b4bd" {...S("", 2.5)} />
    <circle cx={x + 68} cy={y - 84} r={8} fill="#b9b4bd" {...S("", 2.5)} />
    <path d={`M ${x - 30},${y - 150} L ${x - 56},${y - 200} M ${x + 20},${y - 150} L ${x + 50},${y - 200}`} stroke={INK} strokeWidth={4} strokeLinecap="round" />
  </g>
);

export const PoojaShelf: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g>
    <path d={`M ${x - 70},${y} h 140 v -10 h -140 Z`} fill="#9a6a43" {...S("", 4)} />
    <rect x={x - 60} y={y - 130} width={120} height={120} fill="#f6e3b8" {...S("", 4.5)} />
    <path d={`M ${x - 60},${y - 130} Q ${x},${y - 176} ${x + 60},${y - 130}`} fill="#d98a1f" {...S("", 4)} />
    <circle cx={x} cy={y - 84} r={20} fill="#e3b341" {...S("", 3)} />
    <path d={`M ${x - 12},${y - 70} q 12,-34 24,0 Z`} fill="#d6336c" {...S("", 2.5)} />
    <path d={`M ${x - 50},${y - 116} q 20,30 50,0 q 30,30 50,0`} fill="none" stroke="#e8742a" strokeWidth={6} />
    <Diya x={x - 40} y={y - 12} f={f} s={0.8} />
    <Diya x={x + 40} y={y - 12} f={f + 7} s={0.8} />
  </g>
);

export const WallClock: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g>
    <circle cx={x} cy={y} r={34} fill="#fffaf0" {...S("", 4.5)} />
    <path d={`M ${x},${y} L ${x},${y - 22}`} stroke={INK} strokeWidth={4} strokeLinecap="round" transform={`rotate(${(f / 40) % 360} ${x} ${y})`} />
    <path d={`M ${x},${y} L ${x + 16},${y}`} stroke={INK} strokeWidth={4} strokeLinecap="round" transform={`rotate(${(f / 480) % 360} ${x} ${y})`} />
    <circle cx={x} cy={y} r={3} fill={INK} />
  </g>
);

export const Calendar: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    <rect x={x} y={y} width={62} height={86} fill="#fff8e6" {...S("", 3.5)} />
    <rect x={x} y={y} width={62} height={30} fill="#d9503f" {...S("", 3.5)} />
    <circle cx={x + 31} cy={y + 56} r={17} fill="#f0c419" {...S("", 2.5)} />
    <path d={`M ${x + 31},${y - 8} v 10`} stroke={INK} strokeWidth={3} />
  </g>
);

export const FamilyPhotos: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    {[0, 1, 2].map((i) => (
      <g key={i}>
        <rect x={x + i * 74} y={y + (i === 1 ? -22 : 0)} width={58} height={74} fill="#9a6a43" {...S("", 3.5)} />
        <rect x={x + i * 74 + 7} y={y + 7 + (i === 1 ? -22 : 0)} width={44} height={60} fill={["#c9b7d9", "#b9d3c7", "#f0c6a0"][i]} {...S("", 2)} />
        <circle cx={x + i * 74 + 29} cy={y + 30 + (i === 1 ? -22 : 0)} r={10} fill="#d8a678" />
      </g>
    ))}
  </g>
);

// ───────────────────────────── plants & land ─────────────────────────────
const sway = (f: number, ph = 0, a = 2) => Math.sin(f / 30 + ph) * a;
export const NeemTree: React.FC<{ x: number; y: number; s?: number; f: number; ph?: number }> = ({ x, y, s = 1, f, ph = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M -20,0 Q -30,-140 -10,-260 L 14,-260 Q 28,-140 22,0 Z" fill="#7a5a3a" {...S("", 5)} />
    <path d="M 0,-180 L -80,-250 M 4,-210 L 90,-290" stroke="#7a5a3a" strokeWidth={14} strokeLinecap="round" />
    <g transform={`rotate(${sway(f, ph)} 0 -260)`}>
      {[[-110, -330, 90], [-20, -380, 110], [90, -340, 96], [-60, -300, 80], [60, -300, 84], [150, -290, 66], [-170, -280, 62]].map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill={i % 2 ? "#5d9a4a" : "#4f8a4a"} {...S("", 4.5)} />
      ))}
    </g>
  </g>
);

export const BanyanTree: React.FC<{ x: number; y: number; s?: number; f: number }> = ({ x, y, s = 1, f }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M -50,0 Q -60,-120 -30,-230 L 40,-230 Q 66,-120 54,0 Z" fill="#7a5a3a" {...S("", 5)} />
    {[-150, -100, 120, 170].map((rx, i) => (
      <path key={i} d={`M ${rx},-250 L ${rx + (i % 2 ? 4 : -4)},0`} stroke="#6a4a2e" strokeWidth={9} strokeLinecap="round" />
    ))}
    <g transform={`rotate(${sway(f, 1, 1.2)} 0 -240)`}>
      <ellipse cx={0} cy={-330} rx={260} ry={120} fill="#3f7a3a" {...S("", 5)} />
      <ellipse cx={-90} cy={-370} rx={130} ry={70} fill="#4f8a4a" />
      <ellipse cx={110} cy={-360} rx={120} ry={64} fill="#4f8a4a" />
    </g>
  </g>
);

export const MangoTree: React.FC<{ x: number; y: number; s?: number; f: number }> = ({ x, y, s = 1, f }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M -16,0 Q -22,-110 -8,-200 L 14,-200 Q 24,-110 18,0 Z" fill="#6a4a2e" {...S("", 4.5)} />
    <g transform={`rotate(${sway(f, 2)} 0 -200)`}>
      <ellipse cx={0} cy={-290} rx={170} ry={110} fill="#2f6a3a" {...S("", 5)} />
      {[[-70, -300], [40, -340], [90, -270], [-20, -250]].map(([cx, cy], i) => (
        <ellipse key={i} cx={cx} cy={cy} rx={11} ry={16} fill="#e3b341" {...S("", 2.5)} />
      ))}
    </g>
  </g>
);

export const Marigold: React.FC<{ x: number; y: number; n?: number }> = ({ x, y, n = 5 }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => (
      <g key={i}>
        <path d={`M ${x + i * 22},${y} v -${30 + (i % 3) * 10}`} stroke="#4f8a4a" strokeWidth={4} />
        <circle cx={x + i * 22} cy={y - 34 - (i % 3) * 10} r={11} fill={i % 2 ? "#f0a419" : "#e8742a"} {...S("", 2.5)} />
      </g>
    ))}
  </g>
);

/** crop field band in perspective rows; kind sets the plant: wheat / mustard / paddy / sugarcane */
export const CropField: React.FC<{ x: number; y: number; w: number; h: number; kind: "wheat" | "mustard" | "paddy" | "sugarcane"; f: number }> = ({ x, y, w, h, kind, f }) => {
  const base = { wheat: "#d9b84a", mustard: "#f0c419", paddy: "#7ab04a", sugarcane: "#3f8a4a" }[kind];
  const rows = 5;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={base} {...S("", 4)} />
      {Array.from({ length: rows }).map((_, r) => (
        <g key={r} opacity={0.9}>
          {Array.from({ length: Math.floor(w / (24 + r * 4)) }).map((__, i) => {
            const px = x + 10 + i * (24 + r * 4) + (r % 2) * 10;
            const py = y + 20 + r * ((h - 26) / rows);
            const sw = Math.sin(f / 26 + i * 0.7 + r) * 3;
            return kind === "sugarcane" ? (
              <path key={i} d={`M ${px},${py + 18} l ${sw},-${46 + r * 3} l 8,-8 M ${px + sw},${py - 28 - r * 3} l -10,-10`} stroke={shade(base, -30)} strokeWidth={3.4} fill="none" />
            ) : kind === "mustard" ? (
              <g key={i}>
                <path d={`M ${px},${py + 12} l ${sw * 0.6},-22`} stroke="#4f8a4a" strokeWidth={2.6} />
                <circle cx={px + sw * 0.6} cy={py - 12} r={4.2} fill="#ffd23f" stroke={INK} strokeOpacity={0.4} strokeWidth={1.2} />
              </g>
            ) : (
              <path key={i} d={`M ${px},${py + 12} q ${sw},-14 ${sw * 1.4},-26 M ${px + sw * 1.4},${py - 14} l 5,-6 M ${px + sw * 1.4},${py - 14} l -5,-6`} stroke={shade(base, -34)} strokeWidth={2.6} fill="none" strokeLinecap="round" />
            );
          })}
        </g>
      ))}
    </g>
  );
};

export const Pond: React.FC<{ x: number; y: number; w: number; h: number; f: number }> = ({ x, y, w, h, f }) => (
  <g>
    <ellipse cx={x} cy={y} rx={w / 2 + 24} ry={h / 2 + 12} fill="#b79a6a" {...S("", 4.5)} />
    <ellipse cx={x} cy={y} rx={w / 2} ry={h / 2} fill="#6fa8b8" {...S("", 4)} />
    {[0, 1, 2, 3].map((i) => (
      <path key={i} d={`M ${x - w / 3 + i * (w / 5)},${y - 8 + (i % 2) * 24} q 14,-6 28,0 t 28,0`} stroke="#fff" strokeOpacity={0.5 + Math.sin(f / 18 + i) * 0.2} strokeWidth={3} fill="none" />
    ))}
    {[0, 1, 2].map((i) => (
      <ellipse key={i} cx={x - w / 4 + i * (w / 4)} cy={y + 18 - (i % 2) * 30} rx={20} ry={7} fill="#4f8a4a" {...S("", 2.5)} />
    ))}
    <circle cx={x + w / 4} cy={y - 14} r={7} fill="#e87aa0" {...S("", 2.5)} />
  </g>
);

// ───────────────────────────── temples, ghats, architecture ─────────────────────────────
export const Shikhara: React.FC<{ x: number; y: number; s?: number; tone?: string; flag?: string; f: number }> = ({ x, y, s = 1, tone = "#e8c48a", flag = "#e8742a", f }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-120} y={-200} width={240} height={200} fill={tone} {...S("", 5)} />
    <path d="M -100,-200 Q -90,-330 0,-470 Q 90,-330 100,-200 Z" fill={shade(tone, -6)} {...S("", 5)} />
    {[-300, -250, -200].map((yy, i) => (
      <path key={yy} d={`M ${-72 + i * 12},${yy} Q 0,${yy - 24} ${72 - i * 12},${yy}`} fill="none" stroke={INK} strokeOpacity={0.4} strokeWidth={3} />
    ))}
    <ellipse cx={0} cy={-476} rx={22} ry={12} fill="#e3b341" {...S("", 4)} />
    <path d="M 0,-490 V -560" stroke={INK} strokeWidth={5} />
    <path d={`M 2,-558 q 30,${6 + Math.sin(f / 7) * 4} 54,-2 q -22,18 -54,12 Z`} fill={flag} {...S("", 3.5)} />
    <path d="M -34,0 V -100 Q 0,-140 34,-100 V 0" fill="#3a2a22" {...S("", 4.5)} />
    <path d="M -24,-20 Q 0,-8 24,-20" stroke="#e3b341" strokeWidth={4} fill="none" />
  </g>
);

export const GhatSteps: React.FC<{ x: number; y: number; w: number; n?: number; tone?: string }> = ({ x, y, w, n = 6, tone = "#cdb48a" }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => (
      <g key={i}>
        <rect x={x + i * 14} y={y - (i + 1) * 28} width={w - i * 28} height={28} fill={shade(tone, -i * 3)} {...S("", 4)} />
        <path d={`M ${x + i * 14 + 8},${y - (i + 1) * 28 + 8} h ${w - i * 28 - 16}`} stroke="#fff" strokeOpacity={0.25} strokeWidth={3} />
      </g>
    ))}
  </g>
);

/** Indian Railways-style platform shelter pillar + hanging station board */
export const StationBoard: React.FC<{ x: number; y: number; name: string; en: string }> = ({ x, y, name, en }) => (
  <g>
    <path d={`M ${x - 150},${y - 40} v 40 M ${x + 150},${y - 40} v 40`} stroke={INK} strokeWidth={5} />
    <rect x={x - 190} y={y} width={380} height={96} rx={6} fill="#f2c200" {...S("", 5)} />
    <text x={x} y={y + 52} textAnchor="middle" fontSize={50} fontWeight={700} fill={INK}>
      {name}
    </text>
    <text x={x} y={y + 84} textAnchor="middle" fontSize={22} fontWeight={700} fill={INK}>
      {en}
    </text>
  </g>
);

export const Wires: React.FC<{ x1: number; x2: number; y: number; sag?: number; n?: number }> = ({ x1, x2, y, sag = 40, n = 3 }) => (
  <g fill="none" stroke={INK} strokeWidth={3} opacity={0.8}>
    {Array.from({ length: n }).map((_, i) => (
      <path key={i} d={`M ${x1},${y + i * 11} Q ${(x1 + x2) / 2},${y + sag + i * 11 + (i % 2) * 14} ${x2},${y + i * 11 + (i === 1 ? 10 : 0)}`} />
    ))}
  </g>
);

export const ElectricPole: React.FC<{ x: number; y: number; h?: number }> = ({ x, y, h = 560 }) => (
  <g>
    <rect x={x - 10} y={y - h} width={20} height={h} fill="#8f8a95" {...S("", 4.5)} />
    <rect x={x - 70} y={y - h + 20} width={140} height={12} fill="#6b6b78" {...S("", 3.5)} />
    <rect x={x - 54} y={y - h + 54} width={108} height={10} fill="#6b6b78" {...S("", 3.5)} />
    {[-60, -30, 0, 30, 60].map((dx) => (
      <circle key={dx} cx={x + dx} cy={y - h + 18} r={5} fill="#e9e1d3" {...S("", 2)} />
    ))}
    <rect x={x + 10} y={y - 300} width={42} height={58} fill="#3a4a5a" {...S("", 3.5)} />
  </g>
);

export const WaterTank: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-30} y={-28} width={14} height={30} fill="#7a7480" {...S("", 3)} />
    <rect x={16} y={-28} width={14} height={30} fill="#7a7480" {...S("", 3)} />
    <path d="M -46,-28 L -40,-110 L 40,-110 L 46,-28 Z" fill="#1f4a8f" {...S("", 4.5)} />
    <ellipse cx={0} cy={-110} rx={40} ry={9} fill="#2f6ab0" {...S("", 3.5)} />
    <path d="M -43,-58 H 43" stroke={INK} strokeOpacity={0.4} strokeWidth={3} />
  </g>
);

// ───────────────────────────── market & shop ─────────────────────────────
export type Goods = "tomato" | "potato" | "onion" | "greens" | "lemon" | "cauliflower" | "marigold" | "banana" | "chilli" | "mango";
const goodsColor: Record<Goods, string> = { tomato: "#d9503f", potato: "#c9a064", onion: "#b5527a", greens: "#4f9a4a", lemon: "#f0d419", cauliflower: "#f1ede0", marigold: "#f0a419", banana: "#f0d040", chilli: "#c8281e", mango: "#e8a21f" };
export const GoodsPile: React.FC<{ x: number; y: number; kind: Goods; w?: number }> = ({ x, y, kind, w = 120 }) => {
  const c = goodsColor[kind];
  return (
    <g>
      <path d={`M ${x - w / 2},${y} Q ${x},${y - 56} ${x + w / 2},${y} Z`} fill={c} {...S("", 3.5)} />
      {Array.from({ length: 9 }).map((_, i) => (
        <circle key={i} cx={x - w / 2 + 16 + ((i * 29) % (w - 28))} cy={y - 8 - ((i * 13) % 30)} r={kind === "lemon" || kind === "chilli" ? 6 : 9} fill={shade(c, i % 2 ? 14 : -10)} stroke={INK} strokeOpacity={0.5} strokeWidth={1.8} />
      ))}
    </g>
  );
};

/** wooden stall (thela / gaddi) with an awning, a weighing scale and piles of goods */
export const MarketStall: React.FC<{ x: number; y: number; w?: number; goods: Goods[]; awning?: string; board?: string; f?: number }> = ({ x, y, w = 330, goods, awning = "#d9503f", board }) => (
  <g>
    <ellipse cx={x} cy={y + 4} rx={w / 2 + 16} ry={9} fill="rgba(43,29,51,0.18)" />
    <rect x={x - w / 2 + 12} y={y - 200} width={10} height={200} fill="#7a5a36" {...S("", 3.5)} />
    <rect x={x + w / 2 - 22} y={y - 200} width={10} height={200} fill="#7a5a36" {...S("", 3.5)} />
    <path d={`M ${x - w / 2 - 10},${y - 190} L ${x + w / 2 + 10},${y - 190} L ${x + w / 2 - 6},${y - 250} L ${x - w / 2 + 6},${y - 250} Z`} fill={awning} {...S("", 4.5)} />
    {Array.from({ length: Math.floor(w / 44) }).map((_, i) => (
      <path key={i} d={`M ${x - w / 2 + 10 + i * 44},${y - 250} l -6,60`} stroke="#fff3df" strokeWidth={9} opacity={0.5} />
    ))}
    <path d={`M ${x - w / 2 - 10},${y - 190} q 12,16 24,0 t 24,0 t 24,0 t 24,0 t 24,0 t 24,0 t 24,0 t 24,0 t 24,0 t 24,0 t 24,0 t 24,0 t 24,0 t 24,0`} fill="none" stroke={INK} strokeWidth={3} opacity={0} />
    <rect x={x - w / 2} y={y - 96} width={w} height={86} fill="#a4713f" {...S("", 5)} />
    <rect x={x - w / 2 - 6} y={y - 110} width={w + 12} height={20} fill="#b88459" {...S("", 4.5)} />
    {goods.map((g, i) => (
      <GoodsPile key={i} x={x - w / 2 + 50 + i * ((w - 100) / Math.max(1, goods.length - 1 || 1))} y={y - 110} kind={g} w={Math.min(130, (w - 40) / goods.length)} />
    ))}
    <path d={`M ${x + w / 2 - 50},${y - 186} v 30`} stroke={INK} strokeWidth={3} />
    <path d={`M ${x + w / 2 - 70},${y - 156} h 40 M ${x + w / 2 - 70},${y - 156} v 16 h 14 v -16 M ${x + w / 2 - 30},${y - 156} v 16 h -14`} stroke={INK} strokeWidth={3} fill="none" />
    {board && <ShopBoard x={x - 70} y={y - 168} w={140} h={36} text={board} bg="#fff3df" fg={INK} />}
  </g>
);

export const Garland: React.FC<{ x1: number; x2: number; y: number; f: number; colors?: string[] }> = ({ x1, x2, y, f, colors = ["#f0a419", "#e8742a"] }) => {
  const n = Math.floor((x2 - x1) / 22);
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => {
        const u = i / (n - 1);
        return <circle key={i} cx={x1 + u * (x2 - x1)} cy={y + Math.sin(u * Math.PI) * 40 + Math.sin(f / 20 + i) * 1.6} r={9} fill={colors[i % colors.length]} {...S("", 2)} />;
      })}
    </g>
  );
};

export const Bunting: React.FC<{ x1: number; x2: number; y: number; f: number }> = ({ x1, x2, y, f }) => {
  const n = Math.floor((x2 - x1) / 36);
  const cols = ["#e8742a", "#d6336c", "#f0c419", "#5aa545", "#1f6f8b"];
  return (
    <g>
      <path d={`M ${x1},${y} Q ${(x1 + x2) / 2},${y + 44} ${x2},${y}`} stroke={INK} strokeWidth={3} fill="none" />
      {Array.from({ length: n }).map((_, i) => {
        const u = (i + 0.5) / n;
        const cx = x1 + u * (x2 - x1);
        const cy = y + Math.sin(u * Math.PI) * 44 * 0.98;
        return <path key={i} d={`M ${cx - 12},${cy} L ${cx + 12},${cy} L ${cx + Math.sin(f / 12 + i) * 2},${cy + 30} Z`} fill={cols[i % cols.length]} {...S("", 2.5)} />;
      })}
    </g>
  );
};

export const Tandoor: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g>
    <ellipse cx={x} cy={y + 2} rx={74} ry={9} fill="rgba(43,29,51,0.2)" />
    <path d={`M ${x - 56},${y} Q ${x - 70},${y - 90} ${x - 40},${y - 130} L ${x + 40},${y - 130} Q ${x + 70},${y - 90} ${x + 56},${y} Z`} fill="#b8643a" {...S("", 5)} />
    <ellipse cx={x} cy={y - 130} rx={40} ry={11} fill="#2a1c18" {...S("", 4)} />
    <ellipse cx={x} cy={y - 128} rx={30} ry={6} fill="#ff8f2a" opacity={0.7 + Math.sin(f / 3) * 0.2} />
    <rect x={x - 22} y={y - 40} width={44} height={22} rx={4} fill="#2a1c18" {...S("", 3)} />
    <Steam x={x} y={y - 138} f={f} n={3} color="#e9e6e1" />
  </g>
);

export const Thali: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    <ellipse cx={x} cy={y} rx={30} ry={7} fill="#cfd5db" {...S("", 3)} />
    <ellipse cx={x - 8} cy={y - 4} rx={12} ry={4} fill="#e6bf78" stroke={INK} strokeWidth={2} />
    <ellipse cx={x + 12} cy={y - 3} rx={7} ry={3.4} fill="#e0a82a" stroke={INK} strokeWidth={2} />
  </g>
);

export const SteelUtensils: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    <path d={`M ${x - 42},${y} L ${x - 38},${y - 56} L ${x + 2},${y - 56} L ${x + 6},${y} Z`} fill="#cfd5db" {...S("", 3.5)} />
    <ellipse cx={x - 18} cy={y - 56} rx={20} ry={5} fill="#aeb7c0" stroke={INK} strokeWidth={2.5} />
    <path d={`M ${x + 22},${y} v -70 M ${x + 38},${y} v -50`} stroke="#aeb7c0" strokeWidth={9} strokeLinecap="round" />
    <path d={`M ${x + 22},${y} v -70 M ${x + 38},${y} v -50`} stroke={INK} strokeWidth={2} />
  </g>
);

export const PressureCooker: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g>
    <path d={`M ${x - 40},${y} L ${x - 44},${y - 70} L ${x + 44},${y - 70} L ${x + 40},${y} Z`} fill="#cfd5db" {...S("", 4)} />
    <path d={`M ${x - 46},${y - 70} Q ${x},${y - 100} ${x + 46},${y - 70} Z`} fill="#aeb7c0" {...S("", 4)} />
    <rect x={x - 6} y={y - 114} width={12} height={16} fill="#2a2630" {...S("", 2.5)} />
    <path d={`M ${x - 60},${y - 54} h 16 M ${x + 44},${y - 54} h 16`} stroke={INK} strokeWidth={7} strokeLinecap="round" />
    <Steam x={x} y={y - 120} f={f} n={3} color="#f4f1ea" />
  </g>
);

// ───────────────────────────── catalog (feeds the asset-uniqueness QA + docs) ─────────────────────────────
export interface CatalogEntry {
  id: string;
  family: string;
  name: string;
  variants: string[];
  region?: string;
}
export const KIT_CATALOG: CatalogEntry[] = [
  { id: "PlasterWall", family: "architecture", name: "प्लास्टर / मिट्टी की दीवार", variants: ["clean", "peeling", "patched", "damp-stained", "exposed-brick"] },
  { id: "TiledRoof", family: "architecture", name: "खपरैल की छत", variants: ["terracotta", "weathered", "dark"] , region: "north"},
  { id: "ThatchLeanTo", family: "architecture", name: "छप्पर (बरामदा)", variants: ["standard"], region: "up/bihar" },
  { id: "Doorway", family: "architecture", name: "दरवाज़ा", variants: ["closed", "open-lit", "curtained"] },
  { id: "BarredWindow", family: "architecture", name: "ग्रिल वाली खिड़की", variants: ["dark", "lit"] },
  { id: "Jharokha", family: "architecture", name: "झरोखा", variants: ["sandstone", "painted"], region: "rajasthan/delhi" },
  { id: "ArchOpening", family: "architecture", name: "मेहराब", variants: ["haveli", "gateway"], region: "rajasthan" },
  { id: "Shikhara", family: "architecture", name: "मंदिर का शिखर", variants: ["sandstone", "white", "saffron-flag"], region: "north" },
  { id: "GhatSteps", family: "architecture", name: "घाट की सीढ़ियाँ", variants: ["stone"], region: "ganga" },
  { id: "StationBoard", family: "architecture", name: "रेलवे स्टेशन बोर्ड", variants: ["Hindi+English"] },
  { id: "ShopBoard", family: "signage", name: "दुकान का बोर्ड", variants: ["painted-band", "with-subline"] },
  { id: "WallPosters", family: "signage", name: "दीवार के पोस्टर", variants: ["layered"] },
  { id: "HandPump", family: "household", name: "हैंडपंप", variants: ["idle", "pumping"], region: "up/bihar" },
  { id: "Matka", family: "household", name: "मटका", variants: ["lidded", "open"] },
  { id: "Chulha", family: "household", name: "मिट्टी का चूल्हा", variants: ["lit", "cold"], region: "village" },
  { id: "Tulsi", family: "household", name: "तुलसी चौरा", variants: ["standard"] },
  { id: "Diya", family: "household", name: "दीया", variants: ["flame"] },
  { id: "DungCakes", family: "household", name: "उपले", variants: ["stack"], region: "village" },
  { id: "Almirah", family: "furniture", name: "स्टील की अलमारी", variants: ["grey", "green"] },
  { id: "CeilingFan", family: "electronics", name: "छत का पंखा", variants: ["slow", "fast"] },
  { id: "OldTV", family: "electronics", name: "पुराना टीवी", variants: ["on", "off"] },
  { id: "PoojaShelf", family: "decor", name: "पूजा का मंदिर", variants: ["with-diyas"] },
  { id: "WallClock", family: "decor", name: "दीवार घड़ी", variants: ["running"] },
  { id: "Calendar", family: "decor", name: "कैलेंडर", variants: ["standard"] },
  { id: "FamilyPhotos", family: "decor", name: "फ़ोटो फ़्रेम", variants: ["triple"] },
  { id: "NeemTree", family: "plants", name: "नीम का पेड़", variants: ["swaying"], region: "north" },
  { id: "BanyanTree", family: "plants", name: "बरगद", variants: ["aerial-roots"] },
  { id: "MangoTree", family: "plants", name: "आम का पेड़", variants: ["fruiting"] },
  { id: "Marigold", family: "plants", name: "गेंदा", variants: ["row"] },
  { id: "CropField", family: "land", name: "खेत", variants: ["wheat", "mustard", "paddy", "sugarcane"] },
  { id: "Pond", family: "land", name: "तालाब", variants: ["lotus"], region: "village" },
  { id: "Wires", family: "street", name: "बिजली के तार", variants: ["sagging"] },
  { id: "ElectricPole", family: "street", name: "बिजली का खंभा", variants: ["with-meter"] },
  { id: "WaterTank", family: "street", name: "पानी की टंकी", variants: ["roof"] },
  { id: "GoodsPile", family: "market", name: "सब्ज़ी/फल का ढेर", variants: ["tomato", "potato", "onion", "greens", "lemon", "cauliflower", "marigold", "banana", "chilli", "mango"] },
  { id: "MarketStall", family: "market", name: "ठेला / दुकान", variants: ["veg", "flower", "fruit"] },
  { id: "Garland", family: "festival", name: "फूलों की माला", variants: ["marigold", "rose"] },
  { id: "Bunting", family: "festival", name: "तोरण / झंडियाँ", variants: ["multicolour"] },
  { id: "Tandoor", family: "kitchen", name: "तंदूर", variants: ["lit"], region: "punjab" },
  { id: "Thali", family: "food", name: "थाली", variants: ["roti-sabzi"] },
  { id: "SteelUtensils", family: "kitchen", name: "स्टील के बर्तन", variants: ["jug+ladles"] },
  { id: "PressureCooker", family: "kitchen", name: "प्रेशर कुकर", variants: ["whistling"] },
];
