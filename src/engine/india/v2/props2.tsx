import React from "react";
import { INK } from "../../furniture";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  V2 prop & architecture library — each piece is built from construction logic (material, joinery, wear, usage), not an icon.
//  Origin = ground contact point (x = centre, y = floor) unless noted.
// ═════════════════════════════════════════════════════════════════════════════════════════
const S = (w = 4) => ({ stroke: INK, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });

/** kolam / rangoli: rice-flour dot grid + looping line, drawn in ground perspective (squashed) */
export const Kolam: React.FC<{ x: number; y: number; w?: number; n?: number; color?: string }> = ({ x, y, w = 150, n = 5, color = "#fdf8ea" }) => {
  const step = w / (n * 2);
  const pts: [number, number][] = [];
  for (let r = 0; r < n; r++) {
    const cnt = r < n / 2 ? 2 * r + 1 : 2 * (n - 1 - r) + 1;
    for (let c = 0; c < cnt; c++) pts.push([(c - (cnt - 1) / 2) * step * 2, (r - (n - 1) / 2) * step * 1.15]);
  }
  const loop = (k: number) => `M 0,${-step * 2.3 * k} C ${step * 3.2 * k},${-step * 2.3 * k} ${step * 3.2 * k},0 0,${step * 2.3 * k} C ${-step * 3.2 * k},0 ${-step * 3.2 * k},${-step * 2.3 * k} 0,${-step * 2.3 * k} Z`;
  return (
    <g transform={`translate(${x},${y}) scale(1,0.34)`} opacity={0.95}>
      <ellipse rx={w * 0.58} ry={w * 0.5} fill="#8a6a4a" opacity={0.14} />
      {pts.map(([px, py], i) => (
        <circle key={i} cx={px} cy={py} r={2.4} fill={color} />
      ))}
      <path d={loop(1)} stroke={color} strokeWidth={3.4} fill="none" />
      <path d={`M ${-step * 3.4},0 Q 0,${-step * 3.4} ${step * 3.4},0 Q 0,${step * 3.4} ${-step * 3.4},0 Z`} stroke={color} strokeWidth={3} fill="none" />
      <path d={loop(0.55)} stroke="#e8742a" strokeWidth={2.6} fill="none" opacity={0.8} />
    </g>
  );
};

export const BrassLota: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <ellipse cy={1} rx={22} ry={4} fill="rgba(43,29,51,0.22)" />
    <path d="M -10,-4 L -9,-12 Q -26,-24 -18,-44 Q -10,-60 -7,-66 L 7,-66 Q 10,-60 18,-44 Q 26,-24 9,-12 L 10,-4 Z" fill="#d8a62e" {...S(3.6)} />
    <path d="M -17,-40 Q -22,-26 -12,-16" stroke="#fff3b0" strokeWidth={4} fill="none" opacity={0.7} strokeLinecap="round" />
    <path d="M -19,-30 Q 0,-24 19,-30" stroke="#a87a14" strokeWidth={2.4} fill="none" />
    <ellipse cy={-66} rx={8} ry={3} fill="#b88a1c" {...S(3)} />
  </g>
);

export const TiffinCarrier: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <ellipse cy={1} rx={26} ry={4.5} fill="rgba(43,29,51,0.22)" />
    {[0, 1, 2].map((i) => (
      <g key={i}>
        <rect x={-21} y={-26 - i * 24} width={42} height={24} rx={5} fill="#c9d0d6" {...S(3.4)} />
        <path d={`M -17,${-23 - i * 24} v 16`} stroke="#fff" strokeOpacity={0.7} strokeWidth={4} />
        <path d={`M -21,${-14 - i * 24} h 42`} stroke={INK} strokeOpacity={0.25} strokeWidth={2} />
      </g>
    ))}
    <path d="M -24,-30 V -74 M 24,-30 V -74" stroke="#8f98a0" strokeWidth={3.4} fill="none" strokeLinecap="round" />
    <path d="M -26,-76 Q 0,-92 26,-76" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
    <path d="M -26,-76 Q 0,-92 26,-76" fill="none" stroke="#a9b2ba" strokeWidth={3.4} strokeLinecap="round" />
  </g>
);

export const PressureCooker: React.FC<{ x: number; y: number; f: number; hissing?: boolean }> = ({ x, y, f, hissing = true }) => (
  <g transform={`translate(${x},${y})`}>
    <ellipse cy={1} rx={34} ry={6} fill="rgba(43,29,51,0.22)" />
    <path d="M -28,-2 L -30,-44 Q -30,-50 -22,-50 L 22,-50 Q 30,-50 30,-44 L 28,-2 Z" fill="#c4cbd2" {...S(4)} />
    <path d="M -24,-46 L -25,-6" stroke="#fff" strokeOpacity={0.55} strokeWidth={5} />
    <rect x={-31} y={-62} width={62} height={14} rx={6} fill="#aeb6be" {...S(4)} />
    <rect x={30} y={-62} width={26} height={8} rx={3} fill="#2f2530" {...S(3)} />
    <rect x={-56} y={-40} width={26} height={8} rx={3} fill="#2f2530" {...S(3)} />
    <rect x={-5} y={-76} width={10} height={14} rx={3} fill="#2f2530" {...S(3)} />
    {hissing &&
      [0, 1, 2].map((i) => {
        const u = ((f * 0.03 + i / 3) % 1);
        return <circle key={i} cx={Math.sin(u * 6 + i) * 8} cy={-80 - u * 70} r={5 + u * 12} fill="#fff" opacity={(1 - u) * 0.55} />;
      })}
  </g>
);

export const KeroseneLantern: React.FC<{ x: number; y: number; f: number; lit?: boolean }> = ({ x, y, f, lit = true }) => (
  <g transform={`translate(${x},${y})`}>
    {lit && <circle cy={-34} r={62} fill="#ffcf70" opacity={0.2 + Math.sin(f * 0.4) * 0.03} />}
    <ellipse cy={1} rx={16} ry={3.5} fill="rgba(43,29,51,0.22)" />
    <path d="M -13,-2 Q -15,-14 -9,-18 L 9,-18 Q 15,-14 13,-2 Z" fill="#6b6f78" {...S(3.4)} />
    <path d="M -9,-18 L -8,-52 L 8,-52 L 9,-18 Z" fill={lit ? "#ffe6a0" : "#cfdde6"} opacity={0.9} {...S(3)} />
    {lit && <path d={`M 0,-24 q ${3 + Math.sin(f * 0.5) * 1.6},-8 0,-20 q -4,10 0,20 Z`} fill="#ff9a2a" />}
    <path d="M -10,-52 H 10 L 6,-60 H -6 Z" fill="#6b6f78" {...S(3)} />
    <path d="M -9,-60 Q 0,-84 9,-60" fill="none" {...S(3.4)} />
  </g>
);

export const SewingMachine: React.FC<{ x: number; y: number; f: number; running?: boolean }> = ({ x, y, f, running = false }) => {
  const ang = running ? f * 0.35 : 0.4;
  return (
    <g transform={`translate(${x},${y})`}>
      <ellipse cy={1} rx={70} ry={8} fill="rgba(43,29,51,0.22)" />
      {/* cast-iron treadle stand */}
      <path d="M -52,0 L -46,-74 M 52,0 L 46,-74" {...S(8)} stroke={INK} />
      <path d="M -52,0 L -46,-74 M 52,0 L 46,-74" stroke="#4a4752" strokeWidth={4.4} fill="none" strokeLinecap="round" />
      <path d="M -50,-12 L 50,-12" stroke="#4a4752" strokeWidth={5} {...{ strokeLinecap: "round" }} />
      <circle cx={30} cy={-34} r={22} fill="none" stroke={INK} strokeWidth={6.5} />
      <circle cx={30} cy={-34} r={22} fill="none" stroke="#6a6773" strokeWidth={3} />
      <path d={`M 30,-34 L ${30 + Math.cos(ang) * 20},${-34 + Math.sin(ang) * 20} M 30,-34 L ${30 + Math.cos(ang + 2.1) * 20},${-34 + Math.sin(ang + 2.1) * 20} M 30,-34 L ${30 + Math.cos(ang + 4.2) * 20},${-34 + Math.sin(ang + 4.2) * 20}`} stroke="#6a6773" strokeWidth={2.4} />
      {/* wooden table-top + machine head */}
      <rect x={-70} y={-88} width={140} height={16} rx={3} fill="#8a5a32" {...S(4)} />
      <path d="M -50,-88 L -50,-122 Q -50,-142 -28,-142 L 26,-142 Q 40,-142 40,-126 L 40,-112 L 26,-112 L 26,-88 Z" fill="#2c2a33" {...S(4)} />
      <path d="M -44,-130 Q -30,-138 -10,-138" stroke="#fff" strokeOpacity={0.3} strokeWidth={4} fill="none" />
      <rect x={-46} y={-132} width={14} height={14} rx={3} fill="#d8a62e" {...S(2.6)} />
      <path d="M 34,-112 v 24" stroke="#cfd5db" strokeWidth={3.4} />
      <circle cx={42} cy={-136} r={13} fill="#3a3844" {...S(3.4)} />
      <path d="M 42,-136 l 8,-5" stroke="#cfd5db" strokeWidth={3} />
    </g>
  );
};

/** nilavilakku — Kerala standing brass oil lamp with multiple wicks */
export const Nilavilakku: React.FC<{ x: number; y: number; f: number; lit?: boolean }> = ({ x, y, f, lit = true }) => (
  <g transform={`translate(${x},${y})`}>
    {lit && <circle cy={-118} r={70} fill="#ffcf70" opacity={0.18 + Math.sin(f * 0.45) * 0.03} />}
    <ellipse cy={1} rx={28} ry={5} fill="rgba(43,29,51,0.22)" />
    <path d="M -22,0 Q -24,-14 -10,-20 L 10,-20 Q 24,-14 22,0 Z" fill="#d8a62e" {...S(3.6)} />
    <path d="M -6,-20 L -5,-76 L 5,-76 L 6,-20 Z" fill="#d8a62e" {...S(3.4)} />
    {[-52, -40, -30].map((yy) => (
      <ellipse key={yy} cy={yy} rx={9} ry={4} fill="#b88a1c" {...S(2.6)} />
    ))}
    <path d="M -30,-84 Q -30,-72 -20,-74 L 20,-74 Q 30,-72 30,-84 L 36,-92 L -36,-92 Z" fill="#d8a62e" {...S(3.6)} />
    {[-30, -10, 10, 30].map((xx, i) => (
      <g key={xx}>
        <ellipse cx={xx} cy={-93} rx={7} ry={3} fill="#b88a1c" {...S(2.4)} />
        {lit && <path d={`M ${xx},-96 q ${2 + Math.sin(f * 0.5 + i) * 1.4},-9 0,-22 q -4,11 0,22 Z`} fill="#ff9a2a" />}
      </g>
    ))}
    <path d="M -16,-112 Q 0,-124 16,-112" fill="none" {...S(3)} />
    <path d="M -3,-124 L 0,-132 L 3,-124 Z" fill="#d8a62e" {...S(2.4)} />
  </g>
);

/** urli — wide bronze bowl with floating flower petals */
export const Urli: React.FC<{ x: number; y: number; s?: number; f: number }> = ({ x, y, s = 1, f }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <ellipse cy={1} rx={52} ry={8} fill="rgba(43,29,51,0.22)" />
    <path d="M -50,-34 Q -46,-4 -20,-2 L 20,-2 Q 46,-4 50,-34 Z" fill="#c68a2a" {...S(4)} />
    <ellipse cy={-34} rx={52} ry={10} fill="#a8741e" {...S(4)} />
    <ellipse cy={-33} rx={44} ry={7} fill="#6fb3c6" opacity={0.9} />
    {[-26, -12, 4, 18, 30].map((px, i) => (
      <ellipse key={px} cx={px + Math.sin(f * 0.04 + i) * 2.4} cy={-33 + (i % 2) * 2} rx={5.5} ry={2.4} fill={i % 2 ? "#ff8a2a" : "#f0c419"} stroke={INK} strokeWidth={1.4} />
    ))}
    <circle cx={2} cy={-33} r={4} fill="#d6336c" stroke={INK} strokeWidth={1.4} />
    <path d="M -38,-18 Q 0,-10 38,-18" stroke="#fff3b0" strokeOpacity={0.5} strokeWidth={3} fill="none" />
  </g>
);

export const CarvedPillar: React.FC<{ x: number; y: number; h?: number; w?: number; tone?: string }> = ({ x, y, h = 330, w = 44, tone = "#7a4a2a" }) => (
  <g transform={`translate(${x},${y})`}>
    <rect x={-w * 0.7} y={-22} width={w * 1.4} height={22} rx={3} fill="#cdbb9a" {...S(4)} />
    <path d={`M ${-w / 2},-22 L ${-w / 2 + 2},${-h + 34} L ${w / 2 - 2},${-h + 34} L ${w / 2},-22 Z`} fill={tone} {...S(4.4)} />
    {[0.2, 0.5, 0.8].map((k) => (
      <path key={k} d={`M ${-w / 2 + 1},${-22 - (h - 56) * k} q ${w / 2},-9 ${w - 2},0`} stroke="#d8a62e" strokeWidth={3} fill="none" opacity={0.85} />
    ))}
    <path d={`M ${-w / 2 + 8},-30 L ${-w / 2 + 9},${-h + 40}`} stroke="#fff" strokeOpacity={0.18} strokeWidth={6} />
    <path d={`M ${-w * 0.85},${-h + 34} L ${-w * 0.6},${-h + 6} L ${w * 0.6},${-h + 6} L ${w * 0.85},${-h + 34} Z`} fill={tone} {...S(4.4)} />
    <path d={`M ${-w * 0.6},${-h + 16} q ${w * 0.6},12 ${w * 1.2},0`} stroke="#d8a62e" strokeWidth={3} fill="none" />
  </g>
);

/** nalukettu / Kerala sloped tile roof with deep eaves, wooden rafters and a ridge */
export const KeralaRoof: React.FC<{ x: number; y: number; w: number; h?: number; flip?: boolean }> = ({ x, y, w, h = 120, flip = false }) => {
  const rows = 6;
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -1 : 1},1)`}>
      <path d={`M -16,${h} L ${w * 0.1},0 L ${w * 0.9},0 L ${w + 16},${h} Z`} fill="#a8512f" {...S(5)} />
      {Array.from({ length: rows }).map((_, r) => (
        <path key={r} d={`M ${-16 + (w * 0.1 + 16) * (1 - r / rows) * 0 + r * 6},${(h * (r + 1)) / rows} L ${w + 16 - r * 6},${(h * (r + 1)) / rows}`} stroke={INK} strokeOpacity={0.32} strokeWidth={2.6} />
      ))}
      {Array.from({ length: Math.floor(w / 26) }).map((_, i) => (
        <path key={i} d={`M ${w * 0.1 + i * ((w * 0.8) / Math.floor(w / 26))},0 L ${-16 + i * ((w + 32) / Math.floor(w / 26))},${h}`} stroke={INK} strokeOpacity={0.16} strokeWidth={2} />
      ))}
      <path d={`M ${w * 0.1},0 L ${w * 0.9},0`} stroke="#6b2f1a" strokeWidth={9} strokeLinecap="round" />
      <rect x={-16} y={h} width={w + 32} height={12} fill="#5a3a22" {...S(4)} />
      {Array.from({ length: Math.floor(w / 40) }).map((_, i) => (
        <path key={i} d={`M ${i * 40 + 20},${h + 12} v 12`} stroke="#5a3a22" strokeWidth={7} strokeLinecap="round" />
      ))}
    </g>
  );
};

/** gopuram — tiered South-Indian temple gateway tower */
export const Gopuram: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => {
  const tiers = 6;
  const cols = ["#d9573b", "#e8a23a", "#3d86a8", "#c8446b", "#78b04a", "#e8742a"];
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-130} y={-70} width={260} height={70} fill="#e6d6b4" {...S(5)} />
      <rect x={-34} y={-62} width={68} height={62} rx={30} fill="#3a2230" {...S(4)} />
      {Array.from({ length: tiers }).map((_, i) => {
        const w = 230 - i * 30;
        const yy = -70 - (i + 1) * 46;
        return (
          <g key={i}>
            <rect x={-w / 2} y={yy} width={w} height={46} fill="#ead8b0" {...S(4.4)} />
            <rect x={-w / 2 - 6} y={yy - 7} width={w + 12} height={10} fill={cols[i % cols.length]} {...S(3.6)} />
            {Array.from({ length: Math.max(2, Math.floor(w / 36)) }).map((__, k, arr) => {
              const px = -w / 2 + (w / (arr.length + 1)) * (k + 1);
              return (
                <g key={k}>
                  <rect x={px - 9} y={yy + 10} width={18} height={30} rx={9} fill={cols[(i + k + 2) % cols.length]} {...S(2.8)} />
                  <circle cx={px} cy={yy + 21} r={4} fill="#f4efe6" stroke={INK} strokeWidth={1.8} />
                </g>
              );
            })}
          </g>
        );
      })}
      <path d={`M -34,${-70 - tiers * 46 - 6} Q 0,${-70 - tiers * 46 - 44} 34,${-70 - tiers * 46 - 6} Z`} fill="#d9573b" {...S(4.4)} />
      {[-20, 0, 20].map((xx) => (
        <g key={xx}>
          <path d={`M ${xx},${-70 - tiers * 46 - 30} v -18`} stroke={INK} strokeWidth={4} />
          <ellipse cx={xx} cy={-70 - tiers * 46 - 52} rx={5} ry={8} fill="#e3b341" {...S(2.6)} />
        </g>
      ))}
    </g>
  );
};

export const BananaLeafMeal: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M -64,0 Q -70,-14 -58,-22 L 58,-22 Q 70,-14 64,0 Z" fill="#4f9a45" {...S(3.6)} />
    <path d="M -58,-11 L 58,-11" stroke="#2f6b2a" strokeWidth={2.4} />
    <ellipse cx={-22} cy={-17} rx={24} ry={8} fill="#fffdf6" stroke={INK} strokeWidth={2.4} />
    {[[16, "#e3a83b"], [34, "#b3482d"], [48, "#7a9a3a"], [-52, "#d9a066"]].map(([xx, c], i) => (
      <ellipse key={i} cx={xx as number} cy={-17 + (i % 2)} rx={8} ry={4.6} fill={c as string} stroke={INK} strokeWidth={2} />
    ))}
    <path d="M -10,-19 q 8,-5 16,0" stroke="#f4efe6" strokeWidth={2} fill="none" />
  </g>
);

export const FilterCoffee: React.FC<{ x: number; y: number; s?: number; f?: number }> = ({ x, y, s = 1, f = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <ellipse cy={1} rx={36} ry={5} fill="rgba(43,29,51,0.2)" />
    <ellipse cx={0} cy={-3} rx={30} ry={5} fill="#b9c1c8" {...S(3.2)} />
    <path d="M -26,-4 L -22,-26 L 22,-26 L 26,-4 Z" fill="#cdd4da" {...S(3.4)} />
    <path d="M -16,-24 L -18,-8" stroke="#fff" strokeWidth={3} strokeOpacity={0.8} />
    <path d="M -20,-26 L -16,-52 L 16,-52 L 20,-26 Z" fill="#c4cbd2" {...S(3.2)} />
    <ellipse cx={0} cy={-26} rx={21} ry={4} fill="#5a3a22" {...S(2.4)} />
    {[0, 1].map((i) => {
      const u = (f * 0.025 + i / 2) % 1;
      return <path key={i} d={`M ${-5 + i * 10},${-30 - u * 28} q 5,-6 0,-12`} stroke="#fff" strokeWidth={3} fill="none" opacity={(1 - u) * 0.7} strokeLinecap="round" />;
    })}
  </g>
);
