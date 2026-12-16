import React from "react";
import { shade } from "../math";
import { INK } from "../furniture";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  INDIAN EDITION — animal library. Species-specific movement:
//   · cow / buffalo / camel use their REAL gait patterns (lateral-sequence walk, camel pace);
//   · dog / donkey trot on diagonals; birds peck, bob and perch; frogs sit and pulse; squirrels dash-and-stop.
//  Gait phase is derived from distance travelled (`odo`) when given → feet never slide relative to the ground.
//  Anchor = ground contact point, facing +x, mirrored by dir.
// ═════════════════════════════════════════════════════════════════════════════════════════
type Dir = 1 | -1;
export type AnimalMode = "stand" | "walk" | "graze" | "rest" | "drink" | "wallow" | "sit" | "sleep" | "peck" | "perch" | "display" | "scratch" | "trot";
interface AP {
  x: number;
  y: number;
  f: number;
  dir?: Dir;
  mode?: AnimalMode;
  s?: number;
  odo?: number;
  ph?: number;
}
const W = (c: string, w = 4) => ({ stroke: INK, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const, fill: c });
const sin = Math.sin;
const TAU = Math.PI * 2;

/** one leg: two-segment limb (thigh→knee→hoof) from hip, swinging by `ang`, lifted by `lift` */
const Leg: React.FC<{ hx: number; hy: number; len: number; ang: number; lift?: number; w?: number; c: string; hoof?: string; knee?: number }> = ({ hx, hy, len, ang, lift = 0, w = 15, c, hoof = "#2a2630", knee = 8 }) => {
  const ex = hx + sin(ang) * len;
  const ey = hy + Math.cos(ang) * len - lift;
  const mx = (hx + ex) / 2 + knee * (lift > 1 ? 1.6 : 1);
  const my = (hy + ey) / 2 - lift * 0.25;
  const d = `M ${hx},${hy} Q ${mx},${my} ${ex},${ey}`;
  return (
    <g>
      <path d={d} stroke={INK} strokeWidth={w + 6} fill="none" strokeLinecap="round" />
      <path d={d} stroke={c} strokeWidth={w} fill="none" strokeLinecap="round" />
      <ellipse cx={ex + 2} cy={ey} rx={w * 0.62} ry={4.5} fill={hoof} stroke={INK} strokeWidth={2.5} />
    </g>
  );
};

/** gait offsets for [hindL, foreL, hindR, foreR] */
const GAITS = {
  walk: [0, 0.25, 0.5, 0.75], // cow / buffalo / elephant-like lateral sequence
  pace: [0, 0, 0.5, 0.5], // camel
  trot: [0, 0.5, 0.5, 0], // dog / donkey diagonal pairs
} as const;
const limbs = (moving: boolean, phase: number, g: keyof typeof GAITS, amp = 0.4, lift = 14) =>
  GAITS[g].map((o) => {
    if (!moving) return { a: 0, l: 0 };
    const t = (phase + o) * TAU;
    return { a: amp * sin(t), l: Math.max(0, Math.cos(t)) * lift };
  });
const bobOf = (moving: boolean, phase: number, k = 3) => (moving ? Math.abs(sin(phase * TAU * 2)) * -k : 0);
const phaseOf = (p: AP, stride: number, rate: number) => (p.odo !== undefined ? p.odo / stride : p.f / rate + (p.ph ?? 0));
const Shadow: React.FC<{ rx: number }> = ({ rx }) => <ellipse cx={0} cy={3} rx={rx} ry={9} fill="rgba(43,29,51,0.22)" />;
const tf = (p: AP) => `translate(${p.x},${p.y}) scale(${(p.dir ?? 1) * (p.s ?? 1)},${p.s ?? 1})`;

// ───────────────────────────── cow / calf / bull / buffalo ─────────────────────────────
export type CowKind = "brown" | "white" | "gir" | "black" | "calf" | "buffalo";
const COW_C: Record<CowKind, { body: string; patch: string; belly: string }> = {
  brown: { body: "#b07a4a", patch: "#f1e4c8", belly: "#c9966a" },
  white: { body: "#eee6d6", patch: "#b07a4a", belly: "#fff6e6" },
  gir: { body: "#c9784a", patch: "#f1e4c8", belly: "#dba070" },
  black: { body: "#3a3640", patch: "#6b6672", belly: "#4a4650" },
  calf: { body: "#c9966a", patch: "#f1e4c8", belly: "#dcb48a" },
  buffalo: { body: "#3a3640", patch: "#55505c", belly: "#4a4650" },
};
export const Cow: React.FC<AP & { kind?: CowKind }> = (p) => {
  const kind = p.kind ?? "brown";
  const buff = kind === "buffalo";
  const calf = kind === "calf";
  const c = COW_C[kind];
  const mode = p.mode ?? "stand";
  const moving = mode === "walk";
  const phase = phaseOf(p, calf ? 60 : 92, 52);
  const L = limbs(moving, phase, "walk", 0.38, 13);
  const k = calf ? 0.58 : 1;
  const lying = mode === "rest" || mode === "wallow";
  const bob = bobOf(moving, phase, 2.4);
  const tail = sin(p.f / (mode === "graze" ? 9 : 17) + (p.ph ?? 0)) * 16;
  const flick = (Math.floor(p.f / 4) + Math.floor((p.ph ?? 0) * 7)) % 31 < 3 ? -12 : 0;
  const headDrop = mode === "graze" || mode === "drink" ? 1 : 0;
  const chew = mode === "graze" || mode === "rest" ? Math.abs(sin(p.f / 4)) * 4 : 0;
  const nod = moving ? sin(phase * TAU) * 3 : lying ? 0 : sin(p.f / 40) * 1.2;
  const hipY = lying ? -22 : -84;
  const water = mode === "wallow";
  return (
    <g transform={tf({ ...p, s: (p.s ?? 1) * k })}>
      <Shadow rx={150} />
      <g transform={`translate(0,${lying ? 0 : bob})`}>
        {!lying && (
          <>
            <Leg hx={-84} hy={hipY} len={78} ang={L[0].a} lift={L[0].l} c={shade(c.body, -16)} />
            <Leg hx={60} hy={hipY} len={78} ang={L[1].a} lift={L[1].l} c={shade(c.body, -16)} />
          </>
        )}
        {/* tail */}
        <g transform={`rotate(${tail + flick} -118 ${lying ? -70 : -128})`}>
          <path d={`M -118,${lying ? -70 : -128} q -26,40 -14,${lying ? 36 : 84}`} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
          <path d={`M -118,${lying ? -70 : -128} q -26,40 -14,${lying ? 36 : 84}`} fill="none" stroke={c.body} strokeWidth={4.5} strokeLinecap="round" />
          <ellipse cx={-132} cy={lying ? -30 : -42 + 28} rx={8} ry={14} {...W("#2a2630", 3)} />
        </g>
        {/* body */}
        <path d={buff ? "M -120,-96 Q -124,-150 -50,-158 L 40,-158 Q 100,-152 104,-112 Q 100,-72 50,-70 L -70,-68 Q -118,-66 -120,-96 Z" : "M -118,-98 Q -124,-150 -50,-156 Q 0,-160 30,-176 Q 52,-182 64,-156 Q 104,-148 106,-112 Q 100,-72 50,-70 L -70,-68 Q -116,-66 -118,-98 Z"} transform={`translate(0,${lying ? 56 : 0})`} {...W(c.body, 5)} />
        <g transform={`translate(0,${lying ? 56 : 0})`}>
          {!buff && !calf && <path d="M 30,-176 Q 52,-196 66,-158" fill={c.body} stroke="none" />}
          <path d="M -80,-130 q 30,-20 50,6 q -10,30 -48,24 Z" fill={c.patch} opacity={kind === "black" || buff ? 0.5 : 0.9} />
          <path d="M 20,-100 q 30,-14 52,4 q -6,22 -40,22 Z" fill={c.patch} opacity={kind === "black" || buff ? 0.4 : 0.9} />
          <path d="M -70,-72 Q 0,-60 50,-72" stroke={c.belly} strokeWidth={9} fill="none" strokeLinecap="round" />
          {!calf && <ellipse cx={-62} cy={-64} rx={14} ry={9} fill="#e8a0a0" stroke={INK} strokeWidth={3} />}
          {!calf && !buff && <path d="M 84,-100 Q 100,-80 92,-62" fill="none" stroke={INK} strokeOpacity={0.4} strokeWidth={3} />}
        </g>
        {/* neck + head */}
        <g transform={`translate(96,${lying ? -58 : -118}) rotate(${headDrop ? 44 : nod})`}>
          <path d="M -14,-24 L 38,-28 L 60,26 L -8,30 Z" {...W(c.body, 5)} />
          <g transform={`translate(52,${headDrop ? 26 : 14})`}>
            <path d="M -18,-30 Q 26,-40 40,-8 Q 50,18 34,32 L -8,32 Q -26,0 -18,-30 Z" {...W(c.body, 5)} />
            <path d={`M 6,26 Q 28,${34 + chew} 42,24 L 44,32 Q 28,${42 + chew} 4,34 Z`} fill={c.belly} stroke={INK} strokeWidth={3} />
            <ellipse cx={30} cy={20} rx={11} ry={9} fill="#e8b0a8" stroke={INK} strokeWidth={3} />
            <circle cx={28} cy={20} r={2.2} fill={INK} />
            <circle cx={8} cy={-10} r={4.4} fill={INK} />
            <circle cx={9} cy={-11} r={1.3} fill="#fff" />
            <g transform={`rotate(${flick ? -22 : sin(p.f / 7) * 2} -14 -18)`}>
              <path d="M -16,-18 Q -46,-34 -48,-8 Q -36,-8 -16,-8 Z" {...W(shade(c.body, -10), 3.5)} />
            </g>
            {buff ? <path d="M -14,-26 Q -52,-34 -62,-6 Q -44,-20 -10,-18" {...W("#2a2630", 3.5)} /> : <path d="M 2,-34 Q -2,-60 18,-62 Q 6,-48 12,-32" {...W(kind === "black" ? "#cfc6aa" : "#f1e4c8", 3.5)} />}
          </g>
        </g>
        {!lying && (
          <>
            <Leg hx={-62} hy={hipY} len={78} ang={L[2].a} lift={L[2].l} c={c.body} />
            <Leg hx={82} hy={hipY} len={78} ang={L[3].a} lift={L[3].l} c={c.body} />
          </>
        )}
        {lying && (
          <g>
            <path d="M -70,-14 q 30,-16 70,-6 q 40,-6 66,10 l -4,16 H -70 Z" {...W(shade(c.body, -14), 4)} />
            <ellipse cx={92} cy={-6} rx={22} ry={9} {...W(shade(c.body, -14), 3.5)} />
          </g>
        )}
        {water && <path d="M -180,-26 q 40,-18 80,0 t 80,0 t 80,0 t 80,0 V 20 H -180 Z" fill="#6fa8b8" opacity={0.88} stroke={INK} strokeWidth={3.5} />}
      </g>
    </g>
  );
};

// ───────────────────────────── dog / donkey / camel ─────────────────────────────
export const Dog: React.FC<AP & { coat?: string }> = (p) => {
  const mode = p.mode ?? "stand";
  const moving = mode === "walk" || mode === "trot";
  const phase = phaseOf(p, 74, 30);
  const L = limbs(moving, phase, "trot", 0.62, 12);
  const coat = p.coat ?? "#c9a064";
  const wag = sin(p.f / (mode === "sit" || mode === "stand" ? 3 : 4.5)) * (mode === "sleep" ? 0 : 20);
  const sit = mode === "sit";
  const sleep = mode === "sleep";
  const scratch = mode === "scratch";
  return (
    <g transform={tf(p)}>
      <Shadow rx={74} />
      <g transform={`translate(0,${bobOf(moving, phase, 3)})`}>
        {sleep ? (
          <g>
            <ellipse cx={0} cy={-26} rx={62} ry={26} {...W(coat, 4.5)} />
            <ellipse cx={50} cy={-20} rx={24} ry={20} {...W(coat, 4.5)} />
            <path d="M 40,-34 q 10,-18 22,-4" {...W(shade(coat, -20), 3.5)} />
            <path d="M -60,-20 q -30,6 -10,24" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
            <text x={70} y={-60 - ((p.f / 3) % 20)} fontSize={20} fill={INK} opacity={0.7} fontWeight={700}>z</text>
          </g>
        ) : (
          <g>
            {!sit && <Leg hx={-34} hy={-46} len={44} ang={L[0].a} lift={L[0].l} w={10} c={shade(coat, -14)} hoof={shade(coat, -30)} knee={5} />}
            {!sit && <Leg hx={34} hy={-46} len={44} ang={L[1].a} lift={L[1].l} w={10} c={shade(coat, -14)} hoof={shade(coat, -30)} knee={5} />}
            <g transform={`rotate(${wag} -52 ${sit ? -40 : -62})`}>
              <path d={`M -50,${sit ? -40 : -62} q -22,-10 -26,-34`} fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" />
              <path d={`M -50,${sit ? -40 : -62} q -22,-10 -26,-34`} fill="none" stroke={coat} strokeWidth={6} strokeLinecap="round" />
            </g>
            <path d={sit ? "M -52,-6 Q -60,-70 -10,-84 L 40,-96 Q 60,-70 40,-6 Z" : "M -54,-52 Q -56,-84 -10,-86 L 40,-86 Q 62,-84 60,-58 Q 50,-40 10,-40 L -34,-40 Q -52,-40 -54,-52 Z"} {...W(coat, 5)} />
            <path d={sit ? "M -20,-30 Q 0,-20 30,-30" : "M -30,-46 Q 0,-36 36,-46"} stroke={shade(coat, 30)} strokeWidth={7} fill="none" strokeLinecap="round" />
            <g transform={`translate(${sit ? 44 : 58},${sit ? -112 : -92}) rotate(${scratch ? sin(p.f / 3) * 12 : mode === "drink" ? 30 : 0})`}>
              <path d="M -4,-6 Q 26,-34 42,-10 Q 52,6 34,16 L 8,16 Q -10,8 -4,-6 Z" {...W(coat, 5)} />
              <ellipse cx={44} cy={0} rx={7} ry={5.5} fill="#2a2630" />
              <circle cx={22} cy={-10} r={3.8} fill={INK} />
              <path d="M 4,-20 Q -8,-8 2,10 Q 14,0 14,-14 Z" {...W(shade(coat, -26), 3.5)} />
            </g>
            {!sit && <Leg hx={-22} hy={-46} len={44} ang={L[2].a} lift={L[2].l} w={11} c={coat} hoof={shade(coat, -30)} knee={5} />}
            {!sit && <Leg hx={46} hy={-46} len={44} ang={L[3].a} lift={L[3].l} w={11} c={coat} hoof={shade(coat, -30)} knee={5} />}
            {sit && <path d="M 20,-4 h 36 M -40,-4 h 28" stroke={INK} strokeWidth={9} strokeLinecap="round" />}
          </g>
        )}
      </g>
    </g>
  );
};

export const Donkey: React.FC<AP & { load?: boolean }> = (p) => {
  const mode = p.mode ?? "stand";
  const moving = mode === "walk" || mode === "trot";
  const phase = phaseOf(p, 86, 36);
  const L = limbs(moving, phase, "trot", 0.4, 12);
  const body = "#8f8a95";
  const bray = mode === "stand" && p.f % 300 > 250;
  return (
    <g transform={tf(p)}>
      <Shadow rx={104} />
      <g transform={`translate(0,${bobOf(moving, phase, 2.5)})`}>
        <Leg hx={-60} hy={-62} len={62} ang={L[0].a} lift={L[0].l} w={12} c={shade(body, -14)} />
        <Leg hx={46} hy={-62} len={62} ang={L[1].a} lift={L[1].l} w={12} c={shade(body, -14)} />
        <path d="M -78,-62 q -20,14 -10,40" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
        <path d="M -78,-62 q -20,14 -10,40" fill="none" stroke={body} strokeWidth={4.5} strokeLinecap="round" transform={`rotate(${sin(p.f / 14) * 8} -78 -62)`} />
        <path d="M -82,-84 Q -84,-120 -40,-122 L 52,-122 Q 84,-118 82,-84 Q 70,-60 30,-58 L -50,-58 Q -80,-60 -82,-84 Z" {...W(body, 5)} />
        {p.load && <path d="M -60,-122 Q 0,-160 60,-122 L 56,-96 L -56,-96 Z" fill="#c9a064" stroke={INK} strokeWidth={4.5} />}
        <path d="M -70,-76 Q 0,-66 70,-76" stroke="#d8d4dc" strokeWidth={9} fill="none" strokeLinecap="round" />
        <g transform={`translate(70,${bray ? -154 : -124}) rotate(${bray ? -30 : mode === "graze" ? 42 : 0})`}>
          <path d="M -10,-8 L 26,-16 L 46,36 L 4,40 Z" {...W(body, 5)} />
          <g transform="translate(36,28)">
            <path d="M -22,-26 Q 20,-40 44,-12 Q 54,12 38,22 L -6,22 Q -26,-2 -22,-26 Z" {...W(body, 5)} />
            <ellipse cx={34} cy={8} rx={11} ry={9} fill="#d8d4dc" stroke={INK} strokeWidth={3} />
            <circle cx={8} cy={-8} r={4} fill={INK} />
            <g transform={`rotate(${sin(p.f / 21) * 6 + (p.f % 140 < 6 ? -14 : 0)} -10 -22)`}>
              <path d="M -16,-24 Q -40,-70 -18,-76 Q -4,-50 0,-26 Z" {...W(shade(body, -14), 4)} />
              <path d="M -18,-30 Q -30,-62 -20,-68" stroke="#e8b0a8" strokeWidth={4} fill="none" />
            </g>
          </g>
        </g>
        <Leg hx={-44} hy={-62} len={62} ang={L[2].a} lift={L[2].l} w={13} c={body} />
        <Leg hx={62} hy={-62} len={62} ang={L[3].a} lift={L[3].l} w={13} c={body} />
      </g>
    </g>
  );
};

export const Camel: React.FC<AP> = (p) => {
  const mode = p.mode ?? "stand";
  const moving = mode === "walk";
  const phase = phaseOf(p, 150, 70);
  const L = limbs(moving, phase, "pace", 0.34, 16);
  const rest = mode === "rest";
  const body = "#c9a064";
  const neck = moving ? sin(phase * TAU) * 7 : sin(p.f / 50) * 2.5;
  const chew = Math.abs(sin(p.f / 5)) * 4;
  return (
    <g transform={tf(p)}>
      <Shadow rx={160} />
      <g transform={`translate(0,${bobOf(moving, phase, 3.2)})`}>
        {!rest && (
          <>
            <Leg hx={-82} hy={-120} len={122} ang={L[0].a} lift={L[0].l} w={15} c={shade(body, -14)} hoof="#8a6f4a" knee={12} />
            <Leg hx={58} hy={-120} len={122} ang={L[1].a} lift={L[1].l} w={15} c={shade(body, -14)} hoof="#8a6f4a" knee={12} />
          </>
        )}
        <path d={`M -100,${rest ? -30 : -128} q -20,30 -6,${rest ? 20 : 66}`} fill="none" stroke={body} strokeWidth={6} strokeLinecap="round" />
        <g transform={`translate(0,${rest ? 84 : 0})`}>
          <path d="M -100,-150 Q -110,-192 -50,-196 Q -20,-246 14,-204 Q 40,-208 76,-198 Q 108,-184 100,-150 Q 92,-114 50,-112 L -60,-112 Q -100,-112 -100,-150 Z" {...W(body, 5)} />
          <path d="M -80,-186 q 40,-14 70,6 M 40,-196 q 30,2 50,16" stroke={shade(body, 24)} strokeWidth={5} fill="none" strokeLinecap="round" />
          <path d="M -88,-160 q 60,16 168,-6 l 0,14 q -80,24 -168,6 Z" fill="#d9503f" stroke={INK} strokeWidth={4} opacity={0.95} />
          <path d="M -80,-156 h 150" stroke="#f0c419" strokeWidth={3} strokeDasharray="6 6" />
        </g>
        <g transform={`translate(${rest ? 94 : 84},${rest ? -96 : -180}) rotate(${neck})`}>
          <path d="M -12,12 Q 14,-60 50,-96 L 76,-84 Q 46,-40 34,24 Z" {...W(body, 5)} />
          <g transform="translate(60,-96)">
            <path d="M -14,-14 Q 30,-30 52,-2 Q 58,16 40,22 L -8,22 Q -24,2 -14,-14 Z" {...W(body, 5)} />
            <path d={`M 20,16 Q 40,${22 + chew} 54,12`} stroke={INK} strokeWidth={3.5} fill="none" strokeLinecap="round" />
            <circle cx={8} cy={-4} r={4} fill={INK} />
            <path d="M -8,-18 q -10,-14 4,-20 q 6,10 2,20 Z" {...W(shade(body, -14), 3)} />
          </g>
        </g>
        {!rest && (
          <>
            <Leg hx={-60} hy={-120} len={122} ang={L[2].a} lift={L[2].l} w={16} c={body} hoof="#8a6f4a" knee={12} />
            <Leg hx={80} hy={-120} len={122} ang={L[3].a} lift={L[3].l} w={16} c={body} hoof="#8a6f4a" knee={12} />
          </>
        )}
      </g>
    </g>
  );
};

// ───────────────────────────── small mammals ─────────────────────────────
export const Monkey: React.FC<AP> = (p) => {
  const mode = p.mode ?? "sit";
  const scratch = mode === "scratch";
  const hop = mode === "walk" ? Math.max(0, sin(p.f / 5)) * -16 : 0;
  const fur = "#a8896a";
  return (
    <g transform={tf(p)}>
      <Shadow rx={40} />
      <g transform={`translate(0,${hop})`}>
        <path d={`M -26,-20 q -50,-6 -46,-56 q 4,-30 -10,-34`} fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" transform={`rotate(${sin(p.f / 16) * 5} -26 -20)`} />
        <path d={`M -26,-20 q -50,-6 -46,-56 q 4,-30 -10,-34`} fill="none" stroke={fur} strokeWidth={6} strokeLinecap="round" transform={`rotate(${sin(p.f / 16) * 5} -26 -20)`} />
        <ellipse cx={0} cy={-34} rx={30} ry={34} {...W(fur, 4.5)} />
        <ellipse cx={14} cy={-26} rx={14} ry={20} fill="#d8b894" stroke="none" />
        <path d="M -20,-6 q 8,10 22,2 M 12,-2 q 14,6 24,-4" stroke={INK} strokeWidth={9} strokeLinecap="round" />
        <path d="M -20,-6 q 8,10 22,2 M 12,-2 q 14,6 24,-4" stroke={fur} strokeWidth={5} strokeLinecap="round" />
        <path d={`M 6,-50 q 18,${scratch ? -34 + sin(p.f / 2.6) * 8 : 14} 24,${scratch ? -42 : 12}`} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
        <path d={`M 6,-50 q 18,${scratch ? -34 + sin(p.f / 2.6) * 8 : 14} 24,${scratch ? -42 : 12}`} stroke={fur} strokeWidth={5} fill="none" strokeLinecap="round" />
        <g transform="translate(8,-80)">
          <circle r={19} {...W(fur, 4.5)} />
          <ellipse cx={8} cy={4} rx={13} ry={12} fill="#e0b890" stroke={INK} strokeWidth={3} />
          <circle cx={6} cy={-3} r={2.8} fill={INK} />
          <circle cx={16} cy={-2} r={2.4} fill={INK} />
          <path d="M 6,10 q 6,4 12,0" stroke={INK} strokeWidth={2.4} fill="none" />
          <circle cx={-14} cy={-4} r={6} fill="#e0b890" stroke={INK} strokeWidth={3} />
        </g>
      </g>
    </g>
  );
};

export const Squirrel: React.FC<AP> = (p) => {
  const dash = p.f % 120 < 22;
  const tailUp = sin(p.f / 6) * 10;
  return (
    <g transform={tf(p)}>
      <Shadow rx={30} />
      <g transform={`translate(${dash ? ((p.f % 120) / 22) * 10 : 0},${dash ? -4 : 0})`}>
        <g transform={`rotate(${tailUp} -22 -30)`}>
          <path d="M -22,-26 Q -64,-30 -48,-76 Q -28,-70 -20,-40 Z" {...W("#8a6a4a", 4)} />
        </g>
        <path d="M -24,-14 Q -28,-50 0,-54 Q 28,-50 26,-20 Q 20,-6 0,-8 Q -20,-6 -24,-14 Z" {...W("#8a7a64", 4.5)} />
        <path d="M -14,-38 h 30 M -12,-30 h 30" stroke="#e8dcc4" strokeWidth={3} />
        <circle cx={22} cy={-48} r={13} {...W("#8a7a64", 4)} />
        <circle cx={28} cy={-50} r={2.6} fill={INK} />
        <circle cx={20} cy={-62} r={5} {...W("#8a7a64", 3)} />
        <path d="M 6,-14 l 10,12 M 18,-14 l 8,12" stroke={INK} strokeWidth={5} strokeLinecap="round" />
      </g>
    </g>
  );
};

// ───────────────────────────── birds ─────────────────────────────
export const Pigeon: React.FC<AP & { tone?: string }> = (p) => {
  const mode = p.mode ?? "walk";
  const peck = mode === "peck" ? Math.max(0, sin(p.f / 5.5)) : 0;
  const walk = mode === "walk" ? sin((p.odo ?? p.f * 0.5) / 7) : 0;
  const tone = p.tone ?? "#8f8a9a";
  return (
    <g transform={tf(p)}>
      <ellipse cx={0} cy={2} rx={22} ry={5} fill="rgba(43,29,51,0.2)" />
      <path d={`M -6,-22 v ${22 - walk * 4} M 8,-22 v ${22 + walk * 4}`} stroke="#d9708a" strokeWidth={3.5} />
      <path d="M -26,-34 Q -30,-12 0,-12 Q 26,-12 26,-34 Q 16,-52 -6,-48 Q -24,-46 -26,-34 Z" {...W(tone, 3.8)} />
      <path d="M -22,-36 Q -34,-34 -34,-26 Q -26,-26 -18,-30 Z" {...W(shade(tone, -26), 3)} />
      <g transform={`translate(20,-46) rotate(${peck * 70 + walk * 6})`}>
        <circle r={10} {...W(shade(tone, -10), 3.5)} />
        <path d="M 8,0 l 11,3 l -11,3 Z" fill="#e8a21f" stroke={INK} strokeWidth={2} />
        <circle cx={3} cy={-2} r={2} fill="#e8742a" />
        <path d="M -8,6 q 8,8 14,2" stroke="#6ea88a" strokeWidth={4} fill="none" />
      </g>
    </g>
  );
};

export const Parrot: React.FC<AP> = (p) => {
  const tilt = Math.sin(p.f / 38) > 0.6 ? 14 : 0;
  return (
    <g transform={tf(p)}>
      <path d="M -18,0 h 44" stroke="#7a5a36" strokeWidth={7} strokeLinecap="round" />
      <path d="M -10,-8 Q -44,-30 -30,-70 L -20,-64 Q -26,-34 -4,-26 Z" {...W("#3f9a4a", 3.5)} />
      <path d="M -10,-8 Q -16,-60 6,-66 Q 24,-60 20,-28 Q 14,-8 -10,-8 Z" {...W("#5aa545", 4)} />
      <path d="M -2,-30 Q 10,-18 20,-30" fill="#9fd36a" stroke="none" />
      <g transform={`translate(8,-76) rotate(${tilt})`}>
        <circle r={14} {...W("#5aa545", 4)} />
        <path d="M 8,-2 Q 22,-4 20,8 Q 14,10 10,4 Z" {...W("#d9503f", 3)} />
        <circle cx={2} cy={-4} r={3} fill="#fff" stroke={INK} strokeWidth={1.8} />
        <circle cx={3} cy={-4} r={1.4} fill={INK} />
        <path d="M -12,-8 q 0,10 6,14" stroke="#c8281e" strokeWidth={3} fill="none" />
      </g>
    </g>
  );
};

export const Peacock: React.FC<AP> = (p) => {
  const mode = p.mode ?? "stand";
  const fan = mode === "display" ? 1 : 0;
  const neck = sin(p.f / 24) * 3;
  return (
    <g transform={tf(p)}>
      <Shadow rx={70} />
      {fan > 0 ? (
        <g>
          {Array.from({ length: 15 }).map((_, i) => {
            const a = -150 + i * 8.6 + sin(p.f / 9 + i) * 0.8;
            return (
              <g key={i} transform={`rotate(${a} -10 -60)`}>
                <path d="M -10,-60 L -10,-168" stroke="#2f7f7a" strokeWidth={3} />
                <ellipse cx={-10} cy={-176} rx={11} ry={16} fill="#2f8f8a" stroke={INK} strokeWidth={2.5} />
                <ellipse cx={-10} cy={-178} rx={5} ry={8} fill="#e3b341" />
                <circle cx={-10} cy={-180} r={3} fill="#1f4a8f" />
              </g>
            );
          })}
        </g>
      ) : (
        <g>
          <path d="M -24,-46 Q -110,-30 -150,-8 Q -110,-50 -26,-62 Z" {...W("#2f8f8a", 4)} />
          {[0, 1, 2, 3].map((i) => (
            <circle key={i} cx={-70 - i * 22} cy={-30 + i * 5} r={6} fill="#e3b341" stroke={INK} strokeWidth={2} />
          ))}
        </g>
      )}
      <path d="M -4,-26 v 26 M 14,-26 v 26" stroke="#8a6f4a" strokeWidth={4} />
      <path d="M -26,-52 Q -30,-18 6,-18 Q 34,-18 30,-52 Q 10,-76 -26,-52 Z" {...W("#1f6f9a", 4.5)} />
      <g transform={`rotate(${neck} 22 -70)`}>
        <path d="M 14,-60 Q 26,-100 30,-128" stroke={INK} strokeWidth={17} fill="none" strokeLinecap="round" />
        <path d="M 14,-60 Q 26,-100 30,-128" stroke="#1f6f9a" strokeWidth={11} fill="none" strokeLinecap="round" />
        <circle cx={32} cy={-134} r={10} {...W("#1f6f9a", 3.5)} />
        <path d="M 40,-134 l 12,4 l -12,3 Z" fill="#e8a21f" stroke={INK} strokeWidth={2} />
        <path d="M 28,-144 l -3,-16 M 34,-144 l 2,-16" stroke={INK} strokeWidth={2.6} />
        <circle cx={25} cy={-160} r={3} fill="#2f8f8a" />
        <circle cx={37} cy={-160} r={3} fill="#2f8f8a" />
      </g>
    </g>
  );
};

export const Duck: React.FC<AP & { water?: boolean }> = (p) => {
  const wob = p.water ? 0 : sin((p.odo ?? p.f * 0.6) / 6) * 6;
  const dip = p.mode === "peck" ? Math.max(0, sin(p.f / 7)) * 28 : 0;
  return (
    <g transform={tf(p)}>
      {p.water ? <ellipse cx={0} cy={4} rx={44} ry={8} fill="#fff" opacity={0.4} /> : <ellipse cx={0} cy={3} rx={32} ry={6} fill="rgba(43,29,51,0.2)" />}
      <g transform={`rotate(${wob} 0 0)`}>
        {!p.water && <path d="M -6,-18 v 18 M 10,-18 v 18" stroke="#e8a21f" strokeWidth={4} />}
        <path d="M -34,-38 Q -36,-12 0,-12 Q 30,-12 32,-34 Q 36,-46 28,-44 Q 0,-50 -34,-38 Z" {...W("#f4efe6", 4)} />
        <path d="M -34,-38 Q -46,-44 -42,-30 Q -36,-30 -30,-32 Z" {...W("#f4efe6", 3)} />
        <path d="M -16,-32 Q 0,-22 18,-34" stroke="#d9d2c0" strokeWidth={5} fill="none" strokeLinecap="round" />
        <g transform={`translate(26,-50) rotate(${dip})`}>
          <circle r={12} {...W("#f4efe6", 3.8)} />
          <path d="M 9,-1 q 14,-2 18,4 q -6,6 -18,2 Z" {...W("#e8a21f", 2.5)} />
          <circle cx={3} cy={-4} r={2.2} fill={INK} />
        </g>
      </g>
    </g>
  );
};

// ───────────────────────────── water / garden life ─────────────────────────────
export const Frog: React.FC<AP> = (p) => {
  const pulse = 1 + Math.abs(sin(p.f / 11)) * 0.1;
  const hop = p.f % 200 < 14 ? sin(((p.f % 200) / 14) * Math.PI) * -34 : 0;
  return (
    <g transform={tf(p)}>
      <Shadow rx={22} />
      <g transform={`translate(${p.f % 200 < 14 ? ((p.f % 200) / 14) * 12 : 0},${hop})`}>
        <path d="M -22,-6 Q -34,-6 -30,4 L -4,4 Z M 14,-4 Q 30,-2 26,6 L 6,6 Z" {...W("#5d8f3a", 3)} />
        <ellipse cx={0} cy={-14} rx={24} ry={14 * pulse} {...W("#6fa04a", 4)} />
        <circle cx={14} cy={-28} r={7} {...W("#6fa04a", 3)} />
        <circle cx={15} cy={-29} r={2.8} fill={INK} />
        <path d="M 8,-12 q 10,4 18,-2" stroke={INK} strokeWidth={2.4} fill="none" />
      </g>
    </g>
  );
};

export const Fish: React.FC<AP & { c?: string }> = (p) => {
  const tail = sin(p.f / 3.2 + (p.ph ?? 0)) * 14;
  return (
    <g transform={tf(p)}>
      <path d={`M -34,0 Q -8,-18 30,-2 Q -8,16 -34,0 Z`} {...W(p.c ?? "#cfd8de", 3.5)} />
      <path d={`M -34,0 L ${-54 + tail * 0.3},${-14 + tail * 0.6} L ${-50 + tail * 0.3},0 L ${-54 + tail * 0.3},${14 + tail * 0.6} Z`} {...W(shade(p.c ?? "#cfd8de", -20), 3)} />
      <circle cx={18} cy={-3} r={2.6} fill={INK} />
    </g>
  );
};

export const Butterfly: React.FC<AP & { c?: string }> = (p) => {
  const flap = Math.abs(sin(p.f / 2.2 + (p.ph ?? 0)));
  const px = sin(p.f / 40 + (p.ph ?? 0)) * 60;
  const py = Math.cos(p.f / 27 + (p.ph ?? 0)) * 26;
  return (
    <g transform={`translate(${p.x + px},${p.y + py}) scale(${p.s ?? 1})`}>
      <g transform={`scale(${0.3 + flap * 0.7},1)`}>
        <path d="M 0,0 Q -26,-26 -18,2 Q -22,18 0,4 Z M 0,0 Q 26,-26 18,2 Q 22,18 0,4 Z" {...W(p.c ?? "#e8742a", 2.4)} />
      </g>
      <path d="M 0,-6 v 14" stroke={INK} strokeWidth={3} />
    </g>
  );
};

// ───────────────────────────── catalog ─────────────────────────────
export const ANIMAL_CATALOG = [
  { id: "Cow", name: "गाय (भूरी/सफ़ेद/गिर)", modes: ["stand", "walk", "graze", "rest", "drink"], gait: "lateral-sequence walk" },
  { id: "Cow:calf", name: "बछड़ा", modes: ["stand", "walk", "graze", "rest"], gait: "lateral-sequence walk (short stride)" },
  { id: "Cow:buffalo", name: "भैंस", modes: ["stand", "walk", "graze", "rest", "wallow"], gait: "lateral-sequence walk; swept-back horns; wallowing" },
  { id: "Dog", name: "कुत्ता / पिल्ला", modes: ["stand", "trot", "sit", "sleep", "scratch"], gait: "diagonal trot, tail wag" },
  { id: "Donkey", name: "गधा", modes: ["stand", "walk", "graze"], gait: "diagonal trot, ear flick, bray" },
  { id: "Camel", name: "ऊँट", modes: ["stand", "walk", "rest"], gait: "pace (same-side legs), neck swing" },
  { id: "Monkey", name: "बंदर", modes: ["sit", "scratch", "walk"], gait: "hop, scratch" },
  { id: "Squirrel", name: "गिलहरी", modes: ["stand"], gait: "dash-and-stop, tail flick" },
  { id: "Pigeon", name: "कबूतर", modes: ["walk", "peck"], gait: "head-bob walk, peck" },
  { id: "Parrot", name: "तोता", modes: ["perch"], gait: "head tilt" },
  { id: "Peacock", name: "मोर", modes: ["stand", "display"], gait: "train fan display" },
  { id: "Duck", name: "बत्तख", modes: ["walk", "peck", "paddle"], gait: "waddle / paddle" },
  { id: "Frog", name: "मेंढक", modes: ["sit"], gait: "throat pulse, hop" },
  { id: "Fish", name: "मछली", modes: ["swim"], gait: "tail beat" },
  { id: "Butterfly", name: "तितली", modes: ["fly"], gait: "wing flap, wandering path" },
];
