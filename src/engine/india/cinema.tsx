import React from "react";
import type { Timeline } from "../timeline";
import { frameOf, geo } from "../perform";
import { CharacterView } from "../CharacterView";
import { clamp, easeInOut, lerp } from "../math";
import { INK } from "../furniture";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  INDIAN EDITION — cinematography toolkit (blueprint §10). Pure functions of (timeline, frame) + a React SVG compositor.
//  Every move is MOTIVATED (follows an actor / reveals information / emphasises emotion); "locked" is a first-class shot.
//  Focus mode in 2D = layered depth groups: subject(s) sharp, background + non-focus actors softly blurred
//  (only background layers – faces/text of the focus subject are never blurred).
// ═════════════════════════════════════════════════════════════════════════════════════════
export interface Cam {
  cx: number;
  cy: number;
  z: number;
}
export type ShotKind = "locked" | "pan" | "push-in" | "pull-back" | "track" | "reveal" | "drift" | "rack-focus" | "two-shot" | "ots" | "split" | "pip" | "alternate";
export interface Shot {
  kind: ShotKind;
  f0: number;
  f1: number;
  a?: Cam;
  b?: Cam;
  ids?: string[]; // track / two-shot / ots / split / pip / alternate participants
  focus?: string[]; // actors kept sharp (others + background softened)
  focusTo?: string[]; // rack-focus target
  blur?: number;
  why: string; // motivation, shown in the showcase captions
}
export const WIDE: Cam = { cx: 960, cy: 560, z: 1 };
const ease = (t: number) => easeInOut(clamp(t, 0, 1));
const mixCam = (a: Cam, b: Cam, u: number): Cam => ({ cx: lerp(a.cx, b.cx, u), cy: lerp(a.cy, b.cy, u), z: lerp(a.z, b.z, u) });

export function frameOn(tl: Timeline, ids: string[], f: number, z0: number): Cam {
  const gs = ids.filter((i) => tl.by[i]).map((i) => geo(tl, i, f));
  const xs = gs.map((g) => g.x);
  const mx = xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  const feet = gs.reduce((a, g) => a + g.y, 0) / Math.max(1, gs.length);
  const span = Math.max(...xs) - Math.min(...xs);
  const z = Math.max(1, ids.length > 1 ? Math.min(z0, (1920 * 0.82) / (span + 520)) : z0);
  const h = 540 / z;
  return { cx: clamp(mx, 960 / z - 40, 1920 - 960 / z + 40), cy: clamp(feet - 260, h - 20, 1080 - h + 20), z };
}

/** camera of a single-viewport shot at frame f */
export function camFor(tl: Timeline, s: Shot, f: number): Cam {
  const u = ease((f - s.f0) / Math.max(1, s.f1 - s.f0));
  const A = s.a ?? WIDE;
  switch (s.kind) {
    case "locked":
    case "rack-focus":
      return A;
    case "pan":
    case "push-in":
    case "pull-back":
    case "reveal":
    case "drift":
      return mixCam(A, s.b ?? A, u);
    case "track": {
      const c = frameOn(tl, s.ids ?? [], f, A.z);
      return { ...c, cx: lerp(c.cx, c.cx, 1) };
    }
    case "two-shot":
      return frameOn(tl, s.ids ?? [], f, 1.35);
    case "ots": {
      // camera behind the listener's shoulder: centre pushed towards the caller, listener stays as a soft foreground mass
      const [listener, caller] = s.ids ?? [];
      const gl = geo(tl, listener, f);
      const gc = geo(tl, caller, f);
      const dir = Math.sign(gc.x - gl.x) || 1;
      return { cx: clamp(gc.x - dir * 150, 400, 1520), cy: clamp(gc.y - 300, 360, 640), z: 1.55 };
    }
    default:
      return A;
  }
}

/** a shot list the director can author per story; autoPlan builds a motivated default (mostly locked / slow) */
export function autoPlan(tl: Timeline): Shot[] {
  const out: Shot[] = [];
  const D = tl.duration;
  const ids = Object.keys(tl.by);
  out.push({ kind: "reveal", f0: 0, f1: Math.min(150, D / 4), a: { cx: 960, cy: 600, z: 1.18 }, b: WIDE, why: "establishing: pull back to reveal geography and social context" });
  for (const l of tl.lines) {
    const emo = l.emo;
    const strong = emo === "sad" || emo === "disappointed" || emo === "restrained-anger" || emo === "relieved";
    const c = frameOn(tl, [l.who], l.start, strong ? 1.75 : 1.38);
    out.push(strong ? { kind: "push-in", f0: l.start - 10, f1: l.end + 8, a: { ...c, z: 1.38 }, b: c, focus: [l.who], blur: 3, why: `emotional beat (${emo}): slow push-in, background softened` } : { kind: "locked", f0: l.start - 10, f1: l.end + 8, a: c, focus: [l.who], blur: 2, why: "dialogue: locked, speaker in focus" });
  }
  for (const id of ids)
    for (const m of tl.by[id].moves) if (m.kind === "walk" && m.f1 - m.f0 > 60) out.push({ kind: "track", f0: m.f0, f1: m.f1, ids: [id], a: { cx: 0, cy: 0, z: 1.12 }, why: "follows the walker" });
  out.push({ kind: "drift", f0: Math.max(0, D - 160), f1: D, a: WIDE, b: { cx: 980, cy: 548, z: 1.06 }, why: "slow motivated drift on the closing image" });
  out.sort((p, q) => p.f0 - q.f0);
  return out;
}
export function shotAt(plan: Shot[], f: number): Shot | undefined {
  let best: Shot | undefined;
  for (const s of plan) if (f >= s.f0 && f <= s.f1 && (!best || s.f0 >= best.f0)) best = s;
  return best;
}

// ───────────────────────────── compositor ─────────────────────────────
export interface WorldProps {
  tl: Timeline;
  f: number;
  cam: Cam;
  focus?: string[];
  blur?: number;
  w?: number;
  h?: number;
  idPrefix?: string;
}
/** one viewport of the world (scene + actors) in SVG; focus-aware (blurs scene back + non-focus actors only) */
export const WorldView: React.FC<WorldProps> = ({ tl, f, cam, focus, blur = 0, w = 1920, h = 1080, idPrefix = "w" }) => {
  const fd = frameOf(tl, f);
  const Back = tl.scene.Back;
  const items = [...tl.scene.layers(fd.ctx).map((l) => ({ y: l.y, n: l.node, id: "" })), ...fd.actors.filter((a) => a.visible).map((a) => ({ y: a.y, n: <CharacterView a={a} f={f} />, id: a.id }))].sort((a, b) => a.y - b.y);
  const fid = `${idPrefix}-blur`;
  const sharp = (id: string) => !focus || !focus.length || !id || focus.includes(id);
  return (
    <svg width={w} height={h} viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id={fid} x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation={blur} />
        </filter>
      </defs>
      <g transform={`translate(960 540) scale(${cam.z}) translate(${-cam.cx} ${-cam.cy})`}>
        <g filter={focus && blur > 0 ? `url(#${fid})` : undefined}>
          <Back ctx={fd.ctx} />
        </g>
        {items.map((it, i) => (
          <g key={i} filter={blur > 0 && !sharp(it.id) ? `url(#${fid})` : it.id === "" && focus && blur > 0 ? `url(#${fid})` : undefined} opacity={it.id === "" ? 1 : 1}>
            {it.n}
          </g>
        ))}
        {tl.scene.Front && <tl.scene.Front ctx={fd.ctx} />}
      </g>
      {tl.scene.Overlay && <tl.scene.Overlay ctx={fd.ctx} />}
    </svg>
  );
};

export type CallLayout = "two-shot" | "split" | "split-wall" | "ots" | "pip" | "alternate";
/** Two-person phone-call compositions (blueprint §10). Both participants remain on screen / active in every layout. */
export const CallView: React.FC<{ tl: Timeline; f: number; layout: CallLayout; a: string; b: string }> = ({ tl, f, layout, a, b }) => {
  const speaking = tl.lines.find((l) => f >= l.start - 4 && f <= l.end + 6)?.who;
  const camA = frameOn(tl, [a], f, 1.5);
  const camB = frameOn(tl, [b], f, 1.5);
  const tag = (t: string) => <div style={{ position: "absolute", left: 18, bottom: 14, background: "rgba(43,29,51,0.8)", color: "#fff3df", font: "700 22px Hind, sans-serif", padding: "4px 14px", borderRadius: 10 }}>{t}</div>;
  if (layout === "two-shot") return <WorldView tl={tl} f={f} cam={frameOn(tl, [a, b], f, 1.2)} focus={speaking ? [speaking] : []} blur={0} idPrefix="two" />;
  if (layout === "alternate") {
    // shared composition; focus alternates with the speaker (rack-focus between the two callers)
    const mid = frameOn(tl, [a, b], f, 1.2);
    return <WorldView tl={tl} f={f} cam={mid} focus={speaking ? [speaking] : [a, b]} blur={speaking ? 2.2 : 0} idPrefix="alt" />;
  }
  if (layout === "ots") {
    const listener = speaking === a ? b : a;
    const caller = speaking === a ? a : b;
    return <WorldView tl={tl} f={f} cam={camFor(tl, { kind: "ots", f0: 0, f1: 1, ids: [listener, caller], why: "" }, f)} focus={[caller]} blur={3.2} idPrefix="ots" />;
  }
  const gap = layout === "split-wall" ? 40 : 6;
  const W2 = (1920 - gap) / 2;
  const half = (cam: Cam, id: string, left: number) => (
    <div style={{ position: "absolute", left, top: 0, width: W2, height: 1080, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: -(960 - W2 / 2), top: 0, width: 1920, height: 1080 }}>
        <WorldView tl={tl} f={f} cam={cam} focus={speaking ? [speaking] : []} blur={0} idPrefix={id} />
      </div>
    </div>
  );
  return (
    <div style={{ position: "relative", width: 1920, height: 1080, background: INK }}>
      {half(camA, "sa", 0)}
      {half(camB, "sb", W2 + gap)}
      {tag(tl.names[a])}
    </div>
  );
};
