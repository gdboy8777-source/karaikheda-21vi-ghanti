import React from "react";
import type { Layer, SceneDef } from "../types";
import { INK } from "../furniture";
import { Cow, Dog } from "./animals";
import { Puddle, Sky, BgCrowd, LightSpill } from "./common";
import { Ambassador } from "./v2/vehicles2";
import { Wires, ElectricPole, ShopBoard } from "./kit";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  INDIAN EDITION V5 — institutional interiors & an eastern city lane.
//  Each scene has: architectural shell (wall finish, dado, floor material), foreground/mid/back layers, lighting spill,
//  region-correct signage (Hindi for thana/hospital, Bengali + English for the Kolkata lane), usable spots with
//  seat kinds, blocked footprints for navigation and a metadata block (see SCENE_META) used by QA.
// ═════════════════════════════════════════════════════════════════════════════════════════
const lay = (key: string, y: number, node: React.ReactNode): Layer => ({ key, y, node });
const S = (w = 4.5) => ({ stroke: INK, strokeWidth: w, strokeLinejoin: "round" as const });

// ───────────────────────── shared interior pieces
const CeilingFan: React.FC<{ x: number; y: number; f: number; speed?: number }> = ({ x, y, f, speed = 0.55 }) => {
  const a = f * speed * 57.3;
  return (
    <g>
      <line x1={x} y1={y - 60} x2={x} y2={y} stroke={INK} strokeWidth={5} />
      <rect x={x - 14} y={y} width={28} height={12} rx={4} fill="#d8d2c0" {...S(3.5)} />
      <g transform={`translate(${x},${y + 6}) scale(1,0.16)`}>
        {[0, 120, 240].map((r) => (
          <g key={r} transform={`rotate(${a + r})`}>
            <path d="M 10,-9 L 140,-12 Q 150,0 140,12 L 10,9 Z" fill="#cfc8b6" opacity={0.92} stroke={INK} strokeWidth={9} />
          </g>
        ))}
      </g>
    </g>
  );
};
const TubeLight: React.FC<{ x: number; y: number; w?: number; flicker?: number; f: number; color?: string }> = ({ x, y, w = 190, flicker = 0, f, color = "#fffbe0" }) => {
  const on = flicker > 0 && (f * 7 + Math.floor(f / 13) * 31) % 23 < flicker * 6 ? 0.45 : 1;
  return (
    <g>
      <rect x={x - w / 2} y={y} width={w} height={11} rx={5} fill="#8f8a95" {...S(3.5)} />
      <rect x={x - w / 2 + 6} y={y + 9} width={w - 12} height={9} rx={4.5} fill={color} opacity={on} {...S(3)} />
      <path d={`M ${x - w / 2},${y + 18} L ${x - w * 0.9},${y + 330} L ${x + w * 0.9},${y + 330} L ${x + w / 2},${y + 18} Z`} fill={color} opacity={0.08 * on} />
    </g>
  );
};
const BarredWindow: React.FC<{ x: number; y: number; w: number; h: number; out?: string; bars?: number }> = ({ x, y, w, h, out = "#7da7c8", bars = 5 }) => (
  <g>
    <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} fill="#cfc4a8" {...S(4.5)} />
    <rect x={x} y={y} width={w} height={h} fill={out} {...S(4)} />
    {Array.from({ length: bars }).map((_, i) => (
      <line key={i} x1={x + ((i + 0.5) * w) / bars} y1={y} x2={x + ((i + 0.5) * w) / bars} y2={y + h} stroke="#3b3a42" strokeWidth={6} />
    ))}
    <line x1={x} y1={y + h * 0.5} x2={x + w} y2={y + h * 0.5} stroke="#3b3a42" strokeWidth={5} />
    <rect x={x - 14} y={y + h + 10} width={w + 28} height={12} fill="#b8ad91" {...S(3.5)} />
  </g>
);
const WallClock: React.FC<{ x: number; y: number; f: number; r?: number }> = ({ x, y, f, r = 36 }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill="#fffaf0" {...S(5)} />
    {Array.from({ length: 12 }).map((_, i) => <line key={i} x1={x + Math.sin((i * Math.PI) / 6) * (r - 8)} y1={y - Math.cos((i * Math.PI) / 6) * (r - 8)} x2={x + Math.sin((i * Math.PI) / 6) * (r - 3)} y2={y - Math.cos((i * Math.PI) / 6) * (r - 3)} stroke={INK} strokeWidth={2.2} />)}
    <line x1={x} y1={y} x2={x + Math.sin(f / 900) * r * 0.5} y2={y - Math.cos(f / 900) * r * 0.5} stroke={INK} strokeWidth={4} strokeLinecap="round" />
    <line x1={x} y1={y} x2={x + Math.sin(f / 75) * r * 0.78} y2={y - Math.cos(f / 75) * r * 0.78} stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
  </g>
);
const flrD = (y: number, c1: string, c2: string, tile = 0) => (
  <g>
    <rect x={-500} y={y} width={2920} height={1300 - y} fill={c1} stroke={INK} strokeWidth={5} />
    <rect x={-500} y={y + 110} width={2920} height={1300} fill={c2} opacity={0.45} />
    {tile > 0 && Array.from({ length: Math.ceil(2920 / tile) }).map((_, i) => <line key={i} x1={-500 + i * tile} y1={y} x2={-500 + i * tile * 1.5 - 500 + (i * tile * 0.0)} y2={1100} stroke={INK} strokeOpacity={0.16} strokeWidth={2.4} />)}
    {tile > 0 && [y + 40, y + 100].map((yy) => <line key={yy} x1={-500} y1={yy} x2={2420} y2={yy} stroke={INK} strokeOpacity={0.14} strokeWidth={2.4} />)}
  </g>
);
const Chair: React.FC<{ x: number; y: number; face: 1 | -1; seat?: string; wood?: string; s?: number }> = ({ x, y, face, seat = "#7a2f2f", wood = "#7a5236", s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${face * s},${s})`}>
    <rect x={-66} y={-170} width={20} height={130} rx={8} fill={seat} {...S(4.5)} />
    <rect x={-62} y={-60} width={12} height={60} fill={wood} {...S(4)} />
    <rect x={36} y={-52} width={12} height={52} fill={wood} {...S(4)} />
    <rect x={-70} y={-70} width={120} height={22} rx={6} fill={seat} {...S(4.5)} />
  </g>
);

// ═════════════ 1 · Thana — interrogation room (night, tube-light) ═════════════
const thanaBack: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <rect x={-500} y={-400} width={2920} height={1300} fill="#aebba3" />
      {/* oil-paint dado: dark green lower wall, peeling edge */}
      <rect x={-500} y={600} width={2920} height={300} fill="#3f5f4d" {...S(4)} />
      <rect x={-500} y={592} width={2920} height={14} fill="#e6dec4" {...S(3.5)} />
      {Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M ${60 + i * 230},606 q 14,18 6,46 q -10,-8 -6,-46`} fill="#aebba3" opacity={0.7} />)}
      {/* damp stain + old seepage */}
      <ellipse cx={1400} cy={80} rx={150} ry={64} fill="#8d9b86" opacity={0.35} />
      <BarredWindow x={330} y={250} w={240} h={230} out="#25395a" />
      <rect x={340} y={260} width={220} height={210} fill="#0d1a33" opacity={0.25} />
      {/* notice board with wanted sheets */}
      <rect x={760} y={180} width={360} height={250} fill="#8a6a45" {...S(5)} />
      <rect x={772} y={192} width={336} height={226} fill="#b79565" {...S(3)} />
      {[[790, 205, -3], [900, 210, 2], [1000, 204, -1], [800, 320, 2], [930, 318, -2]].map(([x, y, r], i) => (
        <g key={i} transform={`rotate(${r} ${x + 40} ${y + 50})`}>
          <rect x={x} y={y} width={86} height={104} fill="#f4efe6" {...S(2.8)} />
          <circle cx={x + 43} cy={y + 38} r={18} fill="#c9b99a" stroke={INK} strokeWidth={2} />
          <path d={`M ${x + 22},${y + 78} Q ${x + 43},${y + 52} ${x + 64},${y + 78} Z`} fill="#c9b99a" stroke={INK} strokeWidth={2} />
          <rect x={x + 10} y={y + 88} width={66} height={5} fill={INK} opacity={0.5} />
        </g>
      ))}
      <rect x={810} y={120} width={260} height={46} rx={6} fill="#1f3b5b" {...S(4)} />
      <text x={940} y={152} textAnchor="middle" fontFamily="Hind, 'Noto Sans Devanagari', sans-serif" fontWeight={700} fontSize={30} fill="#fff3df">वांछित अपराधी सूचना</text>
      {/* framed portrait + room sign */}
      <rect x={1230} y={170} width={104} height={136} fill="#6b4a2e" {...S(5)} />
      <rect x={1242} y={182} width={80} height={112} fill="#e8dcc0" {...S(3)} />
      <circle cx={1282} cy={224} r={20} fill="#c9a98a" stroke={INK} strokeWidth={2.4} />
      <path d="M 1250,288 Q 1282,236 1314,288 Z" fill="#f4efe6" stroke={INK} strokeWidth={2.4} />
      <rect x={1380} y={150} width={330} height={74} rx={8} fill="#fff3df" {...S(5)} />
      <text x={1545} y={199} textAnchor="middle" fontFamily="Hind, 'Noto Sans Devanagari', sans-serif" fontWeight={700} fontSize={44} fill="#8e2a2a">पूछताछ कक्ष</text>
      <WallClock x={1560} y={330} f={f} />
      {/* lock-up (hawalaat): iron grille with deep shadow behind */}
      <rect x={1640} y={300} width={330} height={600} fill="#161a1d" {...S(5)} />
      {Array.from({ length: 8 }).map((_, i) => <line key={i} x1={1650 + i * 42} y1={300} x2={1650 + i * 42} y2={900} stroke="#4b4f58" strokeWidth={9} />)}
      <line x1={1640} y1={470} x2={1970} y2={470} stroke="#4b4f58" strokeWidth={9} />
      <line x1={1640} y1={700} x2={1970} y2={700} stroke="#4b4f58" strokeWidth={9} />
      <rect x={1700} y={250} width={220} height={44} rx={6} fill="#8e2a2a" {...S(4)} />
      <text x={1810} y={282} textAnchor="middle" fontFamily="Hind, 'Noto Sans Devanagari', sans-serif" fontWeight={700} fontSize={28} fill="#fff3df">हवालात</text>
      <TubeLight x={760} y={34} w={230} f={f} flicker={0.35} />
      <TubeLight x={1300} y={34} w={230} f={f} />
      <CeilingFan x={1030} y={-40} f={f} />
      {flrD(900, "#7d7a70", "#5b5850", 120)}
    </g>
  );
};
const thanaLayers: SceneDef["layers"] = () => {
  return [
    lay("th-almirah", 930, (
      <g>
        <rect x={40} y={430} width={210} height={470} fill="#6f7f8c" {...S(5)} />
        <line x1={145} y1={430} x2={145} y2={900} stroke={INK} strokeWidth={4} />
        <rect x={120} y={640} width={14} height={34} rx={4} fill="#d8d2c0" {...S(2.5)} />
        <rect x={156} y={640} width={14} height={34} rx={4} fill="#d8d2c0" {...S(2.5)} />
        {[0, 1, 2].map((i) => <rect key={i} x={56} y={460 + i * 38} width={78} height={24} fill="#c9b690" {...S(2.6)} />)}
        <rect x={60} y={420} width={190} height={20} fill="#b9a67d" {...S(3.5)} />
      </g>
    )),
    lay("th-table", 975, (
      <g>
        <rect x={770} y={700} width={290} height={24} fill="#8a5c3b" {...S(5)} />
        <rect x={776} y={724} width={14} height={176} fill="#6e4a30" {...S(4)} />
        <rect x={1040} y={724} width={14} height={176} fill="#6e4a30" {...S(4)} />
        <rect x={790} y={724} width={250} height={150} fill="#7a4f33" {...S(4.4)} />
        <rect x={800} y={734} width={110} height={58} fill="#6e4a30" {...S(3.5)} />
        <rect x={930} y={734} width={100} height={58} fill="#6e4a30" {...S(3.5)} />
        {/* glass top, register, files, tea glass, desk lamp */}
        <rect x={780} y={691} width={270} height={10} fill="#bfe6f7" opacity={0.55} {...S(2.4)} />
        <rect x={810} y={668} width={90} height={24} fill="#8e2a2a" {...S(3.5)} />
        <rect x={830} y={650} width={96} height={20} fill="#c9b690" {...S(3.5)} />
        <path d="M 975,692 l 4,-30 h 24 l 4,30 Z" fill="#e8f1f5" opacity={0.85} stroke={INK} strokeWidth={3} />
        <path d="M 975,676 h 32" stroke="#c9873a" strokeWidth={9} opacity={0.8} />
        <path d="M 1018,692 L 1030,640 L 1058,626" stroke={INK} strokeWidth={5} fill="none" />
        <path d="M 1050,632 L 1086,624 L 1070,654 Z" fill="#d8b04a" {...S(3.5)} />
        <ellipse cx={1068} cy={656} rx={30} ry={22} fill="#fff1b0" opacity={0.2} />
      </g>
    )),
    lay("th-chair-i", 905, <Chair x={1190} y={940} face={-1} seat="#6d2b2b" s={1.08} />),
    lay("th-chair-s", 905, <Chair x={620} y={950} face={1} seat="#3b4a6b" wood="#5a4632" s={1.0} />),
    lay("th-bench", 1000, (
      <g>
        <rect x={1380} y={820} width={220} height={20} fill="#6e4a30" {...S(4.5)} />
        <rect x={1392} y={840} width={12} height={80} fill="#5a3b25" {...S(3.5)} />
        <rect x={1576} y={840} width={12} height={80} fill="#5a3b25" {...S(3.5)} />
      </g>
    )),
    lay("th-matka", 1000, (
      <g>
        <ellipse cx={1290} cy={866} rx={44} ry={46} fill="#b5613c" {...S(4.5)} />
        <rect x={1262} y={816} width={56} height={14} rx={6} fill="#a2532f" {...S(3.5)} />
        <rect x={1280} y={880} width={22} height={34} fill="#c9873a" {...S(3)} />
      </g>
    )),
  ];
};
export const policeThana: SceneDef = {
  id: "police-thana",
  name: "थाना — पूछताछ कक्ष",
  en: "Police station interrogation room — night",
  blurb: "हरी डेडो वाली दीवारें, काँच की मेज़, फ़्लिकर करती ट्यूबलाइट, हवालात की जाली और 'वांछित अपराधी' का नोटिस-बोर्ड।",
  time: "रात",
  floor: { y0: 925, y1: 1035, s0: 0.96, s1: 1.06 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "inspector-seat", kind: "sit", seatKind: "chair", x: 1190, y: 950, seatH: 52, face: -1, why: "मेज़ के पीछे अपनी कुर्सी पर बैठे हैं", roles: ["*"] },
    { id: "suspect-seat", kind: "sit", seatKind: "chair", x: 620, y: 960, seatH: 50, face: 1, why: "पूछताछ की कुर्सी पर बैठा है", roles: ["*"] },
    { id: "door", kind: "stand", x: 210, y: 1000, face: 1, why: "कमरे के दरवाज़े पर खड़ा है", roles: ["*"] },
    { id: "window", kind: "stand", x: 450, y: 985, face: -1, why: "जाली वाली खिड़की के पास खड़ा है", roles: ["*"] },
    { id: "bench", kind: "sit", seatKind: "bench", x: 1490, y: 985, seatH: 50, face: -1, why: "इंतज़ार की बेंच पर बैठा है", roles: ["*"] },
    { id: "lockup", kind: "stand", x: 1760, y: 1010, face: -1, why: "हवालात की जाली के पास है", roles: ["*"] },
  ],
  blocked: [{ x: 770, y: 955, w: 290, h: 30 }, { x: 40, y: 940, w: 210, h: 40 }, { x: 1380, y: 955, w: 220, h: 40 }],
  points: { table: { x: 915, y: 700 }, clock: { x: 1560, y: 330 }, door: { x: 210, y: 780 }, sky: { x: 960, y: 60 } },
  entrances: { left: { x: -120, y: 1000 }, right: { x: 2040, y: 1005 } },
  Back: thanaBack,
  layers: thanaLayers,
  Overlay: ({ ctx }) => (
    <g opacity={0.9 - ctx.blackout}>
      <LightSpill x={760} y={60} w={230} h={0} color="240,255,224" a={0.07} />
      <rect x={0} y={0} width={1920} height={1080} fill="#10261c" opacity={0.1} />
    </g>
  ),
  grade: { warm: "rgba(170,200,150,0.08)", dark: 0.32 },
  light: { shafts: 0.4, motes: 1.4, wash: 0.6 },
};

// ═════════════ 2 · Government hospital general ward (day) ═════════════
const IronBed: React.FC<{ x: number; y: number; sheet?: string; occupied?: boolean }> = ({ x, y, sheet = "#e9f0f2", occupied }) => (
  <g transform={`translate(${x},${y})`}>
    <rect x={-150} y={-120} width={14} height={120} fill="#6b7280" {...S(4)} />
    <rect x={136} y={-84} width={14} height={84} fill="#6b7280" {...S(4)} />
    <rect x={-150} y={-120} width={14} height={8} fill="#8f98a3" />
    <rect x={-146} y={-74} width={290} height={14} fill="#6b7280" {...S(4)} />
    <rect x={-142} y={-66} width={282} height={26} rx={8} fill={sheet} {...S(4.6)} />
    <path d={`M -100,-66 Q -60,${occupied ? -96 : -72} -10,-66`} fill="#cfdde6" stroke={INK} strokeWidth={3.5} />
    <rect x={-136} y={-92} width={62} height={28} rx={12} fill="#f4f8fa" {...S(4)} />
    <rect x={-30} y={-62} width={160} height={22} fill="#7da7c8" opacity={0.65} {...S(3.2)} />
    <line x1={-120} y1={-40} x2={-120} y2={0} stroke="#6b7280" strokeWidth={7} />
    <line x1={118} y1={-40} x2={118} y2={0} stroke="#6b7280" strokeWidth={7} />
    <circle cx={-120} cy={4} r={8} fill="#3b3a42" {...S(2.5)} />
    <circle cx={118} cy={4} r={8} fill="#3b3a42" {...S(2.5)} />
  </g>
);
const DripStand: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => {
  const d = (f * 0.06) % 1;
  return (
    <g transform={`translate(${x},${y})`}>
      <line x1={0} y1={0} x2={0} y2={-300} stroke="#8f98a3" strokeWidth={7} {...{ strokeLinecap: "round" as const }} />
      <path d="M -40,-300 h 80" stroke="#8f98a3" strokeWidth={6} />
      <path d="M -34,0 L 0,-12 L 34,0" fill="none" stroke="#8f98a3" strokeWidth={6} />
      <path d="M -10,-296 q -24,0 -24,30 v 70 q 24,16 48,0 v -70 q 0,-30 -24,-30 Z" fill="#dff2f7" opacity={0.9} stroke={INK} strokeWidth={3.5} />
      <rect x={-22} y={-170} width={34} height={20} fill="#7ec8d8" opacity={0.7} />
      <line x1={-10} y1={-176} x2={-10} y2={-60} stroke="#7ec8d8" strokeWidth={2.4} />
      <circle cx={-10} cy={-176 + d * 80} r={3} fill="#7ec8d8" stroke={INK} strokeWidth={1} opacity={0.9} />
    </g>
  );
};
const wardBack: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <rect x={-500} y={-400} width={2920} height={1300} fill="#d4e6d9" />
      <rect x={-500} y={610} width={2920} height={290} fill="#7aa591" {...S(4)} />
      <rect x={-500} y={602} width={2920} height={12} fill="#f1f6f0" {...S(3.2)} />
      {/* big barred windows with morning light */}
      {[250, 1050, 1750].map((x, i) => <BarredWindow key={i} x={x} y={190} w={200} h={250} out="#bfe3f3" bars={4} />)}
      {[250, 1050].map((x, i) => <path key={i} d={`M ${x},440 L ${x - 120},900 L ${x + 330},900 L ${x + 200},440 Z`} fill="#fff7d6" opacity={0.2} />)}
      {/* ward board */}
      <rect x={620} y={150} width={330} height={96} rx={8} fill="#1f5f7a" {...S(5)} />
      <text x={785} y={196} textAnchor="middle" fontFamily="Hind, 'Noto Sans Devanagari', sans-serif" fontWeight={700} fontSize={42} fill="#fff3df">सामान्य वार्ड · नं. ४</text>
      <text x={785} y={230} textAnchor="middle" fontFamily="Hind, 'Noto Sans Devanagari', sans-serif" fontWeight={600} fontSize={24} fill="#cfeaf2">शांति बनाए रखें</text>
      <rect x={1380} y={150} width={250} height={80} rx={8} fill="#e8f1f5" {...S(5)} />
      <path d="M 1478,164 h 54 v 20 h 20 v 24 h -20 v 20 h -54 v -20 h -20 v -24 h 20 Z" fill="#c43b3b" stroke={INK} strokeWidth={3} transform="translate(-30,-4) scale(0.92)" />
      <WallClock x={1480} y={330} f={f} r={32} />
      {/* curtain rails & blue curtains between beds */}
      <line x1={-100} y1={420} x2={2000} y2={420} stroke="#6b7280" strokeWidth={6} />
      {[150, 640, 1130, 1620].map((x, i) => (
        <path key={i} d={`M ${x},420 q 14,160 0,320 q -22,40 -40,0 q -18,-160 0,-320 Z M ${x + 60},420 q 14,160 0,320 q -22,40 -40,0 q -18,-160 0,-320 Z`} fill="#4f86b5" opacity={0.85} {...S(3.6)} />
      ))}
      <CeilingFan x={520} y={-40} f={f} speed={0.5} />
      <CeilingFan x={1420} y={-40} f={f + 9} speed={0.5} />
      <TubeLight x={980} y={30} w={230} f={f} color="#f4fff2" />
      {flrD(900, "#c9cfc9", "#aeb6b0", 130)}
    </g>
  );
};
const wardLayers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  return [
    lay("wd-bed1", 975, <IronBed x={420} y={960} />),
    lay("wd-bed2", 975, <IronBed x={940} y={960} sheet="#dfe9ee" occupied />),
    lay("wd-bed3", 975, <IronBed x={1460} y={960} />),
    lay("wd-drip", 985, <DripStand x={1110} y={975} f={f} />),
    lay("wd-locker", 985, (
      <g>
        <rect x={560} y={760} width={90} height={190} fill="#b7bfc7" {...S(4.6)} />
        <line x1={605} y1={760} x2={605} y2={950} stroke={INK} strokeWidth={3} />
        <rect x={566} y={740} width={78} height={20} fill="#9ea7b0" {...S(3.5)} />
        <rect x={578} y={706} width={54} height={36} fill="#e8f1f5" {...S(3)} />
        <path d="M 586,720 h 38 M 586,730 h 26" stroke="#c43b3b" strokeWidth={3} />
      </g>
    )),
    lay("wd-stool", 1000, <g><rect x={1040} y={874} width={62} height={14} rx={4} fill="#8f98a3" {...S(3.5)} /><line x1={1050} y1={888} x2={1046} y2={950} stroke="#6b7280" strokeWidth={6} /><line x1={1092} y1={888} x2={1096} y2={950} stroke="#6b7280" strokeWidth={6} /></g>),
    lay("wd-desk", 1005, (
      <g>
        <rect x={1660} y={780} width={260} height={160} fill="#8a7a62" {...S(5)} />
        <rect x={1650} y={766} width={280} height={18} fill="#6e5f49" {...S(4)} />
        <rect x={1700} y={690} width={120} height={78} fill="#fffaf0" {...S(3.5)} />
        <path d="M 1712,712 h 90 M 1712,732 h 70 M 1712,750 h 80" stroke="#2d4a8f" strokeWidth={3} opacity={0.7} />
        <circle cx={1870} cy={740} r={24} fill="#7ec8d8" opacity={0.7} stroke={INK} strokeWidth={3} />
      </g>
    )),
    lay("wd-bg", 860, <BgCrowd x1={1560} x2={1840} y={900} f={f} density="low" seed={3} scale={0.4} women={0.7} />),
  ];
};
export const hospitalWard: SceneDef = {
  id: "hospital-ward",
  name: "सरकारी अस्पताल का जनरल वार्ड",
  en: "Government hospital general ward — morning",
  blurb: "लोहे के पलंग, नीले पर्दे, सैलाइन स्टैंड, हरी डेडो वाली दीवार, सिलिंग फ़ैन और नर्स डेस्क।",
  time: "सुबह",
  floor: { y0: 925, y1: 1035, s0: 0.96, s1: 1.06 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "bed-edge", kind: "sit", seatKind: "bed", x: 1010, y: 968, seatH: 58, face: 1, why: "मरीज़ के पलंग के किनारे बैठा है", roles: ["*"] },
    { id: "bedside-stool", kind: "sit", seatKind: "stool", x: 1180, y: 990, seatH: 50, face: -1, why: "मरीज़ के पास स्टूल पर बैठा है", roles: ["*"] },
    { id: "bed1-side", kind: "stand", x: 600, y: 1000, face: 1, why: "पहले पलंग के पास खड़ा है", roles: ["*"] },
    { id: "door", kind: "stand", x: 190, y: 1005, face: 1, why: "वार्ड के दरवाज़े पर है", roles: ["*"] },
    { id: "nurse-desk", kind: "stand", x: 1620, y: 1015, face: 1, why: "नर्स डेस्क के पास है", roles: ["*"], counter: true },
    { id: "bed3-side", kind: "stand", x: 1330, y: 1000, face: -1, why: "तीसरे पलंग के पास खड़ा है", roles: ["*"] },
  ],
  blocked: [{ x: 280, y: 950, w: 290, h: 30 }, { x: 800, y: 950, w: 290, h: 30 }, { x: 1320, y: 950, w: 290, h: 30 }, { x: 1660, y: 950, w: 260, h: 40 }],
  points: { drip: { x: 1110, y: 760 }, clock: { x: 1480, y: 330 }, door: { x: 190, y: 780 }, sky: { x: 960, y: 60 } },
  entrances: { left: { x: -120, y: 1005 }, right: { x: 2040, y: 1010 } },
  Back: wardBack,
  layers: wardLayers,
  Overlay: ({ ctx }) => (
    <g opacity={0.8 - ctx.blackout}>
      <LightSpill x={350} y={200} w={200} h={0} color="255,247,214" a={0.06} />
    </g>
  ),
  grade: { warm: "rgba(210,235,215,0.1)", dark: 0.08 },
  light: { shafts: 1.3, motes: 1.1, wash: 0.9 },
};

// ═════════════ 3 · Old Kolkata lane (late afternoon, after rain) ═════════════
const tramX = (f: number) => -700 + ((f * 3.1) % 3600);
const kolBack: SceneDef["Back"] = () => {
  const Building: React.FC<{ x: number; y: number; w: number; h: number; tone: string; floors: number; shutter?: string; balcony?: boolean }> = ({ x, y, w, h, tone, floors, shutter = "#3f6f4f", balcony = true }) => (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={tone} {...S(5)} />
      <path d={`M ${x + 20},${y + 40} q 30,40 10,90 q 40,-20 20,-90 Z`} fill="#b6865a" opacity={0.35} />
      <rect x={x - 6} y={y - 20} width={w + 12} height={22} fill="#e6d8b8" {...S(4)} />
      {Array.from({ length: floors }).map((_, fl) => {
        const fy = y + 50 + fl * ((h - 140) / floors);
        const nW = Math.max(2, Math.floor(w / 130));
        return (
          <g key={fl}>
            {Array.from({ length: nW }).map((__, i) => {
              const wx = x + 26 + i * ((w - 52) / nW) + 4;
              return (
                <g key={i}>
                  <rect x={wx} y={fy} width={64} height={96} fill="#2b2030" {...S(3.6)} />
                  <rect x={wx - 24} y={fy} width={26} height={96} fill={shutter} {...S(3.2)} />
                  <rect x={wx + 62} y={fy} width={26} height={96} fill={shutter} {...S(3.2)} />
                  {[0, 1, 2, 3].map((k) => <line key={k} x1={wx - 22} y1={fy + 14 + k * 20} x2={wx} y2={fy + 14 + k * 20} stroke={INK} strokeOpacity={0.45} strokeWidth={2.2} />)}
                  {[0, 1, 2, 3].map((k) => <line key={"r" + k} x1={wx + 64} y1={fy + 14 + k * 20} x2={wx + 86} y2={fy + 14 + k * 20} stroke={INK} strokeOpacity={0.45} strokeWidth={2.2} />)}
                  {balcony && (
                    <g>
                      <rect x={wx - 28} y={fy + 98} width={120} height={9} fill="#6b6b78" {...S(3)} />
                      {Array.from({ length: 9 }).map((_k, k) => <line key={k} x1={wx - 24 + k * 13.5} y1={fy + 72} x2={wx - 24 + k * 13.5} y2={fy + 98} stroke="#2b2b33" strokeWidth={3} />)}
                      <line x1={wx - 28} y1={fy + 72} x2={wx + 92} y2={fy + 72} stroke="#2b2b33" strokeWidth={4} />
                    </g>
                  )}
                  {(fl + i) % 3 === 1 && <rect x={wx + 8} y={fy + 108} width={52} height={40} fill="#d8d2c0" {...S(3)} />}
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
  return (
    <g>
      <Sky id="kol-sky" top="#9fb0bc" bottom="#f1dcb0" y1={520} />
      <ellipse cx={1500} cy={200} rx={260} ry={60} fill="#fff" opacity={0.35} />
      <Building x={-60} y={160} w={620} h={740} tone="#d9b866" floors={4} />
      <Building x={560} y={300} w={560} h={600} tone="#c78a6c" floors={3} shutter="#2f6f7a" />
      <Building x={1120} y={120} w={520} h={780} tone="#c9c1a4" floors={4} shutter="#6a3b2f" />
      <Building x={1640} y={250} w={420} h={650} tone="#b5775a" floors={3} balcony={false} />
      {/* ground-floor shops */}
      <rect x={-60} y={760} width={620} height={140} fill="#2b2030" {...S(4)} />
      <ShopBoard x={20} y={700} w={420} h={64} text="মিষ্টান্ন ভাণ্ডার" sub="Sweets · মিষ্টি দই" bg="#8e2a2a" fg="#fff3df" />
      <ShopBoard x={620} y={745} w={300} h={56} text="চা · টোস্ট" sub="" bg="#2f6f4f" fg="#fff3df" />
      <ShopBoard x={1180} y={742} w={360} h={58} text="বই · খাতা · কলম" sub="" bg="#1f3b5b" fg="#fff3df" />
      <rect x={1180} y={786} width={380} height={114} fill="#3b2a24" {...S(4)} />
      <rect x={1700} y={730} width={300} height={170} fill="#2b2030" {...S(4)} />
      <ShopBoard x={1710} y={690} w={280} h={50} text="Dr. S. Mitra · Clinic" sub="" bg="#e8f1f5" fg="#1f3b5b" />
      {/* tangled overhead wires + tram wire */}
      <Wires x1={-100} x2={2000} y={140} sag={50} n={4} />
      <line x1={-100} y1={96} x2={2020} y2={96} stroke="#2b2b33" strokeWidth={4} />
      {/* wet road */}
      <rect x={-500} y={890} width={2920} height={420} fill="#76777e" stroke={INK} strokeWidth={5} />
      <rect x={-500} y={890} width={2920} height={28} fill="#a99d86" {...S(4)} />
      <path d="M -500,960 H 2420 M -500,1000 H 2420" stroke="#4b4c54" strokeWidth={3} opacity={0.7} />
      {/* tram rails sunk in the road */}
      <line x1={-500} y1={1046} x2={2420} y2={1046} stroke="#44454b" strokeWidth={7} />
      <line x1={-500} y1={1064} x2={2420} y2={1064} stroke="#44454b" strokeWidth={5} />
    </g>
  );
};
const Tram: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x},${y})`}>
    <ellipse cx={0} cy={2} rx={300} ry={10} fill="rgba(43,29,51,0.25)" />
    <rect x={-290} y={-300} width={580} height={250} rx={14} fill="#f1d36a" {...S(5)} />
    <rect x={-290} y={-170} width={580} height={30} fill="#2f6f9a" {...S(4)} />
    <rect x={-300} y={-60} width={600} height={30} fill="#2f6f9a" {...S(4)} />
    <rect x={-290} y={-52} width={580} height={12} fill="#444" />
    {Array.from({ length: 6 }).map((_, i) => <rect key={i} x={-262 + i * 92} y={-270} width={66} height={80} rx={4} fill="#bfe3f3" {...S(3.4)} />)}
    <rect x={-60} y={-340} width={120} height={44} fill="#e8f1f5" {...S(4)} />
    <text x={0} y={-308} textAnchor="middle" fontFamily="'Hind Siliguri', Hind, sans-serif" fontWeight={700} fontSize={26} fill="#1f3b5b">৫ · হাওড়া</text>
    <line x1={0} y1={-340} x2={-40} y2={-420} stroke="#2b2b33" strokeWidth={5} />
    <path d="M -64,-424 h 48" stroke="#2b2b33" strokeWidth={6} />
    <circle cx={-200} cy={-34} r={20} fill="#2b2b33" {...S(3)} />
    <circle cx={200} cy={-34} r={20} fill="#2b2b33" {...S(3)} />
    <circle cx={-285} cy={-120} r={14} fill="#fffbe0" {...S(3)} />
  </g>
);
const kolLayers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  return [
    lay("kl-crowd", 935, <BgCrowd x1={80} x2={1760} y={938} f={f} density="medium" seed={21} scale={0.46} women={0.45} />),
    lay("kl-pole", 780, <ElectricPole x={990} y={940} h={440} />),
    lay("kl-tram", 1052, <Tram x={tramX(f)} y={1060} />),
    lay("kl-taxi", 960, <g transform="translate(1530,968) scale(1.05)"><Ambassador x={0} y={0} f={f} odo={0} speed={0} dir={-1} body="#f0c419" roof="#1f1f26" /></g>),
    lay("kl-chai", 990, (
      <g>
        <rect x={620} y={820} width={250} height={14} fill="#6e4a30" {...S(4)} />
        <rect x={630} y={834} width={10} height={120} fill="#5a3b25" {...S(3.4)} />
        <rect x={850} y={834} width={10} height={120} fill="#5a3b25" {...S(3.4)} />
        <path d="M 660,820 l 8,-34 h 36 l 8,34 Z" fill="#b5613c" {...S(3.4)} />
        <path d="M 720,820 l 6,-26 h 28 l 6,26 Z" fill="#b5613c" {...S(3.4)} />
        <path d="M 790,820 q 0,-40 36,-40 q 36,0 36,40 Z" fill="#9aa3ad" {...S(3.6)} />
        <path d="M 800,774 q 10,-14 0,-26 M 826,772 q 10,-14 0,-26" stroke="#fff" strokeWidth={4} fill="none" opacity={0.6} />
        <rect x={880} y={838} width={44} height={116} fill="#c43b3b" {...S(3.4)} />
      </g>
    )),
    lay("kl-puddle", 1030, <Puddle x={420} y={1030} w={260} f={f} sky="#cfd9d4" />),
    lay("kl-cat", 940, <Dog x={1900} y={1010} f={f} mode="sleep" coat="#b9854f" />),
    lay("kl-cow", 1005, <Cow x={140} y={1018} f={f} kind="gir" mode="graze" s={0.85} />),
  ];
};
export const kolkataGali: SceneDef = {
  id: "kolkata-gali",
  name: "कोलकाता की पुरानी गली",
  en: "Old Kolkata lane — tram, shutters and balconies",
  blurb: "औपनिवेशिक-ढंग की पुरानी इमारतें, हरी लकड़ी की शटर वाली खिड़कियाँ, लोहे की बालकनी, ट्राम की पटरी, बांग्ला साइनबोर्ड और भाड़ की चाय।",
  time: "शाम",
  floor: { y0: 925, y1: 1035, s0: 0.96, s1: 1.05 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "chai-stall", kind: "stand", x: 760, y: 1002, face: 1, why: "चाय की दुकान के पास खड़ा है", roles: ["*"], counter: true },
    { id: "chai-stool", kind: "sit", seatKind: "stool", x: 620, y: 1000, seatH: 46, face: 1, why: "चाय की दुकान के स्टूल पर बैठा है", roles: ["*"] },
    { id: "sweet-shop", kind: "stand", x: 250, y: 990, face: 1, why: "मिठाई की दुकान के सामने है", roles: ["*"] },
    { id: "clinic", kind: "stand", x: 1790, y: 985, face: -1, why: "क्लिनिक की सीढ़ी के पास है", roles: ["*"] },
    { id: "lamp-post", kind: "stand", x: 1030, y: 1012, face: 1, why: "खंभे के नीचे खड़ा है", roles: ["*"] },
    { id: "kerb", kind: "stand", x: 1400, y: 1020, face: -1, why: "सड़क किनारे टैक्सी के पास है", roles: ["*"] },
  ],
  blocked: [{ x: 620, y: 960, w: 250, h: 30 }, { x: 1380, y: 955, w: 330, h: 40 }],
  points: { tram: { x: 960, y: 800 }, wire: { x: 960, y: 96 }, sky: { x: 960, y: 80 } },
  entrances: { left: { x: -120, y: 1000 }, right: { x: 2040, y: 1005 } },
  Back: kolBack,
  layers: kolLayers,
  movers: [{ id: "tram", label: "ट्राम", w: 600, d: 30, at: (f) => ({ x: tramX(f), y: 1056 }) }],
  Overlay: ({ ctx }) => (
    <g opacity={0.8 - ctx.blackout}>
      <LightSpill x={650} y={760} w={180} h={0} color="255,214,150" a={0.05} />
    </g>
  ),
  grade: { warm: "rgba(255,206,140,0.14)", dark: 0.14 },
};

export const INDIA_SCENES_D = [policeThana, hospitalWard, kolkataGali];
export const SCENE_META: Record<string, { region: string; archShell: string; signage: string; wall: string; floor: string; time: string; lighting: string; usableSpots: number }> = {
  "police-thana": { region: "आम उत्तर भारतीय ज़िला थाना", archShell: "single-room interior, barred window, lock-up grille", signage: "Hindi (Devanagari)", wall: "distemper + oil-paint dado", floor: "cement / IPS tiles", time: "night", lighting: "flickering tube-light + ceiling fan", usableSpots: 6 },
  "hospital-ward": { region: "सरकारी ज़िला अस्पताल", archShell: "long general ward, barred windows, curtain rails", signage: "Hindi (Devanagari)", wall: "oil-paint dado (green)", floor: "mosaic / vitrified tiles", time: "morning", lighting: "window shafts + tube-light + fans", usableSpots: 6 },
  "kolkata-gali": { region: "उत्तर कोलकाता (पुरानी गली)", archShell: "4-storey colonial-era façades with louvred shutters, cast-iron balconies", signage: "Bengali + English + Hindi", wall: "lime plaster, damp, peeling", floor: "wet asphalt + tram rails", time: "late afternoon", lighting: "overcast warm", usableSpots: 6 },
};
