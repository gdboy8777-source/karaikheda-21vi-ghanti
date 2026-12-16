import React from "react";
import { INK } from "../../furniture";
import { Wheel, bodyBob, crankAngle, wheelAngle } from "../../vehicles";

// V2 vehicles — same mechanics contract as india/vehicles.tsx: wheel angle = odo / radius; bob from speed; stopped ⇒ still.
interface VP {
  x: number;
  y: number;
  f: number;
  dir?: 1 | -1;
  odo?: number;
  speed?: number;
}
const S = (w = 4.5) => ({ stroke: INK, strokeWidth: w, strokeLinejoin: "round" as const });
const mech = (p: VP, k = 1) => {
  const od = p.odo ?? p.f * 4;
  const sp = p.speed ?? 4;
  const idle = Math.abs(sp) < 0.05 ? Math.sin(p.f * 1.7) * 0.3 : 0;
  return { od, bob: bodyBob(od, sp, k) + idle };
};

/** cycle-rickshaw: tricycle with rear passenger bench under a folding hood, front pedalling seat, chain-driven rear axle */
export const CycleRickshaw: React.FC<VP & { hood?: string; passengers?: boolean }> = (p) => {
  const { od, bob } = mech(p, 0.55);
  const ang = crankAngle(od);
  const hood = p.hood ?? "#d9503f";
  const pa = { x: Math.cos(ang) * 17, y: Math.sin(ang) * 17 };
  const pb = { x: Math.cos(ang + Math.PI) * 17, y: Math.sin(ang + Math.PI) * 17 };
  return (
    <g transform={`translate(${p.x},${p.y + bob}) scale(${p.dir ?? 1},1)`}>
      <ellipse cx={0} cy={2} rx={150} ry={10} fill="rgba(43,29,51,0.24)" />
      {/* rear axle: two wheels (near one drawn on top) */}
      <Wheel cx={-70} cy={-40} r={40} rot={wheelAngle(od, 40)} spokes={20} tyre={5} hub="#9a94a0" />
      <Wheel cx={92} cy={-42} r={42} rot={wheelAngle(od, 42)} spokes={20} tyre={5} hub="#9a94a0" />
      {/* passenger carriage: painted tin-and-wood seat box with back-rest and folding hood */}
      <path d="M -112,-62 L -112,-118 L -26,-118 L -26,-62 Z" fill="#e8c84a" {...S(4.4)} />
      <path d="M -112,-62 H -26 M -112,-86 H -26" stroke={INK} strokeOpacity={0.35} strokeWidth={2.6} />
      <path d="M -104,-110 q 20,-8 40,0" stroke="#fff" strokeOpacity={0.45} strokeWidth={4} fill="none" />
      <rect x={-118} y={-64} width={98} height={12} rx={3} fill="#4a3b32" {...S(3.6)} />
      <path d={`M -122,-118 Q -108,-206 -40,-198 L -16,-120 Z`} fill={hood} {...S(4.6)} />
      {[0.3, 0.55, 0.78].map((k) => (
        <path key={k} d={`M ${-122 + k * 70},${-118 - k * 40} Q ${-100 + k * 60},${-190 + k * 26} ${-60 + k * 20},${-196 + k * 60}`} stroke={INK} strokeOpacity={0.35} strokeWidth={2.4} fill="none" />
      ))}
      <path d="M -122,-118 L -16,-120" stroke="#f0c419" strokeWidth={6} />
      <path d="M -108,-128 v 14 M -90,-130 v 14 M -72,-130 v 14 M -54,-128 v 14" stroke="#f0c419" strokeWidth={3.4} />
      {p.passengers && (
        <g>
          <circle cx={-86} cy={-136} r={18} fill="#c68e5f" {...S(3.6)} />
          <path d="M -104,-136 Q -86,-160 -68,-136" fill="#2b1d33" {...S(3)} />
          <circle cx={-52} cy={-134} r={17} fill="#b07a4d" {...S(3.6)} />
        </g>
      )}
      {/* frame + chain + pedals */}
      <path d="M -70,-40 L -20,-52 L 20,-56 L 92,-42 M -20,-52 L 12,-100 L 70,-104 M 20,-56 L 12,-100" fill="none" stroke="#26242c" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M 70,-104 L 84,-132 L 106,-132 M 70,-104 L 92,-42" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <path d="M -70,-40 L 14,-50" stroke="#8f8a95" strokeWidth={2.6} strokeDasharray="4 3" />
      <circle cx={14} cy={-50} r={10} fill="#9a94a0" {...S(3)} />
      <path d={`M 14,-50 L ${14 + pa.x},${-50 + pa.y} M 14,-50 L ${14 + pb.x},${-50 + pb.y}`} stroke={INK} strokeWidth={4} />
      <rect x={14 + pa.x - 9} y={-50 + pa.y - 3} width={18} height={6} fill="#26242c" />
      <rect x={14 + pb.x - 9} y={-50 + pb.y - 3} width={18} height={6} fill="#26242c" />
      <path d="M 0,-104 L 28,-104" stroke="#26242c" strokeWidth={11} strokeLinecap="round" />
      <path d="M 98,-138 q 12,-4 16,4" stroke="#e3b341" strokeWidth={4} fill="none" />
      <path d="M -124,-30 h 10 M -126,-20 h 14" stroke="#c8281e" strokeWidth={3} />
    </g>
  );
};

/** Ambassador-style rounded saloon (kaali-peeli taxi proportions: tall dome roof, chrome bumpers, side mirrors on the wings) */
export const Ambassador: React.FC<VP & { body?: string; roof?: string }> = (p) => {
  const { od, bob } = mech(p, 0.7);
  const body = p.body ?? "#f0c419";
  const roof = p.roof ?? "#2b2b33";
  return (
    <g transform={`translate(${p.x},${p.y + bob}) scale(${p.dir ?? 1},1)`}>
      <ellipse cx={0} cy={2} rx={168} ry={11} fill="rgba(43,29,51,0.26)" />
      <path d="M -166,-36 Q -170,-70 -150,-82 L -100,-90 Q -80,-150 -30,-156 L 52,-156 Q 96,-150 112,-98 L 150,-88 Q 172,-80 170,-40 Z" fill={body} {...S(5)} />
      <path d="M -88,-92 Q -70,-146 -30,-150 L 52,-150 Q 90,-146 104,-96 Z" fill={roof} {...S(4)} />
      <path d="M -78,-96 Q -64,-140 -30,-143 L 4,-143 L 4,-96 Z" fill="#b9dcec" {...S(3.4)} />
      <path d="M 14,-96 L 14,-143 L 52,-143 Q 84,-140 96,-96 Z" fill="#b9dcec" {...S(3.4)} />
      <path d="M -70,-104 L -52,-136" stroke="#fff" strokeOpacity={0.6} strokeWidth={5} />
      <path d="M 4,-96 V -144" stroke={INK} strokeWidth={4.6} />
      <path d="M -150,-60 H 160" stroke={INK} strokeOpacity={0.4} strokeWidth={2.6} />
      <path d="M -16,-92 V -40 M 82,-92 V -40" stroke={INK} strokeOpacity={0.45} strokeWidth={2.6} />
      <rect x={-30} y={-84} width={20} height={5} rx={2} fill="#cfd5db" {...S(2)} />
      <rect x={-176} y={-48} width={26} height={9} rx={4} fill="#cfd5db" {...S(3.4)} />
      <rect x={150} y={-48} width={26} height={9} rx={4} fill="#cfd5db" {...S(3.4)} />
      <ellipse cx={158} cy={-68} rx={10} ry={13} fill="#fff7c8" {...S(3.6)} />
      <ellipse cx={-156} cy={-66} rx={7} ry={10} fill="#c8281e" {...S(3.2)} />
      <path d="M 120,-100 l 8,-8 l 10,3" stroke={INK} strokeWidth={4} fill="none" />
      {/* roof taxi sign */}
      <rect x={-12} y={-170} width={44} height={14} rx={3} fill="#fff7d8" {...S(3)} />
      {/* wheels with white-wall hubcaps */}
      <Wheel cx={-96} cy={-38} r={34} rot={wheelAngle(od, 34)} spokes={8} tyre={9} hub="#cfd5db" />
      <Wheel cx={102} cy={-38} r={34} rot={wheelAngle(od, 34)} spokes={8} tyre={9} hub="#cfd5db" />
      <path d="M -170,-30 H 170" stroke="#2b2b33" strokeWidth={5} opacity={0.5} />
    </g>
  );
};
