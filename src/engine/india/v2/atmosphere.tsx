import React from "react";
import { noise2D } from "@remotion/noise";
import type { SceneDef } from "../../types";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  Scene atmosphere (V2) — pure SVG (no blend modes) so the identical markup renders in the browser, in Remotion and in the PNG showcase.
//    HazeV2   : atmospheric perspective — sits directly on the painted backdrop, BELOW props/animals/actors.
//    LightV2  : time-of-day light shafts, floating dust / pollen motes, monsoon mist. Sits above the world.
// ═════════════════════════════════════════════════════════════════════════════════════════
export type TimeOfDay = "morning" | "noon" | "dusk" | "rain" | "night";
export function timeOfDay(scene: SceneDef): TimeOfDay {
  const t = scene.time;
  if (/बरसाती|बारिश/.test(t)) return "rain";
  if (/रात/.test(t)) return "night";
  if (/शाम|संध्या/.test(t)) return "dusk";
  if (/सुबह|सूर्योदय/.test(t)) return "morning";
  return "noon";
}
const HAZE: Record<TimeOfDay, [string, number]> = {
  morning: ["255,226,170", 0.3],
  noon: ["255,244,214", 0.2],
  dusk: ["255,170,120", 0.26],
  rain: ["190,210,222", 0.34],
  night: ["60,70,120", 0.22],
};

export const HazeV2: React.FC<{ scene: SceneDef }> = ({ scene }) => {
  const [c, a] = HAZE[timeOfDay(scene)];
  const id = `hz-${scene.id}`;
  return (
    <g pointerEvents="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={`rgb(${c})`} stopOpacity={0} />
          <stop offset="0.55" stopColor={`rgb(${c})`} stopOpacity={a} />
          <stop offset="0.82" stopColor={`rgb(${c})`} stopOpacity={a * 0.55} />
          <stop offset="1" stopColor={`rgb(${c})`} stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect x={-500} y={200} width={2920} height={720} fill={`url(#${id})`} />
    </g>
  );
};

/** per-scene / per-shot light intensity (conservative defaults; 0 disables a component, it is never required to hide a defect) */
export interface LightOpts {
  shafts?: number;
  motes?: number;
  wash?: number;
}
const optOf = (scene: SceneDef, o?: LightOpts) => ({ shafts: 1, motes: 1, wash: 1, ...(scene.light ?? {}), ...(o ?? {}) });

/** where a time-of-day shaft is anchored (x0, width, colour, alpha) — one table shared by the shaft pass and the floor-pool pass */
const SHAFTS: Record<TimeOfDay, [number, number, string, number][]> = {
  morning: [[1380, 90, "#fff0c0", 0.085], [1520, 44, "#fff0c0", 0.06], [1210, 36, "#ffe7a8", 0.05]],
  noon: [[1100, 70, "#fffbe8", 0.05], [1300, 40, "#fffbe8", 0.04]],
  dusk: [[-60, 110, "#ffb878", 0.085], [120, 50, "#ff9a5c", 0.06]],
  rain: [],
  night: [],
};

/**
 * LightBack — PASS 2 "background atmosphere". Sun shafts + the warm pools they leave on the ground. Drawn directly after the
 * backdrop and BEFORE any prop or actor, so light reads as part of the architecture and can never be painted across a face.
 */
export const LightBack: React.FC<{ scene: SceneDef; f: number; opts?: LightOpts }> = ({ scene, f, opts }) => {
  const tod = timeOfDay(scene);
  const o = optOf(scene, opts);
  const t = f / 30;
  const sway = Math.sin(t * 0.35) * 14;
  const list = SHAFTS[tod];
  if (!list.length || o.shafts <= 0) return null;
  const fl = scene.floor;
  return (
    <g pointerEvents="none">
      {list.map(([x0, w, col, a], k) => (
        <g key={k}>
          <polygon points={`${x0 + sway},-60 ${x0 + w + sway},-60 ${x0 + w - 520 + sway * 0.5},1140 ${x0 - 380 + sway * 0.5},1140`} fill={col} opacity={a * o.shafts} />
          {/* the pool on the ground: this (not a bright polygon over the cast) is what tells the audience where the sun is */}
          <ellipse cx={x0 - 450 + w / 2 + sway * 0.5} cy={fl.y0 + (fl.y1 - fl.y0) * (0.35 + 0.2 * k)} rx={130 + w * 1.4} ry={24 + w * 0.12} fill={col} opacity={Math.min(0.2, a * 1.5) * o.shafts} />
        </g>
      ))}
    </g>
  );
};

/**
 * LightFore — PASS 8 "world foreground FX" for light: grade washes and floating motes. The compositor wraps this group in the
 * per-actor face-safe mask, so washes keep their mood everywhere except directly over eyes / nose / mouth. Motes are sparse.
 */
export const LightFore: React.FC<{ scene: SceneDef; f: number; opts?: LightOpts }> = ({ scene, f, opts }) => {
  const tod = timeOfDay(scene);
  const o = optOf(scene, opts);
  const t = f / 30;
  const n = Math.round((tod === "night" ? 8 : 14) * o.motes);
  const motes = Array.from({ length: n }).map((_, i) => {
    const x = ((i * 397) % 1920) + noise2D("mx" + i, t * 0.12, i) * 90;
    const y = 180 + ((i * 251) % 760) + noise2D("my" + i, t * 0.1, i + 3) * 70 - ((t * (6 + (i % 5) * 2)) % 40);
    const r = 1.3 + (i % 4) * 0.6;
    const tw = 0.4 + 0.4 * Math.sin(t * (1.1 + (i % 3) * 0.4) + i);
    return <circle key={i} cx={x} cy={y} r={r} fill={tod === "night" ? "#ffe9a0" : tod === "rain" ? "#e6f1f7" : "#fff6dc"} opacity={tw * (tod === "night" ? 0.6 : 0.34)} />;
  });
  const w = o.wash;
  return (
    <g pointerEvents="none">
      {tod === "dusk" && <rect x={0} y={0} width={1920} height={1080} fill="#ff8a4a" opacity={0.04 * w} />}
      {tod === "rain" && (
        <g>
          <rect x={0} y={0} width={1920} height={1080} fill="#5e7f98" opacity={0.06 * w} />
          {[0, 1, 2].map((i) => (
            <ellipse key={i} cx={400 + i * 560 + Math.sin(t * 0.2 + i) * 60} cy={760} rx={520} ry={70} fill="#dfeaf0" opacity={0.08 * w} />
          ))}
        </g>
      )}
      {tod === "night" && <rect x={0} y={0} width={1920} height={1080} fill="#101a3c" opacity={0.15 * w} />}
      {motes}
    </g>
  );
};

/** legacy single-pass light (kept for backwards compatibility with older scripts): shafts, then washes + motes */
export const LightV2: React.FC<{ scene: SceneDef; f: number }> = ({ scene, f }) => (
  <g>
    <LightBack scene={scene} f={f} />
    <LightFore scene={scene} f={f} />
  </g>
);
