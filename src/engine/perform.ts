import { actorFxAt, strikeOffset, type ActorFx } from "./genre/actorFx";
import { applyActing, faceOf } from "./expressions";
import { legacyShape, sampleTrack, type VisSample } from "./lipsync/hindi";
import type { CharSpec, Emotion, Hand, MouthShape, Pt, PropKind, SceneCtx } from "./types";
import type { Timeline, LineRec, NarrRec, MoveRec } from "./timeline";
import { arcAt, footAt, sitFracAt, smooth01, trackPos } from "./nav";
import { clamp, frand, lerp, lerpPt, pulse, ramp } from "./math";
import { Dims, FACES, Face, PROP_INFO, SHIN, THIGH, depthScale, gestureOffset, headCenterY, mixFace, scaleFace, sitPelvis, standPelvis } from "./skeleton";
import { FootView, headXY, mouthLocal, shoulderAt } from "./rig";
import { empathyOf } from "./behaviour";
import type { Profile } from "./profiles";
import { SEAT_PROFILES, seatKindOf, seatLegOverrides, seatStyleOf, seatedHandRest, sitPhase, supportHandTarget, type LegOverrides, type SeatKind, type SeatStyle, type SitPhase } from "./seats";
import { climbPoseAt, ladderGeo, type ClimbPose, type LimbId } from "./climb";
import type { ClimbRec } from "./timeline";
import { phoneUp } from "./call";

// ───────────────────────── per-frame evaluators ─────────────────────────
export const posAt = (tl: Timeline, id: string, f: number) => trackPos(tl.init[id], tl.by[id].moves, f);
export const sitAt = (tl: Timeline, id: string, f: number) => {
  const i = tl.init[id];
  return sitFracAt(i.sit, i.seat, tl.by[id].posts, f, seatKindOf(i.spot), i.spot.face);
};

export interface ClimbState {
  pose: ClimbPose;
  /** 0..1 – how strongly the climb pose replaces the standing pose (eases in at the mount, out at the dismount) */
  w: number;
  rec: ClimbRec;
}

/** the climb pose of an actor at frame f (null when not on / at a ladder). Single source of truth for renderer + validator. */
export function climbAt(tl: Timeline, id: string, f: number): ClimbState | null {
  const T = tl.by[id].climbs;
  if (!T.length) return null;
  let rec: ClimbRec | null = null;
  for (const r of T) {
    if (r.f0 <= f) rec = r;
    else break;
  }
  if (!rec) return null;
  const lad = tl.scene.climbables?.find((l) => l.id === rec!.ladder);
  if (!lad) return null;
  const t = f - rec.f0;
  const plan = rec.plan;
  if (f > rec.f1 && plan.toFeet === -1) return null;
  const pose = climbPoseAt(ladderGeo(lad), plan, t, rec.scale, tl.dims[id].leg);
  const wIn = plan.fromFeet === -1 && plan.up ? smooth01(t / 10) : 1;
  const wOut = plan.toFeet === -1 ? smooth01((plan.T - t) / 10) : 1;
  return { pose, w: Math.min(wIn, wOut), rec };
}

const styleCache = new Map<string, SeatStyle>();
function styleFor(tl: Timeline, id: string, kind: SeatKind): SeatStyle {
  const k = `${tl.seed}|${tl.story.key}|${id}|${kind}`;
  let v = styleCache.get(k);
  if (!v) {
    const sp = tl.cast.find((c) => c.id === id)!.spec;
    v = seatStyleOf(id, tl.profiles[id], sp.age, sp.build, kind);
    styleCache.set(k, v);
  }
  return v;
}

export interface Geo {
  x: number;
  y: number; // root world y incl. boat float
  ry: number; // root world y without float
  s: number;
  P: number;
  sit: number;
  visible: boolean;
  moving: MoveRec | null;
  dir: Pt;
  speed01: number;
  phase01: number;
  stepIdx: number;
  bob: number;
  /** seat model (blueprint §3): kind, facing, per-person style and the motion phase of the running sit / rise */
  seatKind: SeatKind;
  seatFace: 1 | -1;
  seatLocal: number;
  style: SeatStyle;
  ph: SitPhase;
  /** climb state (blueprint §4) */
  elev: number;
  climb: ClimbPose | null;
  climbW: number;
}

export function geo(tl: Timeline, id: string, f: number): Geo {
  const p = posAt(tl, id, f);
  const { sit: sit0, seat, u: sitU, dir: sitDir, since, kind: kindIn, face: faceIn } = sitAt(tl, id, f);
  const seatKind = kindIn ?? seatKindOf(tl.init[id].spot);
  const style = styleFor(tl, id, seatKind);
  const fy = p.floats && tl.scene.floatAt ? tl.scene.floatAt(f) : 0;
  const s = depthScale(tl.scene, p.pos.y) * tl.cast.find((c) => c.id === id)!.spec.scale;
  const d = tl.dims[id];
  const prof = tl.profiles[id];
  const mv = p.moving;
  let speed01 = 0;
  let bob = 0;
  let phase01 = 0;
  let stepIdx = 0;
  if (mv && mv.kind === "walk" && mv.geo) {
    const g = mv.geo;
    const v = arcAt(g, f + 1) - arcAt(g, f);
    speed01 = clamp(v / (6.2 * s * prof.speed), 0, 1.15);
    const prog = (p.arc * mv.M) / Math.max(1, g.len) + 0.5;
    stepIdx = Math.floor(prog);
    phase01 = prog - stepIdx;
    const edge = smooth01((f - g.t0) / 6) * smooth01((g.t0 + g.T - f) / 6);
    bob = -(1 - Math.sin(Math.PI * phase01)) * (7 + 3 * prof.bounce) * edge; // pelvis dips at double support, straightens mid-step
  }
  // sit / rise phases: lean → controlled lowering → contact → compress → settle (hips travel with the same curve – no floating slide)
  const ph = sitPhase(sit0, sitU, sitDir, since, SEAT_PROFILES[seatKind], style);
  const sit = sitDir !== 0 || sit0 > 0.001 ? ph.pelvis : 0;
  let pos = p.pos;
  if (mv && (mv.kind === "sit" || mv.kind === "rise")) pos = lerpPt(mv.from, mv.to, mv.kind === "sit" ? ph.pelvis : 1 - ph.pelvis);
  let P = lerp(standPelvis(d), sitPelvis(seat / s), sit) - (sit > 0 ? ph.sink : 0) + bob;
  let x = pos.x;
  let y = pos.y + fy;
  let elev = 0;
  const cs = climbAt(tl, id, f);
  if (cs && cs.w > 0.001) {
    const hold = cs.rec.f1 < f; // between two climb actions: gentle breathing on the rungs
    P = lerp(P, cs.pose.P + (hold ? Math.sin(f / 19) * 0.9 : 0), cs.w);
    x = cs.pose.rootX;
    elev = cs.pose.elev;
    y = pos.y + fy - elev;
  }
  return { x, y, ry: pos.y, s, P, sit: cs && cs.w > 0.5 ? 0 : sit, visible: f >= tl.init[id].appear - 1, moving: mv, dir: p.dir, speed01, phase01, stepIdx, bob, seatKind, seatFace: faceIn, seatLocal: seat / s, style, ph, elev, climb: cs ? cs.pose : null, climbW: cs ? cs.w : 0 };
}

export function headWorld(tl: Timeline, id: string, f: number): Pt {
  const g = geo(tl, id, f);
  return { x: g.x, y: g.y + headCenterY(tl.dims[id], g.P) * g.s };
}

export function surfaceAt(tl: Timeline, f: number) {
  const out: { pid: number; kind: PropKind; at: Pt; fall: number; from?: Pt }[] = [];
  for (const r of tl.surface) {
    if (f < r.f0 || f >= r.f1) continue;
    let fall = 1;
    let from: Pt | undefined;
    if (r.fallFrom) {
      fall = clamp((f - r.f0) / 16, 0, 1);
      if (fall < 1) {
        const af = actorFrame(tl, r.fallFrom.who, r.f0);
        const sol = handWorldOf(af, r.fallFrom.hand);
        from = sol;
      }
    }
    out.push({ pid: r.pid, kind: r.kind, at: r.at, fall, from });
  }
  return out;
}

function handWorldOf(a: ActorFrame, h: Hand): Pt {
  const S: 1 | -1 = h === "R" ? 1 : -1;
  const sh = shoulderAt(a.d, S, a.P, a.bodyTurn, a.lean);
  const o = a.arms[h];
  return { x: a.x + (sh.x + o.x) * a.s, y: a.y + (sh.y + o.y) * a.s };
}

function resolveTarget(tl: Timeline, name: string, f: number): Pt | null {
  if (tl.by[name]) {
    if (f < tl.init[name].appear) return null;
    return headWorld(tl, name, f);
  }
  if (name.startsWith("floor-drop-")) {
    const pid = Number(name.slice(11));
    const r = tl.surface.find((x) => x.pid === pid);
    return r ? r.at : null;
  }
  return tl.scene.points[name] ?? null;
}

function aside(me: Pt, key: string, up: boolean): Pt {
  const dir = frand(key, 1) > 0.5 ? 1 : -1;
  return up ? { x: me.x + dir * 260, y: me.y - 190 } : { x: me.x + dir * 380, y: me.y + 110 };
}

function lastCounterpart(tl: Timeline, id: string, f: number): string | null {
  let best: LineRec | null = null;
  for (const l of tl.lines) if (l.end < f && (l.who === id || l.to.includes(id)) && (!best || l.end > best.end)) best = l;
  if (!best) return null;
  if (best.who !== id) return best.who;
  return best.to.find((n) => tl.by[n]) ?? null;
}

function rawTarget(tl: Timeline, id: string, f: number): Pt {
  const me = headWorld(tl, id, f);
  const p = tl.profiles[id];
  const away = 1 - p.eyeContact;
  const T = tl.by[id];
  for (const o of T.looks) {
    if (f >= o.f0 && f < o.f1) {
      const t = resolveTarget(tl, o.target, f);
      if (t) return t;
    }
  }
  for (const u of T.uses) {
    if (f < u.f0 || f > u.f1) continue;
    const partner = resolveTarget(tl, lastCounterpart(tl, id, f) ?? tl.defTarget[id], f);
    const faceDir = partner && partner.x < me.x ? -1 : 1;
    if (u.kind === "write") return { x: me.x + faceDir * 30, y: me.y + 190 };
    if (u.kind === "eat") {
      const k = (f - u.f0) % 78;
      if (k < 34) return { x: me.x + faceDir * 40, y: me.y + 170 };
    }
  }
  for (const e of tl.exch) {
    if ((e.from === id || e.to === id) && f >= e.f0 - 6 && f <= e.f1) {
      const t = resolveTarget(tl, e.from === id ? e.to : e.from, f);
      if (t) return t;
    }
  }
  const mine = tl.lines.find((l) => l.who === id && f >= l.start && f <= l.end);
  if (mine) {
    const t = f - mine.start;
    if (t < 9 && frand(id + mine.start, 7) < 0.95 - p.eyeContact * 0.6) return aside(me, id + mine.start, true);
    const beat = Math.floor(f / 46);
    if (f % 46 < 8 && frand(id + "av", beat) < away * 0.85 && mine.end - f > 14) return aside(me, id + beat, false);
    const idx = Math.min(mine.to.length - 1, Math.floor(((f - mine.start) / (mine.end - mine.start + 1)) * mine.to.length));
    const t2 = mine.to.length ? resolveTarget(tl, mine.to[Math.max(0, idx)], f) : null;
    if (t2) return t2;
  }
  const g = geo(tl, id, f);
  if (g.moving && g.moving.kind === "walk") return { x: g.moving.to.x, y: me.y };
  const otherLine = tl.lines.find((l) => l.who !== id && f >= l.start - 7 && f <= l.end + 6 && tl.init[l.who] && f >= tl.init[l.who].appear);
  if (otherLine) {
    const beat = Math.floor(f / 52);
    const phase = (f + Math.floor(frand(id, 3) * 30)) % 52;
    if (phase < 9 && frand(id + "lv", beat) < away * 0.8 && f - otherLine.start > 20 && otherLine.end - f > 20) return aside(me, id + beat, false);
    const t = resolveTarget(tl, otherLine.who, f);
    if (t) return t;
  }
  const phase = (f + Math.floor(frand(id + "i", 1) * 60)) % 118;
  if (phase < 12 && frand(id + "idle", Math.floor(f / 118)) < 0.35 + away * 0.5) return aside(me, id + Math.floor(f / 118), phase < 6);
  const cp = lastCounterpart(tl, id, f) ?? tl.defTarget[id];
  return resolveTarget(tl, cp, f) ?? { x: me.x + 300, y: me.y };
}

function smoothTarget(tl: Timeline, id: string, f: number, n: number): Pt {
  let sx = 0;
  let sy = 0;
  for (let k = 0; k < n; k++) {
    const p = rawTarget(tl, id, f - k);
    sx += p.x;
    sy += p.y;
  }
  return { x: sx / n, y: sy / n };
}

export function emotionAt(tl: Timeline, id: string, f: number): Emotion {
  let e: Emotion = "neutral";
  for (const k of tl.by[id].emos) if (k.f <= f) e = k.emo;
  if (e === "neutral" || e === "happy") {
    const l = tl.lines.find((x) => x.who !== id && x.to.includes(id) && x.emo && f >= x.start + 10 + tl.profiles[id].reactLatency && f <= x.end + 24);
    if (l?.emo) return empathyOf(e, l.emo, tl.profiles[id]);
  }
  return e;
}

/** continuous face controls: smooth transitions between keyed emotions, mixed feelings, personality scaling */
export function faceAt(tl: Timeline, id: string, f: number): { face: Face; emo: Emotion } {
  const keys = tl.by[id].emos;
  const prof = tl.profiles[id];
  const ctrl = (i: number): Face => {
    const e = keys[i];
    return e.emo2 ? mixFace(faceOf(e.emo), faceOf(e.emo2), e.mix ?? 0.35) : faceOf(e.emo);
  };
  let k = -1;
  for (let i = 0; i < keys.length; i++) if (keys[i].f <= f) k = i;
  let fc = FACES.neutral;
  if (k >= 0) {
    const prev = k > 0 ? ctrl(k - 1) : FACES.neutral;
    fc = mixFace(prev, ctrl(k), smooth01((f - keys[k].f) / 9));
  }
  const emo = emotionAt(tl, id, f);
  const base = k >= 0 ? keys[k].emo : "neutral";
  if (emo !== base) {
    const l = tl.lines.find((x) => x.who !== id && x.to.includes(id) && x.emo && f >= x.start + 10 && f <= x.end + 24);
    const w = l ? smooth01((f - (l.start + 10 + prof.reactLatency)) / 10) * 0.6 : 0;
    fc = mixFace(fc, faceOf(emo), w);
  }
  fc = scaleFace(fc, prof.expressiveness);
  // V5: authored acting (gaze behaviour + micro-expression leak) of the currently keyed expression
  if (k >= 0) fc = applyActing(fc, keys[k].emo, id, f, prof.asym >= 0 ? 1 : -1);
  const a = prof.asym;
  fc = { ...fc, browLy: fc.browLy + a * 1.6, browRy: fc.browRy - a * 1.2, lidL: fc.lidL + a * 0.02, skew: fc.skew + a * 0.08 };
  return { face: fc, emo };
}

function blinkAt(tl: Timeline, id: string, f: number, extraSlow: number): number {
  const p = tl.profiles[id];
  const P = p.blinkPeriod;
  const blinkShape = (d: number) => (d >= 0 && d < 6 ? 1 - Math.abs(d - 2.5) / 3 : 0);
  const k = Math.floor(f / P);
  const start = k * P + Math.floor(frand(id + "b", k) * P * 0.8);
  let b = blinkShape(f - start);
  if (frand(id + "bd", k) < 0.16) b = Math.max(b, blinkShape(f - start - 9)); // occasional double blink
  for (const l of tl.lines) if (l.who === id) b = Math.max(b, blinkShape(f - (l.end + 3)) * 0.9);
  for (const o of tl.by[id].looks) if (frand(id + "lb", o.f0) < 0.6) b = Math.max(b, blinkShape(f - (o.f0 + 1)) * 0.85); // blink with gaze shifts
  return Math.max(b, extraSlow);
}

function reactAt(tl: Timeline, id: string, f: number) {
  const o = { nodY: 0, shakeX: 0, tilt: 0, bounce: 0, laugh: false, brow: 0, smile: 0, slowBlink: 0, lean: 0 };
  for (const r of tl.by[id].reacts) {
    if (f < r.f0 || f > r.f1) continue;
    const u = (f - r.f0) / Math.max(1, r.f1 - r.f0);
    const env = Math.sin(u * Math.PI);
    switch (r.kind) {
      case "nod":
        o.nodY += Math.abs(Math.sin(u * Math.PI * 2)) * 8;
        break;
      case "shake":
        o.shakeX += Math.sin(u * Math.PI * 4) * 9;
        break;
      case "gasp":
        o.nodY -= env * 9;
        break;
      case "sigh":
        o.nodY += env * 11;
        break;
      case "tilt":
        o.tilt += env * 7;
        break;
      case "brow":
        o.brow += env;
        break;
      case "smile":
        o.smile += env;
        break;
      case "slowblink":
        o.slowBlink = Math.max(o.slowBlink, Math.min(1, env * 1.6));
        break;
      case "leanin":
        o.lean += env * 7;
        break;
      case "startle":
        o.nodY -= Math.exp(-u * 4) * 8;
        o.lean -= env * 5;
        o.brow += env;
        break;
      case "back":
        o.lean -= env * 8;
        break;
      case "laugh":
        o.laugh = true;
        o.bounce += Math.sin(f * 0.95) * 3.4 * Math.min(1, env * 3);
        o.tilt -= 5 * Math.min(1, env * 3);
        break;
    }
  }
  return o;
}

export function holdsAt(tl: Timeline, id: string, f: number) {
  return tl.by[id].holds.filter((h) => f >= h.f0 && f < h.f1);
}

const GRIP_W: [number, number][] = Array.from({ length: 11 }, (_, i) => [(i - 5) * 2, 6 - Math.abs(i - 5)] as [number, number]);
export function gripAt(tl: Timeline, id: string, f: number): { L: number; R: number } {
  let L = 0;
  let R = 0;
  let wsum = 0;
  for (const [o, w] of GRIP_W) {
    wsum += w;
    for (const h of holdsAt(tl, id, f + o)) {
      if (h.hand === "L" || h.hand === "both") L += w;
      if (h.hand === "R" || h.hand === "both") R += w;
    }
  }
  return { L: Math.min(1, L / wsum), R: Math.min(1, R / wsum) };
}

export interface HoldView {
  kind: PropKind;
  hand: Hand | "both";
  rot: number;
}

export interface ActorFrame {
  id: string;
  spec: CharSpec;
  d: Dims;
  prof: Profile;
  x: number;
  y: number;
  s: number;
  visible: boolean;
  turn: number;
  bodyTurn: number;
  face: 1 | -1;
  sit: number;
  P: number;
  walk: number;
  moving: boolean;
  fc: Face;
  emo: Emotion;
  blink: number;
  mouth: { shape: MouthShape; speaking: boolean; vis?: VisSample };
  /** V3 supernatural / posture / injury state */
  afx: ActorFx;
  chew: number;
  swallow: number;
  laugh: boolean;
  eye: Pt;
  target: Pt;
  tilt: number;
  nodY: number;
  shakeX: number;
  bob: number;
  px: number;
  lean: number;
  arms: { L: Pt; R: Pt };
  holds: HoldView[];
  /** V2: 0..1 finger-closure per hand, a triangular-window average of hold presence (±10 frames) so the hand closes AROUND the contact moment, never pops */
  grip: { L: number; R: number };
  bite: { hand: Hand; size: number } | null;
  litCandle: boolean;
  showBackpack: boolean;
  /** Indian edition: 0..1 wetness (dries with wipe/shake) and the household task currently performed */
  wet: number;
  task: { kind: string; u: number; ph: number } | null;
  breath: number;
  sitFace: 1 | -1;
  feet: { L: FootView; R: FootView };
  eyeY: number;
  /** seat-specific leg override (cross-legged etc.) – feeds solveLegs in the renderer AND the validator */
  legOv?: LegOverrides;
  elev: number;
  seatKind: SeatKind;
  seatPhase: SitPhase;
  climb: ClimbPose | null;
  climbW: number;
}

const r01 = (u: number, a: number, b: number) => smooth01((u - a) / (b - a));
const p01 = (u: number, a: number, b: number, c: number, d: number) => r01(u, a, b) * (1 - r01(u, c, d));
const scaleOff = (p: Pt, k: number): Pt => ({ x: p.x * k, y: p.y * k });
const blendPt = (a: Pt, b: Pt, w: number): Pt => lerpPt(a, b, clamp(w, 0, 1));

function feetOf(tl: Timeline, id: string, f: number, g: Geo, d: Dims): { L: FootView; R: FootView } {
  const fy = g.y - g.ry;
  const mk = (S: 1 | -1): FootView => {
    const lat = (20 * d.w + 8) * g.s;
    let wx: number;
    let wy: number;
    let lift = 0;
    let pitch = 0;
    let planted = true;
    const T = tl.by[id];
    const mv = T.moves.find((m) => m.kind === "walk" && f >= m.f0 && f <= m.f1);
    const inPost = T.posts.find((p) => f >= p.f0 && f <= p.f1);
    if (mv) {
      const fs = footAt(mv.steps, S, f, { x: mv.from.x + S * lat, y: mv.from.y });
      wx = fs.p.x;
      wy = fs.p.y;
      lift = fs.lift;
      pitch = fs.pitch;
      planted = fs.planted;
    } else if (g.sit > 0.0005 || inPost) {
      let stand = tl.init[id].stand;
      for (const p of T.posts) if (f >= p.f0) stand = p.stand;
      const sS = depthScale(tl.scene, stand.y) * tl.cast.find((c) => c.id === id)!.spec.scale;
      wx = stand.x + S * (20 * d.w + 8) * sS;
      wy = stand.y;
    } else {
      wx = g.x + S * lat;
      wy = g.ry;
    }
    let fv: FootView = { x: (wx - g.x) / g.s, y: (wy - g.ry) / g.s, lift, pitch, planted, wx, wy: wy + fy };
    if (g.sit > 0.0005 && !g.climb) {
      // The seat is higher than the legs can reach (child on a sofa, small elder on a high bed): the pelvis STAYS on the seat
      // and the feet dangle clear of the floor – instead of the hips sinking into the furniture.
      const Lr = (THIGH + SHIN) * d.leg - 2.2;
      const dxh = fv.x - S * 20 * d.w;
      const vert = Math.sqrt(Math.max(0, Lr * Lr - dxh * dxh)) - Math.max(0, fv.y - fv.lift * 20);
      const deficit = g.P - vert;
      if (deficit > 0) fv = { ...fv, lift: fv.lift + (deficit + 2) / 20, planted: false, pitch: fv.pitch + 0.12 };
      else if (g.seatLocal > 90) {
        // a tall seat for this person: the feet swing free instead of reaching down with a straight, steeply sloping leg
        const hang = (g.seatLocal - 90) * 0.9 * g.sit;
        if (hang > 0.5) fv = { ...fv, lift: fv.lift + hang / 20, planted: false, pitch: fv.pitch + 0.1 };
      }
    }
    if (g.climb && g.climbW > 0.001) {
      // ladder: the foot is locked to a rung top (world) while it holds; blended in/out at mount / dismount
      const lb = g.climb.limbs[S > 0 ? "RF" : "LF"];
      const cw = g.climbW;
      const cx = (lb.at.x + S * 3 * g.s - g.x) / g.s;
      const cLift = -((lb.at.y - g.y) / g.s) / 20; // lift·20 = height of the foot above the root
      fv = {
        x: lerp(fv.x, cx, cw),
        y: lerp(fv.y, 0, cw),
        lift: lerp(fv.lift, cLift, cw),
        pitch: lerp(fv.pitch, 0.35, cw),
        planted: cw > 0.98 ? lb.rung !== null : false,
        wx: lerp(fv.wx, lb.at.x + S * 3 * g.s, cw),
        wy: lerp(fv.wy, lb.at.y, cw),
      };
    } else if (g.sit > 0.0005 && g.ph.dir !== 0 && g.ph.pelvis > 0.4 && SEAT_PROFILES[g.seatKind].legs === "cross") {
      fv = { ...fv, planted: false }; // ankles are being drawn up onto the seat
    }
    return fv;
  };
  return { L: mk(-1), R: mk(1) };
}

interface ArmPass {
  arms: { L: Pt; R: Pt };
  rot: { L: number; R: number };
  bite: { hand: Hand; size: number } | null;
  chew: number;
  swallow: number;
  mouthOpen: boolean;
  task: { kind: string; u: number; ph: number } | null;
}

export const PEN_TIP = { x: 9, y: 26 }; // pen tip relative to the gripping hand (mirrored for the left hand)
export const NOTE_ROT = 15; // degrees the notebook is tilted towards the writer
export const PAGE = { w: 60, h: 68, cy: -36 }; // writable page area in notebook art space

/** where a page-space point (u,v ∈ ±½ page) lies in the world, given the notebook hand position */
export function pageWorld(hand: Pt, s: number, faceSign: number, u: number, v: number): Pt {
  const r = (-faceSign * NOTE_ROT * Math.PI) / 180;
  const px = u;
  const py = v + PAGE.cy;
  return { x: hand.x + s * (px * Math.cos(r) - py * Math.sin(r)), y: hand.y + s * (px * Math.sin(r) + py * Math.cos(r)) };
}

export function pageSweep(f: number, f0: number, f1: number) {
  const prog = clamp((f - f0) / Math.max(1, f1 - f0), 0, 1);
  const line = Math.floor(prog * 6.5);
  const within = ((f - f0) % 24) / 24;
  const u = (within < 0.5 ? within * 2 : 2 - within * 2) * 46 - 23;
  const v = -26 + line * 9 + Math.sin(f * 0.9) * 1.2;
  return { u, v: clamp(v, -30, 30) };
}

function armsOf(tl: Timeline, id: string, f: number, g: Geo, d: Dims, bodyTurn: number, lean: number, faceSign: 1 | -1, head: Parameters<typeof mouthLocal>[0], feet: { L: FootView; R: FootView }): ArmPass {
  const prof = tl.profiles[id];
  const holds = holdsAt(tl, id, f);
  const T = tl.by[id];
  const pose: Record<Hand, Pt> = { L: { x: 0, y: 0 }, R: { x: 0, y: 0 } };
  const rot: Record<Hand, number> = { L: 0, R: 0 };
  const sh = (S: 1 | -1) => shoulderAt(d, S, g.P, bodyTurn, lean);
  const worldToOff = (W: Pt, S: 1 | -1): Pt => {
    const s0 = sh(S);
    return { x: (W.x - g.x) / g.s - s0.x, y: (W.y - g.y) / g.s - s0.y };
  };
  const offToWorld = (o: Pt, S: 1 | -1): Pt => {
    const s0 = sh(S);
    return { x: g.x + (s0.x + o.x) * g.s, y: g.y + (s0.y + o.y) * g.s };
  };
  const heldOf: Record<Hand, ReturnType<typeof holdsAt>[number] | undefined> = { L: undefined, R: undefined };
  for (const h of ["L", "R"] as Hand[]) heldOf[h] = holds.find((x) => x.hand === h && PROP_INFO[x.kind].mode === "one");
  const heldBoth = holds.find((x) => x.hand === "both");
  const dirx = Math.abs(g.dir.x) > 0.2 ? Math.sign(g.dir.x) : faceSign;

  // ── pass 1: base pose per hand (hold / walk swing / idle) + gestures + reaches + handoffs
  for (const hand of ["L", "R"] as Hand[]) {
    const S: 1 | -1 = hand === "R" ? 1 : -1;
    const heldOne = heldOf[hand];
    let p: Pt;
    if (heldBoth) {
      const info = PROP_INFO[heldBoth.kind];
      p = { x: S * ((info.half ?? 56) - 50 * d.w), y: info.down };
    } else if (heldOne) {
      const info = PROP_INFO[heldOne.kind];
      p = { x: S * info.out, y: info.down };
      if (heldOne.kind === "notebook") p = { x: S * -4, y: 82 };
    } else if (g.moving && g.speed01 > 0.04) {
      const opp = S > 0 ? feet.L : feet.R;
      const sw = clamp((opp.x * g.dir.x + opp.y * g.dir.y) / 31, -1.3, 1.3) * g.speed01;
      p = scaleOff({ x: S * 16 + dirx * sw * 28 * prof.armSwing, y: 126 - Math.abs(sw) * 9 }, d.arm);
    } else {
      const idle = Math.sin(f / 31 + (S > 0 ? 0 : 2)) * 2;
      p = scaleOff({ x: S * 16, y: 126 + idle }, d.arm);
    }
    if (!heldBoth && !heldOne) {
      if (g.climb && g.climbW > 0.001) {
        // hands are locked to a rung while they hold (world-space contact target)
        const lb = g.climb.limbs[hand === "R" ? "RH" : "LH"];
        p = blendPt(p, worldToOff(lb.at, S), lb.engaged * g.climbW);
      } else if (g.sit > 0.02 || g.ph.dir !== 0) {
        // seated rest (lap / knees / seat edge – per person) and hand support while lowering / pushing up
        const lw = (T0: Pt): Pt => {
          const s0 = sh(S);
          return { x: T0.x - s0.x, y: T0.y - s0.y };
        };
        const restW = smooth01((g.ph.pelvis - 0.75) / 0.25);
        if (restW > 0) p = blendPt(p, lw(seatedHandRest(g.style.rest, S, g.seatFace, g.P, g.seatLocal, d.w)), restW);
        if (g.ph.hands > 0.01) p = blendPt(p, lw(supportHandTarget(SEAT_PROFILES[g.seatKind], S, g.seatFace, g.P, g.seatLocal, d.w)), clamp(g.ph.hands * 1.6, 0, 1));
      }
    }
    for (const gr of T.gests) {
      if (f < gr.f0 - 6 || f > gr.f1 + 6) continue;
      if (gr.hand !== "both" && gr.hand !== hand) continue;
      if (heldOne || heldBoth || (g.climb && g.climbW > 0.3)) continue;
      const w = pulse(f, gr.f0 - 6, gr.f0 + 4, gr.f1 - 4, gr.f1 + 6);
      let vec: Pt | undefined;
      if ((gr.g === "point" || gr.g === "strike") && gr.pointAt) {
        const tg = resolveTarget(tl, gr.pointAt, f);
        if (tg) {
          const s0 = sh(S);
          const dx = tg.x - (g.x + s0.x * g.s);
          const dy = tg.y - (g.y + s0.y * g.s);
          const len = Math.hypot(dx, dy) || 1;
          vec = { x: dx / len, y: clamp(dy / len, -0.85, 0.5) };
        }
      }
      const rest = scaleOff({ x: S * 16, y: 126 }, d.arm);
      let target =
        gr.g === "strike" && gr.sk
          ? scaleOff(strikeOffset(gr.sk, clamp((f - gr.f0) / Math.max(1, gr.f1 - gr.f0), 0, 1), gr.ph, vec ? Math.sign(vec.x) || S : S, vec ? vec.y : 0, { x: S * 16, y: 126 }), d.arm)
          : scaleOff(gestureOffset(gr.g, S, f, gr.ph, vec), d.arm);
      if (gr.g !== "point" && gr.g !== "adjust" && gr.g !== "scratch" && gr.g !== "fold") target = { x: rest.x + (target.x - rest.x) * gr.size, y: rest.y + (target.y - rest.y) * gr.size };
      p = blendPt(p, target, w);
    }
    for (const tk of T.reaches) {
      if (tk.hand !== hand || f < tk.f0 || f > tk.f1) continue;
      const w = pulse(f, tk.f0, tk.fT - 1, tk.fT + 2, tk.f1);
      p = blendPt(p, worldToOff(tk.at, S), w);
    }
    for (const e of tl.exch) {
      const giver = e.from === id && (e.giverHand === "both" || e.giverHand === hand);
      const recv = e.to === id && (e.recvHand === "both" || e.recvHand === hand);
      if (!giver && !recv) continue;
      if (f < e.f0 - 2 || f > e.f1 + 2) continue;
      const w = giver ? pulse(f, e.f0, e.fT - 3, e.fT + 3, e.f1) : pulse(f, e.f0 + 5, e.fT - 2, e.fT + 4, e.f1);
      const M = { x: e.M.x + (e.giverHand === "both" && giver ? S * 22 : 0), y: e.M.y };
      p = blendPt(p, worldToOff(M, S), w);
    }
    pose[hand] = p;
  }

  // ── pass 2: tool use that depends on the other hand / the mouth
  let bite: ArmPass["bite"] = null;
  let chew = 0;
  let swallow = 0;
  let mouthOpen = false;
  let task: ArmPass["task"] = null;
  const mouth = mouthLocal(head);
  const mouthW = { x: g.x + mouth.x * g.s, y: g.y + mouth.y * g.s };
  for (const u of T.uses) {
    if (f < u.f0 || f > u.f1) continue;
    const S: 1 | -1 = u.hand === "R" ? 1 : -1;
    const uu = (f - u.f0) / Math.max(1, u.f1 - u.f0);
    if (u.kind === "drink") {
      const lift = p01(uu, 0, 0.22, 0.78, 1);
      const tilt = Math.max(0, r01(uu, 0.22, 0.42) - r01(uu, 0.64, 0.82));
      const ang = 58 * tilt * faceSign;
      const th = (ang * Math.PI) / 180;
      const rim = { x: Math.sin(th) * 22, y: -Math.cos(th) * 22 };
      const target = worldToOff({ x: mouthW.x - rim.x * g.s, y: mouthW.y - rim.y * g.s }, S);
      pose[u.hand] = blendPt(pose[u.hand], target, lift);
      rot[u.hand] = ang;
      if (uu > 0.48 && uu < 0.7) swallow = Math.sin(((uu - 0.48) / 0.22) * Math.PI);
    } else if (u.kind === "wipe") {
      // Indian edition: the cloth really travels over the FACE (contact target = the face, scrubbing side to side)
      const w = pulse(f, u.f0, u.f0 + 22, u.f1 - 22, u.f1);
      const scrub = Math.sin((f - u.f0) / 4.2) * 13 * g.s;
      const lift = Math.sin((f - u.f0) / 9) * 7 * g.s;
      const faceT = { x: mouthW.x + scrub * 0.9, y: mouthW.y - 46 * g.s + lift };
      pose[u.hand] = blendPt(pose[u.hand], worldToOff(faceT, S), w);
    } else if (u.kind === "count") {
      const w = pulse(f, u.f0, u.f0 + 10, u.f1 - 10, u.f1);
      pose[u.hand] = blendPt(pose[u.hand], scaleOff({ x: -S * (36 - Math.abs(Math.sin(f / 3)) * 14), y: 56 }, d.arm), w);
    } else if (u.kind === "write" && u.other) {
      const Sn: 1 | -1 = u.other === "R" ? 1 : -1;
      const w = pulse(f, u.f0, u.f0 + 14, u.f1 - 14, u.f1);
      const nbPose = { x: Sn * -4, y: 80 };
      const nbBase = pose[u.other];
      pose[u.other] = blendPt(nbBase, nbPose, w);
      rot[u.other] = -faceSign * NOTE_ROT * w;
      const nbHand = offToWorld(pose[u.other], Sn);
      const sw = pageSweep(f, u.f0 + 10, u.f1 - 10);
      const tip = pageWorld(nbHand, g.s, faceSign, sw.u, sw.v);
      const penHand = { x: tip.x - -S * PEN_TIP.x * g.s, y: tip.y - PEN_TIP.y * g.s };
      pose[u.hand] = blendPt(pose[u.hand], worldToOff(penHand, S), w);
    } else if (u.kind === "eat" && u.other) {
      const bites = u.bites ?? 1;
      const k = Math.min(bites - 1, Math.floor((f - u.f0) / 78));
      const t0 = u.f0 + k * 78;
      const q = (f - t0) / 78;
      const So: 1 | -1 = u.other === "R" ? 1 : -1;
      const plateHand = offToWorld(pose[u.other], So);
      const pieceX = [-24, -8, 8, 24][k % 4];
      const piece = { x: plateHand.x + pieceX * g.s, y: plateHand.y - 14 * g.s };
      const toMouth = { x: mouthW.x + faceSign * 6 * g.s, y: mouthW.y + 6 * g.s };
      const rest = pose[u.hand];
      let target: Pt;
      if (q < 0.22) target = lerpPt(offToWorld(rest, S), piece, r01(q, 0, 0.22));
      else if (q < 0.54) target = lerpPt(piece, toMouth, r01(q, 0.24, 0.52));
      else if (q < 0.8) target = lerpPt(toMouth, piece, r01(q, 0.6, 0.8));
      else target = lerpPt(piece, offToWorld(rest, S), r01(q, 0.8, 0.98));
      pose[u.hand] = worldToOff(target, S);
      if (q >= 0.2 && q < 0.6) bite = { hand: u.hand, size: q < 0.54 ? 1 : 1 - r01(q, 0.54, 0.6) * 0.8 };
      if (q >= 0.5 && q < 0.58) mouthOpen = true;
      if (q >= 0.6 && q < 0.88) chew = Math.abs(Math.sin(((q - 0.6) / 0.28) * Math.PI * 3.5)) * Math.min(1, (q - 0.6) * 12);
      if (q >= 0.88 && q < 0.97) swallow = Math.sin(((q - 0.88) / 0.09) * Math.PI);
    } else if (u.kind === "sweep" && u.other) {
      // two-hand broom stroke: hands slide fore-aft together, broom head follows, body weight rides the stroke
      const w = pulse(f, u.f0, u.f0 + 16, u.f1 - 16, u.f1);
      const sw = Math.sin((f - u.f0) / 10.5);
      pose[u.hand] = blendPt(pose[u.hand], scaleOff({ x: faceSign * (38 + sw * 24), y: 92 }, d.arm), w);
      pose[u.other] = blendPt(pose[u.other], scaleOff({ x: faceSign * (30 + sw * 24), y: 126 }, d.arm), w);
      rot[u.hand] = -faceSign * (13 + sw * 7) * w;
      task = { kind: "sweep", u: (f - u.f0) / (u.f1 - u.f0), ph: sw };
    } else if (u.kind === "stir" && u.other) {
      const w = pulse(f, u.f0, u.f0 + 30, u.f1 - 30, u.f1);
      const ph = ((f - u.f0) / 14) * Math.PI;
      const pot = tl.scene.points.pot ?? { x: g.x + faceSign * 70 * g.s, y: g.y - 120 * g.s };
      const tip = { x: pot.x + Math.cos(ph) * 15 * g.s, y: pot.y - 84 * g.s + Math.sin(ph) * 6 * g.s };
      pose[u.hand] = blendPt(pose[u.hand], worldToOff(tip, S), w);
      rot[u.hand] = faceSign * -14 * w + Math.cos(ph) * 7 * w;
      const So: 1 | -1 = u.other === "R" ? 1 : -1;
      pose[u.other] = blendPt(pose[u.other], scaleOff({ x: So * 44, y: 74 }, d.arm), w); // free hand on the hip
      task = { kind: "stir", u: (f - u.f0) / (u.f1 - u.f0), ph: Math.cos(ph) };
    } else if (u.kind === "knead") {
      const w = pulse(f, u.f0, u.f0 + 14, u.f1 - 14, u.f1);
      const ph = ((f - u.f0) / 11) * Math.PI;
      const press = Math.abs(Math.sin(ph));
      for (const h of ["L", "R"] as Hand[]) {
        const Sh: 1 | -1 = h === "R" ? 1 : -1;
        const alt = h === "R" ? 0 : 0.5;
        const pr = Math.abs(Math.sin(ph + alt * Math.PI));
        pose[h] = blendPt(pose[h], scaleOff({ x: faceSign * (34 + Math.sin(ph + alt * Math.PI) * 14) + Sh * 4, y: 112 - pr * -12 }, d.arm), w);
      }
      task = { kind: "knead", u: (f - u.f0) / (u.f1 - u.f0), ph: press };
    } else if (u.kind === "fold" && u.other) {
      const w = pulse(f, u.f0, u.f0 + 12, u.f1 - 12, u.f1);
      const k = (f - u.f0) / (u.f1 - u.f0);
      const open = 0.5 + 0.5 * Math.cos(k * Math.PI * 3);
      const So: 1 | -1 = u.other === "R" ? 1 : -1;
      pose[u.hand] = blendPt(pose[u.hand], scaleOff({ x: -S * (6 + open * 30), y: 70 - open * 6 }, d.arm), w);
      pose[u.other] = blendPt(pose[u.other], scaleOff({ x: -So * (6 + open * 30), y: 70 - open * 6 }, d.arm), w);
      task = { kind: "fold", u: k, ph: open };
    } else if (u.kind === "shake") {
      // flick rain off the hands: alternating quick flicks from the wrist, elbows loose, shoulders hunch
      const w = pulse(f, u.f0, u.f0 + 8, u.f1 - 8, u.f1);
      const ph = ((f - u.f0) / 6.5) * Math.PI;
      for (const h of ["L", "R"] as Hand[]) {
        const Sh: 1 | -1 = h === "R" ? 1 : -1;
        const a2 = Math.sin(ph + (h === "R" ? 0 : Math.PI * 0.8));
        pose[h] = blendPt(pose[h], scaleOff({ x: Sh * (34 + Math.max(0, a2) * 26), y: 58 + a2 * 22 }, d.arm), w);
      }
      task = { kind: "shake", u: (f - u.f0) / (u.f1 - u.f0), ph: Math.sin(ph) };
    }
  }
  // Phone at the ear. Production call sessions (story.call) raise the phone when the call starts / is answered and lower it at hang-up
  // (smoothly, in a blend with the pose the character already has); legacy "-call" stories keep the phone up for the whole story.
  if (tl.story.call || tl.story.key.endsWith("-call")) {
    const up = tl.story.call ? phoneUp(tl, id, f) : 1;
    for (const h of ["L", "R"] as Hand[]) {
      if (heldOf[h]?.kind !== "phone") continue;
      const S: 1 | -1 = h === "R" ? 1 : -1;
      // contact point: the phone's speaker end sits just in front of the ear, mid-way between ear and cheek line (see GRIPS.phone)
      // the earpiece sits on the EAR (head silhouette edge), the hand grips the lower third of the phone just under the ear / jaw hinge,
      // so the forearm approaches from outside the face and the mouth + both eyes stay clear
      const hh = headXY(head);
      const ear = { x: g.x + (hh.hx + S * 101 * d.head) * g.s, y: g.y + (hh.hy + (6 + 27) * d.head) * g.s };
      if (up > 0.001) {
        pose[h] = blendPt(pose[h], worldToOff(ear, S), up);
        rot[h] = rot[h] + (-S * 14 - rot[h]) * up;
      }
    }
  }
  return { arms: pose, rot, bite, chew, swallow, mouthOpen, task };
}

/** hips can never be higher than the legs allow: when the feet are far apart (or reach towards the camera) the pelvis sinks */
export function fitPelvis(d: Dims, P0: number, feet: { L: FootView; R: FootView }, px = 0): number {
  const L = (THIGH + SHIN) * d.leg - 2.2;
  let P = P0;
  for (const S of [-1, 1] as const) {
    const ft = S > 0 ? feet.R : feet.L;
    const dx = ft.x - (px + S * 20 * d.w);
    // a foot that is deliberately off the floor (dangling / swinging) is closer to the hip and must not limit the pelvis
    const dy0 = ft.planted ? Math.max(0, ft.y - ft.lift * 20) : ft.y - ft.lift * 20;
    const vert = Math.sqrt(Math.max(0, L * L - dx * dx)) - dy0;
    P = Math.min(P, vert);
  }
  return P;
}

export function actorFrame(tl: Timeline, id: string, f: number): ActorFrame {
  const cm = tl.cast.find((c) => c.id === id)!;
  const spec = cm.spec;
  const prof = cm.profile;
  const d = tl.dims[id];
  const g0 = geo(tl, id, f);
  let eyeT = smoothTarget(tl, id, f, 4);
  let headT = smoothTarget(tl, id, f, 15);
  const speakingNow = tl.lines.some((l) => l.who === id && f >= l.start - 2 && f <= l.end + 4);
  if (g0.climb && g0.climbW > 0.3 && !speakingNow) {
    // on a ladder the eyes track the limb that is about to land; otherwise they watch the next rung above the hands
    const L = g0.climb.limbs;
    const mover = (["RH", "LF", "LH", "RF"] as LimbId[]).map((k) => L[k]).find((l) => l.moving !== null);
    const hi = L.LH.at.y < L.RH.at.y ? L.LH.at : L.RH.at;
    const look = mover ? { x: mover.at.x, y: mover.at.y } : { x: hi.x, y: hi.y - 46 };
    eyeT = look;
    headT = { x: look.x, y: look.y };
  }
  const me = headWorld(tl, id, f);
  const norm = (p: Pt) => ({ x: (p.x - me.x) / (Math.abs(p.x - me.x) + 240), y: (p.y - me.y) / (Math.abs(p.y - me.y) + 240) });
  const e = norm(eyeT);
  const h = norm(headT);
  const sx = (frand(id + "sx", Math.floor(f / 17)) - 0.5) * 0.12;
  const sy = (frand(id + "sy", Math.floor(f / 23)) - 0.5) * 0.1;
  const walking = !!g0.moving && g0.moving.kind === "walk" && g0.speed01 > 0.03;
  let turn = h.x * 0.9;
  if (walking && Math.abs(g0.dir.x) > 0.25) turn = lerp(turn, Math.sign(g0.dir.x) * 0.9, 0.7);
  let turnBody = turn;
  if (g0.climb) {
    // the body stays square to the ladder; while speaking the HEAD looks round to the listener
    turnBody = lerp(turn, g0.climb.face * 0.85, g0.climbW);
    if (!speakingNow) turn = turnBody;
  }
  const bodyTurn = clamp(turnBody * 0.55, -0.6, 0.6) * (g0.sit > 0.5 ? 0.6 : 1);
  const faceSign: 1 | -1 = turn >= 0 ? 1 : -1;
  const { face: fc0, emo } = faceAt(tl, id, f);
  const afxNow = actorFxAt(tl, id, f);
  const fc = afxNow.sleeping > 0.02 ? { ...fc0, lidL: fc0.lidL + (1 - fc0.lidL) * afxNow.sleeping, lidR: fc0.lidR + (1 - fc0.lidR) * afxNow.sleeping } : fc0;
  const react = reactAt(tl, id, f);
  const line = tl.lines.find((l) => l.who === id && f >= l.start && f <= l.end);
  let mouth: { shape: MouthShape; speaking: boolean; vis?: VisSample } = { shape: "closed", speaking: false };
  if (line) {
    if (line.track) {
      // V3: audio-aligned Hindi viseme track (co-articulated, frame-accurate against the line window)
      const vis = sampleTrack(line.track, f);
      mouth = { shape: legacyShape(vis.k), speaking: true, vis };
    } else {
      const u = (f - line.start) / Math.max(1, line.end - line.start);
      const idx = clamp(Math.floor(u * line.visemes.length), 0, line.visemes.length - 1);
      mouth = { shape: line.visemes[idx], speaking: true };
    }
  }
  const env = (() => {
    const l = tl.lines.find((x) => x.who === id && f >= x.start - 4 && f <= x.end + 8);
    if (!l) return 0;
    return Math.min(1, (f - (l.start - 4)) / 8, (l.end + 8 - f) / 10);
  })();
  const anyTalk = tl.lines.some((l) => f >= l.start - 4 && f <= l.end + 6) ? 1 : 0;

  // drinking: head tips back slightly while the cup tilts
  let drinkTilt = 0;
  const dr = tl.by[id].uses.find((u) => u.kind === "drink" && f >= u.f0 && f <= u.f1);
  if (dr) {
    const uu = (f - dr.f0) / (dr.f1 - dr.f0);
    drinkTilt = Math.max(0, r01(uu, 0.22, 0.42) - r01(uu, 0.64, 0.82));
  }
  const tiltBase = h.x * 2.5 + (frand(id + "t", Math.floor(f / 40)) - 0.5) * 3 + Math.sin(f / 5.5) * 1.6 * env + react.tilt - faceSign * 6 * drinkTilt;

  // weight & balance
  const feet = feetOf(tl, id, f, g0, d);
  const g = { ...g0, P: fitPelvis(d, g0.P, feet) };
  let lean = 0;
  let sway = 0;
  if (walking) {
    sway = (g.stepIdx % 2 ? 1 : -1) * Math.sin(Math.PI * g.phase01) * 4.5 * g.speed01;
    lean += (Math.abs(g.dir.x) > 0.2 ? Math.sign(g.dir.x) : 0) * 5 * g.speed01 - sway * 0.55;
  } else if (g.moving && g.moving.kind === "walk") {
    const u = clamp((f - g.moving.f0) / 6, 0, 1); // anticipation: lean into the first step
    lean += Math.sign(g.dir.x || 1) * 4 * Math.sin(u * Math.PI);
  } else if (g.sit < 0.5) {
    const period = 130 + frand(id + "ws", 0) * 80;
    const off = frand(id + "wo", 1) * period;
    const k = Math.floor((f + off) / period);
    const amp = (3 + 5 * prof.fidget) * (prof.fidget < 0.15 ? 0.25 : 1);
    const a1 = (frand(id + "w", k) - 0.5) * 2 * amp;
    const a0 = (frand(id + "w", k - 1) - 0.5) * 2 * amp;
    sway = lerp(a0, a1, smooth01((f + off - k * period) / 18)) * (1 - 0.85 * Math.max(env, anyTalk * 0.6));
  }
  for (const L of tl.by[id].leans) {
    if (f < L.f0 || f > L.f1) continue;
    const tg = resolveTarget(tl, L.toward, f);
    const sgn = tg ? Math.sign(tg.x - me.x) || faceSign : faceSign;
    lean += sgn * L.amt * 10 * pulse(f, L.f0, L.f0 + 12, L.f1 - 12, L.f1);
  }
  lean += react.lean * faceSign + prof.slouch * faceSign * 4;
  if (g.sit > 0.001 || g.ph.dir !== 0) {
    // centre of mass travels over the feet while lowering / rising; seated posture is furniture- and person-specific
    lean += g.seatFace * (g.ph.lean * 12 * (1 - g.style.drop * 0.3) + g.sit * (SEAT_PROFILES[g.seatKind].lean + g.style.lean));
  }
  if (g.climb) lean = lerp(lean, g.climb.lean, g.climbW);
  const px = turn * 4 + sway;
  const breath = Math.sin(f / 22 + frand(id, 9) * 6) * 1.2;
  const bob = Math.sin(f / 4.3) * 2.2 * env + react.bounce;
  const head = { px, lean, turn: clamp(turn + react.shakeX * 0.01, -1, 1), tilt: tiltBase, nodY: react.nodY, bob, breath, shakeX: react.shakeX, eyeY: e.y, P: g.P, d, spec };
  const ar = armsOf(tl, id, f, g, d, bodyTurn, lean, faceSign, head, feet);
  if (ar.mouthOpen) mouth = { shape: "A", speaking: true }; // eating arbitrates over speech (the bite is a physical event)
  const nodY = react.nodY + ar.swallow * 4 - drinkTilt * 3;
  const holds: HoldView[] = holdsAt(tl, id, f).map((x) => ({ kind: x.kind, hand: x.hand, rot: x.hand === "both" ? 0 : ar.rot[x.hand] }));
  const lit = tl.events.some((ev) => ev.name === "candle" && f >= ev.f + 8);
  const fcOut: Face = {
    ...fc,
    browLy: fc.browLy - react.brow * 5,
    browRy: fc.browRy - react.brow * 5,
    smile: clamp(fc.smile + react.smile * 0.35, -1, 1),
    cheek: clamp(fc.cheek + react.smile * 0.3, 0, 1),
    lidL: fc.lidL + react.slowBlink * 0.1,
    lidR: fc.lidR + react.slowBlink * 0.1,
  };
  return {
    id,
    spec,
    d,
    prof,
    x: g.x,
    y: g.y,
    s: g.s,
    visible: g.visible,
    turn: head.turn,
    bodyTurn,
    face: faceSign,
    sit: g.sit,
    P: g.P,
    walk: Math.PI * (g.stepIdx + g.phase01),
    moving: walking,
    fc: fcOut,
    emo,
    blink: blinkAt(tl, id, f, react.slowBlink * 0.85),
    mouth,
    afx: afxNow,
    chew: ar.chew,
    swallow: ar.swallow,
    laugh: react.laugh || (fc.smile > 0.95 && fc.cheek > 0.7 && !mouth.speaking),
    eye: { x: e.x + sx, y: e.y + sy },
    target: eyeT,
    tilt: tiltBase,
    nodY,
    shakeX: react.shakeX,
    bob,
    px,
    lean,
    arms: ar.arms,
    holds,
    grip: gripAt(tl, id, f),
    bite: ar.bite,
    litCandle: lit,
    wet: wetAt(tl, id, f, spec.wet ?? 0),
    task: ar.task,
    showBackpack: spec.backpack && tl.scene.id !== "flat" && tl.scene.id !== "rainy-home" && tl.scene.id !== "tea-stall",
    breath,
    sitFace: g.seatFace,
    feet,
    eyeY: e.y,
    legOv: g.sit > 0.3 && !g.climb ? seatLegOverrides(SEAT_PROFILES[g.seatKind], g.style, { px, P: g.P, seatLocal: g.seatLocal, dw: d.w, face: g.seatFace, pelvisFrac: g.ph.pelvis }) : undefined,
    elev: g.elev,
    seatKind: g.seatKind,
    seatPhase: g.ph,
    climb: g.climb,
    climbW: g.climbW,
  };
}

export function ctxAt(tl: Timeline, f: number): SceneCtx {
  let door = 0;
  let black = 0;
  let candle = 0;
  let flash = 0;
  for (const e of tl.events) {
    if (f < e.f) continue;
    if (e.name === "door-open") door = ramp(f, e.f, e.f + 12);
    else if (e.name === "door-close") door = 1 - ramp(f, e.f, e.f + 22);
    else if (e.name === "blackout") black = ramp(f, e.f, e.f + 14);
    else if (e.name === "lights") black = 1 - ramp(f, e.f, e.f + 16);
    else if (e.name === "candle") candle = ramp(f, e.f, e.f + 18);
    else if (e.name === "lightning") {
      const dd0 = f - e.f;
      if (dd0 >= 0 && dd0 < 30) flash = Math.max(flash, Math.exp(-dd0 / 7) * (0.6 + 0.4 * Math.pow(Math.sin(dd0 * 2.1), 2)));
    } else if (e.name === "thunder") {
      const dd = f - e.f;
      if (dd < 26) flash = Math.max(flash, Math.exp(-dd / 6) * (0.55 + 0.45 * Math.pow(Math.sin(dd * 1.9), 2)));
    }
  }
  return { f, doorOpen: door, blackout: black, candle, flash };
}

/** when a line's bubble is on screen – it makes room as soon as the next line starts (never two crowded bubbles by default) */
export function bubbleWindow(tl: Timeline, l: LineRec) {
  let nextStart = Infinity;
  for (const o of tl.lines) if (o.id !== l.id && o.start > l.start && o.start < nextStart) nextStart = o.start;
  return { appear: l.start - 3, vanish: Math.max(l.end + 2, Math.min(l.end + 12, nextStart - 4)) };
}

export interface FrameData {
  f: number;
  ctx: SceneCtx;
  actors: ActorFrame[];
  narr: NarrRec | null;
  lines: LineRec[];
  props: ReturnType<typeof surfaceAt>;
}

export function frameOf(tl: Timeline, f: number): FrameData {
  const ctx = ctxAt(tl, f);
  const actors = tl.cast.map((c) => actorFrame(tl, c.id, f));
  if (ctx.candle > 0.01) {
    for (const a of actors) {
      const c = a.holds.find((hd) => hd.kind === "candle");
      if (!c) continue;
      const hw = handWorldOf(a, c.hand === "L" ? "L" : "R");
      ctx.lightAt = { x: hw.x, y: hw.y - 40 * a.s };
    }
  }
  return {
    f,
    ctx,
    actors,
    narr: tl.narr.find((n) => f >= n.f0 && f <= n.f1) ?? null,
    lines: tl.lines.filter((l) => {
      const w = bubbleWindow(tl, l);
      return f >= w.appear && f <= w.vanish;
    }),
    props: surfaceAt(tl, f),
  };
}

export { handWorldOf };

/** cheap evaluator for foot / footprint checks (no gaze or arm computation) */
export function feetAt(tl: Timeline, id: string, f: number) {
  const g0 = geo(tl, id, f);
  const feet = feetOf(tl, id, f, g0, tl.dims[id]);
  return { g: { ...g0, P: fitPelvis(tl.dims[id], g0.P, feet) }, feet };
}

/** Rain-soaked clothes dry as the character wipes the face / shakes the hands (Indian edition) */
export function wetAt(tl: Timeline, id: string, f: number, w0: number): number {
  if (w0 <= 0) return 0;
  let dry = 0;
  for (const u of tl.by[id].uses) {
    const p = clamp((f - u.f0) / Math.max(1, u.f1 - u.f0), 0, 1);
    if (u.kind === "wipe") dry += 0.55 * p;
    else if (u.kind === "shake") dry += 0.22 * p;
  }
  return Math.max(0.18 * w0, w0 - dry);
}
