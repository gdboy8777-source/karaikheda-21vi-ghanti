import React from "react";
import type { Hand, Pt, PropKind } from "./types";
import type { ActorFrame } from "./perform";
import { MOUTH_REST_POS, PROP_INFO, TORSO } from "./skeleton";
import { lerp, lerpPt, shade } from "./math";
import { faceShiftX, headXY, shoulderAt, solveArms, solveLegs } from "./rig";
import { INK } from "./furniture";
import { BodyConds, FaceConds, VisMouth } from "./genre/art";
import { v2On } from "./india/v2/profile";
import { ArmV2, DupattaV2, FaceV2, FootV2, GarmentFoldsV2, HairSheenV2, HandV2, LegV2, NeckV2, PalluV2, TorsoV2 } from "./india/v2/figure";
import { FACE_SCALE, INDIA_FULL_SLEEVE, INDIA_HEM, INDIA_LONG_TOPS, INDIA_SKIRTS, IndiaBeardExtra, IndiaFaceAccents, IndiaFaceFeatures, IndiaJaw, IndiaNose, IndiaTorso, IndiaWrist, ShakeDrops, SweepDust, browWidth, indiaHairBack, indiaHairFront, indiaPropArt } from "./indiaArt";

const SW = 5;
const SKIRT_OUTFITS = new Set<string>(["lungi-genji", "lungi-shirt", "saree", "frock", ...INDIA_SKIRTS]);
const LONG_TOP = new Set<string>(["panjabi", "salwar", "uniform-girl", ...INDIA_LONG_TOPS]);

// ───────────────────────── face ─────────────────────────
const Eye: React.FC<{ id: string; side: -1 | 1; skin: string; lid: number; px: number; py: number; glasses: boolean; lashes: boolean; cheek: number; wet?: number }> = ({ id, side, skin, lid, px, py, glasses, lashes, cheek, wet = 0 }) => {
  const rx = 19;
  const ry = 22;
  const L = Math.max(-0.2, Math.min(1, lid));
  const lidY = -ry + 2 * ry * L;
  const clip = `eye-${id}-${side}`;
  return (
    <g transform={`translate(${side * 40},-2)`}>
      <clipPath id={clip}>
        <ellipse rx={rx} ry={ry} />
      </clipPath>
      <ellipse rx={rx} ry={ry} fill="#fffdf6" />
      <g clipPath={`url(#${clip})`}>
        <circle cx={px} cy={py} r={11.5} fill={INK} />
        <circle cx={px + 3.5} cy={py - 4.5} r={3.6} fill="#fff" />
        {wet > 0.04 && <ellipse cx={0} cy={ry - 4 - wet * 3} rx={rx} ry={4 + wet * 6} fill="#bfe6f7" opacity={0.3 + wet * 0.5} />}
        {wet > 0.2 && <circle cx={px - 5} cy={py + 5} r={2 + wet * 1.5} fill="#fff" opacity={0.85} />}
        {L > 0.01 && <rect x={-rx - 3} y={-ry - 3} width={rx * 2 + 6} height={lidY + ry + 3} fill={skin} />}
        {cheek > 0.05 && <ellipse cx={0} cy={ry + 3 - cheek * 11} rx={rx + 6} ry={cheek * 11 + 0.01} fill={skin} />}
      </g>
      <ellipse rx={rx} ry={ry} fill="none" stroke={INK} strokeWidth={4} />
      {L > 0.04 && <path d={`M ${-rx},${lidY} Q 0,${lidY + 3} ${rx},${lidY}`} stroke={INK} strokeWidth={4} fill="none" />}
      {lashes && <path d={`M ${side * 16},-15 l ${side * 10},-8 M ${side * 19},-8 l ${side * 10},-3`} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />}
      {glasses && <circle r={29} fill="rgba(255,255,255,0.18)" stroke={INK} strokeWidth={3.5} />}
    </g>
  );
};

/** continuous mouth: smile/frown curve + skew + width + round opening; visemes while speaking; jaw chew */
const Mouth: React.FC<{ a: ActorFrame; f: number }> = ({ a, f }) => {
  const dark = "#5a2330";
  const line = { stroke: INK, strokeWidth: 4.5, fill: "none", strokeLinecap: "round" as const };
  const { fc, mouth, laugh, chew } = a;
  const jaw = chew * 5 + a.swallow * 2;
  if (mouth.speaking && mouth.vis && !(a.bite && chew > 0.3)) return <VisMouth a={a} f={f} />;
  if (laugh && !mouth.speaking) {
    const o = 12 + Math.abs(Math.sin(f * 0.9)) * 10;
    const cav = `M -28,-4 Q 0,${o + 14} 28,-4 Q 0,-10 -28,-4 Z`;
    const bottom = o / 2 + 5; // lowest point of the cavity at x=0
    const cid = `lm-${a.id}`;
    return (
      <g>
        <clipPath id={cid}>
          <path d={cav} />
        </clipPath>
        <path d={cav} fill={dark} />
        <g clipPath={`url(#${cid})`}>
          <ellipse cy={bottom - 1} rx={15} ry={Math.max(4, bottom * 0.55)} fill="#e0707f" />
          <path d={`M -9,${bottom - 4} Q 0,${bottom - 8} 9,${bottom - 4}`} stroke="#b84a5c" strokeWidth={2} fill="none" strokeLinecap="round" />
        </g>
        <path d="M -21,-3 Q 0,-8 21,-3 L 19,4 Q 0,0 -19,4 Z" fill="#fffdf6" />
        <path d={cav} fill="none" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      </g>
    );
  }
  if (!mouth.speaking) {
    const lp = fc.lipPress ?? 0;
    const curl = fc.curl ?? 0;
    const w = 22 * fc.mouthW * (1 - lp * 0.22);
    if (fc.o > 0.5) return <ellipse cy={jaw} rx={10 + fc.o * 1} ry={13 * fc.o} fill={dark} stroke={INK} strokeWidth={4} />;
    const sk = fc.skew * 7;
    const cy = fc.smile * 22 + jaw;
    const ey = -fc.smile * 4;
    return (
      <g>
        {fc.o > 0.08 && <ellipse cy={4 + jaw} rx={8} ry={fc.o * 12} fill={dark} stroke={INK} strokeWidth={3.5} />}
        <path d={`M ${-w},${ey - sk + jaw} Q 0,${cy - lp * 3} ${w},${ey + sk + jaw}`} {...line} strokeWidth={4.5 + lp * 2.2} />
        {lp > 0.3 && <path d={`M ${-w * 0.8},${ey - sk + jaw + 5} Q 0,${cy + 6 - lp * 3} ${w * 0.8},${ey + sk + jaw + 5}`} stroke={INK} strokeWidth={2} fill="none" opacity={0.35 * lp} />}
        {Math.abs(curl) > 0.15 && <path d={`M ${w},${ey + sk + jaw} q 6,-3 8,-${(9 * Math.abs(curl)).toFixed(1)}`} stroke={INK} strokeWidth={3.5} fill="none" strokeLinecap="round" opacity={0.85} transform={curl < 0 ? "scale(-1,1)" : undefined} />}
        {chew > 0.2 && <path d={`M ${-w * 0.6},${jaw + 2} Q 0,${jaw + 7} ${w * 0.6},${jaw + 2}`} stroke={INK} strokeWidth={2.5} fill="none" opacity={0.5} />}
      </g>
    );
  }
  const open = 0.85 + fc.o * 0.3;
  switch (mouth.shape) {
    case "A": {
      const cid = `am-${a.id}`;
      return (
        <g transform={`scale(1,${open})`}>
          <clipPath id={cid}>
            <ellipse rx={17} ry={15} />
          </clipPath>
          <ellipse rx={17} ry={15} fill={dark} />
          <g clipPath={`url(#${cid})`}>
            <ellipse cy={10} rx={11} ry={6} fill="#e0707f" />
          </g>
          <ellipse rx={17} ry={15} fill="none" stroke={INK} strokeWidth={4} />
        </g>
      );
    }
    case "O":
      return <ellipse rx={10} ry={12 * open} fill={dark} stroke={INK} strokeWidth={4} />;
    case "E":
      return <path d="M -22,0 Q 0,14 22,0 Q 0,-4 -22,0 Z" fill={dark} stroke={INK} strokeWidth={4} strokeLinejoin="round" />;
    case "teeth":
      return (
        <g>
          <path d="M -21,-2 Q 0,18 21,-2 Q 0,-6 -21,-2 Z" fill={dark} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d="M -15,-1 Q 0,-4 15,-1 L 13,4 Q 0,2 -13,4 Z" fill="#fffdf6" />
        </g>
      );
    default:
      return <path d={`M -13,2 Q 0,${8 + fc.smile * 8} 13,2`} {...line} />;
  }
};

const CAP = "M -104,-6 C -112,-128 112,-128 104,-6 C 92,-52 44,-84 0,-82 C -44,-84 -92,-52 -104,-6 Z";
const FRINGE = "M -104,-6 C -112,-128 112,-128 104,-6 C 96,-34 70,-52 40,-50 C 20,-64 -20,-64 -40,-50 C -70,-52 -96,-34 -104,-6 Z";

export const HairBack: React.FC<{ a: ActorFrame }> = ({ a }) => {
  const { spec } = a;
  const c = spec.hairColor;
  const ix = indiaHairBack(a);
  if (ix !== undefined) return <>{ix}</>;
  switch (spec.hair) {
    case "bun":
      return <circle cx={-6} cy={-116} r={36} fill={c} stroke={INK} strokeWidth={SW} />;
    case "long":
      return <path d="M -108,-20 Q -122,100 -96,180 L 96,180 Q 122,100 108,-20 Z" fill={c} stroke={INK} strokeWidth={SW} />;
    case "braid":
      return (
        <g>
          {[-1, 1].map((s) => (
            <g key={s}>
              {[0, 1, 2, 3, 4].map((i) => (
                <ellipse key={i} cx={s * (96 + i * 3)} cy={30 + i * 32} rx={17} ry={20} fill={c} stroke={INK} strokeWidth={4} />
              ))}
              <path d={`M ${s * 100},166 l ${s * 4},34`} stroke={spec.ribbon ?? "#d9503f"} strokeWidth={9} strokeLinecap="round" />
            </g>
          ))}
        </g>
      );
    case "twin":
      return (
        <g>
          {[-1, 1].map((s) => (
            <g key={s}>
              <circle cx={s * 112} cy={-44} r={32} fill={c} stroke={INK} strokeWidth={SW} />
              <circle cx={s * 100} cy={-66} r={12} fill={spec.ribbon ?? "#d9503f"} stroke={INK} strokeWidth={3} />
            </g>
          ))}
        </g>
      );
    case "hijab":
    case "ghomta": {
      const cloth = spec.hair === "ghomta" ? spec.bottom : spec.hairColor;
      return <path d="M -120,-10 Q -130,-150 0,-150 Q 130,-150 120,-10 Q 128,70 112,150 L -112,150 Q -128,70 -120,-10 Z" fill={cloth} stroke={INK} strokeWidth={SW} />;
    }
    default:
      return null;
  }
};

const HairFront: React.FC<{ a: ActorFrame }> = ({ a }) => {
  const { spec } = a;
  const c = spec.hairColor;
  const ix = indiaHairFront(a);
  if (ix !== undefined) return <>{ix}</>;
  switch (spec.hair) {
    case "short":
    case "long":
    case "bun":
    case "braid":
      return <path d={spec.age === "child" ? FRINGE : CAP} fill={c} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />;
    case "twin":
    case "crop":
      return <path d={FRINGE} fill={c} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />;
    case "bald":
      return (
        <g>
          <path d="M -104,-10 q -10,-26 6,-42 q 8,18 4,44 Z M 104,-10 q 10,-26 -6,-42 q -8,18 -4,44 Z" fill={c} stroke={INK} strokeWidth={3.5} />
        </g>
      );
    case "tupi":
      return (
        <g>
          <path d="M -100,-44 C -106,-98 -60,-116 0,-116 C 60,-116 106,-98 100,-44 C 70,-62 -70,-62 -100,-44 Z" fill="#f6f1e4" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <g stroke={INK} strokeOpacity={0.4} strokeWidth={2.5} fill="none">
            {[-60, -30, 0, 30, 60].map((x) => (
              <path key={x} d={`M ${x},-108 q ${x * 0.12},16 ${x * 0.24},40`} />
            ))}
            <path d="M -94,-64 Q 0,-80 94,-64" />
          </g>
          <path d="M -101,-32 q 2,-8 8,-13 M 101,-32 q -2,-8 -8,-13" stroke={c} strokeWidth={8} fill="none" strokeLinecap="round" />
        </g>
      );
    case "gamchha-head":
      return (
        <g>
          <path d={CAP} fill={c} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <path d="M -104,-68 Q 0,-102 104,-68 L 102,-42 Q 0,-74 -102,-42 Z" fill={spec.accent} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d="M -86,-69 l 6,24 M -48,-79 l 5,26 M -10,-83 l 3,26 M 30,-81 l 3,26 M 68,-74 l 4,26" stroke="#fff3df" strokeWidth={3} opacity={0.7} />
          <path d="M 96,-54 l 26,12 l -6,16 Z" fill={spec.accent} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
        </g>
      );
    case "hijab":
    case "ghomta": {
      const cloth = spec.hair === "ghomta" ? spec.bottom : spec.hairColor;
      return (
        <g>
          <path
            fillRule="evenodd"
            d="M -124,0 A 124,132 0 1 1 124,0 A 124,132 0 1 1 -124,0 Z M -78,8 A 80,92 0 1 0 78,8 A 80,92 0 1 0 -78,8 Z"
            fill={cloth}
            stroke={INK}
            strokeWidth={SW}
          />
          <path d="M -80,-60 Q 0,-96 80,-60" stroke={shade(cloth.startsWith("#") ? cloth : "#888888", -40)} strokeWidth={3} fill="none" opacity={0.7} />
        </g>
      );
    }
    default:
      return null;
  }
};

/**
 * V5 open umbrella: true canopy (8 scalloped panels, ribs, stretchers, runner, ferrule tip), straight shaft and J-handle.
 * Canopy radius 150 ≈ 1.45× a shoulder width, centred over the holder so head and shoulders are covered. Origin = gripping hand.
 */
const OpenUmbrella: React.FC = () => {
  const cx = -40, cy = -318, R = 150, rise = 62;
  const edge = (i: number) => cx - R + (i * 2 * R) / 8;
  const panels = Array.from({ length: 8 }, (_, i) => {
    const x0 = edge(i), x1 = edge(i + 1);
    const t0 = (x0 - cx) / R, t1 = (x1 - cx) / R;
    const y0 = cy - Math.sqrt(Math.max(0, 1 - t0 * t0)) * rise + rise * 0.55 * 0 , y1 = cy - Math.sqrt(Math.max(0, 1 - t1 * t1)) * rise;
    const m = (x0 + x1) / 2;
    return { x0, x1, y0, y1, m, d: `M ${cx},${cy - rise} Q ${x0 + (cx - x0) * 0.25},${cy - rise * 0.92} ${x0},${cy + 4} Q ${m},${cy + 22} ${x1},${cy + 4} Q ${x1 + (cx - x1) * 0.25},${cy - rise * 0.92} ${cx},${cy - rise} Z` };
  });
  const cols = ["#b0392b", "#e8d9b0"];
  return (
    <g>
      {/* shaft + J handle */}
      <path d="M 0,-14 L 0,-26 Q 0,-42 14,-42 Q 26,-42 26,-28" fill="none" stroke="#5b3426" strokeWidth={9} strokeLinecap="round" />
      <path d="M 0,-26 L 0,-14" stroke={INK} strokeWidth={2} opacity={0.4} />
      <line x1={0} y1={-30} x2={cx} y2={cy - rise - 14} stroke="#3a3037" strokeWidth={6} strokeLinecap="round" />
      <line x1={0} y1={-30} x2={cx} y2={cy - rise - 14} stroke={INK} strokeWidth={1.6} opacity={0.5} />
      {/* stretchers (inner struts, drawn under the canopy edge) */}
      {panels.slice(0, 1).map(() => null)}
      {[0, 2, 4, 6, 8].map((i) => (
        <line key={"st" + i} x1={cx - 4} y1={cy - 70 + 36} x2={edge(i) * 0.55 + cx * 0.45} y2={cy + 4} stroke="#3a3037" strokeWidth={2.6} opacity={0.85} />
      ))}
      <circle cx={cx - 4} cy={cy - 34} r={6} fill="#c9a24a" stroke={INK} strokeWidth={2.5} />
      {/* canopy panels */}
      {panels.map((p, i) => (
        <path key={"pn" + i} d={p.d} fill={cols[i % 2]} stroke={INK} strokeWidth={3.4} strokeLinejoin="round" />
      ))}
      {/* rib lines + shading (light from upper left) */}
      {panels.map((p, i) => (
        <path key={"rb" + i} d={`M ${cx},${cy - rise} Q ${p.x0 + (cx - p.x0) * 0.25},${cy - rise * 0.92} ${p.x0},${cy + 4}`} fill="none" stroke={INK} strokeWidth={2.4} />
      ))}
      <path d={`M ${cx + R},${cy + 4} Q ${cx + R * 0.5},${cy - rise * 0.9} ${cx},${cy - rise} Q ${cx + R * 0.9},${cy - rise * 0.6} ${cx + R},${cy + 4} Z`} fill="#000" opacity={0.12} />
      {/* ferrule tip + rib tips */}
      <path d={`M ${cx - 3},${cy - rise} L ${cx - 3},${cy - rise - 22} L ${cx},${cy - rise - 28} L ${cx + 3},${cy - rise - 22} L ${cx + 3},${cy - rise} Z`} fill="#c9a24a" stroke={INK} strokeWidth={2.6} />
      {Array.from({ length: 9 }, (_, i) => <circle key={"tp" + i} cx={edge(i)} cy={cy + 5} r={3} fill="#3a3037" stroke={INK} strokeWidth={1.6} />)}
    </g>
  );
};

const armW = (d: { w: number; ow: number; fw: number; profiled: boolean }) => (d.profiled ? 13 * Math.min(1.7, (d.ow * 0.6 + d.fw * 0.4)) : 13 * Math.min(1.15, d.w));
const legW = (d: { w: number; tw: number; cw: number; profiled: boolean }) => (d.profiled ? 26 * Math.min(1.6, (d.tw * 0.6 + d.cw * 0.4)) : 26 * (d.w > 1 ? 1.08 : 1));

/** V5: believable folds & compression that depend on the body profile (belly under-fold, waist creases when seated, underarm creases, muscle definition). */
const BodyFolds: React.FC<{ d: ReturnType<typeof import("./skeleton").dims>; sit: number; g: { shL: Pt; shR: Pt; shY: number; hipY: number; px: number; midY: number; waistHalf: number; bellyHalf: number; chestHalf: number; hw: number } }> = ({ d, sit, g }) => {
  const Ht = g.hipY - g.shY;
  const ln = { stroke: INK, fill: "none", strokeLinecap: "round" as const };
  const out: React.ReactNode[] = [];
  if (d.belly > 0.45) {
    const y = g.midY + Ht * 0.2;
    out.push(<path key="bf1" d={`M ${g.px - g.bellyHalf * 0.78},${y} Q ${g.px},${y + 8 + d.belly * 9} ${g.px + g.bellyHalf * 0.78},${y}`} {...ln} strokeWidth={3} opacity={0.34} />);
    out.push(<path key="bh1" d={`M ${g.px - g.bellyHalf * 0.55},${y - 7} Q ${g.px},${y + 1 + d.belly * 5} ${g.px + g.bellyHalf * 0.55},${y - 7}`} stroke="#fff" strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.1} />);
    if (d.belly > 1.05) out.push(<path key="bf2" d={`M ${g.px - g.bellyHalf * 0.6},${y + 14} Q ${g.px},${y + 24 + d.belly * 6} ${g.px + g.bellyHalf * 0.6},${y + 14}`} {...ln} strokeWidth={2.6} opacity={0.28} />);
    if (d.belly > 0.8) out.push(<path key="nv" d={`M ${g.px - 2},${y - 14} q 2,4 4,0`} {...ln} strokeWidth={2.2} opacity={0.3} />);
  }
  // waist crease / compression once seated (stronger the heavier the abdomen)
  if (sit > 0.4) {
    const k = Math.min(1, sit) * (0.35 + d.belly * 0.4);
    for (let i = 0; i < (d.belly > 0.9 ? 3 : 2); i++)
      out.push(<path key={"sc" + i} d={`M ${g.px - g.waistHalf * 0.8},${g.midY + Ht * (0.06 + i * 0.07)} q ${g.waistHalf * 0.8},${5 + i * 2} ${g.waistHalf * 1.6},0`} {...ln} strokeWidth={2.4} opacity={0.18 + k * 0.4} />);
  }
  // underarm creases
  if (d.chest > 0.95 || d.belly > 0.6 || d.muscle > 0.4) {
    out.push(<path key="ua1" d={`M ${g.shL.x + 12},${g.shY + 36} q 8,6 6,18`} {...ln} strokeWidth={2.4} opacity={0.3} />);
    out.push(<path key="ua2" d={`M ${g.shR.x - 12},${g.shY + 36} q -8,6 -6,18`} {...ln} strokeWidth={2.4} opacity={0.3} />);
  }
  if (d.muscle > 0.25) {
    out.push(<path key="pec" d={`M ${g.px - g.chestHalf * 0.7},${g.shY + 40} Q ${g.px - 12},${g.shY + 58} ${g.px - 2},${g.shY + 44} M ${g.px + g.chestHalf * 0.7},${g.shY + 40} Q ${g.px + 12},${g.shY + 58} ${g.px + 2},${g.shY + 44}`} {...ln} strokeWidth={3} opacity={0.2 + d.muscle * 0.35} />);
    out.push(<path key="trap" d={`M ${g.px - 16},${g.shY + 4} Q ${g.px - 34},${g.shY + 8} ${g.shL.x + 6},${g.shY + 14} M ${g.px + 16},${g.shY + 4} Q ${g.px + 34},${g.shY + 8} ${g.shR.x - 6},${g.shY + 14}`} {...ln} strokeWidth={2.6} opacity={0.18 + d.muscle * 0.3} />);
  }
  return <g>{out}</g>;
};

/** V5: layered face-performance overlays (brow knit, nostril flare, smile lines, tear tracks, sweat) driven by Face channels. */
const FaceActing: React.FC<{ a: ActorFrame; f: number }> = ({ a, f }) => {
  const c = a.fc;
  const mp = MOUTH_REST_POS;
  const knit = c.browKnit ?? 0, nos = c.nostril ?? 0, ct = c.cheekTense ?? 0, tear = c.tear ?? 0, sw = c.sweat ?? 0, lt = c.lidTense ?? 0;
  if (knit < 0.05 && nos < 0.05 && ct < 0.05 && tear < 0.05 && sw < 0.05 && lt < 0.05) return null;
  const ln = { stroke: INK, fill: "none", strokeLinecap: "round" as const };
  const drip = (f * 0.9) % 60;
  return (
    <g>
      {knit > 0.05 && <path d="M -7,-62 q -2,12 0,22 M 7,-62 q 2,12 0,22" {...ln} strokeWidth={3} opacity={0.35 + knit * 0.5} />}
      {nos > 0.05 && (
        <g {...ln} strokeWidth={3.2} opacity={0.4 + nos * 0.5}>
          <path d={`M -15,${mp - 24} q -${5 + nos * 7},-1 -${7 + nos * 8},-8`} />
          <path d={`M 15,${mp - 24} q ${5 + nos * 7},-1 ${7 + nos * 8},-8`} />
        </g>
      )}
      {ct > 0.05 && (
        <g {...ln} strokeWidth={2.8} opacity={0.25 + ct * 0.5}>
          <path d={`M -26,${mp - 26} q -10,16 -4,30`} />
          <path d={`M 26,${mp - 26} q 10,16 4,30`} />
        </g>
      )}
      {lt > 0.05 && <path d="M -56,14 q 16,10 32,0 M 24,14 q 16,10 32,0" {...ln} strokeWidth={2.6} opacity={0.3 + lt * 0.5} />}
      {tear > 0.3 && (
        <g>
          <path d={`M -44,20 Q -50,${34 + tear * 20} -46,${50 + tear * 26}`} stroke="#9fd2ee" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.35 + tear * 0.5} />
          <path d={`M 44,20 Q 50,${34 + tear * 20} 46,${50 + tear * 26}`} stroke="#9fd2ee" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.35 + tear * 0.5} />
          {tear > 0.6 && <ellipse cx={-46} cy={52 + tear * 26 + drip * 0.5} rx={4} ry={6} fill="#bfe6f7" stroke="#6fb0d4" strokeWidth={1.5} opacity={Math.max(0, 1 - drip / 60)} />}
        </g>
      )}
      {sw > 0.1 && (
        <g fill="#cfe9f5" stroke="#6fb0d4" strokeWidth={1.4} opacity={0.5 + sw * 0.4}>
          <path d="M -66,-70 q -5,8 0,10 q 5,-2 0,-10 Z" />
          <path d="M 58,-62 q -5,8 0,10 q 5,-2 0,-10 Z" />
          {sw > 0.4 && <path d="M 12,-86 q -5,8 0,10 q 5,-2 0,-10 Z" />}
          {sw > 0.7 && <path d="M -30,-80 q -4,7 0,9 q 4,-2 0,-9 Z" />}
        </g>
      )}
    </g>
  );
};

export const Head: React.FC<{ a: ActorFrame; f: number }> = ({ a, f }) => {
  const { spec } = a;
  const rx = 100;
  const ry = 106;
  const fx = faceShiftX(a.turn, spec);
  const fy = a.eye.y * 8;
  const px = a.eye.x * 8.5 + (a.fc.gazeX ?? 0) * 7;
  const py = a.eye.y * 9 + (a.fc.gazeY ?? 0) * 6;
  const lidL = a.fc.lidL + a.blink * (1 - a.fc.lidL);
  const lidR = a.fc.lidR + a.blink * (1 - a.fc.lidR);
  const brow = spec.hair === "hijab" || spec.hair === "ghomta" ? "#2b1d33" : spec.hairColor;
  const lashes = spec.gender === "f" && spec.age !== "child";
  const covered = spec.hair === "hijab" || spec.hair === "ghomta";
  const hasBeard = spec.beard !== "none";
  const clipId = `head-${a.id}`;
  const fsc = FACE_SCALE[spec.face ?? "oval"];
  const bw = browWidth(spec);
  return (
    <g transform={`scale(${fsc.x},${fsc.y})`}>
      {!covered && (
        <g>
          <ellipse cx={-rx + 4} cy={8} rx={16} ry={20} fill={spec.skin} stroke={INK} strokeWidth={SW} />
          <ellipse cx={rx - 4} cy={8} rx={16} ry={20} fill={spec.skin} stroke={INK} strokeWidth={SW} />
        </g>
      )}
      <clipPath id={clipId}>
        <ellipse rx={rx} ry={ry} />
      </clipPath>
      <ellipse rx={rx} ry={ry} fill={spec.skin} />
      <g clipPath={`url(#${clipId})`}>
        <ellipse rx={rx} ry={ry} fill={shade(spec.skin, -34)} opacity={0.5} />
        <ellipse cx={15} cy={-8} rx={rx} ry={ry} fill={spec.skin} />
      </g>
      <ellipse rx={rx} ry={ry} fill="none" stroke={INK} strokeWidth={SW} />
      <IndiaFaceAccents a={a} fx={fx} />
      <IndiaJaw spec={spec} />
      {v2On() && <FaceV2 a={a} fx={fx} fy={fy} part="jaw" />}
      {(spec.beard === "beard" || spec.beard === "stubble") && (
        <g>
          <clipPath id={`bd-${a.id}`}>
            {spec.beard === "beard" ? <ellipse cx={0} cy={16} rx={101} ry={122} /> : <ellipse rx={rx - 2} ry={ry - 2} />}
          </clipPath>
          <g clipPath={`url(#bd-${a.id})`}>
            {spec.beard === "beard" ? (
              <>
                {/* beard mass: sideburns from the ears, hugging the jaw, tapering up to the lip */}
                <path d={`M -130,22 L -99,30 C -97,62 -68,78 ${-34 + fx * 0.3},74 Q ${fx * 0.4},64 ${34 + fx * 0.3},74 C 68,78 97,62 99,30 L 130,22 L 130,170 L -130,170 Z`} fill={spec.beardColor} />
                <path d="M -70,92 q 8,18 20,26 M 70,92 q -8,18 -20,26 M -20,112 q 4,10 0,18 M 22,112 q -4,10 0,18" stroke={INK} strokeOpacity={0.28} strokeWidth={3} fill="none" strokeLinecap="round" />
              </>
            ) : (
              <path d={`M -130,30 C -96,56 -70,78 ${fx * 0.4},80 C 70,78 96,56 130,30 L 130,170 L -130,170 Z`} fill={INK} opacity={0.18} />
            )}
          </g>
          {spec.beard === "beard" && (
            <g>
              <g clipPath={`url(#bd-${a.id})`}>
                <path d={`M -99,30 C -97,62 -68,78 ${-34 + fx * 0.3},74 Q ${fx * 0.4},64 ${34 + fx * 0.3},74 C 68,78 97,62 99,30`} stroke={INK} strokeWidth={3.5} fill="none" strokeLinejoin="round" />
              </g>
              <clipPath id={`bdl-${a.id}`}>
                <rect x={-140} y={26} width={280} height={160} />
              </clipPath>
              <g clipPath={`url(#bdl-${a.id})`}>
                <ellipse cx={0} cy={16} rx={101} ry={122} fill="none" stroke={INK} strokeWidth={SW} />
              </g>
            </g>
          )}
        </g>
      )}
      <g clipPath={`url(#${clipId})`}>
        <g transform={`translate(${fx},${fy})`}>
          <circle cx={-62} cy={38} r={19} fill="#e8788a" opacity={a.fc.blush} />
          <circle cx={62} cy={38} r={19} fill="#e8788a" opacity={a.fc.blush} />
          {(a.fc.pallor ?? 0) > 0.03 && <ellipse rx={rx} ry={ry} fill="#cfd9e6" opacity={(a.fc.pallor ?? 0) * 0.42} />}
          {(a.fc.flush ?? 0) > 0.03 && <ellipse cy={10} rx={rx} ry={ry * 0.85} fill="#d2453a" opacity={(a.fc.flush ?? 0) * 0.26} />}
        </g>
      </g>
      <g transform={`translate(${fx},${fy})`}>
        {spec.wrinkles && (
          <g stroke={INK} strokeWidth={2.5} opacity={0.5} fill="none" strokeLinecap="round">
            <path d="M -48,-72 Q 0,-82 48,-72" />
            <path d="M -66,-8 l -14,-6 M -66,2 l -16,2" />
            <path d="M 66,-8 l 14,-6 M 66,2 l 16,2" />
            <path d="M -34,60 q -6,12 0,24 M 34,60 q 6,12 0,24" />
          </g>
        )}
        <Eye id={a.id} side={-1} skin={spec.skin} lid={lidL} px={px + 0.8} py={py} glasses={spec.glasses} lashes={lashes} cheek={Math.min(1, a.fc.cheek + (a.fc.lidTense ?? 0) * 0.45)} wet={a.fc.tear ?? 0} />
        <Eye id={a.id} side={1} skin={spec.skin} lid={lidR} px={px - 0.8} py={py} glasses={spec.glasses} lashes={lashes} cheek={Math.min(1, a.fc.cheek + (a.fc.lidTense ?? 0) * 0.45)} wet={a.fc.tear ?? 0} />
        {spec.glasses && <path d="M -11,-4 Q 0,-12 11,-4" stroke={INK} strokeWidth={3.5} fill="none" />}
        <g transform={`translate(-40,${-46 + a.fc.browLy}) rotate(${-a.fc.browLa})`}>
          <path d="M -19,2 Q 0,-8 19,0" stroke={brow} strokeWidth={bw} fill="none" strokeLinecap="round" />
        </g>
        <g transform={`translate(40,${-46 + a.fc.browRy}) rotate(${a.fc.browRa})`}>
          <path d="M -19,0 Q 0,-8 19,2" stroke={brow} strokeWidth={bw} fill="none" strokeLinecap="round" />
        </g>
        <IndiaNose spec={spec} turn={a.turn} />
        {hasBeard && spec.beard !== "stubble" && (
          <g>
            {spec.beard === "beard" && <ellipse cx={0} cy={MOUTH_REST_POS + 8} rx={36} ry={27} fill={spec.skin} stroke={INK} strokeWidth={3} />}
            <path d={spec.beard === "beard" ? "M -32,52 Q -15,40 0,48 Q 15,40 32,52 Q 15,60 0,55 Q -15,60 -32,52 Z" : "M -30,52 Q -14,40 0,48 Q 14,40 30,52 Q 14,58 0,53 Q -14,58 -30,52 Z"} fill={spec.beard === "beard" ? spec.beardColor : spec.hairColor} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          </g>
        )}
        <IndiaBeardExtra spec={spec} />
        <FaceActing a={a} f={f} />
        <FaceConds a={a} f={f} />
        <g transform={`translate(${(a.fc.jawShift ?? 0) * 8 + Math.sin(f * 1.9) * (a.fc.quiver ?? 0) * 1.8},${(a.fc.jaw ?? 0) * 5 + Math.abs(Math.sin(f * 1.3)) * (a.fc.quiver ?? 0) * 1.2 + MOUTH_REST_POS})`}>
          <Mouth a={a} f={f} />
        </g>
      </g>
      {v2On() && <FaceV2 a={a} fx={fx} fy={fy} part="rest" />}
      <HairFront a={a} />
      {v2On() && <HairSheenV2 a={a} />}
      <g transform={`translate(${fx},${fy})`}>
        <IndiaFaceFeatures a={a} f={f} />
      </g>
    </g>
  );
};

// ───────────────────────── props ─────────────────────────
export const PropArt: React.FC<{ kind: PropKind; lit?: boolean; f: number; floorDy: number }> = ({ kind, lit, f, floorDy }) => {
  const ind = indiaPropArt(kind, f, floorDy);
  if (ind !== undefined) return <>{ind}</>;
  switch (kind) {
    case "cup":
      return (
        <g transform="translate(0,-22)">
          <path d="M -13,0 L 13,0 L 10,32 L -10,32 Z" fill="#eef4f6" fillOpacity={0.9} stroke={INK} strokeWidth={3.5} />
          <path d="M -11,6 L 11,6 L 10,14 L -10,14 Z" fill="#b5632f" />
          <path d="M 12,8 q 14,2 0,14" fill="none" stroke={INK} strokeWidth={3} />
          <g fill="#fff" opacity={0.6}>
            <circle cx={-2 + Math.sin(f / 5) * 3} cy={-10} r={4} />
            <circle cx={3 + Math.sin(f / 4) * 3} cy={-20 - ((f % 20) / 20) * 6} r={3} />
          </g>
        </g>
      );
    case "money":
      return (
        <g transform="translate(0,-14) rotate(-12)">
          <rect x={-20} y={-11} width={38} height={22} rx={2} fill="#9fd19a" stroke={INK} strokeWidth={3} />
          <rect x={-14} y={-16} width={38} height={22} rx={2} fill="#b6e0b0" stroke={INK} strokeWidth={3} />
          <circle cx={5} cy={-5} r={5} fill="none" stroke={INK} strokeWidth={2} />
        </g>
      );
    case "umbrella-open":
      return <OpenUmbrella />;
    case "stick":
    case "umbrella":
    case "bat": {
      const len = Math.max(60, floorDy + 6);
      if (kind === "umbrella") {
        return (
          <g>
            <path d="M 0,-10 L 0,-22 Q 0,-34 12,-34 Q 22,-34 22,-24" fill="none" stroke="#6b3e3a" strokeWidth={7} strokeLinecap="round" />
            <path d={`M -10,6 L 10,6 L 6,${len * 0.62} L 0,${len * 0.66} L -6,${len * 0.62} Z`} fill="#2f4f6f" stroke={INK} strokeWidth={3.5} />
            <line x1={0} y1={len * 0.66} x2={0} y2={len} stroke={INK} strokeWidth={4} />
          </g>
        );
      }
      if (kind === "bat") {
        return (
          <g>
            <path d={`M -4,-24 L 4,-24 L 4,${len * 0.35} L 12,${len * 0.4} L 12,${len} L -12,${len} L -12,${len * 0.4} L -4,${len * 0.35} Z`} fill="#d6b27a" stroke={INK} strokeWidth={3.5} />
          </g>
        );
      }
      return (
        <g>
          <path d="M 0,-4 L 0,-22 Q 0,-36 14,-36 Q 24,-36 24,-26" fill="none" stroke="#7a4d2e" strokeWidth={8} strokeLinecap="round" />
          <line x1={0} y1={-6} x2={0} y2={len} stroke="#8a5a38" strokeWidth={8} strokeLinecap="round" />
          <line x1={0} y1={-6} x2={0} y2={len} stroke={INK} strokeWidth={2} strokeOpacity={0.4} />
        </g>
      );
    }
    case "oar": {
      const len = Math.max(80, floorDy);
      return (
        <g>
          <line x1={0} y1={-130} x2={0} y2={len + 20} stroke="#8a5a38" strokeWidth={9} strokeLinecap="round" />
          <rect x={-18} y={len - 70} width={36} height={96} rx={8} fill="#a4713f" stroke={INK} strokeWidth={4} />
          <rect x={-12} y={-142} width={24} height={14} rx={5} fill="#6b3e3a" stroke={INK} strokeWidth={3} />
        </g>
      );
    }
    case "bag":
      return (
        <g transform="translate(0,6)">
          <path d="M -10,0 Q -10,-26 0,-26 Q 10,-26 10,0" fill="none" stroke={INK} strokeWidth={4} />
          <path d="M -30,0 L 30,0 L 24,64 L -24,64 Z" fill="#f4efe4" stroke={INK} strokeWidth={4} />
          <circle cx={-6} cy={34} r={14} fill="#d9503f" stroke={INK} strokeWidth={3} />
          <path d="M 4,28 q 12,-6 16,6 q -6,10 -16,4 Z" fill="#3f9a4a" stroke={INK} strokeWidth={3} />
        </g>
      );
    case "basket":
      return (
        <g transform="translate(0,4)">
          <path d="M -34,18 Q 0,-52 34,18" fill="none" stroke="#7a4d2e" strokeWidth={6} />
          <circle cx={-12} cy={22} r={11} fill="#d9503f" stroke={INK} strokeWidth={3} />
          <circle cx={10} cy={20} r={12} fill="#3f9a4a" stroke={INK} strokeWidth={3} />
          <path d="M -40,26 L 40,26 L 30,76 L -30,76 Z" fill="#c9a064" stroke={INK} strokeWidth={4} />
          <path d="M -36,40 H 36 M -33,54 H 33 M -30,66 H 30" stroke={INK} strokeOpacity={0.3} strokeWidth={2.5} />
        </g>
      );
    case "phone":
      return (
        <g transform="translate(0,-26) rotate(-8)">
          <rect x={-12} y={-20} width={24} height={42} rx={5} fill="#2a2630" stroke={INK} strokeWidth={3.5} />
          <rect x={-9} y={-16} width={18} height={32} rx={2} fill="#9fd0f0" />
        </g>
      );
    case "candle":
      return (
        <g transform="translate(0,-8)">
          <rect x={-6} y={-34} width={12} height={36} rx={3} fill="#fff3df" stroke={INK} strokeWidth={3.5} />
          {lit && (
            <g>
              <ellipse cx={0} cy={-48 + Math.sin(f / 2.5) * 1.5} rx={6} ry={12} fill="#ffb347" stroke={INK} strokeWidth={2.5} />
              <ellipse cx={0} cy={-46} rx={2.5} ry={6} fill="#fff3b0" />
            </g>
          )}
        </g>
      );
    case "fish":
      return (
        <g transform="translate(0,6)">
          <line x1={0} y1={0} x2={0} y2={30} stroke={INK} strokeWidth={3} />
          <g transform="translate(0,64) rotate(90)">
            <path d="M -40,0 Q -8,-22 36,-4 Q -8,20 -40,0 Z" fill="#cfd8de" stroke={INK} strokeWidth={3.5} />
            <path d="M 36,-4 L 54,-16 L 50,0 L 54,14 Z" fill="#aab6bf" stroke={INK} strokeWidth={3} />
          </g>
        </g>
      );
    case "book":
      return (
        <g transform="translate(0,-18) rotate(-8)">
          <rect x={-16} y={-22} width={32} height={42} rx={3} fill="#3b6ea5" stroke={INK} strokeWidth={3.5} />
          <rect x={-12} y={-18} width={24} height={8} fill="#fff3df" opacity={0.8} />
        </g>
      );
    case "towel":
      return (
        <g transform={`translate(0,6) rotate(${Math.sin(f / 7) * 3})`}>
          <path d="M -14,0 L 14,0 L 20,78 L -20,78 Z" fill="#d9503f" stroke={INK} strokeWidth={3.5} />
          <path d="M -17,16 H 17 M -18,34 H 18 M -19,52 H 19 M -5,0 V 78 M 6,0 V 78" stroke="#fff3df" strokeWidth={2.6} opacity={0.85} />
        </g>
      );
    case "plate":
      return (
        <g transform="translate(0,-8)">
          <ellipse cx={0} cy={0} rx={46} ry={10} fill="#f6efe2" stroke={INK} strokeWidth={4} />
          {[-24, -8, 8, 24].map((x, i) => (
            <ellipse key={x} cx={x} cy={-7 - (i % 2) * 3} rx={13} ry={7} fill={i % 2 ? "#e8d3a0" : "#f1e4c0"} stroke={INK} strokeWidth={2.8} />
          ))}
          <path d="M -26,-15 q 4,-8 0,-14 M -6,-16 q 4,-8 0,-14 M 14,-15 q 4,-8 0,-14" stroke="#fff" strokeOpacity={0.7} strokeWidth={3} fill="none" />
        </g>
      );
    case "tray":
      return (
        <g transform="translate(0,-6)">
          <ellipse cx={0} cy={0} rx={70} ry={9} fill="#c9ced2" stroke={INK} strokeWidth={4} />
          {[-30, 0, 30].map((x) => (
            <path key={x} d={`M ${x - 9},-2 L ${x + 9},-2 L ${x + 7},-26 L ${x - 7},-26 Z`} fill="#eef4f6" stroke={INK} strokeWidth={3} />
          ))}
        </g>
      );
    case "newspaper":
      return (
        <g transform="translate(0,-8)">
          <path d="M -64,-58 L 64,-58 L 70,42 L -70,42 Z" fill="#f1e9d4" stroke={INK} strokeWidth={4} />
          <rect x={-52} y={-48} width={104} height={16} fill={INK} opacity={0.75} />
          <g stroke={INK} strokeOpacity={0.45} strokeWidth={3}>
            <path d="M -52,-20 H -4 M -52,-8 H -4 M -52,4 H -4 M -52,16 H -4 M 6,-20 H 52 M 6,-8 H 52 M 6,4 H 52" />
          </g>
          <rect x={6} y={14} width={46} height={20} fill={INK} opacity={0.25} />
        </g>
      );
    case "bowl":
      return (
        <g transform="translate(0,-6)">
          <path d="M -50,-6 Q 0,18 50,-6 L 42,22 Q 0,36 -42,22 Z" fill="#c9a064" stroke={INK} strokeWidth={4.5} />
          <ellipse cx={0} cy={-6} rx={50} ry={11} fill="#5d9a4a" stroke={INK} strokeWidth={4} />
          {[-30, -12, 8, 28, -4].map((x, i) => (
            <circle key={x} cx={x} cy={-8 + (i % 2) * 3} r={6} fill={i % 2 ? "#8fca6a" : "#6fb04f"} stroke={INK} strokeWidth={2} />
          ))}
        </g>
      );
    case "notebook":
      return (
        <g>
          <rect x={-36} y={-78} width={72} height={84} rx={4} fill="#fff8e6" stroke={INK} strokeWidth={4} />
          <rect x={-36} y={-78} width={10} height={84} rx={3} fill="#3b6ea5" stroke={INK} strokeWidth={3} />
          <path d="M -18,-62 H 28 M -18,-50 H 28 M -18,-38 H 28 M -18,-26 H 28 M -18,-14 H 28 M -18,-2 H 28" stroke="#9fb7d6" strokeWidth={2} />
        </g>
      );
    case "pen":
      return (
        <g>
          <path d="M 12,-34 L -9,26" stroke="#2f7f7a" strokeWidth={7} strokeLinecap="round" />
          <path d="M 12,-34 L 8,-22" stroke={INK} strokeWidth={7} strokeLinecap="round" />
          <circle cx={-9} cy={26} r={2.6} fill={INK} />
        </g>
      );
    default:
      return null;
  }
};

// ───────────────────────── limbs ─────────────────────────
const Limb: React.FC<{ a: Pt; j: Pt; e: Pt; w: number; c1: string; c2: string }> = ({ a, j, e, w, c1, c2 }) => (
  <g strokeLinecap="round" strokeLinejoin="round" fill="none">
    <polyline points={`${a.x},${a.y} ${j.x},${j.y} ${e.x},${e.y}`} stroke={INK} strokeWidth={w + 7} />
    <line x1={a.x} y1={a.y} x2={j.x} y2={j.y} stroke={c1} strokeWidth={w} />
    <line x1={j.x} y1={j.y} x2={e.x} y2={e.y} stroke={c2} strokeWidth={w} />
  </g>
);

// ───────────────────────── character ─────────────────────────
const CharacterViewBase: React.FC<{ a: ActorFrame; f: number }> = ({ a, f }) => {
  if (!a.visible) return null;
  const { spec, d } = a;
  const P = a.P;
  const bt = a.bodyTurn;
  const px = a.px;
  const shL = shoulderAt(d, -1, P, bt, a.lean);
  const shR = shoulderAt(d, 1, P, bt, a.lean);
  const shY = shL.y;
  const hipY = -P + 8;
  const skin = spec.skin;
  const outfit = spec.outfit;
  const W = (c: string) => (a.wet > 0.02 && c.startsWith("#") ? shade(c, -30 * a.wet) : c);
  const isSkirt = SKIRT_OUTFITS.has(outfit);
  const longTop = LONG_TOP.has(outfit);
  const pantColor = isSkirt ? skin : spec.bottom;
  const toeFace = a.sit > 0.5 ? a.sitFace : a.face;

  // legs: IK to planted world-space feet (see engine/nav.ts footsteps)
  const legs = solveLegs({ d, px, P, sit: a.sit, sitFace: a.sitFace, face: a.face, feet: a.feet, legOv: a.legOv }).map((l) => ({ S: l.S, hip: l.hip, knee: l.knee, foot: l.foot }));

  const shoe = spec.footwear === "shoes" ? "#3a2f40" : spec.footwear === "sandal" ? skin : skin;
  const strap = spec.footwear === "sandal" ? "#d9503f" : INK;

  // garment (skirt-like). Standing: a flared skirt from waist to hem.
  // Sitting: the SAME cloth morphs (continuously with `a.sit`) into a drape that covers the lap/thighs,
  // folds over the knees and hangs down the shins – so nothing ever slides away and exposes bare skin.
  const hemFrac: number | null = INDIA_HEM[outfit] ?? (outfit === "saree" ? 0.9 : outfit === "frock" ? 0.04 : outfit === "lungi-genji" || outfit === "lungi-shirt" ? 0.6 : outfit === "panjabi" ? 0.1 : outfit === "salwar" || outfit === "uniform-girl" ? 0.0 : null);
  let garment: React.ReactNode = null;
  if (hemFrac !== null) {
    const lL = legs[0];
    const lR = legs[1];
    const sitK = Math.max(0, Math.min(1, a.sit));
    const hl = lerpPt(lL.knee, lL.foot, hemFrac);
    const hr = lerpPt(lR.knee, lR.foot, hemFrac);
    const flare = (outfit === "frock" ? 34 : outfit === "lehenga" ? 42 : outfit === "saree" || outfit === "saree-nivi" ? 24 : outfit === "dhoti-kurta" ? 27 : 18) + Math.abs(Math.sin(a.walk)) * (a.moving ? 8 : 0);
    const wL = { x: px - 36 * d.w, y: -P - 6 };
    const wR = { x: px + 36 * d.w, y: -P - 6 };
    const midY = (wL.y + (hl.y + hr.y) / 2) / 2;
    const color = W(outfit === "saree" ? spec.bottom : longTop || outfit === "frock" ? spec.top : spec.bottom);

    type Cub = { p0: Pt; c1: Pt; c2: Pt; p3: Pt };
    const q2c = (p0: Pt, q: Pt, p3: Pt): Cub => ({
      p0,
      c1: { x: p0.x + ((q.x - p0.x) * 2) / 3, y: p0.y + ((q.y - p0.y) * 2) / 3 },
      c2: { x: p3.x + ((q.x - p3.x) * 2) / 3, y: p3.y + ((q.y - p3.y) * 2) / 3 },
      p3,
    });
    const rev = (c: Cub): Cub => ({ p0: c.p3, c1: c.c2, c2: c.c1, p3: c.p0 });
    const mixP = (p: Pt, q: Pt): Pt => ({ x: lerp(p.x, q.x, sitK), y: lerp(p.y, q.y, sitK) });
    const mixC = (c: Cub, s: Cub): Cub => ({ p0: mixP(c.p0, s.p0), c1: mixP(c.c1, s.c1), c2: mixP(c.c2, s.c2), p3: mixP(c.p3, s.p3) });

    // standing skirt (right curve waist→hem, left curve hem→waist).
    // The silhouette is stretched so it ALWAYS covers both knees and both shins (lifted leg, stride, knee pushed out…).
    const KNEE_PAD = 19; // leg half-width + outline
    const kxMax = Math.max(lL.knee.x, lR.knee.x) + KNEE_PAD;
    const kxMin = Math.min(lL.knee.x, lR.knee.x) - KNEE_PAD;
    const kyMid = (lL.knee.y + lR.knee.y) / 2;
    const hemR0 = { x: Math.max(hr.x, hl.x) + flare, y: hr.y };
    const hemL0 = { x: Math.min(hr.x, hl.x) - flare, y: hl.y };
    // quadratic control so that the curve passes at least through the padded knee
    const qR = { x: Math.max(wR.x + flare * 0.7, 2 * kxMax - (wR.x + hemR0.x) / 2), y: midY };
    const qL = { x: Math.min(wL.x - flare * 0.7, 2 * kxMin - (wL.x + hemL0.x) / 2), y: midY };
    if (kyMid > midY) { qR.y = (midY + kyMid) / 2; qL.y = (midY + kyMid) / 2; }
    const standR = q2c(wR, qR, hemR0);
    const standL = q2c(hemL0, qL, wL);

    let Rc = standR;
    let Lc = standL;
    if (sitK > 0.001) {
      // seated drape, built from the real (IK) knees/feet so it always follows the legs
      const t = a.sitFace;
      // use BOTH legs: the cloth must reach the front-most knee/shin and the back-most shin
      const knees = [lL.knee, lR.knee];
      const hems = [hl, hr];
      const fwd = (p: Pt) => p.x * t;
      const kF = knees.reduce((m, k) => (fwd(k) > fwd(m) ? k : m));
      const hF = hems.reduce((m, k) => (fwd(k) > fwd(m) ? k : m));
      const hB = hems.reduce((m, k) => (fwd(k) < fwd(m) ? k : m));
      const kLow = Math.max(lL.knee.y, lR.knee.y);
      const kHigh = Math.min(lL.knee.y, lR.knee.y, -P);
      const fl = 8 + (outfit === "frock" ? 8 : 0);
      const wFront = t > 0 ? wR : wL;
      const wBack = t > 0 ? wL : wR;
      const hemY = Math.max(hF.y, hB.y, kLow + 16);
      const hemF = { x: hF.x + t * (18 + fl * 0.5), y: hemY };
      const hemB = { x: hB.x - t * 16, y: hemY };
      const front: Cub = {
        p0: wFront,
        c1: { x: lerp(px, kF.x, 0.55), y: -P - 24 },
        c2: { x: kF.x + t * (16 + fl), y: kHigh - 24 },
        p3: hemF,
      };
      const back: Cub = {
        p0: hemB,
        c1: { x: hemB.x - t * 2, y: kLow + 26 },
        c2: { x: px - t * (52 * d.w), y: -P + 26 },
        p3: wBack,
      };
      const sRc = t > 0 ? front : rev(back);
      const sLc = t > 0 ? back : rev(front);
      Rc = mixC(standR, sRc);
      Lc = mixC(standL, sLc);
    }
    const hemR = Rc.p3;
    const hemL = Lc.p0;
    const cp = (p: Pt) => `${p.x},${p.y}`;
    const path = `M ${cp(wL)} L ${cp(wR)} C ${cp(Rc.c1)} ${cp(Rc.c2)} ${cp(Rc.p3)} L ${cp(Lc.p0)} C ${cp(Lc.c1)} ${cp(Lc.c2)} ${cp(Lc.p3)} Z`;
    const clipG = `gm-${a.id}`;
    garment = (
      <g>
        <clipPath id={clipG}>
          <path d={path} />
        </clipPath>
        <path d={path} fill={color} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <g clipPath={`url(#${clipG})`}>
          {(outfit === "lungi-genji" || outfit === "lungi-shirt") && (
            <g stroke={spec.accent} strokeOpacity={0.55} strokeWidth={3}>
              {[0.3, 0.6].map((k) => (
                <line key={k} x1={lerp(wL.x, hemL.x, k)} y1={lerp(wL.y, hemL.y, k)} x2={lerp(wR.x, hemR.x, k)} y2={lerp(wR.y, hemR.y, k)} />
              ))}
              {[0.25, 0.5, 0.75].map((k) => (
                <line key={k} x1={lerp(wL.x, wR.x, k)} y1={wL.y + 4} x2={lerp(hemL.x, hemR.x, k)} y2={lerp(hemL.y, hemR.y, k) - 2} />
              ))}
            </g>
          )}
          {(outfit === "saree" || outfit === "frock" || longTop) && (
            <path d={`M ${hemL.x},${hemL.y - 3} L ${hemR.x},${hemR.y - 3}`} stroke={spec.accent} strokeWidth={outfit === "saree" ? 9 : 5} fill="none" opacity={outfit === "saree" ? 1 : 0.75} />
          )}
          {outfit === "saree" && (
            <path d={`M ${lerp(wL.x, hemL.x, 0.3)},${lerp(wL.y, hemL.y, 0.3)} L ${lerp(wR.x, hemR.x, 0.3)},${lerp(wR.y, hemR.y, 0.3)}`} stroke={spec.accent} strokeWidth={3} opacity={0.6} />
          )}
          {outfit === "dhoti-kurta" && (
            <g stroke={INK} strokeOpacity={0.3} strokeWidth={2.6}>
              {[0.42, 0.5, 0.58].map((k) => (
                <line key={k} x1={lerp(wL.x, wR.x, k)} y1={wL.y + 6} x2={lerp(hemL.x, hemR.x, k)} y2={lerp(hemL.y, hemR.y, k) - 4} />
              ))}
              <path d={`M ${lerp(wL.x, hemL.x, 0.86)},${lerp(wL.y, hemL.y, 0.86)} L ${lerp(wR.x, hemR.x, 0.86)},${lerp(wR.y, hemR.y, 0.86)}`} stroke={spec.accent} strokeOpacity={0.9} strokeWidth={5} />
            </g>
          )}
          {outfit === "lehenga" && (
            <g fill="none">
              <path d={`M ${lerp(wL.x, hemL.x, 0.5)},${lerp(wL.y, hemL.y, 0.5)} L ${lerp(wR.x, hemR.x, 0.5)},${lerp(wR.y, hemR.y, 0.5)}`} stroke="#e3b341" strokeWidth={7} />
              <path d={`M ${lerp(wL.x, hemL.x, 0.92)},${lerp(wL.y, hemL.y, 0.92)} L ${lerp(wR.x, hemR.x, 0.92)},${lerp(wR.y, hemR.y, 0.92)}`} stroke="#e3b341" strokeWidth={9} />
              <path d={`M ${lerp(wL.x, hemL.x, 0.72)},${lerp(wL.y, hemL.y, 0.72)} L ${lerp(wR.x, hemR.x, 0.72)},${lerp(wR.y, hemR.y, 0.72)}`} stroke={spec.accent} strokeWidth={4} strokeDasharray="2 9" strokeLinecap="round" />
            </g>
          )}
          {v2On() && <GarmentFoldsV2 a={a} wL={wL} wR={wR} hemL={hemL} hemR={hemR} outfit={outfit} />}
          {outfit === "saree-nivi" && (
            <g stroke={INK} strokeOpacity={0.28} strokeWidth={2.6}>
              {[0.4, 0.47, 0.54, 0.61].map((k) => (
                <line key={k} x1={lerp(wL.x, wR.x, k)} y1={wL.y + 6} x2={lerp(hemL.x, hemR.x, k)} y2={lerp(hemL.y, hemR.y, k) - 4} />
              ))}
              <path d={`M ${lerp(wL.x, hemL.x, 0.9)},${lerp(wL.y, hemL.y, 0.9)} L ${lerp(wR.x, hemR.x, 0.9)},${lerp(wR.y, hemR.y, 0.9)}`} stroke={spec.accent} strokeOpacity={1} strokeWidth={9} />
            </g>
          )}
        </g>
        <path d={path} fill="none" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        {(outfit === "lungi-genji" || outfit === "lungi-shirt") && <circle cx={px + 4} cy={wL.y + 10} r={9} fill={shade(spec.bottom, -20)} stroke={INK} strokeWidth={3} />}
      </g>
    );
  }

  // V2: arm solution is needed by the torso fold layer (pull toward a raised / reaching arm) – same solver, same result
  const armPre = solveArms({ d, P, bodyTurn: bt, lean: a.lean, arms: a.arms });
  const headPre = headXY(a);
  // torso
  const hw = d.profiled ? 46 * d.hipW * (1 + d.belly * 0.05) : 46 * d.w * (1 + d.belly * 0.12);
  const bell = d.profiled ? 0 : d.belly * 16;
  const midY = (shY + hipY) / 2;
  const legacyTorsoPath = `M ${shL.x - 4},${shY + 2} L ${shR.x + 4},${shY + 2} Q ${shR.x + 10 + bell},${midY} ${px + hw},${hipY} L ${px - hw},${hipY} Q ${shL.x - 10 - bell},${midY} ${shL.x - 4},${shY + 2} Z`;
  // V5 profiled anatomy: shoulder → chest → waist → belly → hip as independent contour controls
  const Ht = hipY - shY;
  const shHalf = Math.abs(shR.x - shL.x) / 2;
  const chestHalf = shHalf * 0.96 + (d.chest - 1) * 10;
  const waistHalf = 36 * d.waist + d.belly * 9;
  const bellyHalf = waistHalf + d.belly * 15;
  const profiledPath = `M ${shL.x - 4},${shY + 2} L ${shR.x + 4},${shY + 2} C ${px + chestHalf + 6},${shY + Ht * 0.12} ${px + chestHalf + 4},${shY + Ht * 0.3} ${px + waistHalf},${midY - Ht * 0.02} C ${px + bellyHalf + 8},${midY + Ht * 0.1} ${px + bellyHalf + 4},${hipY - Ht * 0.2} ${px + hw},${hipY} L ${px - hw},${hipY} C ${px - bellyHalf - 4},${hipY - Ht * 0.2} ${px - bellyHalf - 8},${midY + Ht * 0.1} ${px - waistHalf},${midY - Ht * 0.02} C ${px - chestHalf - 4},${shY + Ht * 0.3} ${px - chestHalf - 6},${shY + Ht * 0.12} ${shL.x - 4},${shY + 2} Z`;
  const torsoPath = d.profiled ? profiledPath : legacyTorsoPath;
  const topColor = W(spec.sweater ?? spec.top);
  const sleeve = outfit === "lungi-genji" ? "none" : INDIA_FULL_SLEEVE.includes(outfit) || outfit === "panjabi" || outfit === "salwar" || outfit === "uniform-girl" || outfit === "shirt-pant" ? "full" : "short";
  const upperColor = sleeve === "none" ? skin : topColor;
  const foreColor = sleeve === "full" ? topColor : skin;

  const torso = (
    <g>
      <path d={torsoPath} fill={topColor} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <path d={`M ${shR.x + 2},${shY + 6} Q ${shR.x + 10 + bell},${midY} ${px + hw - 4},${hipY - 2} L ${px + hw * 0.35},${hipY - 2} Q ${px + 20},${midY} ${px + 14},${shY + 6} Z`} fill={shade(topColor.startsWith("#") ? topColor : "#888888", -26)} opacity={0.28} />
      {outfit === "lungi-genji" && <path d={`M ${px - 26},${shY + 2} Q ${px},${shY + 44} ${px + 26},${shY + 2} Z`} fill={skin} stroke={INK} strokeWidth={4} />}
      {(outfit === "lungi-shirt" || outfit === "shirt-pant" || outfit === "tshirt-pant" || outfit === "uniform-boy") && (
        <g>
          <path d={`M ${px - 22},${shY + 2} L ${px},${shY + 34} L ${px + 22},${shY + 2}`} fill={outfit === "tshirt-pant" ? skin : "none"} stroke={INK} strokeWidth={4} />
          {outfit !== "tshirt-pant" && <path d={`M ${px},${shY + 34} V ${hipY - 4}`} stroke={INK} strokeWidth={3} opacity={0.6} />}
          {outfit === "uniform-boy" && <path d={`M ${px},${shY + 30} l -8,40 l 8,10 l 8,-10 Z`} fill={spec.accent} stroke={INK} strokeWidth={3} />}
          {outfit === "tshirt-pant" && <path d={`M ${px - hw + 8},${midY} H ${px + hw - 8}`} stroke={spec.accent} strokeWidth={9} opacity={0.8} />}
        </g>
      )}
      {outfit === "panjabi" && (
        <g stroke={INK} strokeWidth={3} fill="none">
          <path d={`M ${px},${shY + 2} V ${hipY + 40}`} />
          <path d={`M ${px - 16},${shY + 2} Q ${px},${shY + 22} ${px + 16},${shY + 2}`} />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={px + 6} cy={shY + 34 + i * 26} r={3.4} fill={spec.accent} />
          ))}
        </g>
      )}
      {outfit === "saree" && (
        <g>
          <path d={`M ${shL.x - 6},${shY + 2} L ${shL.x + 36},${shY + 2} L ${px + hw + 4},${hipY} L ${px + hw - 40},${hipY} Z`} fill={spec.bottom} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d={`M ${shL.x + 28},${shY + 6} L ${px + hw - 12},${hipY - 4}`} stroke={spec.accent} strokeWidth={8} opacity={0.9} />
          <path d={`M ${px - hw},${hipY - 10} H ${px + hw}`} stroke={skin} strokeWidth={6} opacity={0.0} />
        </g>
      )}
      {(outfit === "salwar" || outfit === "uniform-girl") && (
        <path d={`M ${shL.x - 2},${shY + 2} L ${shL.x + 34},${shY + 2} L ${px + hw},${hipY + 6} L ${px + hw - 36},${hipY + 6} Z`} fill={spec.accent} stroke={INK} strokeWidth={4} strokeLinejoin="round" opacity={0.95} />
      )}
      {outfit === "frock" && <path d={`M ${px - 30},${shY + 2} Q ${px},${shY + 26} ${px + 30},${shY + 2}`} fill="none" stroke={spec.accent} strokeWidth={6} />}
      {spec.gamchha && (
        <g>
          <path d={`M ${shL.x - 8},${shY} L ${shL.x + 26},${shY} L ${shL.x + 40},${shY + 92} L ${shL.x + 6},${shY + 96} Z`} fill={spec.accent} stroke={INK} strokeWidth={4} />
          <path d={`M ${shL.x - 2},${shY + 22} L ${shL.x + 34},${shY + 20} M ${shL.x + 2},${shY + 48} L ${shL.x + 38},${shY + 46} M ${shL.x + 4},${shY + 72} L ${shL.x + 40},${shY + 70}`} stroke="#fff3df" strokeWidth={3} opacity={0.8} />
        </g>
      )}
      <IndiaTorso a={a} g={{ shL, shR, shY, hipY, px, hw, midY, torsoPath }} f={f} />
      {v2On() && <TorsoV2 a={a} g={{ shL, shR, shY, hipY, px, hw, midY, torsoPath, hx: headPre.hx }} f={f} arms={(["L", "R"] as Hand[]).map((h) => ({ h, sh: armPre[h].sh, end: armPre[h].end }))} sleeveFull={sleeve === "full"} />}
      {d.profiled && <BodyFolds d={d} sit={a.sit} g={{ shL, shR, shY, hipY, px, midY, waistHalf, bellyHalf, chestHalf, hw }} />}
      {v2On() && (outfit === "saree" || outfit === "saree-nivi") && <PalluV2 a={a} g={{ shL, shR, shY, hipY, px, hw, midY, torsoPath, hx: headPre.hx }} />}
      {v2On() && outfit === "salwar-dupatta" && <DupattaV2 a={a} g={{ shL, shR, shY, hipY, px, hw, midY, torsoPath, hx: headPre.hx }} />}
      {a.showBackpack && (
        <g stroke={INK} strokeWidth={4}>
          <path d={`M ${shL.x + 6},${shY} L ${shL.x + 2},${hipY - 20}`} fill="none" stroke="#3a2f40" strokeWidth={9} />
          <path d={`M ${shR.x - 6},${shY} L ${shR.x - 2},${hipY - 20}`} fill="none" stroke="#3a2f40" strokeWidth={9} />
        </g>
      )}
    </g>
  );

  // arms (IK toward the hand targets computed by the director – same solver the validator uses)
  const armSol = solveArms({ d, P, bodyTurn: bt, lean: a.lean, arms: a.arms });
  const handsOut: Record<Hand, Pt> = { L: armSol.L.end, R: armSol.R.end };
  const arms = (["L", "R"] as Hand[]).map((h) => ({ h, sh: armSol[h].sh, r: { joint: armSol[h].joint, end: armSol[h].end } }));

  const backpack = a.showBackpack ? (
    <g>
      <rect x={px - 52 * d.w} y={shY - 10} width={104 * d.w} height={Math.abs(hipY - shY) + 6} rx={22} fill="#4a5d8f" stroke={INK} strokeWidth={SW} />
      <rect x={px - 30 * d.w} y={shY + 40} width={60 * d.w} height={40} rx={10} fill="#6b7fb0" stroke={INK} strokeWidth={3.5} />
    </g>
  ) : null;

  const { hx, hy } = headXY(a);

  const heldProps = a.holds.map((hd, i) => {
    const info = PROP_INFO[hd.kind];
    let at: Pt;
    if (info.mode === "one") at = handsOut[hd.hand as Hand];
    else at = { x: (handsOut.L.x + handsOut.R.x) / 2, y: (handsOut.L.y + handsOut.R.y) / 2 };
    const mirror = hd.kind === "pen" && hd.hand === "L" ? -1 : 1;
    return (
      <g key={i} transform={`translate(${at.x},${at.y}) rotate(${hd.rot}) scale(${mirror},1)`}>
        <PropArt kind={hd.kind} lit={a.litCandle} f={f} floorDy={-at.y} />
        {hd.kind === "broom" && a.task?.kind === "sweep" && <SweepDust y={Math.max(150, -at.y * 1.02)} f={f} />}
      </g>
    );
  });
  const biteNode = a.bite ? (
    <g transform={`translate(${handsOut[a.bite.hand].x},${handsOut[a.bite.hand].y - 7}) scale(${a.bite.size})`}>
      <ellipse rx={13} ry={8} fill="#f1e4c0" stroke={INK} strokeWidth={2.8} />
    </g>
  ) : null;

  return (
    <g transform={`translate(${a.x},${a.y}) scale(${a.s})`}>
      <ellipse cx={px} cy={4 + a.elev / a.s} rx={72 * d.w * (1 - Math.min(0.35, a.elev / a.s / 900))} ry={13} fill={`rgba(110,52,72,${0.18 * (1 - Math.min(0.5, a.elev / a.s / 700))})`} />
      <g transform={`translate(${hx},${hy}) scale(${d.head}) rotate(${a.tilt},0,100)`}>
        <HairBack a={a} />
      </g>
      {backpack}
      {/* legs */}
      {legs.map((l) => (
        <g key={l.S}>
          <Limb a={l.hip} j={l.knee} e={l.foot} w={legW(d)} c1={pantColor} c2={pantColor} />
          {v2On() && <LegV2 a={a} hip={l.hip} knee={l.knee} foot={l.foot} w={legW(d)} color={pantColor} bare={isSkirt || pantColor === skin} />}
        </g>
      ))}
      {legs.map((l) => {
        const ft = l.S > 0 ? a.feet.R : a.feet.L;
        const pv = { x: l.foot.x + toeFace * 24, y: l.foot.y };
        if (v2On()) return <FootV2 key={"ft" + l.S} a={a} foot={l.foot} toe={toeFace as 1 | -1} pitch={ft.pitch} />;
        return (
          <g key={"ft" + l.S} transform={`rotate(${-ft.pitch * toeFace * 57.3} ${pv.x} ${pv.y})`}>
            <ellipse cx={l.foot.x + toeFace * 12} cy={l.foot.y - 2} rx={22} ry={10} fill={shoe} stroke={INK} strokeWidth={4} />
            {spec.footwear === "sandal" && <path d={`M ${l.foot.x - 6},${l.foot.y - 10} L ${l.foot.x + toeFace * 16},${l.foot.y - 4}`} stroke={strap} strokeWidth={5} strokeLinecap="round" />}
          </g>
        );
      })}
      {garment}
      {torso}
      {/* neck */}
      {v2On() ? <NeckV2 a={a} hx={hx} shY={shY} k={d.neck} /> : <rect x={hx - 18} y={shY - 30} width={36} height={40} fill={skin} stroke={INK} strokeWidth={4} />}
      {/* head */}
      <g transform={`translate(${hx},${hy}) scale(${d.head}) rotate(${a.tilt},0,100)`}>
        <Head a={a} f={f} />
      </g>
      {/* arms on top so they can reach the face (drinking, wiping, waving) */}
      {arms.map(({ h, sh, r }) =>
        v2On() ? (
          <ArmV2 key={h} a={a} sh={sh} joint={r.joint} end={r.end} w={armW(d)} c1={upperColor} c2={foreColor} sleeveFull={sleeve === "full"} hand={h} />
        ) : (
          <Limb key={h} a={sh} j={r.joint} e={r.end} w={armW(d)} c1={upperColor} c2={foreColor} />
        )
      )}
      {/* contact-aware hands: BACK pass (palm + fingers of "behind" grips) → held props → FRONT pass (everything else, thumb always) */}
      {v2On() && arms.map(({ h, r }) => <HandV2 key={"hb" + h} a={a} hand={h} joint={r.joint} end={r.end} f={f} pass="back" held={a.holds.find((x) => x.hand === h || x.hand === "both")?.kind} />)}
      {heldProps}
      {biteNode}
      {arms.map(({ h, r }) =>
        v2On() ? (
          <HandV2 key={"h" + h} a={a} hand={h} joint={r.joint} end={r.end} f={f} pass="front" held={a.holds.find((x) => x.hand === h || x.hand === "both")?.kind} />
        ) : (
          <circle key={"h" + h} cx={r.end.x} cy={r.end.y + 2} r={11.5} fill={skin} stroke={INK} strokeWidth={4} />
        )
      )}
      {arms.map(({ h, r }) => (
        <IndiaWrist key={"w" + h} spec={spec} joint={r.joint} end={r.end} hand={h} />
      ))}
      <ShakeDrops a={a} ends={handsOut} f={f} />
      <BodyConds a={a} ends={handsOut} sh={{ L: armSol.L.sh, R: armSol.R.sh }} torso={{ px, midY, hw }} />
      {a.wet > 0.05 && <ellipse cx={px} cy={6} rx={64 * d.w} ry={10} fill="#7fb4d8" opacity={0.28 * a.wet} stroke={INK} strokeOpacity={0.25} strokeWidth={2} />}
    </g>
  );
};

/** V3 wrapper: apparition / invisibility / lying / crawling transforms. Actors without genre state render exactly as before. */
export const CharacterView: React.FC<{ a: ActorFrame; f: number }> = ({ a, f }) => {
  if (!a.visible) return null;
  const x = a.afx;
  if (!x.any) return <CharacterViewBase a={a} f={f} />;
  const alpha = x.invis > 0.5 ? 0.07 + 0.05 * Math.sin(f / 3) : x.alpha;
  if (alpha < 0.01) return null;
  const pivX = a.x + a.px * a.s;
  const pivY = a.y - a.P * a.s;
  // a body lying down rests on its back/side: the pelvis drops to ground (or bed) level
  const lying = x.crawl > 0.05 ? 0 : Math.min(1, Math.abs(x.rot) / 90);
  const drop = lying * Math.max(0, a.P - 30);
  const tf = `translate(${x.dx * a.s},${(x.dy + drop) * a.s}) rotate(${x.rot} ${pivX} ${pivY})`;
  const mid = `gm-${a.id}`;
  const y2 = a.y + x.dy * a.s;
  const filter = x.invis > 0.5 ? "url(#invis-f)" : x.spectral > 0.5 ? "url(#ghost-f)" : undefined;
  const node = (
    <g opacity={alpha} filter={filter} transform={tf}>
      {x.spectral > 0.5 && <ellipse cx={pivX} cy={a.y - 160 * a.s} rx={150 * a.s} ry={260 * a.s} fill="url(#ghost-aura)" />}
      <CharacterViewBase a={a} f={f} />
    </g>
  );
  if (!x.mist) return node;
  return (
    <g>
      <defs>
        <linearGradient id={`gg-${a.id}`} gradientUnits="userSpaceOnUse" x1={0} y1={y2 - 300 * a.s} x2={0} y2={y2 - 20 * a.s}>
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.55" stopColor="#fff" stopOpacity={0.85} />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
        <mask id={mid} maskUnits="userSpaceOnUse" x={a.x - 600} y={a.y - 1400} width={1200} height={1800}>
          <rect x={a.x - 600} y={a.y - 1400} width={1200} height={1800 + 0} fill={`url(#gg-${a.id})`} />
        </mask>
      </defs>
      <g mask={`url(#${mid})`}>{node}</g>
    </g>
  );
};

export { TORSO };
