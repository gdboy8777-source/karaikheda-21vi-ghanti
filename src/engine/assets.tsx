import React from "react";
import type { Climbable } from "./types";
import { ladderGeo, rungH, rungX, RUNG_R } from "./climb";
import { shade } from "./math";

// New reusable, code-drawn assets in the SAME flat-outline language (INK outlines, 3–5px strokes, flat fills, one value step for form).
const INK = "#2b1d33";

// ───────────── ladder (bamboo / wood / metal) ─────────────
export const Ladder: React.FC<{ c: Climbable }> = ({ c }) => {
  const g = ladderGeo(c);
  const col = c.kind === "bamboo" ? { rail: "#c9b160", rung: "#d8c373", node: "#8a7a3a" } : c.kind === "wood" ? { rail: "#9a6a43", rung: "#b07d4f", node: "#6a4529" } : { rail: "#9aa3ad", rung: "#b8c0c8", node: "#6d7680" };
  const FAR = { x: g.dir * 24, y: -7 };
  const top = { x: rungX(g, c.height), y: c.base.y - c.height };
  const rungs = Array.from({ length: c.rungs }, (_, k) => {
    const h = rungH(g, k);
    return { x: rungX(g, h), y: c.base.y - h, k };
  });
  const rw = c.kind === "bamboo" ? 9 : 8;
  return (
    <g>
      <ellipse cx={c.base.x + g.dir * 12} cy={c.base.y + 3} rx={40} ry={6} fill="rgba(43,29,51,0.22)" />
      {/* far rail */}
      <line x1={c.base.x + FAR.x} y1={c.base.y + FAR.y} x2={top.x + FAR.x} y2={top.y + FAR.y} stroke={INK} strokeWidth={rw + 5} strokeLinecap="round" />
      <line x1={c.base.x + FAR.x} y1={c.base.y + FAR.y} x2={top.x + FAR.x} y2={top.y + FAR.y} stroke={shade(col.rail, -22)} strokeWidth={rw} strokeLinecap="round" />
      {/* rungs: tied (bamboo), pegged (wood) or welded (metal) */}
      {rungs.map((r) => (
        <g key={r.k}>
          <line x1={r.x} y1={r.y} x2={r.x + FAR.x} y2={r.y + FAR.y} stroke={INK} strokeWidth={RUNG_R * 2 + 5} strokeLinecap="round" />
          <line x1={r.x} y1={r.y} x2={r.x + FAR.x} y2={r.y + FAR.y} stroke={col.rung} strokeWidth={RUNG_R * 2} strokeLinecap="round" />
          <line x1={r.x + 2} y1={r.y - 2.4} x2={r.x + FAR.x - 2} y2={r.y + FAR.y - 2.4} stroke="#fff3df" strokeOpacity={0.35} strokeWidth={2} strokeLinecap="round" />
        </g>
      ))}
      {/* near rail (drawn over the rung ends) */}
      <line x1={c.base.x} y1={c.base.y} x2={top.x} y2={top.y} stroke={INK} strokeWidth={rw + 6} strokeLinecap="round" />
      <line x1={c.base.x} y1={c.base.y} x2={top.x} y2={top.y} stroke={col.rail} strokeWidth={rw + 1} strokeLinecap="round" />
      <line x1={c.base.x - g.dir * 1.8} y1={c.base.y} x2={top.x - g.dir * 1.8} y2={top.y} stroke="#fff3df" strokeOpacity={0.3} strokeWidth={2} />
      {/* bamboo nodes + rope lashings / wooden pegs / welds */}
      {rungs.map((r) => (
        <g key={"j" + r.k}>
          {c.kind === "bamboo" ? (
            <g>
              <path d={`M ${r.x - 6},${r.y - 7} l 12,14 M ${r.x - 6},${r.y + 1} l 12,-12`} stroke="#6b4a2a" strokeWidth={3} strokeLinecap="round" />
              <ellipse cx={r.x} cy={r.y + 26} rx={6} ry={2} fill="none" stroke={col.node} strokeWidth={2} />
            </g>
          ) : c.kind === "wood" ? (
            <circle cx={r.x} cy={r.y} r={3} fill={col.node} stroke={INK} strokeWidth={1.8} />
          ) : (
            <circle cx={r.x} cy={r.y} r={3.2} fill="#d8dde2" stroke={INK} strokeWidth={1.8} />
          )}
        </g>
      ))}
      {/* the foot of the rails digs into the ground */}
      <path d={`M ${c.base.x - 9},${c.base.y + 2} h 18 M ${c.base.x + FAR.x - 9},${c.base.y + FAR.y + 2} h 18`} stroke={INK} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
};

// ───────────── seats with a front lip (visual contact: the cushion / rope edge wraps the pelvis) ─────────────
/** a short strip drawn AFTER the actor around the hips so the body visibly sinks into the surface */
export const SeatLip: React.FC<{ x: number; y: number; seatH: number; w?: number; color: string; dir?: 1 | -1; round?: number }> = ({ x, y, seatH, w = 70, color, dir = 1, round = 8 }) => (
  <g>
    <rect x={x - w / 2 - dir * 18} y={y - seatH - 1} width={w} height={13} rx={round} fill={color} stroke={INK} strokeWidth={4.5} />
    <path d={`M ${x - w / 2 - dir * 18 + 8},${y - seatH + 3} h ${w - 16}`} stroke="#fff3df" strokeOpacity={0.35} strokeWidth={2.2} strokeLinecap="round" />
  </g>
);

export const CharpaiBack: React.FC<{ x: number; y: number; w?: number; h?: number }> = ({ x, y, w = 260, h = 50 }) => {
  const wood = "#8a5a38";
  const rope = "#d9c08a";
  return (
    <g>
      <ellipse cx={x} cy={y + 2} rx={w / 2 + 8} ry={9} fill="rgba(43,29,51,0.2)" />
      {[-1, 1].map((s) => (
        <g key={s}>
          <rect x={x + s * (w / 2 - 22) - 7} y={y - h + 10} width={14} height={h - 8} rx={4} fill={shade(wood, -24)} stroke={INK} strokeWidth={4} />
          <path d={`M ${x + s * (w / 2 - 22) - 7},${y - 12} h 14 M ${x + s * (w / 2 - 22) - 7},${y - 22} h 14`} stroke={INK} strokeWidth={2.4} opacity={0.6} />
        </g>
      ))}
      {/* woven rope surface seen at a low angle (a thin bright plane above the near rail) */}
      <path d={`M ${x - w / 2 + 6},${y - h - 1} L ${x + w / 2 - 6},${y - h - 1} L ${x + w / 2 - 20},${y - h - 11} L ${x - w / 2 + 20},${y - h - 11} Z`} fill={rope} stroke={INK} strokeWidth={4} />
      <g stroke={INK} strokeOpacity={0.35} strokeWidth={1.8}>
        {Array.from({ length: 16 }).map((_, i) => (
          <line key={i} x1={x - w / 2 + 14 + i * ((w - 28) / 15)} y1={y - h - 1} x2={x - w / 2 + 24 + i * ((w - 48) / 15)} y2={y - h - 11} />
        ))}
      </g>
      <rect x={x - w / 2} y={y - h + 2} width={w} height={14} rx={4} fill={wood} stroke={INK} strokeWidth={5} />
    </g>
  );
};
/** near rail in front of the sitter's hips – restrained sag of the rope behind it */
export const CharpaiFront: React.FC<{ x: number; y: number; w?: number; h?: number; at: number }> = ({ x, y, w = 260, h = 50, at }) => (
  <g>
    <path d={`M ${at - 54},${y - h + 1} Q ${at - 8},${y - h + 9} ${at + 38},${y - h + 1} L ${at + 38},${y - h + 15} L ${at - 54},${y - h + 15} Z`} fill="#8a5a38" stroke={INK} strokeWidth={4.5} />
    <rect x={x - w / 2} y={y - h + 14} width={w} height={4} fill="#6b4226" opacity={0} />
  </g>
);

export const Piri: React.FC<{ x: number; y: number; h?: number }> = ({ x, y, h = 46 }) => (
  <g>
    <ellipse cx={x} cy={y + 2} rx={52} ry={8} fill="rgba(43,29,51,0.2)" />
    <rect x={x - 38} y={y - h + 10} width={12} height={h - 10} rx={3} fill="#7a4d2e" stroke={INK} strokeWidth={3.5} />
    <rect x={x + 26} y={y - h + 10} width={12} height={h - 10} rx={3} fill="#7a4d2e" stroke={INK} strokeWidth={3.5} />
    <path d={`M ${x - 52},${y - h} Q ${x},${y - h - 5} ${x + 52},${y - h} L ${x + 48},${y - h + 14} Q ${x},${y - h + 19} ${x - 48},${y - h + 14} Z`} fill="#b07d4f" stroke={INK} strokeWidth={4.5} />
    <path d={`M ${x - 36},${y - h + 7} q 12,-4 24,0 t 24,0 t 24,0`} fill="none" stroke="#d9503f" strokeWidth={2.4} strokeLinecap="round" />
  </g>
);

// ───────────── Bangladeshi village / market details ─────────────
export const TubeWell: React.FC<{ x: number; y: number; f: number; pump?: number }> = ({ x, y, f, pump = 0 }) => {
  const swing = Math.sin(pump * 5) * 9 * (pump > 0 ? 1 : 0);
  return (
    <g>
      <ellipse cx={x} cy={y + 4} rx={66} ry={12} fill="rgba(43,29,51,0.18)" />
      <path d={`M ${x - 58},${y} L ${x - 46},${y - 22} L ${x + 46},${y - 22} L ${x + 58},${y} Z`} fill="#bdb6a6" stroke={INK} strokeWidth={4.5} />
      <path d={`M ${x - 36},${y - 22} Q ${x},${y - 14} ${x + 36},${y - 22}`} fill="#8aa9b4" stroke={INK} strokeWidth={3} opacity={0.9} />
      <rect x={x - 11} y={y - 126} width={22} height={106} rx={5} fill="#4a6a8a" stroke={INK} strokeWidth={4.5} />
      <rect x={x - 17} y={y - 146} width={34} height={30} rx={8} fill="#3b5b8c" stroke={INK} strokeWidth={4.5} />
      <path d={`M ${x + 14},${y - 112} L ${x + 50},${y - 104} L ${x + 50},${y - 94} L ${x + 14},${y - 98} Z`} fill="#4a6a8a" stroke={INK} strokeWidth={4} />
      <g transform={`rotate(${swing} ${x - 6} ${y - 134})`}>
        <path d={`M ${x - 6},${y - 134} L ${x - 78},${y - 168} L ${x - 90},${y - 156}`} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M ${x - 6},${y - 134} L ${x - 78},${y - 168} L ${x - 90},${y - 156}`} fill="none" stroke="#d9503f" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {pump > 0 && <path d={`M ${x + 50},${y - 96} q 2,24 ${Math.sin(f / 2) * 2},${70}`} fill="none" stroke="#8fc7e8" strokeWidth={5} strokeLinecap="round" />}
      <g transform={`translate(${x + 80},${y - 8})`}>
        <path d="M -18,0 Q -22,-28 -10,-38 L 10,-38 Q 22,-28 18,0 Z" fill="#c9573b" stroke={INK} strokeWidth={4} />
        <ellipse cx={0} cy={-38} rx={11} ry={4} fill="#7a3b28" stroke={INK} strokeWidth={3} />
      </g>
    </g>
  );
};

export const DryingMat: React.FC<{ x: number; y: number; w?: number }> = ({ x, y, w = 200 }) => (
  <g>
    <ellipse cx={x} cy={y} rx={w / 2} ry={26} fill="#c9a24a" stroke={INK} strokeWidth={4} />
    <ellipse cx={x} cy={y - 3} rx={w / 2 - 12} ry={19} fill="#e8c766" />
    <g stroke="#b8902f" strokeWidth={1.6} opacity={0.7}>
      {Array.from({ length: 12 }).map((_, i) => (
        <path key={i} d={`M ${x - w / 2 + 14 + i * ((w - 28) / 11)},${y - 18} q 4,18 0,36`} fill="none" />
      ))}
    </g>
    {Array.from({ length: 26 }).map((_, i) => (
      <circle key={i} cx={x + Math.cos(i * 2.4) * (w / 2 - 22) * ((i % 5) / 5 + 0.2)} cy={y - 2 + Math.sin(i * 2.4) * 12 * ((i % 4) / 4 + 0.2)} r={2} fill="#f4d98a" stroke="#b8902f" strokeWidth={0.8} />
    ))}
  </g>
);

export const ClothLine: React.FC<{ x1: number; x2: number; y: number; f: number }> = ({ x1, x2, y, f }) => {
  const mid = (x1 + x2) / 2;
  const sag = 18;
  const pts = [0.2, 0.42, 0.65, 0.84].map((u, i) => {
    const x = x1 + (x2 - x1) * u;
    const yy = y + 4 * sag * u * (1 - u);
    const sw = Math.sin(f / 18 + i * 1.3) * (2.2 + i * 0.4); // cloth hangs with gravity; only a light sway
    return { x, yy, sw, i };
  });
  const cols = ["#d9503f", "#f1e7da", "#3b8f8a", "#e3a83b"];
  return (
    <g>
      <path d={`M ${x1},${y} Q ${mid},${y + sag * 2} ${x2},${y}`} fill="none" stroke={INK} strokeWidth={3} />
      {pts.map((p) => (
        <g key={p.i} transform={`translate(${p.x},${p.yy}) skewX(${p.sw})`}>
          <path d={p.i % 2 ? "M -18,0 L 18,0 L 14,64 L -14,64 Z" : "M -26,0 L 26,0 L 20,46 L -20,46 Z"} fill={cols[p.i]} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M -10,6 L -8,40" stroke="#fff3df" strokeOpacity={0.4} strokeWidth={2} />
        </g>
      ))}
    </g>
  );
};

export const BambooFence: React.FC<{ x: number; y: number; w: number; h?: number }> = ({ x, y, w, h = 110 }) => (
  <g>
    {Array.from({ length: Math.floor(w / 26) }).map((_, i) => (
      <g key={i}>
        <rect x={x + i * 26} y={y - h + (i % 3) * 6} width={13} height={h - (i % 3) * 6} rx={5} fill={i % 2 ? "#c9b160" : "#b9a152"} stroke={INK} strokeWidth={3.5} />
        <path d={`M ${x + i * 26},${y - h * 0.5} h 13`} stroke={INK} strokeWidth={2} opacity={0.5} />
      </g>
    ))}
    {[0.28, 0.7].map((k) => (
      <rect key={k} x={x - 6} y={y - h * (1 - k) - 6} width={w + 12} height={9} rx={4} fill="#8a7a3a" stroke={INK} strokeWidth={3.5} />
    ))}
  </g>
);

export const Haystack: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <ellipse cx={0} cy={4} rx={80} ry={11} fill="rgba(43,29,51,0.2)" />
    <path d="M -72,0 Q -78,-60 -26,-110 Q 0,-130 26,-110 Q 78,-60 72,0 Z" fill="#d8b858" stroke={INK} strokeWidth={4.5} />
    <g stroke="#a98a2e" strokeWidth={2.2} opacity={0.8} strokeLinecap="round">
      {Array.from({ length: 9 }).map((_, i) => (
        <path key={i} d={`M ${-56 + i * 14},${-6 - (i % 3) * 14} q 6,-26 ${8 - (i % 2) * 14},-44`} fill="none" />
      ))}
    </g>
    <path d="M -22,-108 L 0,-150 L 22,-108" fill="none" stroke="#7a4d2e" strokeWidth={5} strokeLinecap="round" />
  </g>
);

export const WaterPots: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    <ellipse cx={x + 26} cy={y + 3} rx={64} ry={9} fill="rgba(43,29,51,0.18)" />
    {[0, 1].map((i) => (
      <g key={i} transform={`translate(${x + i * 52},${y})`}>
        <path d={`M -22,0 Q -30,${-34 - i * 6} -12,${-50 - i * 6} L 12,${-50 - i * 6} Q 30,${-34 - i * 6} 22,0 Z`} fill={i ? "#c9573b" : "#b8693f"} stroke={INK} strokeWidth={4} />
        <rect x={-14} y={-58 - i * 6} width={28} height={9} rx={4} fill={i ? "#a8482e" : "#9a5530"} stroke={INK} strokeWidth={3.5} />
        <path d={`M -14,${-28 - i * 4} q 14,6 28,0`} fill="none" stroke="#fff3df" strokeOpacity={0.4} strokeWidth={2.4} />
      </g>
    ))}
    <g transform={`translate(${x + 112},${y})`}>
      <path d="M -16,0 L -20,-34 L 20,-34 L 16,0 Z" fill="#c9c2b0" stroke={INK} strokeWidth={4} />
      <ellipse cx={0} cy={-34} rx={20} ry={5} fill="#a8a29a" stroke={INK} strokeWidth={3.5} />
      <path d="M -20,-34 q -14,-12 0,-22" fill="none" stroke={INK} strokeWidth={3.5} />
    </g>
  </g>
);

/** tea-stall shelf: biscuit jars, hanging snack packets, kettle & glasses – hand-painted details (restrained) */
export const TeaShelf: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g>
    <rect x={x} y={y} width={300} height={10} rx={3} fill="#8a5a38" stroke={INK} strokeWidth={4} />
    {[0, 1, 2].map((i) => (
      <g key={i} transform={`translate(${x + 30 + i * 76},${y})`}>
        <rect x={-22} y={-62} width={44} height={62} rx={9} fill="#e6f1f5" stroke={INK} strokeWidth={4} opacity={0.95} />
        <rect x={-18} y={-40} width={36} height={34} rx={6} fill={["#e3a83b", "#d9503f", "#c9a24a"][i]} stroke={INK} strokeWidth={2.4} opacity={0.9} />
        <rect x={-25} y={-74} width={50} height={13} rx={5} fill="#d9503f" stroke={INK} strokeWidth={4} />
        <path d="M -14,-56 v 40" stroke="#fff3df" strokeOpacity={0.55} strokeWidth={3} strokeLinecap="round" />
      </g>
    ))}
    {[0, 1, 2, 3].map((i) => (
      <g key={"gl" + i} transform={`translate(${x + 250 + (i % 2) * 22},${y - (i < 2 ? 0 : 26)})`}>
        <path d="M -9,0 L -11,-24 L 11,-24 L 9,0 Z" fill="#e6f1f5" stroke={INK} strokeWidth={3} />
        <path d="M -9,-8 L 9,-8" stroke="#c9873a" strokeWidth={5} opacity={0.7} />
      </g>
    ))}
    {/* hanging snack packets sway a little – cloth/foil hang with gravity */}
    {Array.from({ length: 8 }).map((_, i) => (
      <g key={"pk" + i} transform={`translate(${x + 16 + i * 38},${y - 140}) rotate(${Math.sin(f / 20 + i) * 1.6})`}>
        <line x1={0} y1={-60} x2={0} y2={0} stroke={INK} strokeWidth={2.5} />
        <path d="M -12,0 L 12,0 L 10,36 L -10,36 Z" fill={["#d9503f", "#e3a83b", "#3b8f8a", "#3b6ea5"][i % 4]} stroke={INK} strokeWidth={3} />
        <path d="M -9,8 h 18 M -8,15 h 16" stroke="#fff3df" strokeOpacity={0.7} strokeWidth={2} />
      </g>
    ))}
  </g>
);

/** corrugated tin: ridges, overlapped sheets, localized rust at the lower edge – NOT uniform noise */
export const CorrugatedTin: React.FC<{ x: number; y: number; w: number; h: number; color?: string; rust?: number }> = ({ x, y, w, h, color = "#a8a29a", rust = 0.5 }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={color} stroke={INK} strokeWidth={4.5} />
    {Array.from({ length: Math.floor(w / 22) }).map((_, i) => (
      <g key={i}>
        <line x1={x + 11 + i * 22} y1={y + 2} x2={x + 11 + i * 22} y2={y + h - 2} stroke={shade(color, -34)} strokeWidth={2.6} />
        <line x1={x + 3 + i * 22} y1={y + 2} x2={x + 3 + i * 22} y2={y + h - 2} stroke="#fff3df" strokeOpacity={0.35} strokeWidth={2} />
      </g>
    ))}
    <line x1={x} y1={y + h * 0.52} x2={x + w} y2={y + h * 0.52} stroke={INK} strokeOpacity={0.45} strokeWidth={2.6} />
    <rect x={x} y={y + h - 14} width={w} height={14} fill="#a8482e" opacity={0.28 * rust * 2} />
    {Array.from({ length: Math.floor(w / 90) }).map((_, i) => (
      <path key={i} d={`M ${x + 30 + i * 90},${y + h} l 8,-26 l 8,26`} fill="#8a3a22" opacity={0.3 * rust * 2} />
    ))}
  </g>
);
