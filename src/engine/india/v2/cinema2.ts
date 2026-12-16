import type { Timeline } from "../../timeline";
import { cameraAt } from "../../camera";
import { frameOf, geo } from "../../perform";
import { cameraProject, layoutBubbles } from "../../bubbles";
import { clamp, easeInOut } from "../../math";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  Production camera + focus (V2). Used by EpisodeFrame (the live Remotion renderer), the QA suite and the PNG/MP4 showcase.
//  Base path  = the engine's bubble-validated auto camera (never replaced → speech bubbles stay safe).
//  V2 layer   = motivated, deterministic moves on top of it, driven by story beats:
//     • establishing pull-back reveal on the first beat
//     • slow push-in during emotionally loaded lines (sad / disappointed / restrained-anger / relieved / joy)
//     • locked, completely still camera on neutral dialogue (stillness is a decision, not an absence)
//     • micro "breathing" drift only while a walking move is being followed
//  Focus     = per-actor sharpness weights with rack-focus ramps between speakers (depth of field, background lightly softened).
// ═════════════════════════════════════════════════════════════════════════════════════════
export interface Cam2 {
  cx: number;
  cy: number;
  z: number;
}
export interface ShotInfo {
  kind: "establish" | "push-in" | "locked" | "track" | "drift";
  f0: number;
  f1: number;
  why: string;
  who?: string;
  lineId?: number;
}
const STRONG = new Set(["sad", "disappointed", "restrained-anger", "relieved", "joy", "angry", "embarrassed"]);

const planCache = new WeakMap<Timeline, ShotInfo[]>();
export function shotPlan(tl: Timeline): ShotInfo[] {
  const hit = planCache.get(tl);
  if (hit) return hit;
  const out: ShotInfo[] = [];
  const D = tl.duration;
  out.push({ kind: "establish", f0: 0, f1: Math.min(140, Math.floor(D / 4)), why: "establishing pull-back: reveal geography, light and social context before the first word" });
  for (const l of tl.lines) {
    if (STRONG.has(l.emo as string)) out.push({ kind: "push-in", lineId: l.id, f0: l.start - 14, f1: l.end + 10, who: l.who, why: `emotional beat (${l.emo}): slow push-in toward ${tl.names[l.who] ?? l.who}` });
    else out.push({ kind: "locked", f0: l.start - 10, f1: l.end + 8, who: l.who, why: "dialogue: locked frame, speaker in focus, listener reacts in the same frame" });
  }
  for (const id of Object.keys(tl.by)) for (const m of tl.by[id].moves) if (m.kind === "walk" && m.f1 - m.f0 > 60) out.push({ kind: "track", f0: m.f0, f1: m.f1, who: id, why: "follows the walker" });
  out.push({ kind: "drift", f0: Math.max(0, D - 160), f1: D, why: "slow motivated drift on the closing image" });
  out.sort((p, q) => p.f0 - q.f0);
  planCache.set(tl, out);
  return out;
}
export function shotAtV2(tl: Timeline, f: number): ShotInfo | undefined {
  let best: ShotInfo | undefined;
  for (const s of shotPlan(tl)) if (f >= s.f0 && f <= s.f1 && (!best || s.f0 >= best.f0)) best = s;
  return best;
}
const ramp = (f: number, a: number, b: number) => easeInOut(clamp((f - a) / Math.max(1, b - a), 0, 1));

interface Adj {
  est: number;
  push: Record<number, number>;
}
const adjCache = new WeakMap<Timeline, Adj>();
/** engine-style safety loop: every V2 move is re-checked against the speech-bubble layout; a move that would
 *  leave a bubble without a safe place is attenuated (never silently accepted). */
function adjustments(tl: Timeline): Adj {
  const hit = adjCache.get(tl);
  if (hit) return hit;
  const adj: Adj = { est: 1, push: {} };
  adjCache.set(tl, adj);
  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (const l of tl.lines) {
      for (let f = l.start - 14; f <= l.end + 22; f += 4) {
        if (f < 0 || f >= tl.duration) continue;
        const cam = camRaw(tl, f, adj);
        if (!layoutBubbles(tl, frameOf(tl, f), cameraProject(cam), cam.z, 30).failed.length) continue;
        const cur = adj.push[l.id] ?? 1;
        if (cur > 0) {
          adj.push[l.id] = cur > 0.5 ? 0.5 : 0;
          changed = true;
        } else if (adj.est > 0) {
          adj.est = adj.est > 0.5 ? 0.5 : 0;
          changed = true;
        }
        break;
      }
    }
    if (!changed) break;
  }
  return adj;
}
/** the engine's bubble-validated camera, low-pass filtered (13-tap) so glides between shots read as camera moves, not whips */
function smoothBase(tl: Timeline, f: number) {
  let cx = 0, cy = 0, z = 0;
  const offs = [-24, -20, -16, -12, -8, -4, 0, 4, 8, 12, 16, 20, 24];
  for (const o of offs) {
    const c = cameraAt(tl, clamp(f + o, 0, tl.duration));
    cx += c.cx; cy += c.cy; z += c.z;
  }
  return { cx: cx / offs.length, cy: cy / offs.length, z: z / offs.length };
}
function camRaw(tl: Timeline, f: number, adj: Adj): Cam2 {
  const base = smoothBase(tl, f);
  let k = 1;
  let ky = 0;
  const est = shotPlan(tl)[0];
  if (est && est.kind === "establish" && f < est.f1) {
    const u = ramp(f, 0, est.f1);
    k *= 1 + 0.09 * adj.est * (1 - u);
    ky += 26 * adj.est * (1 - u);
  }
  for (const s of shotPlan(tl)) {
    if (s.kind !== "push-in") continue;
    if (f < s.f0 - 6 || f > s.f1 + 22) continue;
    const m = adj.push[s.lineId ?? -1] ?? 1;
    const up = ramp(f, s.f0, s.f1) * m;
    const down = 1 - ramp(f, s.f1 + 2, s.f1 + 22);
    k *= 1 + 0.07 * up * down;
    if (s.who && tl.by[s.who]) {
      const g = geo(tl, s.who, f);
      ky += (g.y - 330 - base.cy) * 0.06 * up * down;
    }
  }
  return { cx: base.cx, cy: base.cy + ky, z: base.z * k };
}
export function cameraV2(tl: Timeline, f: number): Cam2 {
  return camRaw(tl, f, adjustments(tl));
}

/** sharpness weight 0..1 for each actor (1 = in focus). Returns null when focus pulling is not motivated (everyone sharp). */
export function focusWeights(tl: Timeline, f: number): Record<string, number> | null {
  const ids = Object.keys(tl.by);
  if (ids.length < 2) return null;
  const w: Record<string, number> = {};
  let any = 0;
  for (const id of ids) w[id] = 0;
  for (const l of tl.lines) {
    const up = ramp(f, l.start - 12, l.start + 4);
    const down = 1 - ramp(f, l.end + 6, l.end + 20);
    const v = up * down;
    if (v > 0) {
      w[l.who] = Math.max(w[l.who], v);
      any = Math.max(any, v);
    }
  }
  if (any <= 0.001) return null;
  const tot = ids.reduce((n, id) => n + w[id], 0);
  const out: Record<string, number> = {};
  for (const id of ids) out[id] = 1 - 0.65 * Math.min(1, tot) * (1 - Math.max(w[id] / Math.max(tot, 1e-6), 0.3));
  return out;
}
export const BLUR_LEVELS = [0, 0.8, 1.6, 2.4, 3.2];
/** quantised blur level 0..4 for one actor (so only 5 SVG filters are needed) */
export const blurLevel = (weight: number, zoom: number) => Math.round(clamp((1 - weight) * (zoom - 0.95) * 5.2, 0, 4));
