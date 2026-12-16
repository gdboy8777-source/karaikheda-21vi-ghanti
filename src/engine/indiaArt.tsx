import React from "react";
import type { CharSpec, FaceShape, Outfit, Pt } from "./types";
import type { ActorFrame } from "./perform";
import { shade } from "./math";
import { INK } from "./furniture";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  FIXED STYLE · INDIAN EDITION — character art layer.
//  Everything here is ADDITIVE and keyed off optional CharSpec fields. Attachment points
//  (head centre, mouth, ears, shoulders, hips, hands) are exactly those of the original rig,
//  so IK / walk / sit / gesture / face animation run unchanged.
// ═════════════════════════════════════════════════════════════════════════════════════════
const SW = 5;
const CAP = "M -104,-6 C -112,-128 112,-128 104,-6 C 92,-52 44,-84 0,-82 C -44,-84 -92,-52 -104,-6 Z";
const FRINGE = "M -104,-6 C -112,-128 112,-128 104,-6 C 96,-34 70,-52 40,-50 C 20,-64 -20,-64 -40,-50 C -70,-52 -96,-34 -104,-6 Z";
const hexOr = (c: string, d = "#888888") => (c.startsWith("#") ? c : d);

/** hem position (fraction knee→foot) of the garment of every Indian outfit – feeds the original garment solver */
export const INDIA_HEM: Partial<Record<Outfit, number>> = {
  "saree-nivi": 0.9,
  lehenga: 0.88,
  "dhoti-kurta": 0.78,
  "kurta-pajama": 0.08,
  "salwar-dupatta": 0.02,
  sherwani: 0.3,
  "kurta-jeans": -0.12,
};
export const INDIA_SKIRTS: Outfit[] = ["saree-nivi", "lehenga", "dhoti-kurta"];
export const INDIA_LONG_TOPS: Outfit[] = ["kurta-pajama", "salwar-dupatta", "sherwani", "kurta-jeans"];
export const INDIA_FULL_SLEEVE: Outfit[] = ["kurta-pajama", "dhoti-kurta", "salwar-dupatta", "sherwani", "khaki-uniform", "kurta-jeans"];

/** controlled face-family variation: ≤6 % non-uniform scale about the head centre (mouth / eye anchors move < 4 px) */
export const FACE_SCALE: Record<FaceShape, { x: number; y: number }> = {
  oval: { x: 1, y: 1 },
  round: { x: 1.045, y: 0.97 },
  long: { x: 0.945, y: 1.055 },
  square: { x: 1.03, y: 0.99 },
  heart: { x: 0.975, y: 1.02 },
};

// ───────────────────────────── hair / headgear ─────────────────────────────
export function indiaHairBack(a: ActorFrame): React.ReactNode | undefined {
  const { spec } = a;
  const c = spec.hairColor;
  switch (spec.hair) {
    case "plait":
      return (
        <g>
          <path d="M -104,-20 Q -118,50 -96,96 L 96,96 Q 118,50 104,-20 Z" fill={c} stroke={INK} strokeWidth={SW} />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <ellipse key={i} cx={78 + i * 2.5} cy={70 + i * 34} rx={16 - i * 0.6} ry={19} fill={c} stroke={INK} strokeWidth={4} transform={`rotate(${i % 2 ? 8 : -8} ${78 + i * 2.5} ${70 + i * 34})`} />
          ))}
          <path d="M 94,296 l 4,30" stroke={spec.ribbon ?? "#d9503f"} strokeWidth={9} strokeLinecap="round" />
        </g>
      );
    case "ponytail":
      return (
        <g>
          <path d="M 70,-84 C 150,-100 170,-10 140,60 C 150,-10 110,-50 70,-52 Z" fill={c} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <circle cx={78} cy={-72} r={9} fill={spec.ribbon ?? "#d9503f"} stroke={INK} strokeWidth={3} />
        </g>
      );
    case "bob":
      return <path d="M -112,-30 Q -128,66 -102,116 L 102,116 Q 128,66 112,-30 Z" fill={c} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />;
    case "jooda":
      return (
        <g>
          <circle cx={-84} cy={84} r={34} fill={c} stroke={INK} strokeWidth={SW} />
          <path d="M -104,70 q 22,-10 38,6 M -100,92 q 22,-8 36,6" stroke={INK} strokeOpacity={0.35} strokeWidth={3} fill="none" />
          <circle cx={-84} cy={84} r={7} fill="#e3a83b" stroke={INK} strokeWidth={2.5} />
        </g>
      );
    case "curly":
      return (
        <g fill={c} stroke={INK} strokeWidth={4.5}>
          {[-118, -102, -88, 88, 102, 118].map((x, i) => (
            <circle key={x} cx={x} cy={-34 + (i % 3) * 32} r={26} />
          ))}
        </g>
      );
    case "dupatta":
      return <path d="M -118,-14 Q -130,-148 0,-146 Q 130,-148 118,-14 Q 128,62 110,128 L -110,128 Q -128,62 -118,-14 Z" fill={spec.accent} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />;
    default:
      return undefined;
  }
}

/** dastar (Punjab, Sikh men) and the Rajasthani / UP pagri are drawn as neatly wrapped, respectful, layered cloth */
const Turban: React.FC<{ spec: CharSpec }> = ({ spec }) => {
  const col = spec.accent;
  const dark = shade(hexOr(col), -34);
  const light = shade(hexOr(col), 30);
  if (spec.region === "sikh") {
    return (
      <g strokeLinejoin="round">
        <path d="M -112,-12 C -134,-116 -70,-186 4,-186 C 80,-186 136,-116 112,-12 C 96,-50 60,-66 0,-66 C -60,-66 -96,-50 -112,-12 Z" fill={col} stroke={INK} strokeWidth={SW} />
        <g fill="none" stroke={dark} strokeWidth={3.5} opacity={0.75}>
          <path d="M -108,-34 C -60,-76 60,-76 108,-34" />
          <path d="M -116,-58 C -70,-104 70,-104 116,-58" />
          <path d="M -112,-84 C -60,-132 60,-132 112,-84" />
          <path d="M -86,-118 C -40,-160 40,-160 86,-118" />
        </g>
        <path d="M -20,-66 L 4,-92 L 28,-66" fill={light} stroke={INK} strokeWidth={3.5} opacity={0.9} />
      </g>
    );
  }
  return (
    <g strokeLinejoin="round">
      <path d="M -112,-24 C -126,-120 -82,-160 0,-160 C 82,-160 126,-120 112,-24 C 90,-56 -90,-56 -112,-24 Z" fill={col} stroke={INK} strokeWidth={SW} />
      <g fill="none" stroke={dark} strokeWidth={4} opacity={0.7}>
        <path d="M -100,-44 C -50,-120 20,-140 70,-146" />
        <path d="M -108,-62 C -60,-128 30,-148 90,-136" />
        <path d="M -84,-34 C -20,-90 50,-130 104,-104" />
      </g>
      <path d="M -110,-30 C -60,-58 60,-58 110,-30" fill="none" stroke={light} strokeWidth={5} opacity={0.8} />
      {spec.region === "rajasthan" && <path d="M 80,-146 C 150,-178 170,-140 150,-96 C 140,-130 118,-136 94,-132 Z" fill={col} stroke={INK} strokeWidth={4.5} />}
    </g>
  );
};

export function indiaHairFront(a: ActorFrame): React.ReactNode | undefined {
  const { spec } = a;
  const c = spec.hairColor;
  const cap = spec.age === "child" ? FRINGE : CAP;
  switch (spec.hair) {
    case "plait":
    case "ponytail":
    case "bob":
    case "jooda":
      return <path d={cap} fill={c} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />;
    case "curly":
      return (
        <g>
          <path d={cap} fill={c} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          {[-84, -56, -28, 0, 28, 56, 84].map((x, i) => (
            <circle key={x} cx={x} cy={-86 + Math.abs(x) * 0.22 - (i % 2) * 6} r={19} fill={c} stroke={INK} strokeWidth={4} />
          ))}
        </g>
      );
    case "oil-part":
      return (
        <g>
          <path d={cap} fill={c} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <path d="M -34,-84 Q -22,-62 -40,-50" stroke={INK} strokeOpacity={0.5} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          <path d="M 18,-96 Q 52,-90 76,-62" stroke="#fff" strokeOpacity={0.28} strokeWidth={6} fill="none" strokeLinecap="round" />
        </g>
      );
    case "dupatta":
      return (
        <g>
          <path d={cap} fill={c} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <path d="M -110,0 C -118,-134 118,-134 110,0 C 100,-30 78,-50 52,-58 C 20,-72 -20,-72 -52,-58 C -78,-50 -100,-30 -110,0 Z" fill={spec.accent} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <path d="M -96,-30 C -70,-52 -40,-62 -10,-66" stroke={shade(hexOr(spec.accent), -40)} strokeWidth={3} fill="none" opacity={0.6} />
          <path d="M -104,-12 C -80,-44 -44,-58 0,-62 C 44,-58 80,-44 104,-12" stroke="#e3b341" strokeWidth={3.2} fill="none" strokeDasharray="1 8" strokeLinecap="round" />
        </g>
      );
    case "pagri":
      return <Turban spec={spec} />;
    case "topi":
      return (
        <g strokeLinejoin="round">
          <path d={cap} fill={c} stroke={INK} strokeWidth={SW} />
          <path d="M -102,-30 Q -108,-100 -50,-104 Q 0,-96 50,-104 Q 108,-100 102,-30 Q 0,-58 -102,-30 Z" fill={spec.accent} stroke={INK} strokeWidth={SW} />
          <path d="M 0,-96 Q 3,-74 0,-52" stroke={INK} strokeOpacity={0.45} strokeWidth={3} fill="none" />
          <path d="M -94,-38 Q 0,-62 94,-38" stroke={INK} strokeOpacity={0.3} strokeWidth={3} fill="none" />
        </g>
      );
    default:
      return undefined;
  }
}

// ───────────────────────────── face accents ─────────────────────────────
/** earrings (jhumka), nose-pin (laung) – drawn right after the head outline */
export const IndiaFaceAccents: React.FC<{ a: ActorFrame; fx: number }> = ({ a, fx }) => {
  const { spec } = a;
  const j = spec.jewel ?? "none";
  const covered = spec.hair === "hijab" || spec.hair === "ghomta";
  return (
    <g>
      {(j === "earrings" || j === "both") && !covered && (
        <g>
          {[-1, 1].map((s) => (
            <g key={s} transform={`translate(${s * 96},30)`}>
              <circle r={5.5} fill="#e3b341" stroke={INK} strokeWidth={2.5} />
              <path d="M -7,6 L 7,6 L 10,24 L -10,24 Z" fill="#e3b341" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
              <circle cy={28} r={3.5} fill="#d9503f" stroke={INK} strokeWidth={2} />
            </g>
          ))}
        </g>
      )}
      {(j === "nosepin" || j === "both") && <circle cx={a.turn * 4 + 11 + fx * 0.2} cy={30} r={3.4} fill="#e3b341" stroke={INK} strokeWidth={1.8} />}
    </g>
  );
};

export const IndiaFaceFeatures: React.FC<{ a: ActorFrame; f: number }> = ({ a, f }) => {
  const { spec } = a;
  const wet = a.wet;
  const tk = spec.tilak ?? "none";
  return (
    <g>
      {spec.sindoor && <path d="M 0,-92 L 0,-70" stroke="#c8281e" strokeWidth={5} strokeLinecap="round" opacity={0.95} />}
      {tk === "u" && (
        <g fill="none" strokeLinecap="round">
          <path d="M -13,-82 Q -13,-58 0,-54 Q 13,-58 13,-82" stroke="#f4efe6" strokeWidth={5.5} />
          <path d="M 0,-76 V -56" stroke="#d9381e" strokeWidth={5} />
        </g>
      )}
      {tk === "line" && (
        <g fill="none" stroke="#e8e2d6" strokeWidth={4.5} strokeLinecap="round">
          <path d="M -20,-80 Q 0,-84 20,-80" />
          <path d="M -22,-70 Q 0,-74 22,-70" />
          <path d="M -20,-60 Q 0,-64 20,-60" />
        </g>
      )}
      {tk === "dot" && <circle cx={0} cy={-62} r={6.5} fill="#d9381e" stroke={INK} strokeWidth={1.6} />}
      {spec.bindi && (
        <g>
          <circle cx={0} cy={-58} r={5.6} fill={spec.bindi} stroke={INK} strokeWidth={1.6} />
          <circle cx={-1.6} cy={-59.6} r={1.5} fill="#fff" opacity={0.7} />
        </g>
      )}
      {wet > 0.04 && (
        <g>
          <ellipse cx={-30} cy={-64} rx={26} ry={7} fill="#fff" opacity={0.24 * wet} />
          {[0, 1, 2, 3].map((i) => {
            const t = ((f * 0.9 + i * 19) % 76) / 76;
            const x = [-58, -22, 30, 62][i];
            return <path key={i} d={`M ${x},${-54 + t * 118} q -5,10 0,13 q 5,-3 0,-13 Z`} fill="#8fc4e8" stroke={INK} strokeWidth={1.4} opacity={wet * (1 - t * 0.5)} />;
          })}
        </g>
      )}
    </g>
  );
};

/** moustache styles + goatee (the base moustache of the original face is kept underneath) */
export const IndiaBeardExtra: React.FC<{ spec: CharSpec }> = ({ spec }) => {
  if (spec.beard === "handlebar")
    return (
      <g fill={spec.hairColor} stroke={INK} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round">
        <path d="M -30,52 Q -50,62 -58,46 Q -62,38 -54,38 Q -56,46 -48,48 Q -40,48 -28,46 Z" />
        <path d="M 30,52 Q 50,62 58,46 Q 62,38 54,38 Q 56,46 48,48 Q 40,48 28,46 Z" />
      </g>
    );
  if (spec.beard === "goatee") return <path d="M -17,88 Q 0,118 17,88 Q 0,96 -17,88 Z" fill={spec.hairColor} stroke={INK} strokeWidth={3} strokeLinejoin="round" />;
  return null;
};

export const IndiaNose: React.FC<{ spec: CharSpec; turn: number }> = ({ spec, turn }) => {
  const x = turn * 4;
  const n = spec.nose ?? "normal";
  const line = { stroke: INK, strokeWidth: 4, fill: "none", strokeLinecap: "round" as const };
  if (n === "small") return <path d={`M ${x},14 Q ${x - 7},28 ${x + 4},30`} {...line} />;
  if (n === "broad")
    return (
      <g>
        <path d={`M ${x},12 Q ${x - 10},32 ${x + 6},34`} {...line} />
        <path d={`M ${x - 12},32 Q ${x - 1},40 ${x + 14},32`} {...line} strokeWidth={3} />
      </g>
    );
  if (n === "sharp") return <path d={`M ${x},6 Q ${x - 11},34 ${x + 8},38`} {...line} />;
  return <path d={`M ${x},12 Q ${x - 9},32 ${x + 5},34`} {...line} />;
};

export const browWidth = (spec: CharSpec) => (spec.age === "child" ? 5.5 : 7) * { thin: 0.62, normal: 1, thick: 1.5, arched: 0.92 }[spec.brow ?? "normal"];

export const IndiaJaw: React.FC<{ spec: CharSpec }> = ({ spec }) => {
  if (spec.face === "square") return <path d="M -80,60 l 14,22 M 80,60 l -14,22" stroke={INK} strokeOpacity={0.25} strokeWidth={3} fill="none" strokeLinecap="round" />;
  if (spec.face === "heart") return <path d="M -60,84 Q 0,108 60,84" stroke={INK} strokeOpacity={0.15} strokeWidth={3} fill="none" />;
  return null;
};

// ───────────────────────────── torso: outfit decor, shawl, sweater, jewellery, rain ─────────────────────────────
export interface TorsoGeo {
  shL: Pt;
  shR: Pt;
  shY: number;
  hipY: number;
  px: number;
  hw: number;
  midY: number;
  torsoPath: string;
}

export const IndiaTorso: React.FC<{ a: ActorFrame; g: TorsoGeo; f: number }> = ({ a, g, f }) => {
  const { spec } = a;
  const { shL, shR, shY, hipY, px, hw, midY } = g;
  const o = spec.outfit;
  const acc = spec.accent;
  const gold = "#e3b341";
  const wet = a.wet;
  const out: React.ReactNode[] = [];

  if (o === "kurta-pajama" || o === "kurta-jeans" || o === "dhoti-kurta") {
    out.push(
      <g key="kurta" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round">
        <path d={`M ${px - 15},${shY + 2} L ${px - 15},${shY + 12} Q ${px},${shY + 22} ${px + 15},${shY + 12} L ${px + 15},${shY + 2}`} fill={shade(hexOr(spec.top), -10)} />
        <path d={`M ${px + 4},${shY + 16} V ${hipY + 36}`} />
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} cx={px + 4} cy={shY + 28 + i * 24} r={3.1} fill={acc} />
        ))}
        <path d={`M ${px - hw + 14},${midY + 22} h 20 v 26 h -20`} strokeOpacity={0.5} />
        <path d={`M ${px - 11},${shY + 10} Q ${px},${shY + 30} ${px + 11},${shY + 10}`} stroke={acc} strokeWidth={2.4} />
      </g>
    );
  }
  if (o === "sherwani") {
    out.push(
      <g key="sher" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round">
        <path d={`M ${px - 17},${shY - 4} L ${px - 17},${shY + 14} L ${px + 17},${shY + 14} L ${px + 17},${shY - 4}`} fill={shade(hexOr(spec.top), 14)} />
        <path d={`M ${px},${shY + 14} V ${hipY + 70}`} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <circle key={i} cx={px} cy={shY + 28 + i * 20} r={3.6} fill={gold} />
        ))}
        <path d={`M ${shL.x + 6},${shY + 8} L ${px - 40},${shY + 40} M ${shR.x - 6},${shY + 8} L ${px + 40},${shY + 40}`} stroke={gold} strokeWidth={2.6} strokeDasharray="1 7" />
      </g>
    );
  }
  if (o === "salwar-dupatta") {
    const d = `M ${shL.x + 2},${shY + 4} Q ${px - 8},${midY - 26} ${px + hw - 8},${hipY + 36}`;
    const tails = `M ${px + hw - 16},${hipY + 30} l 6,40 M ${px + hw - 6},${hipY + 34} l 8,34`;
    out.push(
      <g key="dup">
        <path d={d} stroke={INK} strokeWidth={30} fill="none" strokeLinecap="round" />
        <path d={d} stroke={acc} strokeWidth={22} fill="none" strokeLinecap="round" />
        <path d={d} stroke="#fff3df" strokeWidth={3.5} fill="none" strokeDasharray="2 10" strokeLinecap="round" opacity={0.85} />
        <path d={tails} stroke={INK} strokeWidth={9} strokeLinecap="round" />
        <path d={tails} stroke={acc} strokeWidth={5} strokeLinecap="round" />
      </g>
    );
  }
  if (o === "saree-nivi") {
    out.push(
      <g key="saree">
        <path d={`M ${px - hw + 6},${hipY - 22} H ${px + hw - 6} V ${hipY + 4} H ${px - hw + 6} Z`} fill={spec.skin} />
        <path d={`M ${px - hw + 6},${hipY - 22} H ${px + hw - 6}`} stroke={INK} strokeWidth={3} />
        <path d={`M ${px - 26},${shY + 2} Q ${px},${shY + 30} ${px + 26},${shY + 2} Z`} fill={spec.skin} stroke={INK} strokeWidth={4} />
        <path d={`M ${shL.x - 8},${shY + 2} L ${shL.x + 38},${shY + 2} L ${px + hw + 6},${hipY + 18} L ${px + hw - 46},${hipY + 18} Z`} fill={spec.bottom} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <path d={`M ${shL.x + 34},${shY + 6} L ${px + hw - 10},${hipY + 12}`} stroke={acc} strokeWidth={9} />
        <path d={`M ${shL.x + 10},${shY + 14} L ${px + hw - 36},${hipY + 14} M ${shL.x + 20},${shY + 10} L ${px + hw - 22},${hipY + 14}`} stroke={INK} strokeOpacity={0.3} strokeWidth={2.4} />
      </g>
    );
  }
  if (o === "lehenga") {
    const d = `M ${shL.x},${shY + 4} Q ${px - 10},${midY - 28} ${px + hw - 6},${hipY + 30}`;
    out.push(
      <g key="leh">
        <path d={`M ${px - hw + 4},${hipY - 26} H ${px + hw - 4} V ${hipY + 4} H ${px - hw + 4} Z`} fill={spec.skin} />
        <path d={`M ${px - hw + 4},${hipY - 26} H ${px + hw - 4}`} stroke={INK} strokeWidth={3} />
        <path d={`M ${px - hw + 4},${hipY - 2} H ${px + hw - 4}`} stroke={gold} strokeWidth={6} />
        <path d={`M ${px - 24},${shY + 2} Q ${px},${shY + 34} ${px + 24},${shY + 2} Z`} fill={spec.skin} stroke={INK} strokeWidth={4} />
        <path d={d} stroke={INK} strokeWidth={24} fill="none" strokeLinecap="round" />
        <path d={d} stroke={acc} strokeWidth={17} fill="none" strokeLinecap="round" />
        <path d={d} stroke={gold} strokeWidth={3} fill="none" strokeDasharray="2 9" strokeLinecap="round" />
      </g>
    );
  }
  if (o === "khaki-uniform") {
    out.push(
      <g key="khaki" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={`M ${px - 20},${shY + 2} L ${px},${shY + 30} L ${px + 20},${shY + 2}`} fill={shade(hexOr(spec.top), 12)} />
        <path d={`M ${px},${shY + 30} V ${hipY - 6}`} strokeOpacity={0.6} />
        <rect x={px - 38} y={shY + 36} width={26} height={24} rx={3} fill={shade(hexOr(spec.top), -8)} />
        <rect x={px + 12} y={shY + 36} width={26} height={24} rx={3} fill={shade(hexOr(spec.top), -8)} />
        <path d={`M ${shL.x + 2},${shY + 4} h 24 v 8 h -24 Z M ${shR.x - 26},${shY + 4} h 24 v 8 h -24 Z`} fill={acc} />
        <circle cx={px + 25} cy={shY + 70} r={6} fill={gold} />
        <rect x={px - hw + 2} y={hipY - 16} width={hw * 2 - 4} height={11} fill="#4b3326" />
        <rect x={px - 7} y={hipY - 17} width={14} height={13} rx={2} fill={gold} />
      </g>
    );
  }
  if (spec.sweater) {
    const sc = spec.sweater;
    out.push(
      <g key="swt" stroke={INK} strokeWidth={2.8}>
        <rect x={px - hw} y={hipY - 18} width={hw * 2} height={20} rx={4} fill={shade(hexOr(sc), -14)} />
        {Array.from({ length: 9 }).map((_, i) => (
          <line key={i} x1={px - hw + 8 + i * ((hw * 2 - 16) / 8)} x2={px - hw + 8 + i * ((hw * 2 - 16) / 8)} y1={hipY - 16} y2={hipY} strokeOpacity={0.4} />
        ))}
        <path d={`M ${px - 22},${shY + 2} Q ${px},${shY + 22} ${px + 22},${shY + 2}`} fill="none" strokeWidth={6} />
        <path d={`M ${px - 38},${midY - 16} q 8,6 16,0 q 8,-6 16,0 M ${px + 6},${midY + 10} q 8,6 16,0 q 8,-6 16,0`} stroke={shade(hexOr(sc), 36)} strokeWidth={3.5} fill="none" strokeLinecap="round" />
      </g>
    );
  }
  if (spec.shawl) {
    const sh = spec.shawl;
    const dk = shade(hexOr(sh), -28);
    out.push(
      <g key="shawl" stroke={INK} strokeWidth={4} strokeLinejoin="round">
        <path d={`M ${shL.x - 16},${shY - 6} L ${px - 4},${shY - 6} L ${px - 12},${shY + 108} L ${shL.x - 26},${shY + 114} Z`} fill={sh} />
        <path d={`M ${shR.x + 16},${shY - 6} L ${px + 4},${shY - 6} L ${px + 12},${shY + 108} L ${shR.x + 26},${shY + 114} Z`} fill={sh} />
        <path d={`M ${shL.x - 20},${shY + 40} L ${px - 8},${shY + 38} M ${shL.x - 23},${shY + 76} L ${px - 10},${shY + 74} M ${shR.x + 20},${shY + 40} L ${px + 8},${shY + 38} M ${shR.x + 23},${shY + 76} L ${px + 10},${shY + 74}`} stroke={dk} strokeWidth={3.5} fill="none" />
      </g>
    );
  }
  if (spec.mangalsutra) {
    out.push(
      <g key="ms">
        <path d={`M ${px - 19},${shY + 2} Q ${px},${shY + 50} ${px + 19},${shY + 2}`} stroke="#1f1a22" strokeWidth={4} fill="none" strokeDasharray="3 3.5" />
        <circle cx={px} cy={shY + 38} r={5.5} fill={gold} stroke={INK} strokeWidth={2} />
      </g>
    );
  }
  if (wet > 0.04) {
    out.push(
      <g key="wet">
        <path d={g.torsoPath} fill="#1d3f66" opacity={0.2 * wet} />
        <path d={`M ${px - 40},${midY - 30} q 20,12 40,0 M ${px - 34},${midY + 6} q 26,14 52,0`} stroke="#0f2a4a" strokeWidth={3} fill="none" opacity={0.35 * wet} strokeLinecap="round" />
        {[0, 1, 2].map((i) => {
          const t = ((f * 1.5 + i * 27) % 78) / 78;
          return <path key={i} d={`M ${px - 30 + i * 30},${hipY + 6 + t * 70} q -4,8 0,11 q 4,-3 0,-11 Z`} fill="#8fc4e8" stroke={INK} strokeWidth={1.3} opacity={wet * (1 - t)} />;
        })}
      </g>
    );
  }
  return <g>{out}</g>;
};

/** wrist jewellery / watch drawn at the forearm end (bangles ring the wrist, a watch has a face) */
export const IndiaWrist: React.FC<{ spec: CharSpec; joint: Pt; end: Pt; hand: "L" | "R" }> = ({ spec, joint, end, hand }) => {
  const dx = end.x - joint.x;
  const dy = end.y - joint.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const items: React.ReactNode[] = [];
  if (spec.bangles) {
    for (let i = 0; i < 4; i++) {
      const c = { x: end.x - ux * (15 + i * 5), y: end.y - uy * (15 + i * 5) };
      items.push(<path key={i} d={`M ${c.x - nx * 10},${c.y - ny * 10} L ${c.x + nx * 10},${c.y + ny * 10}`} stroke={i % 2 ? "#e3b341" : spec.bangles} strokeWidth={4} strokeLinecap="round" />);
    }
  }
  if (spec.watch && hand === "L") {
    const c = { x: end.x - ux * 18, y: end.y - uy * 18 };
    items.push(
      <g key="w">
        <path d={`M ${c.x - nx * 11},${c.y - ny * 11} L ${c.x + nx * 11},${c.y + ny * 11}`} stroke="#3a2f40" strokeWidth={7} strokeLinecap="round" />
        <circle cx={c.x} cy={c.y} r={6.5} fill="#e9eef2" stroke={INK} strokeWidth={2.4} />
      </g>
    );
  }
  return <g>{items}</g>;
};

/** water drops flying off the hands while shaking the rain away */
export const ShakeDrops: React.FC<{ a: ActorFrame; ends: Record<"L" | "R", Pt>; f: number }> = ({ a, ends, f }) => {
  if (a.task?.kind !== "shake") return null;
  return (
    <g>
      {(["L", "R"] as const).flatMap((h) =>
        [0, 1, 2, 3].map((i) => {
          const t = ((((f * 0.16 + i * 0.25 + (h === "R" ? 0.12 : 0)) % 1) + 1) % 1);
          const S = h === "R" ? 1 : -1;
          const x = ends[h].x + S * (10 + t * 60 + i * 5);
          const y = ends[h].y + 4 - Math.sin(t * Math.PI) * 26 + t * t * 70 + i * 4;
          return <path key={h + i} d={`M ${x},${y} q -4,8 0,11 q 4,-3 0,-11 Z`} fill="#8fc4e8" stroke={INK} strokeWidth={1.3} opacity={0.95 * (1 - t)} />;
        })
      )}
    </g>
  );
};

/** dust puffs at the broom head while sweeping */
export const SweepDust: React.FC<{ y: number; f: number }> = ({ y, f }) => (
  <g opacity={0.75}>
    {[0, 1, 2].map((i) => {
      const t = ((f * 0.11 + i / 3) % 1);
      return <circle key={i} cx={-18 + i * 18 + t * 10} cy={y - 6 - t * 26} r={5 + t * 8} fill="#d9c9a8" stroke="none" opacity={1 - t} />;
    })}
  </g>
);

// ───────────────────────────── hand-held props (Indian renditions of the original prop kinds) ─────────────────────────────
const STEEL = "#cfd5db";
export function indiaPropArt(kind: string, f: number, floorDy: number): React.ReactNode | undefined {
  switch (kind) {
    case "cup": // kulhad of masala chai
      return (
        <g transform="translate(0,-22)">
          <path d="M -15,0 L 15,0 L 10,32 Q 0,37 -10,32 Z" fill="#b8643a" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
          <ellipse cx={0} cy={0} rx={15} ry={3.6} fill="#8a5330" stroke={INK} strokeWidth={2.6} />
          <path d="M -12,13 H 12 M -10,22 H 10" stroke="#8a4a28" strokeWidth={2} opacity={0.55} />
          <g fill="#fff" opacity={0.6}>
            <circle cx={-2 + Math.sin(f / 5) * 3} cy={-10} r={4} />
            <circle cx={3 + Math.sin(f / 4) * 3} cy={-20 - ((f % 20) / 20) * 6} r={3} />
          </g>
        </g>
      );
    case "plate": // steel thali: two rotis, dal and sabzi katoris
      return (
        <g transform="translate(0,-8)">
          <ellipse cx={0} cy={0} rx={50} ry={11} fill={STEEL} stroke={INK} strokeWidth={4} />
          <ellipse cx={0} cy={-1} rx={41} ry={7.4} fill="#e6ebef" />
          <ellipse cx={-17} cy={-6} rx={19} ry={6.5} fill="#e6bf78" stroke={INK} strokeWidth={2.8} />
          <ellipse cx={3} cy={-9} rx={18} ry={6.2} fill="#ecc98a" stroke={INK} strokeWidth={2.8} />
          <circle cx={-22} cy={-7} r={1.6} fill="#a8742c" />
          <circle cx={-12} cy={-5} r={1.4} fill="#a8742c" />
          <ellipse cx={30} cy={-5} rx={9} ry={5} fill={STEEL} stroke={INK} strokeWidth={2.6} />
          <ellipse cx={30} cy={-6.4} rx={6.6} ry={3} fill="#e0a82a" />
          <ellipse cx={-36} cy={-3} rx={8} ry={4.6} fill={STEEL} stroke={INK} strokeWidth={2.6} />
          <ellipse cx={-36} cy={-4.4} rx={5.8} ry={2.8} fill="#6a9a3e" />
          <path d="M -26,-18 q 4,-8 0,-14 M -4,-19 q 4,-8 0,-14 M 16,-18 q 4,-8 0,-14" stroke="#fff" strokeOpacity={0.7} strokeWidth={3} fill="none" />
        </g>
      );
    case "bowl": // steel bowl of rice and dal
      return (
        <g transform="translate(0,-6)">
          <path d="M -50,-6 Q 0,18 50,-6 L 42,22 Q 0,36 -42,22 Z" fill={STEEL} stroke={INK} strokeWidth={4.5} />
          <ellipse cx={0} cy={-6} rx={50} ry={11} fill="#f4ecd6" stroke={INK} strokeWidth={4} />
          <path d="M -30,-8 q 14,-8 28,0 q 14,8 30,-2" stroke="#e0a82a" strokeWidth={5} fill="none" strokeLinecap="round" />
          {[-24, -4, 16, 30].map((x, i) => (
            <circle key={x} cx={x} cy={-9 + (i % 2) * 4} r={2.4} fill="#fffaf0" stroke={INK} strokeWidth={1} />
          ))}
        </g>
      );
    case "broom": {
      const L = Math.max(150, floorDy * 1.02);
      return (
        <g>
          <path d={`M 0,-34 L 0,${L - 66}`} stroke={INK} strokeWidth={11} strokeLinecap="round" />
          <path d={`M 0,-34 L 0,${L - 66}`} stroke="#b9894a" strokeWidth={6} strokeLinecap="round" />
          <path d={`M -2,${L * 0.3} h 4 M -2,${L * 0.62} h 4`} stroke={INK} strokeWidth={2} />
          <path d={`M -11,${L - 74} L 11,${L - 74} L 30,${L} L -30,${L} Z`} fill="#d3b153" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d={`M -6,${L - 70} L -17,${L - 4} M 0,${L - 70} L 0,${L - 4} M 6,${L - 70} L 17,${L - 4}`} stroke="#9a7a2c" strokeWidth={2.4} />
          <path d={`M -12,${L - 58} L 12,${L - 58}`} stroke="#d9503f" strokeWidth={6} strokeLinecap="round" />
          <path d={`M -14,${L - 44} L 14,${L - 44}`} stroke="#d9503f" strokeWidth={4} strokeLinecap="round" />
        </g>
      );
    }
    case "lantern": // hurricane lantern held by its wire handle – warm glow, steady flame
      return (
        <g transform="translate(0,6)">
          <circle cx={0} cy={44} r={96} fill="#ffcf70" opacity={0.16} />
          <circle cx={0} cy={44} r={52} fill="#ffe0a0" opacity={0.18} />
          <path d="M -14,12 Q 0,-14 14,12" fill="none" stroke={INK} strokeWidth={4} />
          <path d="M -12,14 H 12 L 8,22 H -8 Z" fill="#6b6f78" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M -9,22 L -11,64 H 11 L 9,22 Z" fill="#ffe6a0" stroke={INK} strokeWidth={3.2} strokeLinejoin="round" />
          <path d={`M 0,58 q ${4 + Math.sin(f / 3) * 1.6},-12 0,-30 q -5,16 0,30 Z`} fill="#ff9a2a" />
          <path d="M -13,64 H 13 L 11,74 H -11 Z" fill="#6b6f78" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        </g>
      );
    case "ladle":
      return (
        <g>
          <path d="M 0,-26 L 0,64" stroke={INK} strokeWidth={8} strokeLinecap="round" />
          <path d="M 0,-26 L 0,64" stroke="#aeb7c0" strokeWidth={4} strokeLinecap="round" />
          <circle cx={0} cy={-22} r={2.6} fill={INK} />
          <path d="M -14,62 Q 0,64 14,62 Q 16,88 0,92 Q -16,88 -14,62 Z" fill={STEEL} stroke={INK} strokeWidth={3.6} strokeLinejoin="round" />
          <ellipse cx={0} cy={63} rx={13} ry={3.6} fill="#e6ebef" stroke={INK} strokeWidth={2} />
        </g>
      );
    default:
      return undefined;
  }
}
