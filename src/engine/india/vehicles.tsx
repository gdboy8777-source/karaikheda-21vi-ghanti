import React from "react";
import { shade } from "../math";
import { INK } from "../furniture";
import { Wheel, bodyBob, crankAngle, wheelAngle } from "../vehicles";
import { Cow } from "./animals";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  INDIAN EDITION — vehicle fleet. MECHANICS (same contract as engine/vehicles.tsx):
//    wheel angle = odo / radius, suspension bob = f(speed, road phase from odo), 0 when stopped,
//    pedals / cranks from odo. Nothing is driven by the raw frame number except engine idle shiver.
//  Proportions follow published specs where available (Bajaj RE auto: L 2658 × H 1700 mm, wheelbase 2000 mm → 1.56 : 1,
//  front wheel under the driver, two rear wheels; see docs/REFERENCE_LOG.md).
// ═════════════════════════════════════════════════════════════════════════════════════════
type Dir = 1 | -1;
interface VP {
  x: number;
  y: number;
  f: number;
  dir?: Dir;
  odo?: number;
  speed?: number;
}
const S = (w = 4.5) => ({ stroke: INK, strokeWidth: w, strokeLinejoin: "round" as const });
const mech = (p: VP, k = 1) => {
  const od = p.odo ?? p.f * 4;
  const sp = p.speed ?? 4;
  const idle = Math.abs(sp) < 0.05 ? Math.sin(p.f * 1.7) * 0.35 : 0;
  return { od, sp, bob: bodyBob(od, sp, k) + idle };
};
const Shadow: React.FC<{ rx: number }> = ({ rx }) => <ellipse cx={0} cy={2} rx={rx} ry={9} fill="rgba(43,29,51,0.24)" />;
const Txt: React.FC<{ x: number; y: number; t: string; size?: number; fill?: string }> = ({ x, y, t, size = 14, fill = INK }) => (
  <text x={x} y={y} fontSize={size} fontWeight={700} textAnchor="middle" fill={fill}>
    {t}
  </text>
);

// ───────────────────────────── auto-rickshaw (3-wheeler) ─────────────────────────────
export type AutoScheme = "delhi" | "mumbai" | "up";
const AUTO: Record<AutoScheme, { low: string; hood: string; trim: string; plate: string }> = {
  delhi: { low: "#2f8f4a", hood: "#2a7a42", trim: "#f2c200", plate: "DL 1R 4521" },
  mumbai: { low: "#f2c200", hood: "#26242c", trim: "#26242c", plate: "MH 02 AB 7710" },
  up: { low: "#f2c200", hood: "#2f8f4a", trim: "#26242c", plate: "UP 32 CT 5086" },
};
export const AutoRickshaw: React.FC<VP & { scheme?: AutoScheme; driver?: boolean }> = (p) => {
  const { od, bob } = mech(p, 1.15);
  const c = AUTO[p.scheme ?? "delhi"];
  return (
    <g transform={`translate(${p.x},${p.y + bob}) scale(${p.dir ?? 1},1)`}>
      <Shadow rx={150} />
      {/* rear body: passenger tub + canvas hood */}
      <path d="M -126,-40 L -126,-110 Q -126,-130 -108,-132 L 8,-132 L 30,-40 Z" fill={c.low} {...S()} />
      <path d="M -132,-118 Q -134,-206 -60,-212 L 38,-210 Q 60,-206 70,-180 L 80,-124 L 66,-124 L 56,-170 Q 40,-196 20,-196 L -60,-196 Q -116,-194 -118,-118 Z" fill={c.hood} {...S()} />
      <path d="M -118,-120 L 66,-120" stroke={c.trim} strokeWidth={5} />
      <path d="M -96,-190 Q -98,-150 -96,-122 M -50,-196 L -50,-122 M -4,-196 L -4,-122" stroke={INK} strokeWidth={2.6} opacity={0.4} />
      {/* passenger bench + side rail */}
      <rect x={-112} y={-96} width={104} height={24} rx={6} fill="#4a3b32" {...S(3.5)} />
      <path d="M -116,-118 L -30,-118" stroke="#8f8a95" strokeWidth={5} />
      <Txt x={-70} y={-54} t={c.plate} size={13} />
      <rect x={-110} y={-70} width={86} height={22} fill="#f4efe6" {...S(2.5)} opacity={0.96} />
      <Txt x={-66} y={-53} t={c.plate} size={12} />
      {/* driver cab */}
      <path d="M 28,-40 L 32,-128 Q 40,-170 76,-176 L 96,-176 L 102,-128 Q 112,-96 118,-70 L 124,-40 Z" fill={c.low} {...S()} />
      <path d="M 66,-176 L 92,-176 L 100,-130 L 70,-130 Z" fill="#d6ecf5" {...S(4)} />
      <path d="M 70,-130 L 84,-176" stroke={INK} strokeWidth={2} opacity={0.4} />
      <path d="M 70,-124 L 108,-112" stroke={INK} strokeWidth={5.5} strokeLinecap="round" />
      <circle cx={108} cy={-112} r={6} fill="#8f8a95" {...S(3)} />
      <circle cx={121} cy={-96} r={11} fill="#ffe08a" {...S(3.5)} />
      <path d="M 44,-110 H 66 V -90 H 44 Z" fill="#7a4d2e" {...S(3)} />
      {p.driver && (
        <g>
          <circle cx={52} cy={-160} r={17} fill="#b07a4d" {...S(3.5)} />
          <path d="M 40,-132 L 44,-150 L 64,-150 L 68,-126 Z" fill="#b8a77a" {...S(3.5)} />
        </g>
      )}
      <Wheel cx={-70} cy={-30} r={29} rot={wheelAngle(od, 29)} spokes={6} tyre={11} hub="#9a94a0" />
      <Wheel cx={100} cy={-30} r={29} rot={wheelAngle(od, 29)} spokes={6} tyre={11} hub="#9a94a0" />
      <path d="M 70,-52 Q 100,-70 134,-52" fill="none" stroke={INK} strokeWidth={6} />
    </g>
  );
};

export const ERickshaw: React.FC<VP & { body?: string }> = (p) => {
  const { od, bob } = mech(p, 0.8);
  const c = p.body ?? "#1f6f8b";
  return (
    <g transform={`translate(${p.x},${p.y + bob}) scale(${p.dir ?? 1},1)`}>
      <Shadow rx={150} />
      <rect x={-136} y={-48} width={268} height={12} rx={4} fill="#4a4452" {...S(3.5)} />
      <rect x={-130} y={-100} width={150} height={52} fill={shade(c, -10)} {...S()} />
      <rect x={-124} y={-132} width={136} height={30} rx={6} fill="#4a3b32" {...S(3.5)} />
      <path d="M -134,-196 L 24,-196 L 30,-168 L -134,-168 Z" fill={c} {...S()} />
      <path d="M -126,-168 V -100 M 22,-168 V -100" stroke={INK} strokeWidth={5} />
      <Txt x={-60} y={-70} t="ई-रिक्शा" size={24} fill="#fff3df" />
      <path d="M 32,-40 L 34,-150 Q 42,-206 84,-208 L 112,-208 L 116,-150 Q 126,-100 130,-70 L 134,-40 Z" fill={c} {...S()} />
      <path d="M 70,-196 L 108,-196 L 112,-150 L 74,-150 Z" fill="#d6ecf5" {...S(4)} />
      <path d="M 34,-210 Q 70,-228 118,-210" fill="none" stroke={INK} strokeWidth={5} />
      <circle cx={126} cy={-96} r={10} fill="#ffe08a" {...S(3.5)} />
      <path d="M 66,-116 L 96,-104" stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <Wheel cx={-86} cy={-30} r={30} rot={wheelAngle(od, 30)} spokes={6} tyre={11} hub="#9a94a0" />
      <Wheel cx={92} cy={-30} r={26} rot={wheelAngle(od, 26)} spokes={6} tyre={10} hub="#9a94a0" />
    </g>
  );
};

// ───────────────────────────── two-wheelers ─────────────────────────────
export const Motorcycle: React.FC<VP & { color?: string; rider?: boolean }> = (p) => {
  const { od, bob } = mech(p, 0.9);
  const c = p.color ?? "#26242c";
  return (
    <g transform={`translate(${p.x},${p.y + bob}) scale(${p.dir ?? 1},1)`}>
      <Shadow rx={104} />
      <Wheel cx={-70} cy={-38} r={38} rot={wheelAngle(od, 38)} spokes={14} tyre={10} hub="#9a94a0" />
      <Wheel cx={72} cy={-38} r={38} rot={wheelAngle(od, 38)} spokes={14} tyre={10} hub="#9a94a0" />
      <path d="M -70,-38 L -20,-98 L 40,-98 L 72,-38" fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
      <path d="M -70,-38 L -20,-98 L 40,-98 L 72,-38" fill="none" stroke="#8f8a95" strokeWidth={6} strokeLinecap="round" />
      <path d="M -18,-124 Q 20,-146 52,-112 L 48,-90 L -10,-90 Z" fill={c} {...S()} />
      <path d="M -80,-112 Q -40,-120 -14,-110 L -10,-96 L -80,-100 Z" fill="#4a3b32" {...S(4)} />
      <path d="M 60,-110 L 70,-150 L 92,-156" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <circle cx={80} cy={-134} r={14} fill="#ffe08a" {...S(3.5)} />
      <path d="M -40,-60 L 20,-52 L 20,-42 L -44,-50 Z" fill="#6b6b78" {...S(3.5)} />
      <path d="M -104,-60 L -50,-50" stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <circle cx={-14} cy={-70} r={11} fill="#c9c2b0" {...S(3)} />
      {p.rider && (
        <g>
          <circle cx={20} cy={-232} r={22} fill="#b07a4d" {...S(4)} />
          <path d="M -6,-180 Q -22,-130 -16,-112 L 30,-112 Q 44,-150 42,-196 Q 14,-212 -6,-180 Z" fill="#3b6ea5" {...S(4)} />
        </g>
      )}
    </g>
  );
};

export const Scooter: React.FC<VP & { color?: string }> = (p) => {
  const { od, bob } = mech(p, 0.9);
  const c = p.color ?? "#c9573b";
  return (
    <g transform={`translate(${p.x},${p.y + bob}) scale(${p.dir ?? 1},1)`}>
      <Shadow rx={96} />
      <Wheel cx={-62} cy={-27} r={27} rot={wheelAngle(od, 27)} spokes={5} tyre={10} hub="#9a94a0" />
      <Wheel cx={66} cy={-27} r={27} rot={wheelAngle(od, 27)} spokes={5} tyre={10} hub="#9a94a0" />
      <path d="M -94,-52 Q -96,-120 -40,-122 L 14,-92 L 48,-44 L 52,-22 L -40,-22 Q -92,-22 -94,-52 Z" fill={c} {...S()} />
      <path d="M 40,-44 L 54,-148 L 76,-152" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <path d="M 40,-44 L 54,-148" stroke={c} strokeWidth={4} />
      <circle cx={72} cy={-146} r={13} fill="#ffe08a" {...S(3.5)} />
      <path d="M -84,-128 Q -30,-148 12,-120 L 10,-104 L -86,-110 Z" fill="#4a3b32" {...S(4)} />
      <path d="M 52,-60 Q 68,-54 80,-30" stroke={INK} strokeWidth={6} fill="none" />
    </g>
  );
};

export const Bicycle: React.FC<VP & { cans?: boolean; color?: string; pedalling?: boolean }> = (p) => {
  const { od, bob } = mech(p, 0.5);
  const ang = crankAngle(od);
  const c = p.color ?? "#26242c";
  const pedal = (a: number) => ({ x: Math.cos(a) * 17, y: Math.sin(a) * 17 });
  const pa = pedal(ang);
  const pb = pedal(ang + Math.PI);
  return (
    <g transform={`translate(${p.x},${p.y + bob}) scale(${p.dir ?? 1},1)`}>
      <Shadow rx={92} />
      <Wheel cx={-62} cy={-42} r={42} rot={wheelAngle(od, 42)} spokes={16} tyre={6} hub="#9a94a0" />
      <Wheel cx={62} cy={-42} r={42} rot={wheelAngle(od, 42)} spokes={16} tyre={6} hub="#9a94a0" />
      <path d="M -62,-42 L -14,-48 L 0,-120 L 52,-124 M -14,-48 L 62,-42 M -62,-42 L 0,-120 M 0,-120 L -14,-48" fill="none" stroke={c} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M 52,-124 L 60,-150 L 80,-150 M 52,-124 L 62,-42" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <path d="M -26,-124 L 14,-124" stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <circle cx={-14} cy={-48} r={9} fill="#9a94a0" {...S(3)} />
      <path d={`M -14,-48 L ${-14 + pa.x},${-48 + pa.y} M -14,-48 L ${-14 + pb.x},${-48 + pb.y}`} stroke={INK} strokeWidth={4} />
      <rect x={-14 + pa.x - 9} y={-48 + pa.y - 3} width={18} height={6} fill="#26242c" />
      <rect x={-14 + pb.x - 9} y={-48 + pb.y - 3} width={18} height={6} fill="#26242c" />
      {p.cans && (
        <g>
          <rect x={-112} y={-138} width={70} height={10} fill="#8f8a95" {...S(3)} />
          {[-124, -92].map((cx) => (
            <g key={cx}>
              <path d={`M ${cx - 16},${-130} h 32 l 4,-8 h -40 Z`} fill="#cfd5db" {...S(3)} />
              <path d={`M ${cx - 20},${-136} h 40 v -62 h -40 Z`} fill="#cfd5db" {...S(3.5)} />
              <path d={`M ${cx - 12},${-198} h 24 v -14 h -24 Z`} fill="#aeb7c0" {...S(3)} />
            </g>
          ))}
        </g>
      )}
    </g>
  );
};

// ───────────────────────────── bus / taxi / truck / tractor ─────────────────────────────
export type BusKind = "state" | "city" | "school";
const BUS: Record<BusKind, { body: string; band: string; roof: string }> = {
  state: { body: "#c8503f", band: "#f4efe6", roof: "#e9e1d3" },
  city: { body: "#2f8f4a", band: "#f2c200", roof: "#d9d2c0" },
  school: { body: "#f2b800", band: "#26242c", roof: "#f4efe6" },
};
export const Bus: React.FC<VP & { kind?: BusKind; dest?: string; riders?: number }> = (p) => {
  const { od, bob } = mech(p, 1.2);
  const c = BUS[p.kind ?? "state"];
  const dest = p.dest ?? (p.kind === "school" ? "स्कूल बस" : "दिल्ली – आगरा");
  return (
    <g transform={`translate(${p.x},${p.y + bob}) scale(${p.dir ?? 1},1)`}>
      <Shadow rx={250} />
      <rect x={-246} y={-62} width={496} height={14} rx={4} fill="#4a4452" {...S(3.5)} />
      <path d="M -246,-56 L -246,-232 Q -246,-262 -216,-262 L 170,-262 Q 210,-262 232,-206 L 250,-150 L 250,-56 Z" fill={c.body} {...S(5)} />
      <path d="M -246,-262 L 170,-262 Q 198,-262 214,-232 L -246,-232 Z" fill={c.roof} {...S(4)} />
      <rect x={-246} y={-114} width={496} height={26} fill={c.band} {...S(3.5)} />
      {Array.from({ length: 8 }).map((_, i) => (
        <g key={i}>
          <rect x={-228 + i * 52} y={-214} width={44} height={70} rx={5} fill="#d6ecf5" {...S(3.5)} />
          {i < (p.riders ?? 6) && <circle cx={-206 + i * 52} cy={-176} r={11} fill={["#b07a4d", "#8a5a3a", "#d8a678"][i % 3]} {...S(2.5)} />}
        </g>
      ))}
      <path d="M 196,-232 L 232,-206 L 242,-150 L 196,-150 Z" fill="#d6ecf5" {...S(4)} />
      <rect x={168} y={-262} width={66} height={26} fill="#26242c" {...S(3)} />
      <Txt x={-80} y={-96} t={p.kind === "school" ? "सुरक्षा पहले" : "राज्य परिवहन"} size={16} fill={c.body === "#f2b800" ? INK : "#fff3df"} />
      <rect x={-60} y={-250} width={150} height={26} rx={4} fill="#26242c" />
      <Txt x={15} y={-231} t={dest} size={17} fill="#ffd23f" />
      <rect x={236} y={-118} width={16} height={26} rx={3} fill="#ffe08a" {...S(3)} />
      <path d="M -246,-130 h -8 v 40 h 8 Z" fill="#d9503f" {...S(2.5)} />
      <path d="M 120,-150 V -62" stroke={INK} strokeWidth={3} />
      <Wheel cx={-150} cy={-40} r={42} rot={wheelAngle(od, 42)} spokes={8} tyre={14} hub="#9a94a0" />
      <Wheel cx={150} cy={-40} r={42} rot={wheelAngle(od, 42)} spokes={8} tyre={14} hub="#9a94a0" />
    </g>
  );
};

export const Taxi: React.FC<VP> = (p) => {
  const { od, bob } = mech(p, 1);
  return (
    <g transform={`translate(${p.x},${p.y + bob}) scale(${p.dir ?? 1},1)`}>
      <Shadow rx={140} />
      <path d="M -130,-44 L -132,-96 Q -130,-110 -108,-112 L -70,-114 Q -56,-170 -20,-172 L 52,-172 Q 82,-170 92,-118 L 120,-110 Q 134,-104 134,-84 L 134,-44 Z" fill="#f2c200" {...S(5)} />
      <path d="M -130,-92 L 134,-92 L 134,-82 L -130,-82 Z" fill="#26242c" opacity={0.92} />
      <path d="M -64,-116 Q -52,-160 -22,-162 L -4,-162 L -4,-116 Z M 6,-162 L 50,-162 Q 74,-160 84,-120 L 6,-116 Z" fill="#d6ecf5" {...S(3.8)} />
      <path d="M -4,-162 V -44" stroke={INK} strokeWidth={3.5} />
      <rect x={-18} y={-186} width={40} height={14} rx={3} fill="#f4efe6" {...S(3)} />
      <Txt x={2} y={-175} t="टैक्सी" size={11} />
      <rect x={118} y={-80} width={16} height={16} rx={3} fill="#ffe08a" {...S(3)} />
      <rect x={-136} y={-82} width={10} height={16} rx={2} fill="#d9503f" {...S(3)} />
      <Wheel cx={-80} cy={-30} r={30} rot={wheelAngle(od, 30)} spokes={5} tyre={11} hub="#c9c2b0" />
      <Wheel cx={84} cy={-30} r={30} rot={wheelAngle(od, 30)} spokes={5} tyre={11} hub="#c9c2b0" />
    </g>
  );
};

/** painted highway truck (Punjab / NH style): cab, cargo body with folk motifs, Hindi back-board lettering */
export const Truck: React.FC<VP & { body?: string; load?: boolean }> = (p) => {
  const { od, bob } = mech(p, 1.2);
  const b = p.body ?? "#2f6f9a";
  return (
    <g transform={`translate(${p.x},${p.y + bob}) scale(${p.dir ?? 1},1)`}>
      <Shadow rx={270} />
      <rect x={-260} y={-70} width={520} height={16} rx={4} fill="#4a4452" {...S(3.5)} />
      <path d="M -256,-70 L -256,-270 L 70,-270 L 70,-70 Z" fill={b} {...S(5)} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={`M ${-256 + i * 54},-270 V -70`} stroke={INK} strokeWidth={3} opacity={0.35} />
      ))}
      <path d="M -256,-210 H 70" stroke="#f2c200" strokeWidth={9} />
      <path d="M -256,-130 H 70" stroke="#d9503f" strokeWidth={9} />
      {[-200, -100, 0].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy={-170} r={22} fill={["#f2c200", "#d6336c", "#5aa545"][i]} {...S(3)} />
          <path d={`M ${x - 16},${-170} q 16,-20 32,0 q -16,20 -32,0 Z`} fill="#fff3df" {...S(2.4)} />
        </g>
      ))}
      <Txt x={-95} y={-94} t="हॉर्न ओके प्लीज़" size={24} fill="#fff3df" />
      {p.load && <path d="M -250,-270 Q -230,-318 -170,-306 Q -110,-326 -50,-304 Q 20,-320 64,-270 Z" fill="#c9a064" {...S(4.5)} />}
      <path d="M 78,-70 L 82,-196 Q 84,-250 120,-258 L 196,-258 Q 222,-250 232,-200 L 258,-170 L 258,-70 Z" fill="#d9503f" {...S(5)} />
      <path d="M 150,-244 L 196,-244 Q 214,-238 224,-200 L 150,-200 Z" fill="#d6ecf5" {...S(4)} />
      <rect x={236} y={-110} width={22} height={22} rx={4} fill="#ffe08a" {...S(3.5)} />
      <rect x={236} y={-80} width={26} height={12} rx={3} fill="#c9c2b0" {...S(3)} />
      <path d="M 100,-240 L 100,-300 M 104,-300 v -26" stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <path d="M 130,-262 h 30 l -4,-14 h -22 Z" fill="#f2c200" {...S(3)} />
      <Wheel cx={-190} cy={-44} r={44} rot={wheelAngle(od, 44)} spokes={8} tyre={15} hub="#c9c2b0" />
      <Wheel cx={-110} cy={-44} r={44} rot={wheelAngle(od, 44)} spokes={8} tyre={15} hub="#c9c2b0" />
      <Wheel cx={170} cy={-44} r={44} rot={wheelAngle(od, 44)} spokes={8} tyre={15} hub="#c9c2b0" />
    </g>
  );
};

export const Tractor: React.FC<VP & { trolley?: boolean; load?: "cane" | "hay" | "none" }> = (p) => {
  const { od, bob } = mech(p, 1.6);
  const puff = (p.f % 14) / 14;
  return (
    <g transform={`translate(${p.x},${p.y + bob}) scale(${p.dir ?? 1},1)`}>
      <Shadow rx={p.trolley ? 330 : 140} />
      {p.trolley && (
        <g>
          <path d="M -330,-60 L -318,-170 L -150,-170 L -140,-60 Z" fill="#c8503f" {...S(5)} />
          <path d="M -318,-170 L -150,-170" stroke="#f2c200" strokeWidth={8} />
          {p.load === "cane" &&
            Array.from({ length: 9 }).map((_, i) => (
              <path key={i} d={`M ${-312 + i * 18},-170 L ${-300 + i * 16 + (i % 3) * 6},-282`} stroke="#6a8f3a" strokeWidth={8} strokeLinecap="round" />
            ))}
          {p.load === "hay" && <path d="M -320,-170 Q -300,-262 -230,-250 Q -170,-268 -146,-170 Z" fill="#d3b153" {...S(4.5)} />}
          <path d="M -144,-96 L -100,-96" stroke={INK} strokeWidth={8} />
          <Wheel cx={-232} cy={-44} r={44} rot={wheelAngle(od, 44)} spokes={8} tyre={15} hub="#8f8a95" />
        </g>
      )}
      <path d="M -70,-90 L -70,-176 Q -70,-196 -50,-196 L 20,-196 L 26,-136 L 90,-136 L 118,-96 L 118,-70 L -70,-70 Z" fill="#2e7d3b" {...S(5)} />
      <rect x={-64} y={-262} width={92} height={10} fill="#26242c" {...S(3)} />
      <path d="M -60,-252 V -196 M 22,-252 V -196" stroke={INK} strokeWidth={5} />
      <rect x={-52} y={-182} width={46} height={16} rx={4} fill="#4a3b32" {...S(3)} />
      <path d="M 104,-136 V -176" stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <circle cx={104} cy={-186 - puff * 22} r={6 + puff * 10} fill="#8f8a95" opacity={1 - puff} />
      <circle cx={114} cy={-96} r={9} fill="#ffe08a" {...S(3)} />
      <Wheel cx={-24} cy={-62} r={62} rot={wheelAngle(od, 62)} spokes={12} tyre={20} hub="#d9503f" />
      <Wheel cx={92} cy={-30} r={30} rot={wheelAngle(od, 30)} spokes={8} tyre={12} hub="#d9503f" />
    </g>
  );
};

// ───────────────────────────── animal / hand carts ─────────────────────────────
export const BullockCart: React.FC<VP & { hay?: boolean }> = (p) => {
  const { od, bob } = mech(p, 1.8);
  return (
    <g transform={`translate(${p.x},${p.y}) scale(${p.dir ?? 1},1)`}>
      <Shadow rx={250} />
      <g transform={`translate(0,${bob})`}>
        <rect x={-200} y={-120} width={230} height={20} rx={4} fill="#9a6a43" {...S()} />
        <path d="M -200,-120 L -208,-164 M 30,-120 L 38,-164 M -200,-120 H 30" stroke={INK} strokeWidth={5} />
        {p.hay && <path d="M -196,-122 Q -170,-206 -100,-196 Q -40,-214 24,-122 Z" fill="#d3b153" {...S(4.5)} />}
        <path d="M 30,-110 L 220,-86" stroke="#7a5a36" strokeWidth={11} strokeLinecap="round" />
        <Wheel cx={-70} cy={-62} r={62} rot={wheelAngle(od, 62)} spokes={12} tyre={14} hub="#7a5a36" />
      </g>
      <Cow x={290} y={0} f={p.f} kind="white" mode="walk" odo={od} s={0.9} />
    </g>
  );
};

export const Handcart: React.FC<VP & { load?: "veg" | "fruit" | "cloth" }> = (p) => {
  const { od, bob } = mech(p, 0.8);
  return (
    <g transform={`translate(${p.x},${p.y + bob}) scale(${p.dir ?? 1},1)`}>
      <Shadow rx={110} />
      <rect x={-90} y={-92} width={180} height={14} rx={3} fill="#9a6a43" {...S(4)} />
      <path d="M -90,-92 L -96,-132 L 90,-132 L 96,-92 Z" fill="#b88459" {...S(4)} />
      {p.load !== "cloth" && Array.from({ length: 7 }).map((_, i) => (
        <circle key={i} cx={-70 + i * 24} cy={-138 - (i % 2) * 8} r={13} fill={p.load === "fruit" ? ["#e8a21f", "#d9503f", "#f0d040"][i % 3] : ["#d9503f", "#5aa545", "#c9a064"][i % 3]} {...S(2.6)} />
      ))}
      {p.load === "cloth" && <path d="M -86,-132 Q -40,-190 0,-150 Q 40,-196 86,-132 Z" fill="#d6336c" {...S(4)} />}
      <path d="M -90,-86 L -170,-110 M 90,-86 L 160,-70" stroke="#7a5a36" strokeWidth={9} strokeLinecap="round" />
      <Wheel cx={-30} cy={-34} r={34} rot={wheelAngle(od, 34)} spokes={10} tyre={9} hub="#7a5a36" />
      <path d="M -24,-92 V -54" stroke={INK} strokeWidth={6} />
    </g>
  );
};

// ───────────────────────────── trains ─────────────────────────────
/** locomotive + n coaches. Bogie wheels turn with odo; coupling gaps are constant (rigid train) */
export const TrainSet: React.FC<VP & { coaches?: number; loco?: boolean }> = (p) => {
  const { od, bob } = mech(p, 0.6);
  const n = p.coaches ?? 3;
  const L = 320;
  return (
    <g transform={`translate(${p.x},${p.y + bob * 0.4}) scale(${p.dir ?? 1},1)`}>
      <Shadow rx={n * L * 0.5 + 100} />
      {p.loco !== false && (
        <g>
          <path d="M 20,-70 L 20,-250 Q 20,-280 50,-280 L 250,-280 Q 300,-280 316,-220 L 330,-70 Z" fill="#1f4a8f" {...S(5)} />
          <path d="M 20,-170 H 326" stroke="#f4efe6" strokeWidth={14} />
          <path d="M 250,-264 L 296,-264 Q 312,-232 316,-196 L 250,-196 Z" fill="#d6ecf5" {...S(4)} />
          <rect x={318} y={-130} width={18} height={26} rx={3} fill="#ffe08a" {...S(3)} />
          <path d="M 40,-280 h 80 l 10,-26 h -100 Z" fill="#26242c" {...S(3.5)} />
          {[60, 130, 230, 296].map((x) => (
            <Wheel key={x} cx={x} cy={-42} r={34} rot={wheelAngle(od, 34)} spokes={10} tyre={11} hub="#9a94a0" />
          ))}
        </g>
      )}
      {Array.from({ length: n }).map((_, i) => {
        const x0 = -L * (i + 1) - 14 * i - 6;
        return (
          <g key={i} transform={`translate(${x0},0)`}>
            <rect x={0} y={-70} width={L} height={10} fill="#4a4452" {...S(3)} />
            <path d={`M 0,-70 L 0,-250 Q 0,-266 16,-266 L ${L - 16},-266 Q ${L},-266 ${L},-250 L ${L},-70 Z`} fill="#2f5aa0" {...S(5)} />
            <path d={`M 0,-190 H ${L}`} stroke="#f4efe6" strokeWidth={9} />
            <path d={`M 0,-120 H ${L}`} stroke="#d9503f" strokeWidth={6} />
            {Array.from({ length: 7 }).map((__, k) => (
              <g key={k}>
                <rect x={26 + k * 40} y={-244} width={28} height={44} rx={4} fill="#d6ecf5" {...S(3.5)} />
                <path d={`M ${26 + k * 40},-232 h 28 M ${26 + k * 40},-222 h 28`} stroke={INK} strokeWidth={1.8} opacity={0.5} />
              </g>
            ))}
            <rect x={L - 62} y={-226} width={34} height={150} fill="#1f4a8f" {...S(3.5)} />
            <Txt x={L / 2} y={-160} t={`S${i + 3} • ${(i + 1) * 12}`} size={14} fill="#fff3df" />
            {[54, L - 54].map((bx) => (
              <g key={bx}>
                <Wheel cx={bx - 16} cy={-36} r={30} rot={wheelAngle(od, 30)} spokes={8} tyre={10} hub="#9a94a0" />
                <Wheel cx={bx + 16} cy={-36} r={30} rot={wheelAngle(od, 30)} spokes={8} tyre={10} hub="#9a94a0" />
              </g>
            ))}
            <path d={`M ${L},-90 h 14`} stroke={INK} strokeWidth={6} />
          </g>
        );
      })}
    </g>
  );
};

export const VEHICLE_CATALOG = [
  { id: "AutoRickshaw", variants: ["delhi (green-yellow)", "mumbai (kaali-peeli)", "up (yellow + green hood)"], mech: "3 wheels, bob, idle shiver" },
  { id: "ERickshaw", variants: ["blue", "red", "green"], mech: "battery 4-wheeler profile" },
  { id: "Motorcycle", variants: ["black", "red", "with rider"], mech: "spoked wheels by odo" },
  { id: "Scooter", variants: ["red", "blue"], mech: "wheel odo" },
  { id: "Bicycle", variants: ["plain", "milk cans"], mech: "crank/pedals from odo" },
  { id: "Bus", variants: ["state", "city", "school"], mech: "bob from speed, 2 axles" },
  { id: "Taxi", variants: ["kaali-peeli"], mech: "wheel odo" },
  { id: "Truck", variants: ["painted body", "loaded"], mech: "3 axles" },
  { id: "Tractor", variants: ["plain", "trolley+cane", "trolley+hay"], mech: "large rear wheel, exhaust puffs" },
  { id: "BullockCart", variants: ["empty", "hay"], mech: "wooden wheel + bull gait from the same odo" },
  { id: "Handcart", variants: ["veg", "fruit", "cloth"], mech: "wood wheel" },
  { id: "TrainSet", variants: ["loco+coaches"], mech: "bogies by odo" },
];
