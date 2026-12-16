import React from "react";
import { clamp, ik2 } from "./math";

// ═════════════════════════════════════════════════════════════════════════
//  Vehicles (blueprint §7). Same flat outline language as the original (INK outlines, 3–6px strokes, flat fills).
//  MECHANICS: nothing here is driven by the raw frame number any more –
//    wheel angle  = distance travelled / wheel radius      (wheelAngle)
//    suspension   = f(speed, road phase from distance)     (bodyBob → 0 when stopped)
//    pedalling    = crank angle from distance              (crankAngle → legs follow the pedals)
//  All pure functions of (odo, speed) → deterministic for any frame.
// ═════════════════════════════════════════════════════════════════════════
const INK = "#2b1d33";

/** degrees a wheel of radius r has turned after the vehicle has travelled `odo` px (travel direction already applied by the mirrored group) */
export const wheelAngle = (odo: number, r: number) => (odo / r) * (180 / Math.PI);
/** suspension bob in px. Zero when stationary; grows with speed; phase follows the road (distance), not the clock */
export const bodyBob = (odo: number, speed: number, k = 1) => {
  const v = clamp(Math.abs(speed) / 3.2, 0, 1.25);
  return v < 0.02 ? 0 : (Math.sin(odo / 19) * 0.9 + Math.sin(odo / 7.3) * 0.35) * v * k;
};
/** pedal crank angle (radians). Rickshaw gearing: one crank turn per ~2.3 rear-wheel turns' worth of travel / ratio */
export const crankAngle = (odo: number) => (odo / (2 * Math.PI * 46)) * Math.PI * 2 * 0.62;

/** piecewise-linear speed profile → speed(f) and travelled distance(f) (closed form, deterministic). keys: [frame, speed px/frame] */
export function speedProfile(keys: [number, number][]) {
  const v = (f: number) => {
    if (f <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (f <= keys[i][0]) {
        const [f0, v0] = keys[i - 1];
        const [f1, v1] = keys[i];
        return v0 + ((v1 - v0) * (f - f0)) / Math.max(1e-6, f1 - f0);
      }
    }
    return keys[keys.length - 1][1];
  };
  const s = (f: number) => {
    let acc = 0;
    let prevF = keys[0][0];
    let prevV = keys[0][1];
    if (f <= prevF) return prevV * (f - prevF);
    for (let i = 1; i < keys.length; i++) {
      const [f1, v1] = keys[i];
      const end = Math.min(f, f1);
      const vEnd = prevV + ((v1 - prevV) * (end - prevF)) / Math.max(1e-6, f1 - prevF);
      acc += ((prevV + vEnd) / 2) * (end - prevF);
      if (f <= f1) return acc;
      prevF = f1;
      prevV = v1;
    }
    return acc + prevV * (f - prevF);
  };
  return { v, s };
}

// ───────────── wheel ─────────────
export const Wheel: React.FC<{ cx: number; cy: number; r: number; rot: number; spokes?: number; hub?: string; tyre?: number }> = ({ cx, cy, r, rot, spokes = 10, hub = "#e3a83b", tyre = 9 }) => (
  <g transform={`translate(${cx},${cy}) rotate(${rot})`}>
    <circle r={r} fill="none" stroke={INK} strokeWidth={tyre} />
    <circle r={r - 3} fill="none" stroke="#7a7480" strokeWidth={3} />
    {Array.from({ length: spokes }).map((_, i) => (
      <line key={i} x1={0} y1={0} x2={Math.cos((i / spokes) * Math.PI * 2) * (r - 4)} y2={Math.sin((i / spokes) * Math.PI * 2) * (r - 4)} stroke="#9a94a0" strokeWidth={1.6} />
    ))}
    <circle r={Math.max(5, r * 0.14)} fill={hub} stroke={INK} strokeWidth={3} />
    {/* valve / reflector: a tiny asymmetric mark so the rotation is actually readable */}
    <circle cx={r - 9} cy={0} r={2.6} fill="#fff3df" stroke={INK} strokeWidth={1.4} />
  </g>
);

const Tassel: React.FC<{ x: number; y: number; c: string }> = ({ x, y, c }) => (
  <g>
    <line x1={x} y1={y} x2={x} y2={y + 12} stroke={INK} strokeWidth={2.5} />
    <circle cx={x} cy={y + 17} r={5.5} fill={c} stroke={INK} strokeWidth={2.5} />
  </g>
);

// ───────────── cycle rickshaw (Dhaka) ─────────────
export interface RickshawProps {
  x: number;
  y: number;
  /** legacy clock (only used when `odo` is not supplied and the vehicle is `moving`) */
  f: number;
  dir?: 1 | -1;
  moving?: boolean;
  hood?: string;
  puller?: boolean;
  /** distance travelled so far (px, always increasing) and current speed (px/frame) – the new mechanical drive */
  odo?: number;
  speed?: number;
  panel?: string;
}

export const Rickshaw: React.FC<RickshawProps> = ({ x, y, f, dir = 1, moving = true, hood = "#d9503f", puller = true, odo, speed, panel = "#3b8f8a" }) => {
  const od = odo ?? (moving ? f * 3 : 0);
  const sp = speed ?? (moving ? 3 : 0);
  const bob = bodyBob(od, sp, 1.4);
  const rW = wheelAngle(od, 46);
  const rF = wheelAngle(od, 34);
  const crank = crankAngle(od);
  // pedalling: legs follow the pedals (puller group origin = saddle). Crank centre in rickshaw coords:
  const C = { x: 36, y: -52 };
  const pedal = (a: number) => ({ x: C.x + Math.cos(a) * 17, y: C.y + Math.sin(a) * 17 });
  const hip = { x: 42, y: -124 };
  const pa = pedal(crank);
  const pb = pedal(crank + Math.PI);
  const legA = ik2(hip, { x: pa.x, y: pa.y - 8 }, 50, 50, -1);
  const legB = ik2({ x: hip.x - 3, y: hip.y }, { x: pb.x, y: pb.y - 8 }, 50, 50, -1);
  const pulling = clamp(Math.abs(sp) / 3, 0, 1.2);
  const lean = 9 + 7 * pulling; // the puller leans into the handlebar when pulling hard
  const shoulder = { x: hip.x + lean * 0.8, y: hip.y - 58 };
  const grip = { x: 108, y: -165 };
  const arm = ik2(shoulder, grip, 40, 40, 1);
  const head = { x: shoulder.x + 7, y: shoulder.y - 24 };
  return (
    <g transform={`translate(${x},${y + bob}) scale(${dir},1)`}>
      {/* contact shadows (anchor the vehicle to the road) */}
      <ellipse cx={-70} cy={0} rx={50} ry={6} fill="rgba(43,29,51,0.22)" />
      <ellipse cx={92} cy={0} rx={38} ry={5} fill="rgba(43,29,51,0.2)" />
      {/* wheels with mudguards */}
      <Wheel cx={-70} cy={-46} r={46} rot={rW} spokes={16} />
      <Wheel cx={92} cy={-34} r={34} rot={rF} spokes={12} />
      <path d="M -120,-46 A 51 51 0 0 1 -20,-46" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <path d="M -120,-46 A 51 51 0 0 1 -20,-46" fill="none" stroke="#c9573b" strokeWidth={4} strokeLinecap="round" />
      <path d="M 62,-34 A 36 36 0 0 1 124,-34" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <path d="M 62,-34 A 36 36 0 0 1 124,-34" fill="none" stroke="#e3a83b" strokeWidth={3.5} strokeLinecap="round" />
      {/* painted back panel – the famous rickshaw art (restrained, coherent motif) */}
      <path d="M -110,-96 L -20,-96 L -20,-150 L -110,-150 Z" fill={panel} stroke={INK} strokeWidth={4.5} />
      <path d="M -104,-104 L -26,-104 L -26,-142 L -104,-142 Z" fill="#e3a83b" stroke={INK} strokeWidth={3} />
      <path d="M -98,-110 L -32,-110 L -32,-136 L -98,-136 Z" fill="none" stroke="#fff3df" strokeWidth={1.8} strokeDasharray="5 4" />
      <circle cx={-65} cy={-123} r={13} fill="#d9503f" stroke={INK} strokeWidth={3} />
      {[0, 1, 2, 3, 4].map((i) => (
        <ellipse key={i} cx={-65 + Math.cos((i / 5) * Math.PI * 2) * 7} cy={-123 + Math.sin((i / 5) * Math.PI * 2) * 7} rx={3.6} ry={2.2} fill="#fff3df" transform={`rotate(${(i / 5) * 360} ${-65 + Math.cos((i / 5) * Math.PI * 2) * 7} ${-123 + Math.sin((i / 5) * Math.PI * 2) * 7})`} />
      ))}
      <path d="M -88,-123 q 6,-9 12,0 q -6,9 -12,0 M -54,-123 q 6,-9 12,0 q -6,9 -12,0" fill="#3b8f8a" stroke={INK} strokeWidth={2} />
      {/* hood with ribs, scalloped fringe, tassels and plastic flowers */}
      <path d="M -112,-150 Q -112,-232 -48,-232 Q 14,-232 20,-150 Z" fill={hood} stroke={INK} strokeWidth={4.5} />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M ${-100 + i * 26},-152 Q ${-96 + i * 24},-210 ${-62 + i * 18},-228`} fill="none" stroke={i % 2 ? "#fff3df" : "#e3a83b"} strokeWidth={4} />
      ))}
      <path d="M -112,-150 q 9,10 18,0 q 9,10 18,0 q 9,10 18,0 q 9,10 18,0 q 9,10 18,0 q 9,10 18,0 q 9,10 17,0" fill="#e3a83b" stroke={INK} strokeWidth={3} />
      <Tassel x={-96} y={-142} c="#fff3df" />
      <Tassel x={-52} y={-142} c="#3b8f8a" />
      <Tassel x={-8} y={-142} c="#fff3df" />
      {[-70, -48, -26].map((px, i) => (
        <g key={i}>
          <circle cx={px} cy={-232 - (i === 1 ? 6 : 0)} r={6} fill={["#d9503f", "#e3a83b", "#fff3df"][i]} stroke={INK} strokeWidth={2.5} />
          <circle cx={px} cy={-232 - (i === 1 ? 6 : 0)} r={2} fill={INK} />
        </g>
      ))}
      {/* canopy support + passenger seat, backrest, footboard */}
      <path d="M -108,-150 L -108,-96 M 14,-150 L 24,-118" stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <path d="M -108,-96 L 40,-96 L 60,-70 L -108,-70 Z" fill="#c9573b" stroke={INK} strokeWidth={4} />
      <path d="M -100,-88 L 36,-88" stroke="#fff3df" strokeWidth={2} strokeDasharray="8 5" />
      <path d="M 40,-96 L 76,-120 L 86,-96 Z" fill="#7a4d2e" stroke={INK} strokeWidth={4} />
      <rect x={22} y={-118} width={36} height={14} rx={5} fill="#7a4d2e" stroke={INK} strokeWidth={4} />
      {/* bicycle frame, chain, crank, pedals, fork + handlebar */}
      <path d="M -70,-46 L -60,-72 L 40,-72 L 92,-34" fill="none" stroke={INK} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />
      <path d="M -70,-46 L -60,-72 L 40,-72 L 92,-34" fill="none" stroke="#3b6ea5" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      <path d="M -66,-54 L 36,-62 M -66,-38 L 36,-42" stroke={INK} strokeWidth={2.2} opacity={0.75} />
      <path d="M 92,-34 L 78,-150 L 112,-170" fill="none" stroke={INK} strokeWidth={6.5} strokeLinecap="round" />
      <circle cx={112} cy={-170} r={5} fill="#c9c2b0" stroke={INK} strokeWidth={3} />
      <circle cx={C.x} cy={C.y} r={11} fill="#9a94a0" stroke={INK} strokeWidth={3.5} />
      <line x1={C.x} y1={C.y} x2={pa.x} y2={pa.y} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <line x1={C.x} y1={C.y} x2={pb.x} y2={pb.y} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <rect x={pb.x - 7} y={pb.y - 3} width={14} height={6} rx={2} fill="#7a4d2e" stroke={INK} strokeWidth={2.5} />
      <circle cx={100} cy={-158} r={5} fill="#ffe08a" stroke={INK} strokeWidth={2.5} />
      {puller && (
        <g>
          {/* far leg (behind) */}
          <g strokeLinecap="round" fill="none">
            <polyline points={`${hip.x - 3},${hip.y} ${legB.joint.x},${legB.joint.y} ${legB.end.x},${legB.end.y}`} stroke={INK} strokeWidth={19} />
            <polyline points={`${hip.x - 3},${hip.y} ${legB.joint.x},${legB.joint.y} ${legB.end.x},${legB.end.y}`} stroke="#3b5b8c" strokeWidth={12} />
          </g>
          <ellipse cx={legB.end.x + 6} cy={legB.end.y + 4} rx={11} ry={5.5} fill="#b07a4d" stroke={INK} strokeWidth={3} />
          {/* torso – lungi/shirt */}
          <path d={`M ${hip.x - 12},${hip.y + 4} L ${shoulder.x - 14},${shoulder.y} L ${shoulder.x + 14},${shoulder.y} L ${hip.x + 14},${hip.y + 4} Z`} fill="#c9c2b0" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
          <circle cx={head.x} cy={head.y} r={22} fill="#b07a4d" stroke={INK} strokeWidth={4} />
          <path d={`M ${head.x - 20},${head.y - 8} Q ${head.x},${head.y - 30} ${head.x + 22},${head.y - 8} Q ${head.x},${head.y - 16} ${head.x - 20},${head.y - 8} Z`} fill="#d9503f" stroke={INK} strokeWidth={3} />
          {/* near leg */}
          <g strokeLinecap="round" fill="none">
            <polyline points={`${hip.x},${hip.y} ${legA.joint.x},${legA.joint.y} ${legA.end.x},${legA.end.y}`} stroke={INK} strokeWidth={20} />
            <polyline points={`${hip.x},${hip.y} ${legA.joint.x},${legA.joint.y} ${legA.end.x},${legA.end.y}`} stroke="#3b5b8c" strokeWidth={13} />
          </g>
          <ellipse cx={legA.end.x + 6} cy={legA.end.y + 4} rx={11} ry={5.5} fill="#b07a4d" stroke={INK} strokeWidth={3} />
          {/* arm to the handlebar */}
          <g strokeLinecap="round" fill="none">
            <polyline points={`${shoulder.x},${shoulder.y} ${arm.joint.x},${arm.joint.y} ${arm.end.x},${arm.end.y}`} stroke={INK} strokeWidth={14} />
            <polyline points={`${shoulder.x},${shoulder.y} ${arm.joint.x},${arm.joint.y} ${arm.end.x},${arm.end.y}`} stroke="#b07a4d" strokeWidth={8} />
          </g>
          <circle cx={arm.end.x} cy={arm.end.y} r={6} fill="#b07a4d" stroke={INK} strokeWidth={3} />
        </g>
      )}
    </g>
  );
};

// ───────────── CNG auto-rickshaw ─────────────
export const CNG: React.FC<{ x: number; y: number; f: number; dir?: 1 | -1; odo?: number; speed?: number; body?: string; driver?: boolean; plate?: string }> = ({ x, y, f, dir = 1, odo, speed, body = "#3b9a5a", driver = false, plate = "ঢাকা মেট্রো-থ ১১-২৩৪৫" }) => {
  const od = odo ?? f * 4.5;
  const sp = speed ?? 4.5;
  const idle = Math.abs(sp) < 0.05 ? Math.sin(f * 1.7) * 0.35 : 0; // engine idle shiver only when standing with the motor running
  const bob = bodyBob(od, sp, 1.1) + idle;
  const dark = "#2f7f4a";
  return (
    <g transform={`translate(${x},${y + bob}) scale(${dir},1)`}>
      <ellipse cx={0} cy={0} rx={128} ry={8} fill="rgba(43,29,51,0.24)" />
      {/* chassis + suspension */}
      <rect x={-112} y={-46} width={226} height={9} rx={3} fill="#4a4452" stroke={INK} strokeWidth={3.5} />
      <path d="M -70,-44 l -6,10 M 78,-44 l 8,12" stroke={INK} strokeWidth={5} />
      {/* main body: rear engine bay + passenger cabin + driver front */}
      <path d="M -120,-40 L -120,-150 Q -120,-190 -80,-190 L 20,-190 Q 60,-190 74,-150 L 110,-96 L 120,-60 L 120,-40 Z" fill={body} stroke={INK} strokeWidth={5} />
      <path d="M -120,-150 Q -120,-190 -80,-190 L 20,-190 Q 60,-190 74,-150 Z" fill="#2b2b36" stroke={INK} strokeWidth={4} opacity={0.9} />
      <path d="M -120,-152 L 70,-152" stroke={INK} strokeWidth={4} />
      {/* windows + protective cage + door opening */}
      <path d="M -108,-150 Q -108,-176 -80,-176 L -30,-176 L -30,-150 Z" fill="#d6ecf5" stroke={INK} strokeWidth={4} />
      <path d="M -22,-150 L -22,-176 L 16,-176 Q 44,-176 56,-150 Z" fill="#d6ecf5" stroke={INK} strokeWidth={4} />
      <path d="M -94,-176 L -94,-150 M -60,-176 L -60,-150" stroke={INK} strokeWidth={2} opacity={0.5} />
      <path d="M -24,-146 L -24,-80 L 40,-80 L 40,-146" fill="none" stroke={INK} strokeWidth={3} strokeDasharray="7 4" />
      <path d="M 18,-146 L 18,-84" stroke={INK} strokeWidth={3.5} />
      <rect x={-116} y={-122} width={90} height={44} fill={dark} stroke={INK} strokeWidth={4} />
      <text x={-71} y={-92} fontSize={28} fontWeight={700} textAnchor="middle" fill="#fff3df">CNG</text>
      <path d="M -116,-66 L 120,-66" stroke="#fff3df" strokeWidth={4} opacity={0.8} />
      {/* rear engine-bay louvres + tail lamp + indicator */}
      <g stroke={INK} strokeWidth={2.4} opacity={0.65}>
        {[0, 1, 2, 3].map((i) => <line key={i} x1={-114} x2={-98} y1={-176 + i * 6} y2={-176 + i * 6} />)}
      </g>
      <rect x={-124} y={-110} width={9} height={22} rx={3} fill="#d9503f" stroke={INK} strokeWidth={3} />
      <rect x={-124} y={-134} width={9} height={9} rx={2} fill="#e3a83b" stroke={INK} strokeWidth={2.5} />
      {/* front: nose, headlight, grille, bumper, indicator, number plate */}
      <path d="M 74,-150 L 110,-96 L 120,-60 L 120,-40" fill="none" stroke={INK} strokeWidth={5} />
      <rect x={96} y={-100} width={20} height={16} rx={4} fill="#ffe08a" stroke={INK} strokeWidth={3} />
      <rect x={100} y={-76} width={14} height={8} rx={2} fill="#4a4452" stroke={INK} strokeWidth={2.5} />
      <rect x={106} y={-120} width={9} height={8} rx={2} fill="#e3a83b" stroke={INK} strokeWidth={2.5} />
      <rect x={102} y={-52} width={24} height={9} rx={4} fill="#c9c2b0" stroke={INK} strokeWidth={3} />
      <rect x={-6} y={-60} width={64} height={16} rx={2} fill="#f4efe0" stroke={INK} strokeWidth={2.5} />
      <text x={26} y={-48} fontSize={10} fontWeight={700} textAnchor="middle" fill={INK}>{plate}</text>
      {/* driver cabin: windscreen frame, handlebar, seat */}
      <path d="M 58,-148 L 78,-112" stroke={INK} strokeWidth={4} />
      <path d="M 54,-102 L 76,-112" stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <rect x={34} y={-106} width={22} height={12} rx={4} fill="#7a4d2e" stroke={INK} strokeWidth={3} />
      {driver && (
        <g>
          <circle cx={36} cy={-150} r={17} fill="#b07a4d" stroke={INK} strokeWidth={3.5} />
          <path d="M 24,-96 L 28,-140 L 48,-140 L 56,-100 Z" fill="#7aa7c7" stroke={INK} strokeWidth={3.5} />
        </g>
      )}
      {/* mudguards, wheels (the same distance gives each wheel its own angle through its radius) */}
      <path d="M -102,-30 A 34 34 0 0 1 -38,-30" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <path d="M 46,-30 A 34 34 0 0 1 110,-30" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <Wheel cx={-70} cy={-30} r={30} rot={wheelAngle(od, 30)} spokes={6} tyre={11} hub="#c9c2b0" />
      <Wheel cx={78} cy={-30} r={30} rot={wheelAngle(od, 30)} spokes={6} tyre={11} hub="#c9c2b0" />
    </g>
  );
};

// ───────────── private car (side view) ─────────────
export const Car: React.FC<{ x: number; y: number; f: number; dir?: 1 | -1; odo?: number; speed?: number; color?: string; plate?: string }> = ({ x, y, f, dir = 1, odo, speed, color = "#e9e6e1", plate = "ঢাকা মেট্রো-ঘ ১৪-৫৬৭৮" }) => {
  const od = odo ?? 0;
  const sp = speed ?? 0;
  const bob = bodyBob(od, sp, 0.8) + (Math.abs(sp) < 0.05 ? Math.sin(f * 1.3) * 0.25 : 0);
  return (
    <g transform={`translate(${x},${y + bob}) scale(${dir},1)`}>
      <ellipse cx={0} cy={0} rx={150} ry={9} fill="rgba(43,29,51,0.26)" />
      <path d="M -150,-44 L -150,-84 Q -150,-100 -128,-102 L -92,-104 L -60,-146 Q -52,-156 -36,-156 L 36,-156 Q 52,-156 62,-144 L 92,-106 L 130,-100 Q 152,-96 152,-76 L 152,-44 Z" fill={color} stroke={INK} strokeWidth={5} />
      <path d="M -86,-106 L -58,-142 L -6,-142 L -6,-106 Z" fill="#cfe6f0" stroke={INK} strokeWidth={4} />
      <path d="M 4,-106 L 4,-142 L 40,-142 Q 50,-142 56,-134 L 80,-106 Z" fill="#cfe6f0" stroke={INK} strokeWidth={4} />
      <path d="M -6,-148 L -6,-48" stroke={INK} strokeWidth={3.5} />
      <rect x={-28} y={-92} width={20} height={5} rx={2} fill="#9a94a0" stroke={INK} strokeWidth={2} />
      <rect x={14} y={-92} width={20} height={5} rx={2} fill="#9a94a0" stroke={INK} strokeWidth={2} />
      <path d="M -150,-64 L 152,-64" stroke={INK} strokeWidth={2.5} opacity={0.35} />
      <rect x={138} y={-88} width={16} height={14} rx={4} fill="#ffe08a" stroke={INK} strokeWidth={3} />
      <rect x={-154} y={-88} width={9} height={18} rx={3} fill="#d9503f" stroke={INK} strokeWidth={3} />
      <rect x={-156} y={-56} width={310} height={14} rx={6} fill="#c9c2b0" stroke={INK} strokeWidth={4} />
      <rect x={96} y={-62} width={46} height={12} fill="#f4efe0" stroke={INK} strokeWidth={2} />
      <text x={119} y={-52} fontSize={7} fontWeight={700} textAnchor="middle" fill={INK}>{plate}</text>
      <path d="M -114,-44 A 32 32 0 0 1 -50,-44 M 70,-44 A 32 32 0 0 1 134,-44" fill={INK} opacity={0.88} />
      <Wheel cx={-82} cy={-30} r={30} rot={wheelAngle(od, 30)} spokes={5} tyre={13} hub="#c9c2b0" />
      <Wheel cx={102} cy={-30} r={30} rot={wheelAngle(od, 30)} spokes={5} tyre={13} hub="#c9c2b0" />
    </g>
  );
};

// ───────────── battery easy-bike ─────────────
export const EasyBike: React.FC<{ x: number; y: number; f: number; dir?: 1 | -1; odo?: number; speed?: number; color?: string }> = ({ x, y, f, dir = 1, odo, speed, color = "#3b6ea5" }) => {
  const od = odo ?? 0;
  const sp = speed ?? 0;
  const bob = bodyBob(od, sp, 1.0);
  void f;
  return (
    <g transform={`translate(${x},${y + bob}) scale(${dir},1)`}>
      <ellipse cx={0} cy={0} rx={110} ry={7} fill="rgba(43,29,51,0.22)" />
      <rect x={-86} y={-44} width={120} height={14} rx={4} fill="#4a4452" stroke={INK} strokeWidth={3.5} />
      <rect x={-60} y={-36} width={70} height={16} rx={3} fill="#7a7480" stroke={INK} strokeWidth={3} />
      <path d="M -104,-60 L -104,-140 L 40,-140 L 40,-60 Z" fill={color} stroke={INK} strokeWidth={5} />
      <path d="M -96,-130 L -50,-130 L -50,-84 L -96,-84 Z M -42,-130 L 32,-130 L 32,-84 L -42,-84 Z" fill="#cfe6f0" stroke={INK} strokeWidth={3.5} opacity={0.95} />
      <path d="M -120,-150 L 56,-150 L 66,-136 L -112,-136 Z" fill="#e3a83b" stroke={INK} strokeWidth={4.5} />
      <path d="M -112,-136 L -112,-62 M 66,-136 L 66,-100" stroke={INK} strokeWidth={5} />
      <path d="M 40,-100 L 74,-96 L 82,-60 L 40,-60 Z" fill={shadeHex(color)} stroke={INK} strokeWidth={4} />
      <rect x={72} y={-92} width={12} height={10} rx={3} fill="#ffe08a" stroke={INK} strokeWidth={3} />
      <path d="M 50,-96 L 62,-124" stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <path d="M -112,-64 L 82,-64" stroke="#fff3df" strokeWidth={4} />
      <Wheel cx={-70} cy={-24} r={24} rot={wheelAngle(od, 24)} spokes={5} tyre={10} hub="#c9c2b0" />
      <Wheel cx={62} cy={-24} r={24} rot={wheelAngle(od, 24)} spokes={5} tyre={10} hub="#c9c2b0" />
    </g>
  );
};

function shadeHex(c: string) {
  const n = parseInt(c.slice(1), 16);
  const k = (v: number) => clamp(v - 28, 0, 255);
  return `rgb(${k(n >> 16)},${k((n >> 8) & 255)},${k(n & 255)})`;
}
