import type { Pt, Spot } from "./types";
import { clamp, frand, lerp } from "./math";

// ═════════════════════════════════════════════════════════════════════════
//  Seat model (blueprint §3). ONE source of truth for seat geometry, posture and contact:
//  the renderer (perform → CharacterView), the timeline (stand point) and the validator all call these.
//  Coordinate space: "local" = character units (origin = feet / root, +y down, divide world by `s`).
// ═════════════════════════════════════════════════════════════════════════

const smooth01 = (u: number) => {
  const x = clamp(u, 0, 1);
  return x * x * (3 - 2 * x);
};

export type SeatKind = "bench" | "stool" | "chair" | "bed" | "charpai" | "piri" | "sofa" | "plank";
export type LegStyle = "floor" | "cross";
export type HandSupport = "seat-edge" | "knees" | "armrest";

export interface SeatProfile {
  kind: SeatKind;
  label: string;
  /** 0 = hard timber … 1 = soft mattress / cushion */
  firmness: number;
  /** max sink of the pelvis into the surface (local units) */
  compress: number;
  /** usable seat depth in world px (front edge → rear edge) */
  depth: number;
  backrest: boolean;
  armrest: boolean;
  legs: LegStyle;
  /** where the floor-planted feet stand in front of the seat centre (world px) */
  footX: number;
  /** resting torso lean (+ forward, − reclined) in lean-units */
  lean: number;
  support: HandSupport;
  /** how deep the lowering is: low seats take longer */
  lowerFrames: number;
}

export const SEAT_PROFILES: Record<SeatKind, SeatProfile> = {
  bench:   { kind: "bench",   label: "বেঞ্চ",   firmness: 0.0,  compress: 0, depth: 74,  backrest: false, armrest: false, legs: "floor", footX: 42, lean: 1,  support: "seat-edge", lowerFrames: 18 },
  stool:   { kind: "stool",   label: "মোড়া",   firmness: 0.0,  compress: 0, depth: 44,  backrest: false, armrest: false, legs: "floor", footX: 66, lean: 3,  support: "knees",     lowerFrames: 16 },
  chair:   { kind: "chair",   label: "চেয়ার",  firmness: 0.05, compress: 1, depth: 70,  backrest: true,  armrest: true,  legs: "floor", footX: 60, lean: -2, support: "armrest",   lowerFrames: 18 },
  bed:     { kind: "bed",     label: "খাট",     firmness: 0.85, compress: 6, depth: 120, backrest: false, armrest: false, legs: "floor", footX: 44, lean: 0,  support: "seat-edge", lowerFrames: 22 },
  charpai: { kind: "charpai", label: "চারপাই",  firmness: 0.55, compress: 4, depth: 110, backrest: false, armrest: false, legs: "floor", footX: 88, lean: 2,  support: "seat-edge", lowerFrames: 22 },
  piri:    { kind: "piri",    label: "পিঁড়ি",  firmness: 0.0,  compress: 0, depth: 52,  backrest: false, armrest: false, legs: "cross", footX: 58, lean: 2,  support: "knees",     lowerFrames: 26 },
  sofa:    { kind: "sofa",    label: "সোফা",    firmness: 1.0,  compress: 8, depth: 110, backrest: true,  armrest: true,  legs: "floor", footX: 42, lean: -7, support: "armrest",   lowerFrames: 22 },
  plank:   { kind: "plank",   label: "নৌকার পাটাতন", firmness: 0.1, compress: 1, depth: 60, backrest: false, armrest: false, legs: "cross", footX: 58, lean: 1,  support: "knees",     lowerFrames: 24 },
};

/** infer the furniture kind from an (older) Spot that has no explicit `seatKind` – backwards compatible */
export function seatKindOf(spot: Pick<Spot, "id" | "seatKind" | "seatH">): SeatKind {
  if (spot.seatKind) return spot.seatKind;
  const id = spot.id.toLowerCase();
  if (id.includes("bench")) return "bench";
  if (id.includes("stool")) return "stool";
  if (id.includes("sofa")) return "sofa";
  if (id.includes("charpai")) return "charpai";
  if (id.includes("cot") || id.includes("bed")) return "bed";
  if (id.includes("pidi") || id.includes("piri")) return "piri";
  if (id.includes("chair")) return "chair";
  if (id.includes("sit")) return "plank";
  return (spot.seatH ?? 60) > 85 ? "chair" : "stool";
}

export const seatProfileOf = (spot: Pick<Spot, "id" | "seatKind" | "seatH">): SeatProfile => SEAT_PROFILES[seatKindOf(spot)];

/** world-space contact region of a seat surface (a flat strip in the 2D side view) – used by the validator and the renderer */
export interface SeatContact {
  kind: SeatKind;
  surfaceY: number; // world y of the sitting surface
  front: number; // world x of the front edge
  rear: number; // world x of the rear edge
  face: 1 | -1;
}

export function seatContact(spot: Spot, y = spot.y): SeatContact {
  const p = seatProfileOf(spot);
  const h = spot.seatH ?? 60;
  return { kind: p.kind, surfaceY: y - h, front: spot.x + spot.face * p.depth * 0.5, rear: spot.x - spot.face * p.depth * 0.5, face: spot.face };
}

// ───────── per-character posture (deterministic: same person sits the same way every time) ─────────
export interface SeatStyle {
  /** hand rest when seated */
  rest: "lap" | "knees" | "mixed" | "edge";
  /** forward / back extra lean */
  lean: number;
  /** how much hand support this person needs while lowering/rising (0..1) */
  support: number;
  /** rear foot tucked back (local px) */
  footBack: number;
  /** speed multiplier of the sit/rise action (<1 = careful & slow) */
  tempo: number;
  /** how heavily the body drops at the end (0 = controlled, 1 = plop) */
  drop: number;
  crossAnkle: boolean;
}

export function seatStyleOf(id: string, p: { slouch: number; fidget: number }, age: string, build: string, kind: SeatKind): SeatStyle {
  const elder = age === "elder";
  const child = age === "child";
  const heavy = build === "stocky";
  const r = (k: string) => frand(id + "|seat|" + k, 1);
  const rests = ["lap", "knees", "mixed", "edge"] as const;
  const rest = kind === "stool" ? (r("rest") < 0.5 ? "knees" : "edge") : rests[Math.floor(r("rest") * 4) % 4];
  return {
    rest,
    lean: p.slouch * 5 + (r("lean") - 0.5) * 4 + (kind === "sofa" || kind === "chair" ? -2 * (1 - p.fidget) : 0),
    support: elder ? 0.95 : heavy ? 0.65 : child ? 0.1 : 0.2 + r("sup") * 0.4,
    footBack: p.fidget < 0.35 ? 0 : 6 + r("fb") * 14,
    tempo: elder ? 0.62 : heavy ? 0.8 : child ? 1.25 : 0.95 + r("tempo") * 0.2,
    drop: elder ? 0.05 : heavy ? 0.6 : child ? 0.55 : 0.1 + p.slouch * 0.25 + r("drop") * 0.2,
    crossAnkle: r("ankle") < 0.4,
  };
}

/** frames a sit / rise takes for this person on this furniture */
export const sitFramesFor = (prof: SeatProfile, style: SeatStyle) => Math.round(prof.lowerFrames / style.tempo);
export const riseFramesFor = (prof: SeatProfile, style: SeatStyle) => Math.round((prof.lowerFrames - 2) / style.tempo);

// ───────── sit / rise motion curve ─────────
export interface SitPhase {
  /** 0 = standing … 1 = seated – the **pelvis** fraction (not the same as the smoothed `sit` used for cloth) */
  pelvis: number;
  /** torso forward-lean envelope 0..1 (centre of mass over the feet) */
  lean: number;
  /** hands-on-support envelope 0..1 */
  hands: number;
  /** pelvis sink (local units) due to surface compliance + settle */
  sink: number;
  dir: 1 | -1 | 0;
}

/**
 * u = linear progress 0..1 of the current transition (dir = +1 sitting, −1 rising), since = frames since it completed.
 *  sit : lean forward + hips travel back (knees bend) → controlled lowering → contact → weight transfer → settle
 *  rise: lean forward FIRST (pelvis stays on the seat) → push → lift pelvis → extend → balance
 */
export function sitPhase(sit: number, u: number, dir: 1 | -1 | 0, since: number, prof: SeatProfile, st: SeatStyle): SitPhase {
  if (dir === 0 || u <= 0 || u >= 1) {
    const seated = sit > 0.5;
    const settle = seated ? Math.exp(-since / 7) * Math.cos(since * 0.62) : 0;
    const soft = prof.firmness > 0.3 ? 1 : 0.25;
    const sink = seated ? prof.compress * (0.55 + 0.45 * Math.min(1, since / 10)) * soft + (prof.compress * 0.35 * settle + settle * st.drop * 2.2) * soft : 0;
    return { pelvis: seated ? 1 : 0, lean: 0, hands: 0, sink, dir: 0 };
  }
  if (dir === 1) {
    const pelvis = Math.pow(smooth01(u), 0.85 + st.drop * 0.6);
    const lean = Math.sin(clamp(u / 0.85, 0, 1) * Math.PI) * (0.55 + 0.45 * (1 - st.drop));
    const hands = Math.sin(clamp((u - 0.12) / 0.8, 0, 1) * Math.PI) * st.support;
    const sink = prof.compress * smooth01((u - 0.82) / 0.18) * 0.55;
    return { pelvis, lean, hands, sink, dir };
  }
  const lift = smooth01((u - 0.3) / 0.7);
  const pelvis = 1 - lift;
  const lean = Math.sin(clamp(u / 0.75, 0, 1) * Math.PI) * 1.15;
  const hands = Math.sin(clamp(u / 0.7, 0, 1) * Math.PI) * st.support;
  const sink = prof.compress * (1 - smooth01(u / 0.3)) * 0.55;
  return { pelvis, lean, hands, sink, dir };
}

// ───────── seat-specific leg pose (cross-legged on a piri / boat plank) ─────────
export interface LegOverride {
  knee: Pt;
  foot: Pt;
  /** blend weight 0..1 against the plain IK result */
  w: number;
}
export type LegOverrides = { L?: LegOverride; R?: LegOverride };

/**
 * Foreshortened cross-legged pose: in the 2D side view the thighs run forward (shortened by perspective), the shins fold back
 * under them and the ankles rest ON the seat surface. Returns local coordinates.
 */
export function crossLegs(px: number, P: number, seatLocal: number, dw: number, face: 1 | -1, S: 1 | -1, st: SeatStyle, wgt: number): LegOverride {
  const hipX = px + S * 20 * dw;
  const front = S * face > 0;
  const kneeX = hipX + face * (front ? 50 : 42);
  const kneeY = -P + (front ? 12 : 4);
  const footX = px + face * (front ? 34 : 14 + (st.crossAnkle ? 6 : 0));
  const footY = -seatLocal - (front ? 3 : 7);
  return { knee: { x: kneeX, y: kneeY }, foot: { x: footX, y: footY }, w: smooth01((wgt - 0.35) / 0.65) };
}

export function seatLegOverrides(prof: SeatProfile, st: SeatStyle, a: { px: number; P: number; seatLocal: number; dw: number; face: 1 | -1; pelvisFrac: number }): LegOverrides | undefined {
  if (prof.legs !== "cross") return undefined;
  return {
    L: crossLegs(a.px, a.P, a.seatLocal, a.dw, a.face, -1, st, a.pelvisFrac),
    R: crossLegs(a.px, a.P, a.seatLocal, a.dw, a.face, 1, st, a.pelvisFrac),
  };
}

// ───────── hand targets while seated / lowering (local coords, relative to the root) ─────────
export function seatedHandRest(rest: SeatStyle["rest"], S: 1 | -1, face: 1 | -1, P: number, seatLocal: number, dw: number): Pt {
  const front = S * face > 0;
  switch (rest) {
    case "lap":
      return { x: S * 14 + face * 22, y: -P + 4 };
    case "knees":
      return { x: face * (front ? 52 : 44), y: -P + 12 };
    case "mixed":
      return front ? { x: face * 56, y: -P + 12 } : { x: S * 12 + face * 14, y: -P + 4 };
    default:
      return { x: S * 40 * dw - face * 6, y: -seatLocal + 3 };
  }
}

export function supportHandTarget(prof: SeatProfile, S: 1 | -1, face: 1 | -1, P: number, seatLocal: number, dw: number): Pt {
  if (prof.support === "knees") return { x: face * 48, y: -(P + 6) - 2 };
  if (prof.support === "armrest") return { x: S * 52 * dw - face * 6, y: -seatLocal - 34 };
  return { x: S * 42 * dw - face * 8, y: -seatLocal + 2 };
}

export const blendLocal = (a: Pt, b: Pt, t: number): Pt => ({ x: lerp(a.x, b.x, clamp(t, 0, 1)), y: lerp(a.y, b.y, clamp(t, 0, 1)) });
