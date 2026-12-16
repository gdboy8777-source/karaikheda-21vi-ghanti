import React from "react";
import type { ActorFrame } from "../perform";
import type { ActiveCond } from "./actorFx";
import { INK } from "../furniture";
import { VISEME_PARAMS, type MouthParams } from "../lipsync/hindi";

// ─────────────────────────── viseme-driven mouth ───────────────────────────
const CAV = "#5a2330";
const EMO_OPEN: Partial<Record<string, number>> = {
  angry: 1.15, joy: 1.15, laugh: 1.2, surprised: 1.2, terrified: 1.25, shock: 1.1, menacing: 1.05, possessed: 1.15,
  sad: 0.82, tired: 0.78, grief: 0.8, crying: 0.9, "restrained-anger": 0.72, relieved: 0.9, shy: 0.82, nervous: 0.95, pained: 1.0, dazed: 0.8,
};

/** Continuous, co-articulated Hindi mouth. Shape = f(viseme parameters, emotion). Never pops: closed ↔ open is one geometry. */
export const VisMouth: React.FC<{ a: ActorFrame; f: number }> = ({ a, f }) => {
  const vs = a.mouth.vis!;
  const p: MouthParams = vs.p;
  const fc = a.fc;
  const eo = EMO_OPEN[a.emo] ?? 1;
  const sob = vs.k === "SOB" ? Math.sin(f * 1.7) * 1.3 : 0;
  const open = Math.min(1.15, p.open * eo);
  const w = 22 * p.w * (0.82 + 0.22 * fc.mouthW) * (1 + Math.max(0, fc.smile) * 0.12);
  const lift = -fc.smile * 7 * (1 - Math.min(1, open) * 0.55);
  const sk = fc.skew * 6;
  const cL = lift - sk;
  const cR = lift + sk;
  const ymid = fc.smile * 11 - fc.smile * 2 + 0; // same mid-point as the resting line (Q control × ½)
  const hOpen = 27 * open;
  const press = p.press;
  const jaw = open * 3 + sob;
  const cid = `vm-${a.id}`;
  if (open < 0.05) {
    const base = ymid * 0.9 + jaw;
    const sw = 4.5 + press * 1.8;
    return (
      <g>
        <path d={`M ${-w},${cL + jaw} Q 0,${base * 2 - (cL + cR) / 2 + press * 1.5} ${w},${cR + jaw}`} stroke={INK} strokeWidth={sw} fill="none" strokeLinecap="round" />
        {press > 0.6 && <path d={`M ${-w * 0.55},${base + 5} Q 0,${base + 7.5} ${w * 0.55},${base + 5}`} stroke={INK} strokeWidth={2} strokeOpacity={0.35} fill="none" strokeLinecap="round" />}
      </g>
    );
  }
  const yU = ymid * 0.9 - 0.8 - open * 1.2 + jaw * 0.3;
  const yL = yU + hOpen + 1.5;
  const kk = 0.55 + p.round * 0.85;
  const ctrl = (apex: number, c: number) => (apex - 0.25 * c) / 0.75;
  const cm = (cL + cR) / 2;
  const up = ctrl(yU, cm);
  const lo = ctrl(yL, cm);
  const d = `M ${-w},${cL} C ${-w * kk},${up} ${w * kk},${up} ${w},${cR} C ${w * kk},${lo} ${-w * kk},${lo} ${-w},${cL} Z`;
  const th = Math.min(10, hOpen * 0.5);
  const tongueY = yU + 7 + (1 - p.tongue) * Math.max(0, hOpen - 11);
  const tongueH = Math.max(2, Math.min(hOpen * 0.55, 6 + p.tongue * 3));
  return (
    <g transform={`translate(0,${jaw * 0.5})`}>
      <clipPath id={cid}>
        <path d={d} />
      </clipPath>
      <path d={d} fill={CAV} />
      <g clipPath={`url(#${cid})`}>
        {hOpen > 6 && <ellipse cx={0} cy={Math.min(yL + 2, tongueY + 2)} rx={Math.min(w * 0.62, 14 + p.tongue * 3)} ry={tongueH} fill="#e0707f" />}
        {p.tongue > 0.7 && hOpen > 6 && <ellipse cx={0} cy={tongueY - 1} rx={6} ry={2.4} fill="#ee8b97" />}
        {p.teethTop > 0.05 && <path d={`M ${-w * 0.86},${yU - 3} L ${w * 0.86},${yU - 3} L ${w * 0.8},${yU + th * p.teethTop} Q 0,${yU + th * p.teethTop + 2} ${-w * 0.8},${yU + th * p.teethTop} Z`} fill="#fffdf6" />}
        {p.teethBot > 0.05 && hOpen > 6 && <path d={`M ${-w * 0.7},${yL + 3} L ${w * 0.7},${yL + 3} L ${w * 0.62},${yL - th * 0.62 * p.teethBot} Q 0,${yL - th * 0.62 * p.teethBot - 1.5} ${-w * 0.62},${yL - th * 0.62 * p.teethBot} Z`} fill="#fffdf6" />}
      </g>
      <path d={d} fill="none" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      {vs.k === "FV" && <path d={`M ${-w * 0.6},${yL - 1} Q 0,${yL + 4} ${w * 0.6},${yL - 1}`} stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" />}
    </g>
  );
};

// ─────────────────────────── injuries / conditions (stylised, non-graphic) ───────────────────────────
const bruiseCol = (age: number) => (age < 260 ? "rgba(96,52,128,0.52)" : age < 700 ? "rgba(98,86,60,0.5)" : "rgba(170,150,70,0.42)");
const eyeSide = (c: ActiveCond) => c.dir * -1; // dir = side of the hit (1 = victim's screen-right)

export const FaceConds: React.FC<{ a: ActorFrame; f: number }> = ({ a, f }) => {
  const cs = a.afx.conds.filter((c) => c.site !== "torso" && c.site !== "arm" && c.site !== "hand");
  const crying = a.emo === "crying" || a.emo === "grief";
  const hollow = a.afx.possessed > 0.5;
  if (!cs.length && !crying && !hollow && a.afx.spectral < 0.5) return null;
  const out: React.ReactNode[] = [];
  cs.forEach((c, i) => {
    const s = c.dir;
    const k = Math.min(1, 0.4 + c.level * 0.6);
    switch (c.kind) {
      case "slap":
        out.push(
          <g key={i} transform={`translate(${s * 58},34)`} opacity={Math.max(0.2, 0.75 - c.age / 600)}>
            <ellipse rx={26} ry={30} fill="rgba(214,64,70,0.34)" />
            {[-12, -4, 4, 12].map((x) => (
              <path key={x} d={`M ${x},-24 q ${s * 3},24 ${x * 0.2},46`} stroke="rgba(190,40,52,0.5)" strokeWidth={3.5} fill="none" strokeLinecap="round" />
            ))}
          </g>
        );
        break;
      case "bruise":
        out.push(<ellipse key={i} cx={s * 56} cy={30} rx={20 * k} ry={15 * k} fill={bruiseCol(c.age)} transform={`rotate(${s * 18} ${s * 56} 30)`} />);
        break;
      case "black-eye": {
        const es = eyeSide(c);
        out.push(
          <g key={i}>
            <ellipse cx={es * 40} cy={0} rx={27} ry={29} fill={bruiseCol(c.age)} />
            <ellipse cx={es * 40} cy={0} rx={19} ry={22} fill="rgba(60,30,90,0.25)" />
          </g>
        );
        break;
      }
      case "cut":
      case "blood": {
        const x = c.site === "forehead" ? -s * 34 : s * 50;
        const y = c.site === "forehead" ? -78 : 24;
        out.push(
          <g key={i}>
            <path d={`M ${x - 10},${y} l 18,-4 l 4,3`} stroke="#8e1f2c" strokeWidth={4.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            {c.kind === "blood" || c.level > 1.2 ? <path d={`M ${x + 6},${y - 2} q 3,14 1,${20 * k + 8}`} stroke="#b02a36" strokeWidth={3.6} fill="none" strokeLinecap="round" /> : null}
          </g>
        );
        break;
      }
      case "scratches":
        out.push(
          <g key={i} stroke="#a02e3a" strokeWidth={2.6} fill="none" strokeLinecap="round" opacity={0.85}>
            {[0, 1, 2].map((n) => (
              <path key={n} d={`M ${s * (38 + n * 8)},${8 + n * 2} l ${s * 12},${30}`} />
            ))}
          </g>
        );
        break;
      case "bandage":
        out.push(
          <g key={i} transform={c.site === "forehead" ? "translate(-8,-82) rotate(-8)" : `translate(${s * 54},26) rotate(${s * 24})`}>
            {c.site === "forehead" && <path d="M -96,12 Q 0,-12 96,12 L 96,32 Q 0,6 -96,32 Z" fill="#f3ead7" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />}
            <rect x={-20} y={-13} width={40} height={26} rx={4} fill="#f6efe0" stroke={INK} strokeWidth={3.5} />
            <rect x={-10} y={-8} width={20} height={16} rx={2} fill="#e8dcc2" />
            {c.level > 1 && <circle cx={4} cy={0} r={4.5} fill="#b02a36" opacity={0.8} />}
          </g>
        );
        break;
      case "soot":
      case "dirt":
        out.push(
          <g key={i} opacity={0.55} fill={c.kind === "soot" ? "#241b22" : "#6c5236"}>
            <ellipse cx={-34} cy={38} rx={22} ry={11} />
            <ellipse cx={44} cy={-20} rx={18} ry={9} />
            <ellipse cx={4} cy={-72} rx={26} ry={8} />
          </g>
        );
        break;
      case "burn":
        out.push(<ellipse key={i} cx={s * 50} cy={20} rx={22} ry={18} fill="rgba(170,60,40,0.5)" stroke="rgba(110,30,30,0.5)" strokeWidth={3} />);
        break;
      case "sweat":
        out.push(
          <g key={i} fill="#bfe6f2" stroke={INK} strokeWidth={1.6} strokeOpacity={0.5}>
            {[[-54, -62], [48, -56], [-22, -84]].map(([x, y], n) => (
              <path key={n} d={`M ${x},${y + ((f * 0.35 + n * 9) % 22)} q 5,8 0,12 q -5,-4 0,-12 Z`} />
            ))}
          </g>
        );
        break;
      case "pale":
        out.push(<ellipse key={i} cx={0} cy={4} rx={92} ry={98} fill="rgba(226,232,240,0.34)" />);
        break;
      case "hollow-eyes":
        out.push(
          <g key={i}>
            {[-1, 1].map((q) => (
              <g key={q}>
                <ellipse cx={q * 40} cy={0} rx={24} ry={27} fill="rgba(20,10,28,0.78)" />
                <ellipse cx={q * 40} cy={2} rx={11} ry={14} fill="#06020a" />
              </g>
            ))}
          </g>
        );
        break;
      case "glow-eyes":
        out.push(
          <g key={i}>
            {[-1, 1].map((q) => (
              <g key={q}>
                <circle cx={q * 40} cy={-2} r={26} fill="rgba(255,244,190,0.28)" />
                <ellipse cx={q * 40} cy={-2} rx={15} ry={17} fill="#fff6c8" stroke="#e6a23c" strokeWidth={2.5} />
              </g>
            ))}
          </g>
        );
        break;
    }
  });
  if (hollow) out.push(<ellipse key="pe" cx={0} cy={-2} rx={78} ry={30} fill="rgba(20,8,30,0.22)" />);
  if (crying) {
    const k = a.emo === "crying" ? 1 : 0.6;
    out.push(
      <g key="tears">
        {[-1, 1].map((q) => {
          const run = ((f * 0.9 + (q > 0 ? 11 : 0)) % 46) / 46;
          return (
            <g key={q}>
              <path d={`M ${q * 42},20 q ${q * 3},${26 * k} ${q * -2},${52 * k}`} stroke="#9bd6ee" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.85} />
              <ellipse cx={q * 43 + q * 1} cy={22 + run * 54 * k} rx={4.2} ry={6} fill="#c8ecf8" stroke="#7fb9d4" strokeWidth={1.5} />
              <ellipse cx={q * 40} cy={14} rx={20} ry={3.4} fill="#cdeefa" opacity={0.7} />
            </g>
          );
        })}
      </g>
    );
  }
  return <g>{out}</g>;
};

export const BodyConds: React.FC<{ a: ActorFrame; ends: { L: { x: number; y: number }; R: { x: number; y: number } }; sh: { L: { x: number; y: number }; R: { x: number; y: number } }; torso: { px: number; midY: number; hw: number } }> = ({ a, ends, sh, torso }) => {
  const cs = a.afx.conds.filter((c) => c.site === "torso" || c.site === "arm" || c.site === "hand");
  if (!cs.length) return null;
  return (
    <g>
      {cs.map((c, i) => {
        const hand = c.dir > 0 ? "R" : "L";
        const e = ends[hand];
        const s = sh[hand];
        const mx = (e.x * 0.6 + s.x * 0.4);
        const my = (e.y * 0.6 + s.y * 0.4);
        if (c.site === "torso") {
          return (
            <g key={i} opacity={0.88}>
              {c.kind === "blood" ? (
                <g fill="#8e1f2c">
                  <path d={`M ${torso.px + 4},${torso.midY - 22} q 18,-10 28,4 q 6,18 -8,26 q -8,18 -24,6 q -14,-14 4,-36 Z`} />
                  <path d={`M ${torso.px + 18},${torso.midY + 10} q 3,16 0,30`} stroke="#8e1f2c" strokeWidth={4} fill="none" strokeLinecap="round" />
                </g>
              ) : c.kind === "bandage" ? (
                <g transform={`translate(${torso.px + 10},${torso.midY - 10}) rotate(-12)`}>
                  <rect x={-24} y={-16} width={48} height={32} rx={5} fill="#f6efe0" stroke={INK} strokeWidth={3.5} />
                  <rect x={-12} y={-9} width={24} height={18} rx={2} fill="#e8dcc2" />
                </g>
              ) : c.kind === "soot" || c.kind === "dirt" ? (
                <ellipse cx={torso.px - 6} cy={torso.midY} rx={torso.hw * 0.7} ry={22} fill={c.kind === "soot" ? "#241b22" : "#6c5236"} opacity={0.4} />
              ) : (
                <ellipse cx={torso.px + 6} cy={torso.midY} rx={24} ry={20} fill="rgba(200,60,70,0.28)" />
              )}
            </g>
          );
        }
        if (c.kind === "strap-welt")
          return (
            <g key={i} stroke="#b73a48" strokeWidth={5} strokeLinecap="round" opacity={0.85}>
              <path d={`M ${mx - 12},${my - 8} l 22,10`} />
              <path d={`M ${mx - 10},${my + 3} l 22,10`} strokeWidth={3.5} />
            </g>
          );
        if (c.kind === "bandage" || c.kind === "sling")
          return (
            <g key={i} transform={`translate(${mx},${my})`}>
              <rect x={-14} y={-12} width={28} height={24} rx={4} fill="#f6efe0" stroke={INK} strokeWidth={3.2} transform={`rotate(${hand === "R" ? 20 : -20})`} />
              {c.level > 1 && <circle r={4} cx={3} fill="#b02a36" opacity={0.8} />}
            </g>
          );
        return <path key={i} d={`M ${mx - 10},${my} l 20,-4`} stroke="#8e1f2c" strokeWidth={4.5} strokeLinecap="round" fill="none" />;
      })}
    </g>
  );
};

export { VISEME_PARAMS };
