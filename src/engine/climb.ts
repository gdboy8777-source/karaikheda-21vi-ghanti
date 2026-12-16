import type { Climbable, Pt } from "./types";
import { clamp, lerp } from "./math";

// ═════════════════════════════════════════════════════════════════════════
//  Ladder climbing (blueprint §4). Pure, deterministic functions – the renderer (perform.ts) and the validator (validate.ts)
//  both evaluate `climbPoseAt`, so what is measured is what is drawn.
//
//  Contact model: every hand / foot is bound to a *rung index* while it holds. The gait is contralateral and never has fewer
//  than three supports:  ascent  RH↑ → LF↑ → LH↑ → RF↑   |   descent  RF↓ → LH↓ → LF↓ → RH↓  (a different sequence, not a reversed clip).
//  Feet always stand `hands − 3` rungs lower than the hands (rung index −1 = the ground).
// ═════════════════════════════════════════════════════════════════════════

export const RUNG_R = 5; // rung half thickness – feet stand on the TOP surface
export const STANDOFF = 34; // local units: root stands this far from the ladder plane
export const HAND_DX = 12; // hand grips the rung slightly past the near rail (3/4 view of the far rail)
export const HAND_LAG = 3; // hands are this many rungs above the feet
export const CLIMB_K = 118; // local pelvis height above the mean foot height (knees bent, body close to the ladder)

export interface LadderGeo {
  id: string;
  kind: Climbable["kind"];
  base: Pt;
  height: number;
  rungs: number;
  spacing: number;
  first: number;
  dir: 1 | -1; // direction the ladder leans (towards the wall) = the climber's facing
  slope: number; // horizontal shift per unit height
}

export function ladderGeo(c: Climbable): LadderGeo {
  const spacing = c.height / (c.rungs + 0.5);
  return { id: c.id, kind: c.kind, base: c.base, height: c.height, rungs: c.rungs, spacing, first: spacing * 0.9, dir: c.lean >= 0 ? 1 : -1, slope: c.lean / c.height };
}

export const rungH = (g: LadderGeo, k: number) => (k < 0 ? 0 : g.first + k * g.spacing);
export const rungX = (g: LadderGeo, h: number) => g.base.x + g.slope * h;
/** highest rung index the FEET may stand on so that the hands (3 rungs higher) still find a rung */
export const topFeetRung = (g: LadderGeo) => g.rungs - 1 - HAND_LAG;

export type LimbId = "LH" | "RH" | "LF" | "RF";
export interface ClimbMove {
  limb: LimbId;
  a: number; // rung index it leaves (−1 = ground for feet)
  b: number; // rung index it lands on
  t0: number; // frames relative to rec start
  t1: number;
}
export interface ClimbPlan {
  ladder: string;
  up: boolean;
  fromFeet: number;
  toFeet: number;
  moves: ClimbMove[];
  mount: number; // frames spent reaching the rails before the first step (0 = already holding)
  dismount: number; // frames releasing the rails after the last step
  T: number;
}

/** plan every limb move; `tempo` < 1 = slower / more careful */
export function planClimb(g: LadderGeo, fromFeet: number, toFeet: number, tempo = 1): ClimbPlan {
  const up = toFeet >= fromFeet;
  const top = topFeetRung(g);
  const a0 = clamp(fromFeet, -1, top);
  const b0 = clamp(toFeet, -1, top);
  const d = Math.max(6, Math.round((up ? 8 : 10) / tempo)); // a limb move
  const pitch = 1; // strictly sequential: only ONE limb is ever in transit → always ≥3 supports (blueprint §4.2)
  const moves: ClimbMove[] = [];
  const mount = a0 === -1 && up ? 12 : 0;
  let t = mount;
  let feet = a0;
  const order: LimbId[] = up ? ["RH", "LF", "LH", "RF"] : ["RF", "LH", "LF", "RH"];
  while (feet !== b0) {
    const nf = feet + (up ? 1 : -1);
    for (const limb of order) {
      const isHand = limb[1] === "H";
      const a = isHand ? feet + HAND_LAG : feet;
      const b = isHand ? nf + HAND_LAG : nf;
      moves.push({ limb, a, b, t0: Math.round(t), t1: Math.round(t + d) });
      t += d * pitch;
    }
    // small weight-settle pause between rungs (longer on the way down: feeling for the rung)
    t += up ? 1 : 3;
    feet = nf;
  }
  const dismount = b0 === -1 && !up ? 12 : 0;
  const T = Math.round(t + d * (1 - pitch)) + dismount;
  return { ladder: g.id, up, fromFeet: a0, toFeet: b0, moves, mount, dismount, T };
}

export interface LimbState {
  /** world position of the contact (rung centre for hands, rung top for feet) */
  at: Pt;
  /** rung index while holding; null while free / in transit */
  rung: number | null;
  /** 0..1 progress of the current move (null when not moving) */
  moving: number | null;
  /** 0 = limb is free (rest pose) … 1 = on the ladder */
  engaged: number;
  /** height above the ground of the limb along its support path (WITHOUT the swing arc) – the pelvis follows this, never the swinging foot */
  hBase: number;
}
export interface ClimbPose {
  elev: number; // root height above the floor (world px)
  rootX: number;
  P: number; // local pelvis height
  face: 1 | -1;
  lean: number;
  limbs: Record<LimbId, LimbState>;
  /** supports currently bearing weight (3–4 on the ladder, fewer only at mount / dismount) */
  supports: number;
  feetRungs: [number, number];
  s: number;
}

const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);

function limbAt(g: LadderGeo, plan: ClimbPlan, limb: LimbId, t: number, s: number): LimbState {
  const hand = limb[1] === "H";
  const start = hand ? plan.fromFeet + HAND_LAG : plan.fromFeet;
  let rung = start;
  let mv: ClimbMove | null = null;
  for (const m of plan.moves) {
    if (m.limb !== limb) continue;
    if (t >= m.t1) rung = m.b;
    else if (t >= m.t0) {
      mv = m;
      break;
    } else break;
  }
  const pos = (k: number): Pt => {
    const h = hand ? rungH(g, k) : k < 0 ? 0 : rungH(g, k) + RUNG_R;
    return { x: rungX(g, h) + (hand ? g.dir * HAND_DX * s : g.dir * -6 * s), y: g.base.y - h };
  };
  let engaged = 1;
  if (hand && plan.mount > 0) engaged = clamp((t - 2) / (plan.mount - 2), 0, 1); // hands reach for the rails during the mount
  if (hand && plan.dismount > 0) engaged = Math.min(engaged, clamp((plan.T - t) / plan.dismount, 0, 1));
  if (mv) {
    const u = clamp((t - mv.t0) / Math.max(1, mv.t1 - mv.t0), 0, 1);
    const A = pos(mv.a);
    const B = pos(mv.b);
    const e = ease(u);
    const arc = Math.sin(u * Math.PI);
    // limbs swing clear of the ladder in transit (feet more than hands); feet that come down feel for the rung
    const clear = (hand ? 9 : 15) * s * arc * -g.dir;
    const lift = hand ? 6 * s * arc : (plan.up ? 12 : 7) * s * arc;
    return { at: { x: lerp(A.x, B.x, e) + clear, y: lerp(A.y, B.y, e) - lift }, rung: null, moving: u, engaged, hBase: g.base.y - lerp(A.y, B.y, e) };
  }
  return { at: pos(rung), rung, moving: null, engaged, hBase: g.base.y - pos(rung).y };
}

/** evaluate the full body-support pose at `t` frames after the climb started. `s` = actor world scale, `leg` = Dims.leg */
export function climbPoseAt(g: LadderGeo, plan: ClimbPlan, t: number, s: number, leg: number): ClimbPose {
  const tt = clamp(t, 0, plan.T);
  const limbs = {} as Record<LimbId, LimbState>;
  for (const l of ["LH", "RH", "LF", "RF"] as LimbId[]) limbs[l] = limbAt(g, plan, l, tt, s);
  // The pelvis only rises as the feet provide support: root height = mean SUPPORT height of both feet (the swing arc is ignored)
  const mean = (Math.max(0, limbs.LF.hBase) + Math.max(0, limbs.RF.hBase)) / 2;
  const P = CLIMB_K * leg;
  const elev = mean;
  const rootX = rungX(g, elev) - g.dir * STANDOFF * s;
  // reaching hand drives the torso: lean into the ladder, rise on the toes of the push foot
  const reaching = (limbs.LH.moving ?? 0) + (limbs.RH.moving ?? 0);
  const lean = g.dir * (7 + 4 * Math.sin(reaching * Math.PI)) * Math.min(1, (limbs.LH.engaged + limbs.RH.engaged) / 2 + 0.3);
  let supports = 0;
  for (const l of ["LH", "RH", "LF", "RF"] as LimbId[]) if (limbs[l].rung !== null && (l[1] === "F" || limbs[l].engaged > 0.95)) supports++;
  return { elev, rootX, P, face: g.dir, lean, limbs, supports, feetRungs: [limbs.LF.rung ?? -2, limbs.RF.rung ?? -2], s };
}

/** the pose that is held between two climb actions (end of the last plan) */
export const holdPose = (g: LadderGeo, plan: ClimbPlan, s: number, leg: number) => climbPoseAt(g, plan, plan.T, s, leg);
