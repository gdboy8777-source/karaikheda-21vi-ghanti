import React from "react";
import type { Hand, Pt } from "../../types";
import type { ActorFrame } from "../../perform";
import { INK } from "../../furniture";
import { shade } from "../../math";
import { designV2, hash32 } from "./design";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  IndiaVisualProfileV2 — figure layer.  Everything below is drawn AROUND the rig's existing landmarks:
//  wrist end (hand), ankle/foot point (footwear), shoulder/hip line (torso), head centre (face).  No anchor is moved.
// ═════════════════════════════════════════════════════════════════════════════════════════
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const mixc = (c: string, amt: number) => (c.startsWith("#") ? shade(c, amt) : c);

// ───────────────────────────── HAND SUB-RIG ─────────────────────────────
// Thumb + four jointed fingers hung on the wrist end point. Finger closure is a continuous function of the
// triangular-window `grip` (perform.ts) → fingers wrap around the contact moment, never pop.
/**
 * OBJECT-AWARE GRIP PROFILES. One table = the single source of truth for how the hand closes on each held object.
 *   fingers : target curl (0 open … 1.1 fist) of index / middle / ring / little finger at full grip
 *   thumb   : target thumb closure (opposition) at full grip
 *   behind  : palm + fingers are BEHIND the object (phone, plate, tray, book: the object rests on / against the palm), only the thumb is in front.
 *   bend    : relative bend of proximal / middle / distal phalanx (articulation, not four identical arcs)
 * Hand-side mirroring needs no table: the hand is drawn in its own frame and mirrored by the actor's facing.
 */
export interface GripProfile {
  fingers: [number, number, number, number];
  thumb: number;
  behind: boolean;
  bend: [number, number, number];
  kind: string;
}
const CYL: GripProfile = { fingers: [0.92, 0.96, 1.0, 1.02], thumb: 0.95, behind: false, bend: [1.05, 1.25, 0.95], kind: "cylindrical" };
export const GRIPS: Record<string, GripProfile> = {
  phone: { fingers: [0.34, 0.38, 0.44, 0.5], thumb: 0.3, behind: true, bend: [0.8, 1.0, 0.8], kind: "phone-edge" },
  cup: { fingers: [0.72, 0.76, 0.82, 0.86], thumb: 0.6, behind: false, bend: [1.0, 1.2, 0.9], kind: "cup-wrap" },
  plate: { fingers: [0.2, 0.22, 0.26, 0.3], thumb: 0.18, behind: true, bend: [0.6, 0.8, 0.6], kind: "flat-support" },
  tray: { fingers: [0.22, 0.24, 0.28, 0.32], thumb: 0.2, behind: true, bend: [0.6, 0.8, 0.6], kind: "two-hand-support" },
  book: { fingers: [0.36, 0.4, 0.46, 0.5], thumb: 0.5, behind: true, bend: [0.8, 1.0, 0.8], kind: "flat-support" },
  notebook: { fingers: [0.36, 0.4, 0.46, 0.5], thumb: 0.5, behind: true, bend: [0.8, 1.0, 0.8], kind: "flat-support" },
  pen: { fingers: [0.5, 0.66, 1.0, 1.06], thumb: 0.62, behind: false, bend: [1.1, 1.0, 0.6], kind: "writing" },
  umbrella: CYL,
  "umbrella-open": CYL,
  stick: CYL,
  broom: CYL,
  oar: CYL,
  bat: CYL,
  ladle: { ...CYL, fingers: [0.82, 0.88, 0.94, 0.98], thumb: 0.8, kind: "tool-handle" },
  money: { fingers: [0.62, 0.7, 0.9, 0.95], thumb: 0.72, behind: false, bend: [1.0, 1.1, 0.8], kind: "pinch" },
  towel: { fingers: [0.78, 0.86, 0.95, 1.0], thumb: 0.8, behind: false, bend: [1.0, 1.2, 0.9], kind: "gather" },
  candle: { ...CYL, fingers: [0.8, 0.86, 0.92, 0.96], thumb: 0.8 },
  bag: CYL,
  basket: CYL,
  fish: { ...CYL, fingers: [0.8, 0.86, 0.92, 0.96] },
};
export const gripOf = (kind?: string): GripProfile | null => (kind ? GRIPS[kind] ?? null : null);

export const HandV2: React.FC<{ a: ActorFrame; hand: Hand; joint: Pt; end: Pt; f: number; held?: string; pass?: "all" | "back" | "front" }> = ({ a, hand, joint, end, f, held, pass = "all" }) => {
  const des = designV2(a.spec);
  const dx = end.x - joint.x;
  const dy = end.y - joint.y;
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  const grip = a.grip[hand];
  const emo = a.emo;
  const speaking = a.mouth.speaking;
  const task = a.task;
  // resting posture: character-specific hand personality
  let relaxed = 0.3;
  if (des.hands === "tired") relaxed = 0.46;
  else if (des.hands === "careful") relaxed = 0.34;
  else if (des.hands === "expressive") relaxed = speaking ? 0.12 : 0.26;
  else if (des.hands === "reserved") relaxed = 0.38;
  if (emo === "angry" || emo === "restrained-anger") relaxed = 0.78;
  else if (emo === "nervous" || emo === "worried") relaxed = 0.5;
  else if (emo === "tired" || emo === "sad") relaxed = Math.max(relaxed, 0.44);
  else if (emo === "joy" || emo === "laugh") relaxed = Math.min(relaxed, 0.14);
  const tool = task && (task.kind === "sweep" || task.kind === "stir" || task.kind === "knead");
  const bite = a.bite && a.bite.hand === hand;
  const gp = gripOf(held);
  const gripAmt = Math.max(grip, tool ? 0.85 : 0, bite ? 0.55 : 0);
  const flutter = des.hands === "fidgety" || emo === "nervous" ? Math.sin(f * 0.37 + (hand === "L" ? 0 : 2)) * 0.11 * (1 - gripAmt) : 0;
  const tired = des.hands === "tired" ? 0.05 : 0;
  const skin = a.spec.skin;
  const edge = mixc(skin, -52);
  const fingerBase = [7.4, 2.8, -1.8, -6.2];
  const fingerLen = [13.5, 15, 14, 10.5];
  const kid = a.spec.age === "child" ? 0.82 : 1;
  const wet = a.wet > 0.3;
  const holding = !!gp && gripAmt > 0.04;
  const behind = holding && gp!.behind;
  const bend = gp?.bend ?? [1.05, 1.25, 0.95];
  const fingers = fingerBase.map((by, k) => {
    // target curl: the object's profile when holding, the generic closed-hand otherwise
    const tgt = gp ? gp.fingers[k] : [0.5 * 0.82, 0.5, 0.5 * 1.05, 0.5 * 1.12][k];
    const rel = relaxed * [0.82, 1, 1.05, 1.12][k];
    // subtle deterministic "holding adjustments" (±0.02) only while the object is actually in the hand
    const adj = holding ? Math.sin(f * 0.09 + k * 1.7 + (hand === "L" ? 0 : 1)) * 0.02 * gripAmt : 0;
    const c = clamp(rel + (tgt - rel) * gripAmt + adj + flutter * (k % 2 ? 1 : -1) + tired + (k === 0 && bite ? 0.1 : 0), 0, 1.1);
    const L = fingerLen[k] * kid;
    const splay = (1 - gripAmt) * (speaking ? 0.07 : 0.025) * (1.5 - k);
    let x = 8;
    let y = by;
    let th = -splay;
    const pts: string[] = [`${x},${y}`];
    const segs = [0.44, 0.34, 0.22];
    for (let i = 0; i < 3; i++) {
      th += c * bend[i] * 1.28;
      x += Math.cos(th) * L * segs[i];
      y += Math.sin(th) * L * segs[i];
      pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
    }
    return pts.join(" ");
  });
  // thumb: abducted when relaxed, in opposition to the fingers (profile target) when gripping
  const tTarget = gp ? gp.thumb : 0.5;
  const tc = clamp(0.15 + gripAmt * (tTarget - 0.15) * 1.0 + (bite ? 0.25 : 0), 0, 1.2);
  const t0 = 0.62 - tc * 0.36;
  const tp: string[] = [`-3,8.2`];
  {
    let x = -3;
    let y = 8.2;
    let th = t0;
    const ls = [8.6 * kid, 7.4 * kid];
    for (let i = 0; i < 2; i++) {
      x += Math.cos(th) * ls[i];
      y += Math.sin(th) * ls[i];
      tp.push(`${x.toFixed(2)},${y.toFixed(2)}`);
      th += 0.15 + tc * 0.95;
    }
  }
  const sk = wet ? mixc(skin, -10) : skin;
  const fw = 5.4 * kid;
  const sc = a.spec.gender === "f" || a.spec.age === "child" ? 0.94 : a.spec.build === "stocky" ? 1.08 : 1;
  const fingerNodes = [3, 2, 1, 0].map((k) => (
    <g key={k}>
      <polyline points={fingers[k]} stroke={INK} strokeWidth={fw + 3.4} />
      <polyline points={fingers[k]} stroke={k > 1 ? mixc(sk, -14) : sk} strokeWidth={fw} />
    </g>
  ));
  const palmNode = (
    <g>
      <path d="M -11,-7 Q -13,0 -10,8.6 Q -4,12 4,11 L 10,9.5 Q 13,2 10,-8 Q 2,-11 -11,-7 Z" fill={sk} stroke={INK} strokeWidth={3.4} />
      <path d="M -8,-4 Q -9,2 -6,7" stroke={edge} strokeOpacity={0.4} strokeWidth={2.2} />
      <path d="M 8,-5.5 L 8.6,8" stroke={edge} strokeOpacity={0.35} strokeWidth={2} />
    </g>
  );
  const thumbNode = (
    <g>
      <polyline points={tp.join(" ")} stroke={INK} strokeWidth={fw + 4.2} />
      <polyline points={tp.join(" ")} stroke={sk} strokeWidth={fw + 0.8} />
    </g>
  );
  const frame = `translate(${end.x},${end.y + 1}) rotate(${ang}) scale(${sc},${-a.face * sc})`;
  // contact-aware layering: with `behind` grips (phone, plate, tray, book) the object rests against the palm, so palm + fingers are drawn
  // BEFORE the prop (back pass) and only the thumb — the digit that really wraps over the front edge — is drawn after it (front pass).
  if (pass === "back") return behind ? <g transform={frame} strokeLinecap="round" strokeLinejoin="round" fill="none">{fingerNodes}{palmNode}</g> : null;
  return (
    <g transform={frame} strokeLinecap="round" strokeLinejoin="round" fill="none">
      {!(pass === "front" && behind) && fingerNodes}
      {!(pass === "front" && behind) && palmNode}
      {thumbNode}
    </g>
  );
};

// ───────────────────────────── FOOTWEAR ─────────────────────────────
// drawn in a local frame with +x = toe direction, origin at the rig's foot point (ground contact)
export const FootV2: React.FC<{ a: ActorFrame; foot: Pt; toe: 1 | -1; pitch: number }> = ({ a, foot, toe, pitch }) => {
  const { spec } = a;
  const des = designV2(spec);
  const skin = spec.skin;
  const dark = mixc(skin, -40);
  const wt = spec.footwear;
  const kind = wt === "shoes" ? "shoe" : wt === "barefoot" ? "bare" : des.juti ? "juti" : "chappal";
  const sole = "#2f2530";
  const kid = spec.age === "child" ? 0.82 : 1;
  const rot = -pitch * toe * 57.3;
  return (
    <g transform={`translate(${foot.x},${foot.y}) rotate(${rot * toe * toe}) scale(${toe * kid},${kid})`} strokeLinejoin="round" strokeLinecap="round">
      {kind === "shoe" && (
        <g>
          <path d="M -12,-16 Q -14,-4 -12,2 L 32,2 Q 38,0 36,-6 Q 28,-10 16,-12 Q 8,-14 4,-20 Z" fill={spec.top === "#2e3a4f" ? "#2c2433" : "#3a2f40"} stroke={INK} strokeWidth={4} />
          <path d="M -13,0 L 36,0" stroke={sole} strokeWidth={5} />
          <path d="M 4,-14 q 6,5 8,9 M 9,-13 q 6,5 8,8 M 14,-12 q 5,4 7,7" stroke="#f4efe6" strokeWidth={1.8} strokeOpacity={0.7} fill="none" />
          <path d="M 18,-8 Q 28,-9 34,-5" stroke="#fff" strokeOpacity={0.22} strokeWidth={2.4} fill="none" />
        </g>
      )}
      {kind === "bare" && (
        <g>
          <path d="M -11,-17 Q -14,-6 -10,1 L 26,2 Q 34,2 33,-3 Q 30,-8 18,-10 Q 8,-12 5,-19 Z" fill={skin} stroke={INK} strokeWidth={4} />
          <path d="M 25,-6 q 3,-1 5,1 M 21,-8 q 3,-1 5,1 M 17,-9 q 3,0 4,1" stroke={dark} strokeWidth={1.8} fill="none" />
          <path d="M -9,-4 Q 4,-2 14,-6" stroke={dark} strokeOpacity={0.35} strokeWidth={2.4} fill="none" />
          {spec.gender === "f" && spec.age !== "child" && <path d="M -10,-14 q 8,6 16,-1" stroke="#cfd6dc" strokeWidth={2.4} fill="none" />}
        </g>
      )}
      {kind === "chappal" && (
        <g>
          <path d="M -12,-16 Q -14,-4 -11,1 L 28,2 Q 36,2 35,-3 Q 30,-7 18,-9 Q 8,-11 4,-19 Z" fill={skin} stroke={INK} strokeWidth={3.6} />
          <path d="M -13,0 Q 10,5 34,1 L 34,-3 Q 10,0 -13,-4 Z" fill={spec.top === "#e8742a" ? "#4a3b32" : "#5a4638"} stroke={INK} strokeWidth={3} />
          <path d="M 18,-7 L 8,-18 M 18,-7 L 5,-3" stroke={spec.accent} strokeWidth={4.6} fill="none" />
          <path d="M -9,-12 Q -14,-4 -10,0" stroke={spec.accent} strokeWidth={3.6} fill="none" />
          <circle cx={18} cy={-7} r={2.4} fill="#e3b341" />
        </g>
      )}
      {kind === "juti" && (
        <g>
          <path d="M -12,-15 Q -14,-4 -11,2 L 30,2 Q 40,0 42,-9 Q 44,-14 38,-12 Q 28,-8 18,-10 Q 8,-12 4,-19 Z" fill={spec.accent} stroke={INK} strokeWidth={3.8} />
          <path d="M -12,1 L 30,2" stroke="#6a4a2a" strokeWidth={4.4} />
          <path d="M 6,-10 Q 18,-6 30,-3" stroke="#e3b341" strokeWidth={2} strokeDasharray="1.5 3.5" fill="none" />
          <path d="M 12,-12 Q 22,-12 26,-7" stroke="#e3b341" strokeWidth={1.6} fill="none" />
        </g>
      )}
    </g>
  );
};

// ───────────────────────────── LIMBS ─────────────────────────────
const nrm = (a: Pt, b: Pt): Pt => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = Math.hypot(dx, dy) || 1;
  return { x: -dy / l, y: dx / l };
};
const off = (p: Pt, n: Pt, k: number): Pt => ({ x: p.x + n.x * k, y: p.y + n.y * k });
const P = (p: Pt) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;

/** arm with volume (core shadow + rim light), elbow bunching, cuff band, bangles are added by IndiaWrist */
export const ArmV2: React.FC<{ a: ActorFrame; sh: Pt; joint: Pt; end: Pt; w: number; c1: string; c2: string; sleeveFull: boolean; hand: Hand }> = ({ a, sh, joint, end, w, c1, c2, sleeveFull, hand }) => {
  const des = designV2(a.spec);
  const n1 = nrm(sh, joint);
  const n2 = nrm(joint, end);
  const v1 = { x: joint.x - sh.x, y: joint.y - sh.y };
  const v2 = { x: end.x - joint.x, y: end.y - joint.y };
  const cos = (v1.x * v2.x + v1.y * v2.y) / ((Math.hypot(v1.x, v1.y) || 1) * (Math.hypot(v2.x, v2.y) || 1));
  const bend = Math.acos(clamp(cos, -1, 1));
  const side = hand === "L" ? 1 : -1;
  const folds: React.ReactNode[] = [];
  if (bend > 0.55) {
    const bn = { x: -(v1.x / (Math.hypot(v1.x, v1.y) || 1) - v2.x / (Math.hypot(v2.x, v2.y) || 1)), y: -(v1.y / (Math.hypot(v1.x, v1.y) || 1) - v2.y / (Math.hypot(v2.x, v2.y) || 1)) };
    const bl = Math.hypot(bn.x, bn.y) || 1;
    const inner = { x: joint.x + (bn.x / bl) * w * 0.32, y: joint.y + (bn.y / bl) * w * 0.32 };
    for (let i = 0; i < 3; i++) {
      const t = (i - 1) * 6;
      const q = { x: inner.x + (v1.x / (Math.hypot(v1.x, v1.y) || 1)) * t * -0.4, y: inner.y + (v1.y / (Math.hypot(v1.x, v1.y) || 1)) * t * -0.4 };
      folds.push(<path key={i} d={`M ${P(q)} q ${(bn.x / bl) * -9 + n1.x * 5},${(bn.y / bl) * -9 + n1.y * 5} ${(bn.x / bl) * -12 - n2.x * 3},${(bn.y / bl) * -12 - n2.y * 3}`} stroke={INK} strokeOpacity={0.3 * bend} strokeWidth={2.4} />);
    }
  }
  const fabric = a.spec.sweater ? "wool" : des.fabric;
  const cuff = sleeveFull ? shade(c2.startsWith("#") ? c2 : "#888888", -34) : null;
  const e0 = { x: end.x - (v2.x / (Math.hypot(v2.x, v2.y) || 1)) * 15, y: end.y - (v2.y / (Math.hypot(v2.x, v2.y) || 1)) * 15 };
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <polyline points={`${P(sh)} ${P(joint)} ${P(end)}`} stroke={INK} strokeWidth={w + 7} />
      <line x1={sh.x} y1={sh.y} x2={joint.x} y2={joint.y} stroke={c1} strokeWidth={w} />
      <line x1={joint.x} y1={joint.y} x2={end.x} y2={end.y} stroke={c2} strokeWidth={w} />
      {/* volume: core shadow on the under side, soft rim light on top (light from upper-left) */}
      <line x1={off(sh, n1, w * 0.3 * side).x} y1={off(sh, n1, w * 0.3 * side).y} x2={off(joint, n1, w * 0.3 * side).x} y2={off(joint, n1, w * 0.3 * side).y} stroke="#2b1d33" strokeOpacity={0.14} strokeWidth={w * 0.34} />
      <line x1={off(joint, n2, w * 0.3 * side).x} y1={off(joint, n2, w * 0.3 * side).y} x2={off(end, n2, w * 0.3 * side).x} y2={off(end, n2, w * 0.3 * side).y} stroke="#2b1d33" strokeOpacity={0.14} strokeWidth={w * 0.34} />
      <line x1={off(sh, n1, -w * 0.3 * side).x} y1={off(sh, n1, -w * 0.3 * side).y} x2={off(joint, n1, -w * 0.3 * side).x} y2={off(joint, n1, -w * 0.3 * side).y} stroke="#fff" strokeOpacity={0.16} strokeWidth={w * 0.16} />
      {fabric === "khadi" && sleeveFull && <line x1={sh.x} y1={sh.y} x2={joint.x} y2={joint.y} stroke="#fff" strokeOpacity={0.15} strokeWidth={w} strokeDasharray="2 7" />}
      {fabric === "wool" && sleeveFull && <line x1={sh.x} y1={sh.y} x2={joint.x} y2={joint.y} stroke="#2b1d33" strokeOpacity={0.18} strokeWidth={w * 0.9} strokeDasharray="1.5 5" />}
      {folds}
      {cuff && (
        <g>
          <line x1={e0.x} y1={e0.y} x2={end.x - (v2.x / (Math.hypot(v2.x, v2.y) || 1)) * 9} y2={end.y - (v2.y / (Math.hypot(v2.x, v2.y) || 1)) * 9} stroke={cuff} strokeWidth={w + 1.4} />
          <line x1={e0.x} y1={e0.y} x2={e0.x} y2={e0.y} stroke={INK} strokeWidth={1} />
        </g>
      )}
    </g>
  );
};

/** leg with volume: calf/shin shading, knee bagging for trousers, hem/cuff, optional pyjama gather */
export const LegV2: React.FC<{ a: ActorFrame; hip: Pt; knee: Pt; foot: Pt; w: number; color: string; bare: boolean }> = ({ a, hip, knee, foot, w, color, bare }) => {
  const n1 = nrm(hip, knee);
  const n2 = nrm(knee, foot);
  const u2 = { x: foot.x - knee.x, y: foot.y - knee.y };
  const l2 = Math.hypot(u2.x, u2.y) || 1;
  const hemA = { x: foot.x - (u2.x / l2) * 16, y: foot.y - (u2.y / l2) * 16 };
  const dark = bare ? mixc(a.spec.skin, -44) : mixc(color, -42);
  return (
    <g strokeLinecap="round" fill="none">
      <line x1={off(hip, n1, w * 0.26).x} y1={off(hip, n1, w * 0.26).y} x2={off(knee, n1, w * 0.26).x} y2={off(knee, n1, w * 0.26).y} stroke={INK} strokeOpacity={0.15} strokeWidth={w * 0.36} />
      <line x1={off(knee, n2, w * 0.26).x} y1={off(knee, n2, w * 0.26).y} x2={off(foot, n2, w * 0.26).x} y2={off(foot, n2, w * 0.26).y} stroke={INK} strokeOpacity={0.15} strokeWidth={w * 0.36} />
      {!bare && <path d={`M ${P(off(knee, n1, -w * 0.45))} q ${n1.x * 6},${n1.y * 6} ${n1.x * 2 + 8},${n1.y * 2 + 5} M ${P(off(knee, n1, w * 0.3))} q ${n1.x * -4},${n1.y * -4} 7,6`} stroke={INK} strokeOpacity={0.28} strokeWidth={2.4} />}
      {!bare && <line x1={hemA.x} y1={hemA.y} x2={foot.x - (u2.x / l2) * 7} y2={foot.y - (u2.y / l2) * 7} stroke={dark} strokeWidth={w + 1.5} />}
      {bare && <line x1={foot.x - (u2.x / l2) * 20} y1={foot.y - (u2.y / l2) * 20} x2={foot.x - (u2.x / l2) * 20} y2={foot.y - (u2.y / l2) * 20} stroke={dark} strokeWidth={1} />}
    </g>
  );
};

// ───────────────────────────── TORSO: fabric, pose-driven folds, collar, wear ─────────────────────────────
export interface TG {
  shL: Pt;
  shR: Pt;
  shY: number;
  hipY: number;
  px: number;
  hw: number;
  midY: number;
  torsoPath: string;
  hx: number;
}
export const TorsoV2: React.FC<{ a: ActorFrame; g: TG; f: number; arms: { h: Hand; sh: Pt; end: Pt }[]; sleeveFull: boolean }> = ({ a, g, arms }) => {
  const { spec } = a;
  const des = designV2(spec);
  const { shL, shR, shY, hipY, px, hw, midY, hx } = g;
  const col = spec.sweater ?? spec.top;
  const fab = des.fabric;
  const rnd = (i: number) => ((hash32(spec.id + i) % 1000) / 1000);
  const clipId = `tv2-${a.id}`;
  const bodyH = hipY - shY;
  const nodes: React.ReactNode[] = [];
  // volume: right-hand core shadow, left rim light
  nodes.push(<path key="core" d={`M ${shR.x + 2},${shY + 4} Q ${shR.x + 10},${midY} ${px + hw + 4},${hipY} L ${px + hw * 0.25},${hipY} Q ${px + hw * 0.55},${midY} ${px + 12},${shY + 10} Z`} fill="#2b1d33" opacity={0.13} />);
  nodes.push(<path key="rim" d={`M ${shL.x},${shY + 6} Q ${shL.x - 6},${midY} ${px - hw + 2},${hipY - 4} L ${px - hw + 14},${hipY - 4} Q ${shL.x + 8},${midY} ${shL.x + 12},${shY + 8} Z`} fill="#fff" opacity={0.12} />);
  // fabric
  if (fab === "khadi")
    for (let i = 0; i < 26; i++) nodes.push(<path key={"k" + i} d={`M ${px - hw + rnd(i) * hw * 2},${shY + 14 + rnd(i + 40) * bodyH * 0.92} l ${6 + rnd(i + 9) * 7},0`} stroke={INK} strokeOpacity={0.13} strokeWidth={1.8} />);
  else if (fab === "cotton")
    for (let i = 0; i < 8; i++) nodes.push(<path key={"c" + i} d={`M ${px - hw + 10 + i * (hw * 2 - 16) / 8},${shY + 12} L ${px - hw + 10 + i * (hw * 2 - 16) / 8 + (i - 4) * 1.4},${hipY}`} stroke="#fff" strokeOpacity={0.07} strokeWidth={2} />);
  else if (fab === "silk" || fab === "brocade") {
    nodes.push(<path key="sheen" d={`M ${px - hw * 0.55},${shY + 6} L ${px - hw * 0.1},${shY + 6} L ${px - hw * 0.55 + 14},${hipY} L ${px - hw * 0.95},${hipY} Z`} fill="#fff" opacity={fab === "silk" ? 0.2 : 0.12} />);
    if (fab === "brocade")
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 6; c++) nodes.push(<path key={`b${r}${c}`} d={`M ${px - hw + 14 + c * 16},${shY + 24 + r * 26 - 7} l 5,7 l -5,7 l -5,-7 Z`} fill="#e3b341" opacity={0.42} />);
  } else if (fab === "denim")
    nodes.push(<path key="den" d={`M ${px - hw + 6},${hipY - 6} H ${px + hw - 6}`} stroke="#e8b45a" strokeWidth={2} strokeDasharray="5 4" />);
  else if (fab === "wool")
    for (let r = 0; r < 7; r++) nodes.push(<path key={"w" + r} d={`M ${px - hw + 6},${shY + 16 + r * (bodyH / 7.6)} q 8,-6 16,0 t 16,0 t 16,0 t 16,0 t 16,0`} stroke={INK} strokeOpacity={0.15} strokeWidth={2.2} fill="none" />);
  else if (fab === "printed")
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 6; c++) nodes.push(<circle key={`p${r}${c}`} cx={px - hw + 14 + c * 16 + (r % 2) * 8} cy={shY + 24 + r * 24} r={2.6} fill={spec.accent} opacity={0.5} />);
  else if (fab === "embroidered")
    nodes.push(
      <g key="emb" stroke={spec.accent} fill="none" strokeWidth={2.6} opacity={0.85}>
        <path d={`M ${px - 30},${shY + 6} Q ${px},${shY + 40} ${px + 30},${shY + 6}`} />
        {[-22, -11, 0, 11, 22].map((x) => (
          <circle key={x} cx={px + x} cy={shY + 12 + (22 - Math.abs(x)) * 0.5} r={2.2} fill="#e3b341" stroke="none" />
        ))}
      </g>
    );
  else if (fab === "uniform")
    nodes.push(
      <g key="un" stroke={INK} strokeWidth={2.4} fill={shade(col.startsWith("#") ? col : "#b8a77a", -14)}>
        <rect x={px + 10} y={shY + 34} width={26} height={28} rx={3} />
        <path d={`M ${px + 10},${shY + 42} H ${px + 36}`} />
        <path d={`M ${shL.x + 6},${shY + 2} q 10,-8 24,-2 M ${shR.x - 6},${shY + 2} q -10,-8 -24,-2`} fill="none" strokeWidth={5} stroke="#6b5f3d" />
      </g>
    );
  // pose-driven folds
  const lean = a.lean;
  const sit = a.sit;
  const bendK = clamp(Math.abs(lean) * 1.6 + sit * 0.5, 0, 1);
  if (bendK > 0.12) {
    const s = lean >= 0 ? 1 : -1;
    for (let i = 0; i < 3; i++)
      nodes.push(<path key={"wf" + i} d={`M ${px - s * hw * 0.78},${hipY - 12 - i * 11} Q ${px},${hipY - 4 - i * 11 + bendK * 8} ${px + s * hw * 0.5},${hipY - 14 - i * 11 + bendK * 4}`} stroke={INK} strokeOpacity={0.22 * bendK + 0.05} strokeWidth={2.4 + i * 0.3} fill="none" strokeLinecap="round" />);
  }
  for (const r of arms) {
    const up = r.sh.y - r.end.y; // hand above shoulder → cloth pulled toward the raised arm
    const reach = Math.hypot(r.end.x - r.sh.x, r.end.y - r.sh.y);
    if (up > -20 || reach > 120) {
      const s = r.sh.x < px ? -1 : 1;
      const k = clamp((up + 20) / 130 + (reach - 120) / 200, 0.25, 1);
      for (let i = 0; i < 3; i++)
        nodes.push(<path key={`af${r.h}${i}`} d={`M ${r.sh.x - s * 6},${shY + 22 + i * 7} Q ${r.sh.x - s * (26 + i * 5)},${shY + 36 + i * 12} ${px - s * (hw * 0.25 - i * 4)},${shY + 54 + i * 16}`} stroke={INK} strokeOpacity={0.2 * k} strokeWidth={2.4} fill="none" strokeLinecap="round" />);
    }
  }
  // breathing: chest highlight lifts slightly
  nodes.push(<ellipse key="chest" cx={px - hw * 0.25} cy={shY + 28 - a.breath * 1.2} rx={hw * 0.42} ry={15} fill="#fff" opacity={0.07 + des.chest * 0.02} />);
  // collar / neckline by outfit family
  const o = spec.outfit;
  if (o === "kurta-pajama" || o === "kurta-jeans" || o === "dhoti-kurta" || o === "sherwani" || o === "panjabi") {
    nodes.push(
      <g key="mand" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round">
        <path d={`M ${hx - 17},${shY - 4} q 8,12 17,13 q 9,-1 17,-13`} fill={mixc(col, 10)} />
        <circle cx={hx} cy={shY + 22} r={2.6} fill={spec.accent} />
        <circle cx={hx} cy={shY + 42} r={2.6} fill={spec.accent} />
      </g>
    );
  } else if (o === "shirt-pant" || o === "uniform-boy" || o === "khaki-uniform" || o === "lungi-shirt") {
    nodes.push(
      <g key="col" stroke={INK} strokeWidth={3} strokeLinejoin="round" fill={mixc(col, 24)}>
        <path d={`M ${hx - 18},${shY - 8} L ${hx - 30},${shY + 14} L ${hx - 6},${shY + 6} Z`} />
        <path d={`M ${hx + 18},${shY - 8} L ${hx + 30},${shY + 14} L ${hx + 6},${shY + 6} Z`} />
      </g>
    );
  }
  // visible wear: repair patch with running stitches + wash-faded hem
  // V5 socioeconomic / garment-condition layer (fabric state is independent of body type, skin, caste or region)
  const cond = a.spec.cond;
  if (cond) {
    const wear = cond.wear ?? 0.4;
    const gs = cond.garment;
    const bandY = (t: number) => shY + (hipY - shY) * t;
    if (gs === "faded" || gs === "everyday" || gs === "school-worn" || gs === "hand-me-down" || gs === "repaired" || gs === "patched" || gs === "work-stained") {
      nodes.push(<rect key="fade" x={px - hw - 6} y={shY} width={hw * 2 + 12} height={(hipY - shY) * 0.5} fill="#fff" opacity={0.05 + wear * 0.22} />);
      nodes.push(<path key="fadeSeam" d={`M ${shL.x + 6},${shY + 6} L ${shR.x - 6},${shY + 6}`} stroke="#fff" strokeWidth={5} opacity={0.12 + wear * 0.2} />);
    }
    if (gs === "repaired" || gs === "patched") {
      const patches: [number, number, number, number, number][] = [[px - hw + 18, bandY(0.78), 22, 19, -22], [px + hw - 46, bandY(0.45), 18, 16, 14]];
      patches.slice(0, gs === "patched" ? 2 : 1).forEach(([x, y, w, h, sh], i) => {
        nodes.push(<rect key={"cp" + i} x={x} y={y} width={w} height={h} rx={2} fill={mixc(col, sh)} stroke={INK} strokeOpacity={0.55} strokeWidth={2} />);
        nodes.push(<rect key={"cps" + i} x={x + 3} y={y + 3} width={w - 6} height={h - 6} fill="none" stroke="#f4efe6" strokeOpacity={0.7} strokeWidth={1.4} strokeDasharray="3 2.4" />);
      });
      nodes.push(<path key="darn" d={`M ${px + 4},${bandY(0.6)} l 8,3 l 8,-3 l 8,3 l 8,-3`} stroke="#f4efe6" strokeOpacity={0.55} strokeWidth={1.8} fill="none" />);
    }
    if (gs === "hand-me-down") {
      nodes.push(<path key="hmd" d={`M ${shL.x - 2},${shY + 22} L ${shL.x + 22},${shY + 30} M ${shR.x + 2},${shY + 22} L ${shR.x - 22},${shY + 30}`} stroke={INK} strokeOpacity={0.4} strokeWidth={3} fill="none" />);
      nodes.push(<path key="hmdf" d={`M ${px - hw + 6},${hipY - 30} q 16,10 32,0 M ${px + hw - 38},${hipY - 22} q 16,10 32,0`} stroke={INK} strokeOpacity={0.3} strokeWidth={3} fill="none" />);
    }
    if (gs === "work-stained") {
      nodes.push(<ellipse key="sw1" cx={px - hw * 0.5} cy={bandY(0.3)} rx={20} ry={12} fill="#3a2a1c" opacity={0.22 + wear * 0.2} />);
      nodes.push(<path key="sw2" d={`M ${px - 10},${bandY(0.62)} q 14,-10 30,2 q 6,14 -14,18 q -20,-2 -16,-20 Z`} fill="#2a2018" opacity={0.28} />);
      nodes.push(<path key="sw3" d={`M ${shL.x + 6},${shY + 40} q 10,10 4,24 M ${shR.x - 6},${shY + 40} q -10,10 -4,24`} stroke="#2a3f55" strokeWidth={9} strokeLinecap="round" opacity={0.2} />);
    }
    if (gs === "dusty") {
      nodes.push(<rect key="dust" x={px - hw - 6} y={bandY(0.45)} width={hw * 2 + 12} height={(hipY - shY) * 0.6} fill="#b79c76" opacity={0.28} />);
      nodes.push(<circle key="d1" cx={px - 20} cy={bandY(0.2)} r={9} fill="#b79c76" opacity={0.25} />);
    }
    if (gs === "school-worn") {
      nodes.push(<path key="ink" d={`M ${px + hw * 0.4},${bandY(0.25)} l 0,-14 l 9,0 l 0,14 Z`} fill="#2d4a8f" opacity={0.6} />);
      nodes.push(<path key="scuff" d={`M ${px - hw + 10},${hipY - 10} H ${px + hw - 10}`} stroke="#8a6f50" strokeWidth={7} opacity={0.22} />);
    }
    if (gs === "festival" || gs === "formal" || gs === "new") {
      nodes.push(<path key="sheen" d={`M ${shL.x + 12},${shY + 8} Q ${px - 14},${bandY(0.45)} ${px - hw + 14},${hipY - 8}`} stroke="#fff" strokeWidth={10} fill="none" opacity={0.16} strokeLinecap="round" />);
      nodes.push(<path key="trim" d={`M ${px - hw + 4},${hipY - 5} H ${px + hw - 4}`} stroke={gs === "festival" ? "#d8b04a" : "#fff"} strokeWidth={gs === "festival" ? 6 : 3} opacity={gs === "festival" ? 0.85 : 0.35} />);
    }
    if (gs === "formal" && a.spec.gender === "m") {
      nodes.push(<path key="lapel" d={`M ${px - 4},${shY + 8} L ${px - 30},${bandY(0.45)} M ${px + 4},${shY + 8} L ${px + 30},${bandY(0.45)}`} stroke={INK} strokeOpacity={0.5} strokeWidth={3.5} fill="none" />);
    }
    if (gs === "uniform") {
      nodes.push(<rect key="id" x={px + hw * 0.35} y={bandY(0.28)} width={18} height={24} rx={2} fill="#fffaf0" stroke={INK} strokeWidth={2.4} />);
      nodes.push(<path key="epl" d={`M ${shL.x},${shY + 3} h 24 M ${shR.x - 24},${shY + 3} h 24`} stroke={a.spec.accent} strokeWidth={7} opacity={0.85} />);
    }
    if ((cond.econ === "affluent" || cond.econ === "risen") && a.spec.gender === "m" && a.spec.age !== "child") {
      nodes.push(<path key="chain" d={`M ${hx - 22},${shY - 4} Q ${hx},${shY + 40} ${hx + 22},${shY - 4}`} stroke="#d8b04a" strokeWidth={4} fill="none" />);
      nodes.push(<circle key="pend" cx={hx} cy={shY + 32} r={5} fill="#d8b04a" stroke={INK} strokeWidth={1.6} />);
    }
  }
  if (des.worn && !cond) {
    nodes.push(
      <g key="patch">
        <rect x={px - hw + 20} y={hipY - 44} width={22} height={19} rx={2} fill={mixc(col, -22)} stroke={INK} strokeOpacity={0.55} strokeWidth={2} />
        <rect x={px - hw + 23} y={hipY - 41} width={16} height={13} fill="none" stroke="#f4efe6" strokeOpacity={0.7} strokeWidth={1.4} strokeDasharray="3 2.4" />
        <path d={`M ${px - hw},${hipY - 8} H ${px + hw}`} stroke="#fff" strokeOpacity={0.22} strokeWidth={9} />
      </g>
    );
  }
  // rain: clinging dark shoulders + drip lines
  if (a.wet > 0.25) {
    nodes.push(<path key="wetsh" d={`M ${shL.x},${shY + 2} L ${shR.x},${shY + 2} L ${shR.x - 4},${shY + 30} L ${shL.x + 4},${shY + 30} Z`} fill="#1f3550" opacity={0.22 * a.wet} />);
    for (let i = 0; i < 4; i++) nodes.push(<path key={"dr" + i} d={`M ${px - hw + 14 + i * 20},${shY + 22} v ${16 + ((i * 13) % 20)}`} stroke="#bfe0f2" strokeOpacity={0.55 * a.wet} strokeWidth={2} strokeLinecap="round" />);
  }
  // shoulder slope (silhouette family): trapezius fill from neck to shoulder points
  const sl = des.shoulder === "sloped" ? 16 : des.shoulder === "narrow" ? 8 : des.shoulder === "broad" ? 2 : 6;
  const nw = 20 * des.neck;
  return (
    <g>
      <clipPath id={clipId}>
        <path d={g.torsoPath} />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>{nodes}</g>
      <path d={`M ${shL.x + 2},${shY + 3} Q ${(shL.x + hx) / 2},${shY - sl} ${hx - nw},${shY - 22} L ${hx + nw},${shY - 22} Q ${(shR.x + hx) / 2},${shY - sl} ${shR.x - 2},${shY + 3} Z`} fill={mixc(col, 0)} />
      <path d={`M ${shL.x + 2},${shY + 3} Q ${(shL.x + hx) / 2},${shY - sl} ${hx - nw},${shY - 22} M ${hx + nw},${shY - 22} Q ${(shR.x + hx) / 2},${shY - sl} ${shR.x - 2},${shY + 3}`} stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
    </g>
  );
};

/** sari pallu: pleated fall from the left shoulder, diagonal across the chest, swinging with gait + a little breeze lag */
export const PalluV2: React.FC<{ a: ActorFrame; g: TG }> = ({ a, g }) => {
  const { spec } = a;
  const { shL, shR, shY, hipY, px, hw } = g;
  const sw = Math.sin(a.walk) * (a.moving ? 7 : 0) + a.breath * 0.8;
  const border = spec.accent;
  const cloth = spec.bottom;
  const hemY = hipY + 40;
  const fall = `M ${shL.x - 8},${shY - 2} L ${shL.x + 30},${shY - 2} L ${shL.x + 42 + sw},${hemY} Q ${shL.x + 22 + sw * 1.4},${hemY + 10} ${shL.x - 4 + sw * 0.6},${hemY - 4} Z`;
  const sash = `M ${shL.x + 6},${shY} L ${shL.x + 38},${shY} L ${px + hw + 4},${hipY - 2} L ${px + hw - 34},${hipY + 2} Z`;
  return (
    <g strokeLinejoin="round">
      <path d={sash} fill={cloth} stroke={INK} strokeWidth={4} />
      <path d={`M ${shL.x + 34},${shY + 2} L ${px + hw},${hipY}`} stroke={border} strokeWidth={9} fill="none" />
      <path d={`M ${shL.x + 16},${shY + 2} L ${px + hw - 18},${hipY}`} stroke="#fff" strokeOpacity={0.15} strokeWidth={5} fill="none" />
      <path d={fall} fill={cloth} stroke={INK} strokeWidth={4} />
      {[0.22, 0.42, 0.62, 0.8].map((k) => (
        <path key={k} d={`M ${shL.x + 2 + k * 30},${shY + 4} Q ${shL.x + 6 + k * 34 + sw * 0.5},${(shY + hemY) / 2} ${shL.x - 2 + k * 40 + sw * 0.9},${hemY - 6}`} stroke={INK} strokeOpacity={0.24} strokeWidth={2.2} fill="none" />
      ))}
      <path d={`M ${shL.x + 40 + sw},${shY + 10} L ${shL.x + 42 + sw},${hemY}`} stroke={border} strokeWidth={8} fill="none" />
      <g fill={border} opacity={0.8}>
        {[0.25, 0.4, 0.55, 0.7].map((k) => (
          <path key={k} d={`M ${shL.x + 18 + sw * k},${shY + (hemY - shY) * k} l 4,-6 l 4,6 l -4,6 Z`} />
        ))}
      </g>
      {/* blouse sleeve edge at the right shoulder */}
      <path d={`M ${shR.x - 14},${shY + 4} q 12,0 14,12`} stroke={INK} strokeOpacity={0.4} strokeWidth={2.4} fill="none" />
    </g>
  );
};

/** dupatta: soft U drape around the neck, one end hanging, one thrown back; swings with gait */
export const DupattaV2: React.FC<{ a: ActorFrame; g: TG }> = ({ a, g }) => {
  const { spec } = a;
  const { shL, shR, shY, hipY, hx } = g;
  const sw = Math.sin(a.walk) * (a.moving ? 8 : 0);
  const c = spec.bottom;
  const b = spec.accent;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={`M ${shL.x},${shY - 2} Q ${hx},${shY + 48} ${shR.x},${shY - 2} L ${shR.x - 4},${shY + 14} Q ${hx},${shY + 66} ${shL.x + 4},${shY + 14} Z`} fill={c} stroke={INK} strokeWidth={4} />
      <path d={`M ${shL.x + 2},${shY + 6} Q ${hx},${shY + 56} ${shR.x - 2},${shY + 6}`} stroke={b} strokeWidth={4} fill="none" strokeDasharray="6 4" />
      <path d={`M ${shL.x - 6},${shY} L ${shL.x + 24},${shY + 6} L ${shL.x + 22 + sw},${hipY + 34} L ${shL.x - 10 + sw * 0.6},${hipY + 30} Z`} fill={c} stroke={INK} strokeWidth={4} />
      <path d={`M ${shL.x - 8 + sw * 0.6},${hipY + 30} L ${shL.x + 22 + sw},${hipY + 34}`} stroke={b} strokeWidth={6} />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M ${shL.x - 8 + sw * 0.6 + i * 8},${hipY + 33} v 9`} stroke={b} strokeWidth={2.4} />
      ))}
      <path d={`M ${shL.x + 6},${shY + 10} Q ${shL.x + 8 + sw * 0.4},${(shY + hipY) / 2} ${shL.x + 4 + sw * 0.8},${hipY + 24}`} stroke={INK} strokeOpacity={0.22} strokeWidth={2.2} fill="none" />
    </g>
  );
};

// ───────────────────────────── SKIRT / LOWER-GARMENT FOLDS (inside the existing garment clip) ─────────────────────────────
export const GarmentFoldsV2: React.FC<{ a: ActorFrame; wL: Pt; wR: Pt; hemL: Pt; hemR: Pt; outfit: string }> = ({ a, wL, wR, hemL, hemR, outfit }) => {
  const des = designV2(a.spec);
  const sw = Math.sin(a.walk) * (a.moving ? 1 : 0);
  const n = outfit === "saree-nivi" || outfit === "saree" ? 7 : outfit === "lehenga" ? 9 : outfit === "dhoti-kurta" ? 5 : 4;
  const sit = a.sit;
  const out: React.ReactNode[] = [];
  const mix = (p: Pt, q: Pt, t: number): Pt => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const top = mix(wL, wR, 0.3 + t * 0.4);
    const bot = mix(hemL, hemR, t);
    const mid = mix(top, bot, 0.5);
    const lag = sw * (6 + (i % 3) * 2) * (0.4 + t);
    out.push(<path key={i} d={`M ${P(top)} Q ${mid.x + lag + (t - 0.5) * 10},${mid.y} ${bot.x + lag * 1.6},${bot.y - 2}`} stroke={INK} strokeOpacity={0.2 + (i % 2) * 0.06} strokeWidth={2.4} fill="none" strokeLinecap="round" />);
  }
  // lit side: broad soft highlight fold
  const a0 = mix(wL, wR, 0.22);
  const b0 = mix(hemL, hemR, 0.2);
  out.push(<path key="hi" d={`M ${P(a0)} Q ${(a0.x + b0.x) / 2 + sw * 4},${(a0.y + b0.y) / 2} ${P(b0)}`} stroke="#fff" strokeOpacity={des.fabric === "silk" ? 0.3 : 0.14} strokeWidth={9} fill="none" strokeLinecap="round" />);
  const b1 = mix(hemL, hemR, 0.86);
  const a1 = mix(wL, wR, 0.84);
  out.push(<path key="sh" d={`M ${P(a1)} Q ${(a1.x + b1.x) / 2 + sw * 3},${(a1.y + b1.y) / 2} ${P(b1)}`} stroke="#2b1d33" strokeOpacity={0.14} strokeWidth={12} fill="none" strokeLinecap="round" />);
  if (sit > 0.4) {
    const k = mix(wL, hemL, 0.5);
    for (let i = 0; i < 3; i++) out.push(<path key={"s" + i} d={`M ${k.x + i * 14},${k.y - 12 + i * 3} q 10,8 22,2`} stroke={INK} strokeOpacity={0.24 * sit} strokeWidth={2.4} fill="none" strokeLinecap="round" />);
  }
  if (des.fabric === "silk") out.push(<path key="zari" d={`M ${P(mix(hemL, wL, 0.12))} L ${P(mix(hemR, wR, 0.12))}`} stroke="#e3b341" strokeWidth={3} />);
  return <g>{out}</g>;
};

// ───────────────────────────── FACE SCULPTING (head local coords: ellipse rx100 ry106) ─────────────────────────────
const JAW_PATCH: Record<string, string> = {
  square: "M -84,56 C -92,78 -88,100 -66,108 L -34,114 Q 0,118 34,114 L 66,108 C 88,100 92,78 84,56 Z",
  pointed: "M -80,60 C -78,86 -48,106 -16,120 Q 0,128 16,120 C 48,106 78,86 80,60 Z",
  heart: "M -82,58 C -76,86 -52,106 -20,118 Q 0,124 20,118 C 52,106 76,86 82,58 Z",
  broad: "M -90,52 C -100,84 -86,106 -58,110 Q 0,120 58,110 C 86,106 100,84 90,52 Z",
  soft: "M -86,58 C -98,92 -70,114 0,116 C 70,114 98,92 86,58 Z",
};
export const FaceV2: React.FC<{ a: ActorFrame; fx: number; fy: number; part: "jaw" | "rest" }> = ({ a, fx, fy, part }) => {
  const { spec } = a;
  const des = designV2(spec);
  const skin = spec.skin;
  const dark = mixc(skin, -38);
  const covered = spec.hair === "hijab" || spec.hair === "ghomta";
  const hasBeard = spec.beard === "beard" || spec.beard === "stubble";
  const nodes: React.ReactNode[] = [];
  // jaw silhouette patch (skipped under a full beard)
  const jp = JAW_PATCH[des.jaw];
  const clipTop = `fv2-${a.id}`;
  if (part === "jaw") {
    if (!jp || hasBeard) return null;
    return (
      <g>
        <path d={jp} fill={skin} />
        <path d={jp.replace(/ Z$/, "")} fill="none" stroke={INK} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
      </g>
    );
  }
  if (false) {
    nodes.push(
      <g key="jaw">
        <path d={jp} fill={skin} />
        <path d={jp.replace(/ Z$/, "")} fill="none" stroke={INK} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
      </g>
    );
  }
  // cheek volume + soft cheek-bone light
  nodes.push(<ellipse key="chk1" cx={-56 + fx * 0.2} cy={44 + fy * 0.2} rx={26 + des.head % 3 * 3} ry={20} fill={dark} opacity={0.16} />);
  nodes.push(<ellipse key="chk2" cx={60 + fx * 0.2} cy={44 + fy * 0.2} rx={26 + des.head % 3 * 3} ry={20} fill={dark} opacity={0.2} />);
  nodes.push(<ellipse key="fh" cx={-24 + fx * 0.5} cy={-70} rx={34} ry={12} fill="#fff" opacity={0.12} />);
  // nose shading + under-chin shadow
  nodes.push(<path key="nsh" d={`M ${4 + fx * 0.6},14 Q ${14 + fx * 0.6},34 ${6 + fx * 0.6},40`} stroke={dark} strokeOpacity={0.25} strokeWidth={4} fill="none" strokeLinecap="round" />);
  // eyelid construction (shape family) – drawn over the eye discs, clipped to them
  const eyes = [-1, 1].map((s) => {
    const id = `${clipTop}-e${s}`;
    const t = des.eye;
    const cover = t === 1 ? 5 : t === 3 ? 8 : t === 4 ? 10 : t === 5 ? 3 : 0;
    const tilt = t === 2 ? -s * 5 : t === 4 ? -s * 7 : 0;
    const open = 22;
    return (
      <g key={s} transform={`translate(${s * 40 + fx},${-2 + fy}) rotate(${tilt})`}>
        <clipPath id={id}>
          <ellipse rx={19} ry={22} />
        </clipPath>
        <g clipPath={`url(#${id})`}>
          {cover > 0 && <path d={`M -24,-30 L 24,-30 L 24,${-open + cover + 6} Q 0,${-open + cover - 4 + (t === 3 ? 6 : 0)} -24,${-open + cover + 6} Z`} fill={skin} />}
          {t === 5 && <path d={`M -22,-8 Q 0,-18 22,-8`} stroke={INK} strokeOpacity={0.0} strokeWidth={1} fill="none" />}
        </g>
        {cover > 0 && <path d={`M -19,${-open + cover + 5} Q 0,${-open + cover - 3 + (t === 3 ? 6 : 0)} 19,${-open + cover + 5}`} stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />}
        {/* upper-lid crease */}
        {(t === 0 || t === 1 || t === 2) && <path d={`M -17,${-open - 3 + des.creaseDepth * 2} Q 0,${-open - 11 - des.creaseDepth * 3} 17,${-open - 3 + des.creaseDepth * 2}`} stroke={INK} strokeOpacity={0.45} strokeWidth={2.6} fill="none" strokeLinecap="round" />}
        {/* under-eye: bag for tired/elder faces */}
        {(spec.age === "elder" || a.emo === "tired" || a.emo === "sad") && <path d={`M -15,${open + 6} Q 0,${open + 14} 15,${open + 6}`} stroke={INK} strokeOpacity={0.3} strokeWidth={2.4} fill="none" strokeLinecap="round" />}
      </g>
    );
  });
  // smile / laugh lines follow the expression
  const sm = clamp(a.fc.smile, 0, 1);
  if (sm > 0.35 || spec.age === "elder")
    nodes.push(<path key="nl" d={`M ${-46 + fx},58 q -8,${14 + sm * 6} 4,30 M ${46 + fx},58 q 8,${14 + sm * 6} -4,30`} stroke={INK} strokeOpacity={0.14 + sm * 0.22} strokeWidth={2.6} fill="none" strokeLinecap="round" />);
  // forehead lines when the brows rise / knit
  const br = -(a.fc.browLy + a.fc.browRy) / 2;
  if (br > 3 || a.emo === "worried" || a.emo === "surprised") nodes.push(<path key="fl" d={`M ${-38 + fx},-82 Q ${fx},${-90 - br * 0.4} ${38 + fx},-82 M ${-28 + fx},-72 Q ${fx},${-78 - br * 0.3} ${28 + fx},-72`} stroke={INK} strokeOpacity={0.2} strokeWidth={2.4} fill="none" strokeLinecap="round" />);
  // ear construction (inner-ear lines)
  if (!covered)
    for (const s of [-1, 1])
      nodes.push(<path key={"ear" + s} d={`M ${s * 100},4 q ${s * 5},8 ${-s * 1},18 M ${s * 99},0 q ${s * 9},4 ${s * 6},14`} stroke={INK} strokeOpacity={0.4} strokeWidth={2.4} fill="none" strokeLinecap="round" />);
  return <g>{nodes}{eyes}</g>;
};

export const HairSheenV2: React.FC<{ a: ActorFrame }> = ({ a }) => {
  const { spec } = a;
  if (spec.hair === "bald" || spec.hair === "hijab" || spec.hair === "ghomta" || spec.hair === "pagri" || spec.hair === "gamchha-head" || spec.hair === "tupi" || spec.hair === "dupatta") return null;
  const grey = spec.age === "elder" || (spec.age === "adult" && hash32(spec.id) % 4 === 0);
  return (
    <g>
      <path d="M -62,-86 Q -24,-110 30,-96" stroke="#fff" strokeOpacity={0.26} strokeWidth={9} fill="none" strokeLinecap="round" />
      {grey && (
        <g stroke="#d6d2d8" strokeOpacity={spec.age === "elder" ? 0.85 : 0.5} strokeWidth={3} strokeLinecap="round" fill="none">
          <path d="M -90,-30 q 6,-20 14,-34 M -86,-18 q 4,-14 10,-24 M 90,-30 q -6,-20 -14,-34 M 86,-18 q -4,-14 -10,-24" />
        </g>
      )}
    </g>
  );
};

export const NeckV2: React.FC<{ a: ActorFrame; hx: number; shY: number; k?: number }> = ({ a, hx, shY, k = 1 }) => {
  const des = designV2(a.spec);
  const skin = a.spec.skin;
  const w = 18 * des.neck * k;
  return (
    <g>
      <rect x={hx - w} y={shY - 30} width={w * 2} height={40} fill={skin} stroke={INK} strokeWidth={4} />
      <path d={`M ${hx - w + 2},${shY - 12} Q ${hx},${shY - 2} ${hx + w - 2},${shY - 12} L ${hx + w - 2},${shY - 30} L ${hx - w + 2},${shY - 30} Z`} fill={mixc(skin, -40)} opacity={0.35} />
      {a.spec.gender === "m" && a.spec.age !== "child" && <path d={`M ${hx - 3},${shY - 10} q 3,4 6,0`} stroke={INK} strokeOpacity={0.35} strokeWidth={2.2} fill="none" />}
      {a.spec.mangalsutra && <path d={`M ${hx - w + 1},${shY - 2} Q ${hx},${shY + 52} ${hx + w - 1},${shY - 2}`} stroke="#2a1f2f" strokeWidth={2.4} fill="none" strokeDasharray="1.5 2.5" />}
    </g>
  );
};
