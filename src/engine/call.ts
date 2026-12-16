import type { Pt, Rect, SceneDef, SceneId } from "./types";
import type { Timeline } from "./timeline";
import type { ActorFrame } from "./perform";
import { geo } from "./perform";
import { SCENES } from "./scenes";
import { depthScale } from "./skeleton";
import { clamp, easeInOut } from "./math";
import { faceRegion, headBox } from "./face";
import { H, W } from "./consts";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  PRODUCTION PHONE-CALL COMPOSITION MODEL
//  A story may carry `call: CallSpec`. The compiler is unchanged: both participants are compiled into ONE timeline (so dialogue timing,
//  lip-sync and audio stay on a single frame clock), and at render time each participant is RE-HOSTED into the scene of his / her own
//  panel (offset + depth-scale remap of the very same ActorFrame). Both panels therefore show the SAME global frame.
//  This file is pure data + geometry (no React) so the renderer, the QA suite and the exporter all call the same functions.
// ═════════════════════════════════════════════════════════════════════════════════════════
export type CallLayoutKind =
  | "split-v" // equal vertical split (two locations, equal importance)
  | "split-h" // equal horizontal split (height / space contrast)
  | "split-divider" // vertical split with a story-motivated divider (wall, rain seam, railway…)
  | "split-unequal" // one participant dominant, the other still fully visible
  | "pip" // picture-in-picture: one location main, the other in a framed inset
  | "video" // video-call UI: both faces inside believable device panels
  | "two-shot" // shared location: both actors in one frame, no split
  | "ots" // shared location: over-the-shoulder
  | "reaction-two-shot"; // shared location: keeps the silent listener's reaction in frame

export type DividerStyle = "none" | "wall" | "rain" | "rail" | "door" | "window" | "city-gap";

export interface CallPanelSpec {
  /** actor role id(s) living in this panel */
  who: string[];
  /** the independent location this panel shows */
  scene: SceneId;
  /** where the participant stands in that location: a spot / point id of the scene, or a point. Omitted → native position */
  at?: string | Pt;
}
export interface CallSpec {
  id: string;
  layout: CallLayoutKind;
  /** caller (dials, speaks first) */
  a: CallPanelSpec;
  /** receiver (answers) */
  b: CallPanelSpec;
  divider?: DividerStyle;
  dominant?: "a" | "b";
  /** frames of ringing before the first line (default 70) */
  ring?: number;
  /** frames the panels stay open after hang-up for the post-call reaction (default 84) */
  post?: number;
  /** layout switches at a given spoken-line index (0 = first call line) */
  changes?: { line: number; layout: CallLayoutKind }[];
  /** motivated temporary solo insert on one line (allowed only briefly; the other participant stays visible as a PIP) */
  inserts?: { line: number; who: "a" | "b" }[];
}

export interface CallSession {
  spec: CallSpec;
  ids: { a: string[]; b: string[] };
  primary: SceneId;
  f0: number; // ring starts, panels open
  answer: number; // receiver picks up
  first: number;
  last: number;
  hangup: number; // phone leaves the ear
  close: number; // panels begin collapsing to the main story
  closeEnd: number;
  /** at least one participant lives in another location than the story's main scene */
  multi: boolean;
  /** the side that dials (= whoever speaks first) */
  caller: "a" | "b";
  lines: { id: number; who: string; start: number; end: number; idx: number }[];
}

const ramp = (f: number, a: number, b: number) => easeInOut(clamp((f - a) / Math.max(1, b - a), 0, 1));
const cache = new WeakMap<Timeline, CallSession | null>();
export function callSessionOf(tl: Timeline): CallSession | null {
  if (cache.has(tl)) return cache.get(tl) ?? null;
  const spec = tl.story.call;
  let out: CallSession | null = null;
  if (spec) {
    const ids = { a: spec.a.who, b: spec.b.who };
    const all = new Set([...ids.a, ...ids.b]);
    const lines = tl.lines.filter((l) => all.has(l.who)).map((l, idx) => ({ id: l.id, who: l.who, start: l.start, end: l.end, idx }));
    if (lines.length) {
      const first = lines[0].start;
      const last = Math.max(...lines.map((l) => l.end));
      const f0 = Math.max(0, first - (spec.ring ?? 70));
      const hangup = last + 26;
      const post = spec.post ?? 84;
      out = {
        spec,
        ids,
        primary: tl.scene.id,
        f0,
        answer: Math.max(f0 + 30, first - 22),
        first,
        last,
        hangup,
        close: Math.min(tl.duration - 20, hangup + post),
        closeEnd: Math.min(tl.duration - 4, hangup + post + 22),
        multi: spec.a.scene !== tl.scene.id || spec.b.scene !== tl.scene.id,
        caller: ids.a.includes(lines[0].who) ? "a" : "b",
        lines,
      };
    }
  }
  cache.set(tl, out);
  return out;
}

/** 0..1 — how far the phone of `id` is raised to the ear (caller: dials at ring start; receiver: answers; both lower at hang-up) */
export function phoneUp(tl: Timeline, id: string, f: number): number {
  const s = callSessionOf(tl);
  if (!s) return 1;
  const side = s.ids.a.includes(id) ? "a" : s.ids.b.includes(id) ? "b" : null;
  if (!side) return 1;
  const caller = side === s.caller;
  const up = caller ? ramp(f, s.f0 + 6, s.f0 + 34) : ramp(f, s.answer - 8, s.answer + 18);
  const down = 1 - ramp(f, s.hangup, s.hangup + 24);
  return up * down;
}

/** emphasis 0..1 of each side: smooth windows around that side's lines (panel highlight / subtle push, never a crop-away) */
export function speakerEmphasis(_tl: Timeline, s: CallSession, f: number): { a: number; b: number; speaker: "a" | "b" | null } {
  let a = 0, b = 0;
  for (const l of s.lines) {
    const v = ramp(f, l.start - 8, l.start + 4) * (1 - ramp(f, l.end + 4, l.end + 22));
    if (v <= 0) continue;
    if (s.ids.a.includes(l.who)) a = Math.max(a, v);
    else b = Math.max(b, v);
  }
  return { a, b, speaker: a > b + 0.02 ? "a" : b > a + 0.02 ? "b" : null };
}

export const isSharedLayout = (k: CallLayoutKind) => k === "two-shot" || k === "ots" || k === "reaction-two-shot";

/** layout in force at frame f (scheduled changes + brief solo inserts) */
export function layoutAt(s: CallSession, f: number): { kind: CallLayoutKind; insert: "a" | "b" | null } {
  let kind = s.spec.layout;
  const idxAt = (() => {
    let k = -1;
    for (const l of s.lines) if (f >= l.start - 6) k = l.idx;
    return k;
  })();
  for (const c of s.spec.changes ?? []) if (idxAt >= c.line) kind = c.layout;
  let insert: "a" | "b" | null = null;
  for (const ins of s.spec.inserts ?? []) {
    const l = s.lines.find((x) => x.idx === ins.line);
    if (l && f >= l.start - 4 && f <= l.end + 8) insert = ins.who;
  }
  return { kind, insert };
}

export interface PanelGeo {
  key: "a" | "b";
  who: string[];
  scene: SceneDef;
  rect: Rect;
  /** device frame (video call) / inset frame (pip) */
  frame: "none" | "device" | "inset";
  emph: number;
  /** panel is the dominant one (pip main, unequal dominant, insert) */
  main: boolean;
  /** which panel is drawn on top (pip inset) */
  z: number;
}
export interface CallGeo {
  kind: CallLayoutKind;
  open: number;
  panels: PanelGeo[];
  divider: { rect: Rect; style: DividerStyle } | null;
  speaker: "a" | "b" | null;
  insert: "a" | "b" | null;
}

const lerpRect = (r0: Rect, r1: Rect, u: number): Rect => ({ x: r0.x + (r1.x - r0.x) * u, y: r0.y + (r1.y - r0.y) * u, w: r0.w + (r1.w - r0.w) * u, h: r0.h + (r1.h - r0.h) * u });

/** panel rectangles for a SPLIT-family layout at frame f (screen space, 1920×1080) */
export function callGeo(tl: Timeline, s: CallSession, f: number): CallGeo | null {
  const open = ramp(f, s.f0, s.f0 + 20) * (1 - ramp(f, s.close, s.closeEnd));
  if (open <= 0.001) return null;
  const { kind, insert } = layoutAt(s, f);
  if (isSharedLayout(kind)) return null;
  const em = speakerEmphasis(tl, s, f);
  const sa = SCENES[s.spec.a.scene];
  const sb = SCENES[s.spec.b.scene];
  const dom = s.spec.dominant ?? "a";
  let ra: Rect, rb: Rect;
  let divider: CallGeo["divider"] = null;
  let fa: PanelGeo["frame"] = "none", fb: PanelGeo["frame"] = "none";
  let za = 0, zb = 0;
  const style: DividerStyle = s.spec.divider ?? "none";
  const mainA = dom === "a";
  let eff = kind;
  if (insert) eff = "pip";
  if (eff === "split-h") {
    const g = 8;
    ra = { x: 0, y: 0, w: W, h: (H - g) / 2 };
    rb = { x: 0, y: (H + g) / 2, w: W, h: (H - g) / 2 };
    divider = { rect: { x: 0, y: ra.h, w: W, h: g }, style: "none" };
  } else if (eff === "split-divider") {
    const g = style === "none" ? 10 : style === "rail" || style === "city-gap" ? 56 : 44;
    ra = { x: 0, y: 0, w: (W - g) / 2, h: H };
    rb = { x: (W + g) / 2, y: 0, w: (W - g) / 2, h: H };
    divider = { rect: { x: ra.w, y: 0, w: g, h: H }, style };
  } else if (eff === "split-unequal") {
    const g = 8;
    const wm = 1180;
    const wa = mainA ? wm : W - g - wm;
    ra = { x: 0, y: 0, w: wa, h: H };
    rb = { x: wa + g, y: 0, w: W - g - wa, h: H };
    divider = { rect: { x: wa, y: 0, w: g, h: H }, style: "none" };
  } else if (eff === "pip") {
    const main = insert ? insert === "a" : mainA;
    const full: Rect = { x: 0, y: 0, w: W, h: H };
    const inset: Rect = { x: W - 590, y: 42, w: 548, h: 308 };
    ra = main ? full : inset;
    rb = main ? inset : full;
    fa = main ? "none" : "inset";
    fb = main ? "inset" : "none";
    za = main ? 0 : 1;
    zb = main ? 1 : 0;
  } else if (eff === "video") {
    const dw = 780, dh = 900, y = 92;
    ra = { x: 150, y, w: dw, h: dh };
    rb = { x: W - 150 - dw, y, w: dw, h: dh };
    fa = fb = "device";
  } else {
    const g = 8;
    ra = { x: 0, y: 0, w: (W - g) / 2, h: H };
    rb = { x: (W + g) / 2, y: 0, w: (W - g) / 2, h: H };
    divider = { rect: { x: ra.w, y: 0, w: g, h: H }, style: "none" };
  }
  // opening / closing: A grows out of the main story frame, B slides in from its edge
  const full: Rect = { x: 0, y: 0, w: W, h: H };
  const e = open;
  const startB: Rect = eff === "split-h" ? { x: 0, y: H, w: W, h: 0 } : { x: W, y: 0, w: 0, h: H };
  const rA = lerpRect(full, ra, e);
  const rB = lerpRect(startB, rb, e);
  const dv = divider ? { ...divider, rect: lerpRect(eff === "split-h" ? { x: 0, y: H, w: W, h: 0 } : { x: W, y: 0, w: 0, h: H }, divider.rect, e) } : null;
  return {
    kind: eff,
    open,
    divider: dv,
    speaker: em.speaker,
    insert,
    panels: [
      { key: "a", who: s.ids.a, scene: sa, rect: rA, frame: fa, emph: em.a, main: eff === "pip" ? fa === "none" : eff === "split-unequal" ? mainA : false, z: za },
      { key: "b", who: s.ids.b, scene: sb, rect: rB, frame: fb, emph: em.b, main: eff === "pip" ? fb === "none" : eff === "split-unequal" ? !mainA : false, z: zb },
    ],
  };
}

// ───────────────────────── participants → panel scene (re-hosting) ─────────────────────────
function anchorIn(scene: SceneDef, at?: string | Pt): Pt | null {
  if (!at) return null;
  if (typeof at !== "string") return at;
  const sp = scene.spots.find((x) => x.id === at);
  if (sp) return { x: sp.x, y: sp.y };
  return scene.points[at] ?? null;
}

/** the participants of one panel, relocated into that panel's own location. Same frame, same pose, same lip-sync — different world. */
export function panelActors(tl: Timeline, s: CallSession, key: "a" | "b", all: ActorFrame[], f0ref: number = s.f0): ActorFrame[] {
  const p = key === "a" ? s.spec.a : s.spec.b;
  const scene = SCENES[p.scene];
  const mine = all.filter((a) => p.who.includes(a.id) && a.visible);
  const anchor = anchorIn(scene, p.at);
  if (!anchor || !mine.length) return mine;
  const ref = geo(tl, p.who[0], f0ref);
  const off = { x: anchor.x - ref.x, y: anchor.y - ref.y };
  return mine.map((a) => {
    const y = a.y + off.y;
    const k = depthScale(scene, y) / depthScale(tl.scene, a.y);
    return { ...a, x: a.x + off.x, y, s: a.s * k };
  });
}

export interface PanelCam {
  cx: number;
  cy: number;
  z: number;
}
/**
 * FACE-AWARE panel camera: frames the participant from above the head to about the hips, head on the upper third, with nose-room towards
 * the divider (eye-line). Clamped to the world, then verified so the head always stays inside the safe margin.
 */
export function panelCam(tl: Timeline, actors: ActorFrame[], f: number, rect: Rect, side: "a" | "b" | "solo", emph: number): PanelCam {
  const a0 = actors[0];
  if (!a0) return { cx: 960, cy: 540, z: 1 };
  const r = faceRegion(tl, a0, f);
  const hb = headBox(r);
  const feet = a0.y;
  const top = hb.y0;
  const bodyH = Math.max(160, feet - top);
  const portrait = rect.h >= rect.w * 0.95;
  const device = rect.w < 900 && rect.h < 960 && rect.h > rect.w;
  const showFrac = portrait ? 0.96 : 0.74;
  let z = (rect.h * (portrait ? 0.84 : 0.8)) / (bodyH * showFrac);
  z = Math.min(z, (rect.w * 0.78) / Math.max(120, (hb.x1 - hb.x0) * 2.35));
  z = clamp(z, 0.95, 2.6) * (device ? 0.8 : 1) * (1 + 0.035 * emph);
  const dir = side === "a" ? 1 : side === "b" ? -1 : 0; // nose-room: the face sits slightly AWAY from the divider
  const faceX = rect.w * (0.5 - dir * 0.06);
  const faceY = rect.h * (device ? 0.5 : portrait ? 0.33 : 0.36);
  let cx = r.world.cx - (faceX - rect.w / 2) / z;
  let cy = r.world.cy - (faceY - rect.h / 2) / z;
  // keep inside the painted world, but never at the price of pushing the head out of its panel
  const hw = rect.w / (2 * z), hh = rect.h / (2 * z);
  const lo = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : clamp(v, a, b));
  cx = lo(cx, hw - 60, 1920 - hw + 60);
  cy = lo(cy, hh - 30, 1080 - hh + 60);
  // head margin check
  const m = 0.07;
  const px = (v: number) => (v - cx) * z + rect.w / 2;
  const py = (v: number) => (v - cy) * z + rect.h / 2;
  if (px(hb.x0) < rect.w * m) cx -= (rect.w * m - px(hb.x0)) / z;
  if (px(hb.x1) > rect.w * (1 - m)) cx += (px(hb.x1) - rect.w * (1 - m)) / z;
  if (py(hb.y0) < rect.h * 0.06) cy -= (rect.h * 0.06 - py(hb.y0)) / z;
  return { cx, cy, z };
}

/** shared-location call camera (two-shot / reaction two-shot / ots): contains BOTH heads (+ hands holding the phones) with margins */
export function sharedCallCam(tl: Timeline, s: CallSession, f: number, all: ActorFrame[], kind: CallLayoutKind): PanelCam {
  const ids = [...s.ids.a, ...s.ids.b];
  const act = all.filter((a) => ids.includes(a.id) && a.visible);
  if (!act.length) return { cx: 960, cy: 540, z: 1 };
  const boxes = act.map((a) => headBox(faceRegion(tl, a, f)));
  let x0 = Math.min(...boxes.map((b) => b.x0)), x1 = Math.max(...boxes.map((b) => b.x1));
  let y0 = Math.min(...boxes.map((b) => b.y0)), y1 = Math.max(...boxes.map((b) => b.y1));
  const em = speakerEmphasis(tl, s, f);
  if (kind === "ots") {
    // the listener's shoulder frames the caller: camera centred towards the speaker's head, listener's head at the frame edge (still inside)
    const spk = em.speaker === "b" ? act.find((a) => s.ids.b.includes(a.id)) : act.find((a) => s.ids.a.includes(a.id));
    const other = act.find((a) => a !== spk) ?? spk!;
    const bs = headBox(faceRegion(tl, spk!, f));
    const bo = headBox(faceRegion(tl, other, f));
    x0 = Math.min(bs.x0, bo.x0); x1 = Math.max(bs.x1, bo.x1);
    y0 = Math.min(bs.y0, bo.y0); y1 = Math.max(bs.y1, bo.y1);
  }
  const mx = 0.14 * 1920, top = 0.14 * 1080;
  const wNeed = x1 - x0 + 2 * (mx / 1.4);
  const hNeed = (y1 - y0) / 0.38; // faces occupy at most ~38% of frame height → room for shoulders / hands / phones
  let z = Math.min(1920 / (wNeed * 1.15), 1080 / hNeed);
  z = clamp(z, 1, kind === "ots" ? 2.0 : 1.7);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2 + (1080 / (2 * z)) * 0.22 - top * 0.0;
  const hw = 960 / z, hh = 540 / z;
  return { cx: clamp(cx, hw - 60, 1920 - hw + 60), cy: clamp(cy, hh - 30, 1080 - hh + 60), z };
}

/** 0..1 blend weight of the shared-location call camera (opens with the call, releases after the post-call beat) */
export function sharedWeight(s: CallSession, f: number): number {
  return ramp(f, s.f0, s.f0 + 26) * (1 - ramp(f, s.close, s.closeEnd));
}
