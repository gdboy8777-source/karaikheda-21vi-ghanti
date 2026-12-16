// Per-actor supernatural / posture / condition state (pure function of timeline + frame).
import type { Timeline } from "../timeline";
import type { CondKind, CondSite, StrikeKind } from "./model";
import type { Pt } from "../types";

export interface ActiveCond {
  kind: CondKind;
  site: CondSite;
  level: number;
  age: number; // frames since it appeared (bruises turn yellow, blood darkens)
  dir: 1 | -1;
}

export interface ActorFx {
  alpha: number; // 1 normal … 0 gone
  spectral: number; // 0 flesh … 1 apparition (cold tint, glow, mist legs)
  invis: number; // 1 = invisible: only a faint refraction shimmer is drawn
  rot: number; // degrees about the pelvis (lying 90, crawling 90/180)
  dx: number;
  dy: number; // negative = up
  sleeping: number;
  possessed: number;
  crawl: number; // 0..1 scuttle intensity
  mist: boolean; // legs dissolve into mist (legless ghost)
  flash: number; // arrival flash
  conds: ActiveCond[];
  any: boolean;
}

const sm = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const NONE: ActorFx = { alpha: 1, spectral: 0, invis: 0, rot: 0, dx: 0, dy: 0, sleeping: 0, possessed: 0, crawl: 0, mist: false, flash: 0, conds: [], any: false };

export function actorFxAt(tl: Timeline, id: string, f: number): ActorFx {
  const recs = tl.afx?.[id];
  const spec = tl.cast.find((c) => c.id === id)?.spec;
  const ghost = !!spec && spec.tags.includes("ghost");
  if ((!recs || !recs.length) && !ghost) return NONE;
  const st = { alpha: 1, invis: 0, rot: 0, lift: 0, dx: 0, sleeping: 0, possessed: 0, crawl: 0 };
  let flicker = 0;
  let flash = 0;
  const conds: ActiveCond[] = [];
  const sorted = (recs ?? []).slice().sort((a, b) => a.f0 - b.f0);
  for (const r of sorted) {
    if (r.f0 > f) break;
    const done = f >= r.f1;
    const u = r.f1 > r.f0 ? Math.min(1, Math.max(0, (f - r.f0) / (r.f1 - r.f0))) : 1;
    const e = sm(u);
    const tgt = (k: keyof typeof st, v: number) => {
      st[k] = done ? v : lerp(st[k], v, e);
    };
    if (r.type === "apparate") {
      if (r.mode === "appear" || r.mode === "visible") {
        tgt("alpha", 1);
        tgt("invis", 0);
      } else if (r.mode === "vanish") tgt("alpha", 0);
      else if (r.mode === "invisible") {
        tgt("alpha", 0);
        tgt("invis", 1);
      } else if (r.mode === "flicker") {
        if (!done) {
          const on = hash(Math.floor(f / 2) + r.f0) > 0.45 + 0.4 * (1 - u) ? 1 : 0.08;
          st.alpha = lerp(st.alpha, 1, 0.5) * on;
          st.invis = 0;
          flicker = 1;
        } else st.alpha = 1;
      } else if (r.mode === "flash-appear") {
        st.alpha = f >= r.f0 ? 1 : 0;
        st.invis = 0;
        flash = Math.max(flash, Math.exp(-(f - r.f0) / 5));
      }
    } else if (r.type === "posture") {
      const dir = r.dir ?? 1;
      switch (r.mode) {
        case "lie":
        case "sleep":
          tgt("rot", 90 * dir);
          tgt("sleeping", r.mode === "sleep" ? 1 : 0);
          st.lift = done ? r.level ?? 0 : lerp(st.lift, r.level ?? 0, e);
          break;
        case "wake":
          tgt("rot", 0);
          tgt("sleeping", 0);
          tgt("crawl", 0);
          st.lift = done ? 0 : lerp(st.lift, 0, e);
          break;
        case "upright":
          tgt("rot", 0);
          tgt("crawl", 0);
          st.lift = done ? 0 : lerp(st.lift, 0, e);
          st.possessed = done ? 0 : lerp(st.possessed, 0, e);
          break;
        case "collapse": {
          const ov = Math.sin(Math.min(1, u * 1.15) * Math.PI) * 0.06;
          st.rot = done ? 90 * dir : lerp(st.rot, 90 * dir * (e + ov), 1);
          st.sleeping = 0;
          break;
        }
        case "crawl-wall":
          tgt("rot", 90 * dir);
          tgt("crawl", 1);
          st.lift = done ? r.level ?? 150 : lerp(st.lift, r.level ?? 150, e);
          break;
        case "crawl-ceiling":
          tgt("rot", 180 * dir);
          tgt("crawl", 1);
          st.lift = done ? r.level ?? 430 : lerp(st.lift, r.level ?? 430, e);
          break;
        case "levitate":
          st.lift = done ? r.level ?? 70 : lerp(st.lift, r.level ?? 70, e);
          break;
        case "possessed":
          tgt("possessed", 1);
          break;
      }
    } else if (r.type === "condition") {
      if (r.mode === "off") {
        for (let i = conds.length - 1; i >= 0; i--) if (conds[i].kind === r.kind) conds.splice(i, 1);
      } else conds.push({ kind: r.kind!, site: r.site ?? "face", level: r.level ?? 1, age: f - r.f0, dir: r.dir ?? 1 });
    }
  }
  const bob = st.lift > 0 && st.crawl < 0.5 ? Math.sin(f / 13) * 5 : 0;
  const scuttle = st.crawl * Math.sin(f * 0.46);
  const ghostBob = ghost ? Math.sin(f / 17) * 4 : 0;
  const poss = st.possessed * (Math.sin(f * 0.9) * 1.2 + (hash(Math.floor(f / 3)) - 0.5) * 3);
  return {
    alpha: Math.max(0, Math.min(1, st.alpha)) * (ghost ? 0.82 : 1),
    spectral: ghost ? 1 : 0,
    invis: st.invis,
    rot: st.rot + scuttle * 3 * (st.crawl > 0 ? 1 : 0) + poss,
    dx: st.dx + scuttle * 6,
    dy: -st.lift + bob + ghostBob - Math.abs(scuttle) * 5 - (ghost ? 24 : 0),
    sleeping: st.sleeping,
    possessed: st.possessed,
    crawl: st.crawl,
    mist: !!spec && spec.tags.includes("legless"),
    flash: flash + flicker * 0.0,
    conds,
    any: true,
  };
}

/** arm offset (from the shoulder, in the attacker's world orientation) of a strike at progress u. ui = impact fraction */
export function strikeOffset(kind: StrikeKind, u: number, ui: number, vx: number, vy: number, rest: Pt): Pt {
  const W: Record<StrikeKind, Pt> = {
    slap: { x: -vx * 40, y: -64 },
    punch: { x: -vx * 52, y: 34 },
    shove: { x: -vx * 20, y: 24 },
    strap: { x: -vx * 8, y: -150 },
    kick: { x: -vx * 52, y: 34 },
    grab: { x: vx * 40, y: 10 },
  };
  const I: Record<StrikeKind, Pt> = {
    slap: { x: vx * 114, y: -62 + vy * 20 },
    punch: { x: vx * 120, y: -54 + vy * 20 },
    shove: { x: vx * 106, y: -14 },
    strap: { x: vx * 96, y: 52 },
    kick: { x: vx * 120, y: -40 },
    grab: { x: vx * 98, y: -30 },
  };
  const a = W[kind];
  const b = I[kind];
  const lerpP = (p: Pt, q: Pt, t: number): Pt => ({ x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t) });
  const t1 = ui * 0.72;
  if (u < t1) return lerpP(rest, a, sm(u / t1)); // anticipation / wind-up
  if (u < ui) {
    const k = (u - t1) / (ui - t1);
    return lerpP(a, b, k * k); // accelerating swing
  }
  const over = { x: b.x + vx * 14, y: b.y + (kind === "strap" ? 14 : 0) }; // follow-through
  if (u < ui + (1 - ui) * 0.3) return lerpP(b, over, sm((u - ui) / ((1 - ui) * 0.3)));
  return lerpP(over, rest, sm((u - ui - (1 - ui) * 0.3) / ((1 - ui) * 0.7)));
}
