import React from "react";
import { INK } from "../furniture";
import { hashStr, rng, shade } from "../math";

// shared scene helpers for the Indian edition
export const Sky: React.FC<{ id: string; top: string; bottom: string; y0?: number; y1?: number }> = ({ id, top, bottom, y0 = -400, y1 = 900 }) => (
  <g>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={top} />
        <stop offset="1" stopColor={bottom} />
      </linearGradient>
    </defs>
    <rect x={-500} y={y0} width={2920} height={y1 - y0} fill={`url(#${id})`} />
  </g>
);

export const Sun: React.FC<{ x: number; y: number; r?: number; color?: string; glow?: string }> = ({ x, y, r = 70, color = "#ffd27a", glow = "#ffb347" }) => (
  <g>
    <circle cx={x} cy={y} r={r * 2.6} fill={glow} opacity={0.14} />
    <circle cx={x} cy={y} r={r * 1.6} fill={glow} opacity={0.2} />
    <circle cx={x} cy={y} r={r} fill={color} />
  </g>
);

export type Density = "low" | "medium" | "high";
export const CROWD_N: Record<Density, number> = { low: 3, medium: 7, high: 13 };
const SK = ["#d8a678", "#c68e5f", "#b07a4d", "#9a6a43", "#e6bd92", "#82563a"];
const CL = ["#d9503f", "#2f7f7a", "#e3a83b", "#3b6ea5", "#8e5aa8", "#5a8f5a", "#c9573b", "#d6336c", "#1f6f8b", "#f0c419"];

/** Background crowd (blueprint §14): seeded, never identical clones – each figure has a role (walker, talker, carrier, sweeper, waiter, bargainer),
 *  its own clothing / skin / height and a loop that is offset in time. Cheap flat silhouettes in the FIXED STYLE outline. */
export const BgCrowd: React.FC<{ x1: number; x2: number; y: number; f: number; density: Density; seed?: number; scale?: number; women?: number }> = ({ x1, x2, y, f, density, seed = 1, scale = 0.62, women = 0.4 }) => {
  const r = rng(seed * 977 + hashStr(density) + x1);
  const n = CROWD_N[density];
  const out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const role = r.pick(["walker", "walker", "talker", "carrier", "sweeper", "waiter", "bargainer"] as const);
    const base = x1 + ((i + 0.5) / n) * (x2 - x1) + r.range(-30, 30);
    const sc = scale * r.range(0.86, 1.1);
    const woman = r.chance(women);
    const skin = r.pick(SK);
    const cloth = r.pick(CL);
    const cloth2 = r.pick(CL);
    const tall = r.range(0.92, 1.08);
    const ph = r.range(0, 100);
    const walk = role === "walker" || role === "carrier";
    const px = walk ? base + Math.sin((f + ph * 3) / (110 + i * 9)) * 90 : base;
    const dir = walk ? (Math.cos((f + ph * 3) / (110 + i * 9)) >= 0 ? 1 : -1) : i % 2 ? -1 : 1;
    const st = walk ? Math.sin((f + ph) / 5.4) : 0;
    const sway = role === "waiter" ? Math.sin((f + ph) / 40) * 2 : role === "talker" ? Math.sin((f + ph) / 9) * 1.5 : 0;
    const swp = role === "sweeper" ? Math.sin((f + ph) / 9) : 0;
    out.push(
      <g key={i} transform={`translate(${px},${y}) scale(${dir * sc},${sc * tall})`}>
        <ellipse cx={0} cy={3} rx={46} ry={9} fill="rgba(43,29,51,0.2)" />
        {/* legs */}
        {woman ? (
          <path d={`M -34,-210 L -44,-14 Q 0,-2 44,-14 L 34,-210 Z`} fill={cloth} stroke={INK} strokeWidth={6} />
        ) : (
          <g stroke={INK} strokeWidth={6} strokeLinecap="round">
            <path d={`M -14,-210 L ${-14 + st * 26},-10`} stroke={INK} strokeWidth={30} />
            <path d={`M -14,-210 L ${-14 + st * 26},-10`} stroke={cloth2} strokeWidth={20} />
            <path d={`M 14,-210 L ${14 - st * 26},-10`} stroke={INK} strokeWidth={30} />
            <path d={`M 14,-210 L ${14 - st * 26},-10`} stroke={cloth2} strokeWidth={20} />
          </g>
        )}
        <g transform={`translate(${sway},0)`}>
          <path d="M -38,-330 L 38,-330 L 34,-196 L -34,-196 Z" fill={woman ? shade(cloth, 18) : cloth} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          {woman && <path d="M -38,-330 L 6,-330 L 40,-196 L 6,-196 Z" fill={cloth2} opacity={0.85} />}
          {/* arms */}
          {role === "sweeper" ? (
            <g>
              <path d={`M 20,-316 L ${48 + swp * 20},-220`} stroke={INK} strokeWidth={22} strokeLinecap="round" />
              <path d={`M 20,-316 L ${48 + swp * 20},-220`} stroke={skin} strokeWidth={13} strokeLinecap="round" />
              <path d={`M ${50 + swp * 20},-250 L ${80 + swp * 34},-4`} stroke="#b9894a" strokeWidth={7} strokeLinecap="round" />
              <path d={`M ${68 + swp * 34},-4 h 34`} stroke="#d3b153" strokeWidth={14} strokeLinecap="round" />
            </g>
          ) : role === "bargainer" ? (
            <path d={`M 20,-316 L 62,${-270 - Math.abs(Math.sin((f + ph) / 8)) * 30}`} stroke={skin} strokeWidth={14} strokeLinecap="round" />
          ) : (
            <path d={`M -28,-316 L ${-30 - st * 14},-222 M 28,-316 L ${30 + st * 14},-222`} stroke={skin} strokeWidth={13} strokeLinecap="round" />
          )}
          {role === "carrier" && (
            <g>
              <path d="M -34,-420 Q 0,-470 34,-420 L 28,-398 L -28,-398 Z" fill="#c9a064" stroke={INK} strokeWidth={5} />
              <circle cx={-10} cy={-438} r={10} fill="#d9503f" />
              <circle cx={10} cy={-440} r={10} fill="#4f9a4a" />
            </g>
          )}
          <circle cx={0} cy={-366} r={34} fill={skin} stroke={INK} strokeWidth={6} />
          {woman ? <path d="M -36,-368 Q -34,-412 0,-412 Q 36,-412 36,-368 Q 30,-390 0,-392 Q -30,-390 -36,-368 Z" fill="#1d1520" stroke={INK} strokeWidth={4} /> : i % 3 === 0 ? <path d="M -38,-372 Q -36,-416 0,-418 Q 38,-416 38,-372 Q 0,-396 -38,-372 Z" fill={cloth2} stroke={INK} strokeWidth={4} /> : <path d="M -34,-372 Q -30,-404 0,-404 Q 32,-404 34,-372 Q 0,-390 -34,-372 Z" fill="#1d1520" stroke={INK} strokeWidth={4} />}
        </g>
      </g>
    );
  }
  return <g>{out}</g>;
};

/** warm interior light spilling out of a doorway into a blue-toned street (night / monsoon money shot) */
export const LightSpill: React.FC<{ x: number; y: number; w: number; h: number; color?: string; a?: number }> = ({ x, y, w, h, color = "255,200,110", a = 0.34 }) => (
  <g style={{ mixBlendMode: "screen" }}>
    <path d={`M ${x - w / 2},${y - h} L ${x + w / 2},${y - h} L ${x + w * 1.1},${y + 70} L ${x - w * 1.1},${y + 70} Z`} fill={`rgba(${color},${a})`} />
  </g>
);

export const Puddle: React.FC<{ x: number; y: number; w: number; f: number; sky?: string }> = ({ x, y, w, f, sky = "#9fc4dc" }) => (
  <g>
    <ellipse cx={x} cy={y} rx={w / 2} ry={w / 12} fill={sky} stroke={INK} strokeOpacity={0.3} strokeWidth={2} opacity={0.85} />
    {[0, 1, 2].map((i) => {
      const t = ((f * 0.07 + i / 3) % 1);
      return <ellipse key={i} cx={x + (i - 1) * w * 0.22} cy={y} rx={t * 16} ry={t * 3.4} fill="none" stroke="#fff" strokeWidth={1.6} opacity={1 - t} />;
    })}
  </g>
);
