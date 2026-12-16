import type { Timeline } from "../../timeline";
import type { FrameData } from "../../perform";
import { faceRegion, headBox } from "../../face";
import { clamp } from "../../math";
import type { Cam2 } from "./cinema2";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  FACE-AWARE FRAMING GUARD (production camera, after cameraV2 and before genre shots)
//  Guarantees the heads of everybody whose face matters right now (speaker, addressee, listener reacting to a line) stay inside the
//  frame with side margins and headroom — a continuous min/clamp of the planned camera, so it is inactive whenever the plan is already
//  safe and never introduces a pop. Pure function of (timeline, frame): seek-safe.
// ═════════════════════════════════════════════════════════════════════════════════════════
export const MARGIN_X = 0.075; // fraction of frame width kept free beside a required head
export const MARGIN_TOP = 0.05; // headroom
export const MARGIN_BOTTOM = 0.1;

export function requiredFaces(tl: Timeline, fd: FrameData, f: number): string[] {
  const ids = new Set<string>();
  for (const l of tl.lines) {
    if (f < l.start - 8 || f > l.end + 10) continue;
    ids.add(l.who);
    for (const t of l.to) ids.add(t);
  }
  return fd.actors.filter((a) => a.visible && ids.has(a.id)).map((a) => a.id);
}

export function faceGuard(tl: Timeline, fd: FrameData, f: number, cam: Cam2): Cam2 {
  const req = requiredFaces(tl, fd, f);
  if (!req.length) return cam;
  const boxes = fd.actors.filter((a) => req.includes(a.id)).map((a) => headBox(faceRegion(tl, a, f)));
  if (!boxes.length) return cam;
  const x0 = Math.min(...boxes.map((b) => b.x0)), x1 = Math.max(...boxes.map((b) => b.x1));
  const y0 = Math.min(...boxes.map((b) => b.y0)), y1 = Math.max(...boxes.map((b) => b.y1));
  // zoom: the required faces must fit inside the safe window
  const maxZx = (1920 * (1 - 2 * MARGIN_X)) / Math.max(1, x1 - x0);
  const maxZy = (1080 * (1 - MARGIN_TOP - MARGIN_BOTTOM)) / Math.max(1, y1 - y0);
  const z = Math.min(cam.z, maxZx, maxZy);
  // pan: minimal shift into the safe window
  let { cx, cy } = cam;
  const sx = (v: number) => 960 + (v - cx) * z;
  const sy = (v: number) => 540 + (v - cy) * z;
  const L = 1920 * MARGIN_X, R = 1920 * (1 - MARGIN_X), T = 1080 * MARGIN_TOP, B = 1080 * (1 - MARGIN_BOTTOM);
  if (sx(x0) < L) cx -= (L - sx(x0)) / z;
  else if (sx(x1) > R) cx += (sx(x1) - R) / z;
  if (sx(x0) < L && sx(x1) > R) cx = (x0 + x1) / 2;
  if (sy(y0) < T) cy -= (T - sy(y0)) / z;
  else if (sy(y1) > B) cy += (sy(y1) - B) / z;
  return { cx: clamp(cx, -200, 2120), cy: clamp(cy, -200, 1280), z };
}
