import type { ActorFrame, FrameData } from "./perform";
import type { Pt } from "./types";
import type { Timeline } from "./timeline";
import { faceShiftX, headXY, solveArms } from "./rig";
import { FACE_SCALE } from "./indiaArt";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  FACE-SAFE GEOMETRY  (single source of truth)
//  One function — faceRegion()/faceRegions() — derives, from the SAME transform chain CharacterView uses to draw the head,
//  the regions that every subsystem (face-safe compositor, bubble layout, camera framing, QA) must agree on.
//  All ellipses are in HEAD-LOCAL units (already multiplied by the character's FACE_SCALE); `transform` maps head-local →
//  the world/scene space the actor is drawn in. Never hand-author a second set of face rectangles elsewhere.
// ═════════════════════════════════════════════════════════════════════════════════════════
export interface Ell {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}
export type FaceImportance = "speaking" | "listening" | "featured" | "background";
export interface FaceRegion {
  id: string;
  importance: FaceImportance;
  /** how strongly effects must stay out of the face: 1 = fully protected, 0 = unprotected */
  strength: number;
  /** SVG transform: head-local → world (the same chain CharacterView draws the head with, incl. V3 posture transforms) */
  transform: string;
  /** whole head silhouette (hair/ears included), the wider safety region */
  head: Ell;
  /** eyes → chin feature zone: eyes, brows, nose, mouth */
  face: Ell;
  /** eye-line band */
  eyes: Ell;
  /** lip-sync region */
  mouth: Ell;
  /** world-space approximation (centre + radius) for layout / framing code */
  world: { cx: number; cy: number; r: number };
  /** authored reason when a hand/prop deliberately covers the face (e.g. "phone-call"), else null */
  intentional: string | null;
}

/** V3 genre posture transform (lying / crawling / apparition drift) — shared with CharacterView */
export function afxTransform(a: ActorFrame): string {
  const x = a.afx;
  if (!x.any) return "";
  const pivX = a.x + a.px * a.s;
  const pivY = a.y - a.P * a.s;
  const lying = x.crawl > 0.05 ? 0 : Math.min(1, Math.abs(x.rot) / 90);
  const drop = lying * Math.max(0, a.P - 30);
  return `translate(${x.dx * a.s},${(x.dy + drop) * a.s}) rotate(${x.rot} ${pivX} ${pivY})`;
}

/** head-local point → world, using the exact same matrix chain as the renderer */
export function headToWorld(a: ActorFrame, p: Pt): Pt {
  const { hx, hy } = headXY(a);
  const r = (a.tilt * Math.PI) / 180;
  const dx = p.x;
  const dy = p.y - 100; // rotate(tilt, 0, 100)
  const rx = dx * Math.cos(r) - dy * Math.sin(r);
  const ry = dx * Math.sin(r) + dy * Math.cos(r) + 100;
  let q = { x: a.x + (hx + rx * a.d.head) * a.s, y: a.y + (hy + ry * a.d.head) * a.s };
  const x = a.afx;
  if (x.any) {
    const lying = x.crawl > 0.05 ? 0 : Math.min(1, Math.abs(x.rot) / 90);
    const drop = lying * Math.max(0, a.P - 30);
    const pivX = a.x + a.px * a.s;
    const pivY = a.y - a.P * a.s;
    const th = (x.rot * Math.PI) / 180;
    const ox = q.x - pivX;
    const oy = q.y - pivY;
    q = { x: pivX + ox * Math.cos(th) - oy * Math.sin(th) + x.dx * a.s, y: pivY + ox * Math.sin(th) + oy * Math.cos(th) + (x.dy + drop) * a.s };
  }
  return q;
}

/** is world point p inside head-local ellipse e of actor a?  (QA + layout code) */
export function inEllipse(a: ActorFrame, e: Ell, p: Pt): boolean {
  const o = headToWorld(a, { x: e.cx, y: e.cy });
  const ux = headToWorld(a, { x: e.cx + 1, y: e.cy });
  const uy = headToWorld(a, { x: e.cx, y: e.cy + 1 });
  const m11 = ux.x - o.x, m21 = ux.y - o.y, m12 = uy.x - o.x, m22 = uy.y - o.y;
  const det = m11 * m22 - m12 * m21 || 1e-9;
  const dx = p.x - o.x, dy = p.y - o.y;
  const lx = (m22 * dx - m12 * dy) / det;
  const ly = (-m21 * dx + m11 * dy) / det;
  return (lx * lx) / (e.rx * e.rx) + (ly * ly) / (e.ry * e.ry) <= 1;
}

function importanceOf(tl: Timeline, a: ActorFrame, f: number): FaceImportance {
  let other = false;
  for (const l of tl.lines) {
    if (f < l.start - 4 || f > l.end + 8) continue;
    if (l.who === a.id) return "speaking";
    other = true;
  }
  if (other) return "listening";
  return a.s < 0.55 ? "background" : "featured";
}
const STRENGTH: Record<FaceImportance, number> = { speaking: 1, listening: 1, featured: 0.85, background: 0.45 };

/** reason a hand/prop is allowed to touch this face right now (null → any overlap is a defect) */
function intentionalReason(a: ActorFrame): string | null {
  if (a.holds.some((h) => h.kind === "phone")) return "phone-call";
  if (a.task && (a.task as { kind: string }).kind === "wipe") return "wipe";
  if (a.afx.any && a.afx.rot !== 0) return "posture";
  return null;
}

export function faceRegion(tl: Timeline, a: ActorFrame, f: number): FaceRegion {
  const { hx, hy } = headXY(a);
  const fsc = FACE_SCALE[a.spec.face ?? "oval"];
  const fx = faceShiftX(a.turn, a.spec) * fsc.x;
  const fy = a.eye.y * 8;
  const hair = a.spec.hair === "hijab" || a.spec.hair === "ghomta" ? 1.14 : a.spec.hair === "bun" || a.spec.hair === "tupi" || a.spec.hair === "pagri" ? 1.1 : 1.02;
  const head: Ell = { cx: 0, cy: -6 * fsc.y, rx: 108 * fsc.x * hair, ry: 112 * fsc.y * hair };
  const face: Ell = { cx: fx * 0.8, cy: 22 * fsc.y, rx: 86 * fsc.x, ry: 92 * fsc.y };
  const eyes: Ell = { cx: fx, cy: -2 * fsc.y, rx: 74 * fsc.x, ry: 30 * fsc.y };
  const mouth: Ell = { cx: fx, cy: (66 + fy) * fsc.y, rx: 38 * fsc.x, ry: 20 * fsc.y };
  const afx = afxTransform(a);
  const transform = `${afx ? afx + " " : ""}translate(${a.x},${a.y}) scale(${a.s}) translate(${hx},${hy}) scale(${a.d.head}) rotate(${a.tilt},0,100)`;
  const c = headToWorld(a, { x: 0, y: 0 });
  const imp = importanceOf(tl, a, f);
  return { id: a.id, importance: imp, strength: STRENGTH[imp], transform, head, face, eyes, mouth, world: { cx: c.x, cy: c.y, r: 108 * a.s * a.d.head }, intentional: intentionalReason(a) };
}

/** all visible faces of a frame, in world space */
export function faceRegions(tl: Timeline, fd: FrameData, f: number = fd.f): FaceRegion[] {
  return fd.actors.filter((a) => a.visible).map((a) => faceRegion(tl, a, f));
}

/** world-space AABB of the head silhouette — for face-aware camera framing and bubble placement */
export function headBox(r: FaceRegion): { x0: number; y0: number; x1: number; y1: number } {
  return { x0: r.world.cx - r.world.r, y0: r.world.cy - r.world.r * 1.06, x1: r.world.cx + r.world.r, y1: r.world.cy + r.world.r * 1.05 };
}

/** world positions of both wrists of an actor (same IK the renderer uses) */
export function handPoints(a: ActorFrame): { L: Pt; R: Pt } {
  const sol = solveArms(a);
  return {
    L: { x: a.x + sol.L.end.x * a.s, y: a.y + sol.L.end.y * a.s },
    R: { x: a.x + sol.R.end.x * a.s, y: a.y + sol.R.end.y * a.s },
  };
}
