import React from "react";
import type { Layer, SceneDef } from "../types";
import { Basket, Bench, Birds, Cloud, INK, Sofa, Stool, Steam, Crow, Palm } from "../furniture";
import { CharpaiBack, CharpaiFront, Piri, WaterPots } from "../assets";
import { Almirah, ArchOpening, BanyanTree, BarredWindow, Calendar, CeilingFan, Chulha, CropField, Diya, FamilyPhotos, Garland, GhatSteps, GoodsPile, Jharokha, MangoTree, Marigold, MarketStall, Matka, OldTV, PlasterWall, PoojaShelf, PressureCooker, Pond, ShopBoard, Shikhara, TiledRoof, WallClock, WallPosters, Wires } from "./kit";
import { Camel, Cow, Dog, Donkey, Duck, Fish, Frog, Butterfly, Peacock, Pigeon } from "./animals";
import { Handcart } from "./vehicles";
import { BgCrowd, Sky, Sun } from "./common";
import { shade } from "../math";

const lay = (key: string, y: number, node: React.ReactNode): Layer => ({ key, y, node });
const floorBand = (y: number, c1: string, c2: string) => (
  <g>
    <rect x={-500} y={y} width={2920} height={1300 - y} fill={c1} stroke={INK} strokeWidth={5} />
    <rect x={-500} y={y + 80} width={2920} height={1300} fill={c2} opacity={0.45} />
  </g>
);

// ═════════════ 6 · Rajasthan haveli courtyard ═════════════
const haveliBack: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <Sky id="rj-sky" top="#78b6d8" bottom="#f9dba5" y1={500} />
      <Sun x={1560} y={150} r={50} />
      <PlasterWall x={-100} y={170} w={2200} h={720} tone="#e0a066" peel={0.45} />
      <path d="M -100,170 H 2100" stroke={INK} strokeWidth={8} />
      {/* crenellated parapet + chhatris */}
      {Array.from({ length: 30 }).map((_, i) => <path key={i} d={`M ${-90 + i * 74},170 v -34 q 18,-18 36,0 v 34`} fill="#e8b27a" stroke={INK} strokeWidth={4} />)}
      {[300, 1100, 1700].map((x) => (
        <g key={x}>
          <rect x={x - 70} y={40} width={140} height={100} fill="#e8b27a" stroke={INK} strokeWidth={5} />
          <path d={`M ${x - 80},40 Q ${x},-70 ${x + 80},40 Z`} fill="#d99a5a" stroke={INK} strokeWidth={5} />
          <circle cx={x} cy={-30} r={9} fill="#e3b341" stroke={INK} strokeWidth={3} />
        </g>
      ))}
      <Peacock x={640} y={170} f={f} mode="display" s={0.5} />
      {/* arched colonnade on the ground floor + jharokhas above */}
      {[260, 640, 1020, 1400, 1780].map((x, i) => (
        <g key={x}>
          <ArchOpening x={x} y={880} w={200} h={320} tone="#eebd82" inside={i === 2 ? "#6a4a38" : "#4a3328"} />
          <Jharokha x={x - 85} y={270} w={170} tone={i % 2 ? "#d9a066" : "#c98a5a"} />
        </g>
      ))}
      <ShopBoard x={820} y={600} w={400} h={50} text="श्री गजानन हवेली" bg="#8e2a3a" fg="#ffe9a0" />
      {/* patterned courtyard floor */}
      {floorBand(880, "#d9b98a", "#c9a06a")}
      {Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M ${-300 + i * 300},880 l -100,300`} stroke={INK} strokeOpacity={0.13} strokeWidth={3} />)}
      <path d="M 0,960 H 1920 M 0,1040 H 1920" stroke={INK} strokeOpacity={0.13} strokeWidth={3} />
    </g>
  );
};
const haveliLayers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  return [
    lay("rj-camel", 1000, <Camel x={1650} y={1002} f={f} mode="stand" />),
    lay("rj-well", 940, <g transform="translate(980,940)"><ellipse cx={0} cy={4} rx={110} ry={12} fill="rgba(43,29,51,0.2)" /><path d="M -90,0 L -80,-70 L 80,-70 L 90,0 Z" fill="#d8c3a0" stroke={INK} strokeWidth={5} /><ellipse cx={0} cy={-70} rx={80} ry={14} fill="#3a4a5a" stroke={INK} strokeWidth={4} /></g>),
    lay("rj-piri", 960, <Piri x={410} y={962} h={46} />),
    lay("rj-matka", 975, <g><Matka x={160} y={978} s={1.1} /><Matka x={220} y={982} s={0.8} /></g>),
    lay("rj-pigeon", 1030, <Pigeon x={760} y={1034} f={f} mode="peck" />),
    lay("rj-pigeon2", 1034, <Pigeon x={820} y={1038} f={f} mode="walk" ph={4} tone="#b9b4bd" />),
    lay("rj-dog", 1020, <Dog x={1200} y={1022} f={f} mode="sleep" coat="#d9b27a" />),
  ];
};
export const rajasthanHaveli: SceneDef = {
  id: "rajasthan-haveli",
  name: "राजस्थानी हवेली का चौक",
  en: "Rajasthan haveli courtyard",
  blurb: "बलुआ पत्थर की मेहराबें, झरोखे, छतरियाँ, कुआँ और गेट पर बैठा ऊँट",
  time: "दोपहर",
  floor: { y0: 930, y1: 1050, s0: 0.98, s1: 1.05 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "arch-L", kind: "stand", x: 300, y: 960, face: 1, why: "मेहराब के नीचे खड़ा है", roles: ["*"] },
    { id: "piri", kind: "sit", seatKind: "piri", x: 410, y: 962, seatH: 46, face: 1, why: "पीढ़ी पर बैठा है", roles: ["*"] },
    { id: "well", kind: "stand", x: 880, y: 985, face: 1, why: "कुएँ के पास", roles: ["*"] },
    { id: "centre", kind: "stand", x: 1120, y: 1020, face: -1, why: "चौक के बीच खड़ा है", roles: ["*"] },
    { id: "camel", kind: "stand", x: 1480, y: 1030, face: 1, why: "ऊँट के पास खड़ा है", roles: ["*"] },
  ],
  blocked: [{ x: 880, y: 905, w: 200, h: 44 }],
  points: { well: { x: 980, y: 800 }, sky: { x: 960, y: 40 } },
  entrances: { left: { x: -120, y: 985 }, right: { x: 2040, y: 1030 } },
  Back: haveliBack,
  layers: haveliLayers,
  grade: { warm: "rgba(255,210,140,0.14)", dark: 0.1 },
};

// ═════════════ 7 · Sabzi mandi (vegetable / flower market) ═════════════
const mandiBack: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <Sky id="mn-sky" top="#a9d3e8" bottom="#f4e6c6" y1={500} />
      <Cloud x={500} y={120} f={f} s={1} speed={0.07} />
      <Birds f={f} y={200} n={5} />
      <PlasterWall x={-100} y={230} w={2200} h={660} tone="#d9c89a" peel={0.6} damp={0.3} />
      <ShopBoard x={160} y={300} w={420} h={64} text="सब्ज़ी मंडी" sub="ताज़ा सब्ज़ी • सही दाम" bg="#2e7d5b" />
      <ShopBoard x={1330} y={300} w={420} h={64} text="फूल-माला भंडार" sub="गेंदा • गुलाब • कमल" bg="#d6336c" />
      {[0, 1, 2, 3].map((i) => <BarredWindow key={i} x={720 + i * 140} y={360} w={90} h={110} frame="#6b8f9a" lit={i === 2} />)}
      <Wires x1={-100} x2={2100} y={210} sag={60} n={3} />
      <WallPosters x={640} y={600} seed={6} />
      {floorBand(880, "#bfb08c", "#a99a76")}
      {/* wet patch, trampled leaves */}
      <ellipse cx={1000} cy={1010} rx={220} ry={20} fill="#8a9a8f" opacity={0.35} />
      {[300, 760, 1300, 1700].map((x, i) => <path key={i} d={`M ${x},1000 q 16,-10 30,0 q -16,10 -30,0 Z`} fill="#6a9a4a" stroke={INK} strokeWidth={2.4} />)}
    </g>
  );
};
const mandiLayers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  return [
    lay("mn-crowd", 905, <BgCrowd x1={40} x2={1880} y={910} f={f} density="high" seed={3} scale={0.46} women={0.5} />),
    lay("mn-st1", 945, <MarketStall x={380} y={946} w={400} goods={["tomato", "potato", "onion", "greens"]} awning="#d9503f" board="टमाटर 40" />),
    lay("mn-st2", 945, <MarketStall x={880} y={946} w={360} goods={["cauliflower", "lemon", "chilli"]} awning="#2f8f4a" board="ताज़ा हरा" />),
    lay("mn-st3", 945, <MarketStall x={1380} y={946} w={360} goods={["marigold", "marigold", "mango"]} awning="#e8742a" board="फूल" />),
    lay("mn-garland", 700, <Garland x1={1220} x2={1560} y={600} f={f} />),
    lay("mn-basket1", 1010, <Basket x={160} y={1012} w={140} items="potato" />),
    lay("mn-basket2", 1012, <Basket x={1650} y={1014} w={150} items="tomato" />),
    lay("mn-handcart", 1030, <Handcart x={1800} y={1034} f={f} odo={0} speed={0} load="fruit" dir={-1} />),
    lay("mn-cow", 1040, <Cow x={640 + Math.sin(f / 260) * 120} y={1046} f={f} kind="white" mode={Math.cos(f / 260) > 0 ? "walk" : "walk"} odo={Math.cos(f / 260) >= 0 ? 120 * Math.sin(f / 260) : 120 * Math.sin(f / 260)} dir={Math.cos(f / 260) >= 0 ? 1 : -1} s={0.8} />),
    lay("mn-crow", 900, <Crow x={1020} y={900} f={f} />),
    lay("mn-marigold", 1030, <Marigold x={40} y={1034} n={6} />),
  ];
};
export const sabziMandi: SceneDef = {
  id: "sabzi-mandi",
  name: "सब्ज़ी मंडी",
  en: "Vegetable & flower market",
  blurb: "रंग-बिरंगे ठेले, तराज़ू, टोकरियाँ, फूलों की मालाएँ, घूमती गाय और भारी भीड़",
  time: "सुबह",
  floor: { y0: 950, y1: 1060, s0: 0.97, s1: 1.05 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "stall-1", kind: "stand", x: 380, y: 940, face: -1, why: "ठेले के पीछे से सब्ज़ी तौल रहा है", roles: ["*"], counter: true },
    { id: "stall-2", kind: "stand", x: 880, y: 940, face: -1, why: "अपने ठेले के पीछे ग्राहक का इंतज़ार कर रहा है", roles: ["*"], counter: true },
    { id: "stall-3", kind: "stand", x: 1380, y: 940, face: -1, why: "फूलों की माला बना रहा है", roles: ["*"], counter: true },
    { id: "lane-L", kind: "stand", x: 640, y: 1030, face: 1, why: "मोलभाव करने रुका है", roles: ["*"] },
    { id: "lane-M", kind: "stand", x: 1130, y: 1030, face: 1, why: "भाव पूछ रहा है", roles: ["*"] },
    { id: "lane-R", kind: "stand", x: 1620, y: 1030, face: -1, why: "थैला लिए खड़ा है", roles: ["*"] },
    { id: "crate", kind: "sit", seatKind: "stool", x: 160, y: 1020, seatH: 44, face: 1, why: "टोकरी पर बैठकर सुस्ता रहा है", roles: ["*"] },
  ],
  blocked: [{ x: 200, y: 930, w: 360, h: 40 }, { x: 700, y: 930, w: 360, h: 40 }, { x: 1200, y: 930, w: 360, h: 40 }],
  points: { scale: { x: 880, y: 820 }, sky: { x: 960, y: 100 } },
  entrances: { left: { x: -120, y: 1030 }, right: { x: 2040, y: 1030 } },
  Back: mandiBack,
  layers: mandiLayers,
  grade: { warm: "rgba(255,230,170,0.1)", dark: 0.1 },
};

// ═════════════ 8 · Ganga ghat at sunrise ═════════════
const ghatBack: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <Sky id="gh-sky" top="#e8856b" bottom="#ffe0a0" y1={600} />
      <Sun x={960} y={470} r={86} color="#fff0b0" glow="#ffb36b" />
      <Birds f={f} y={170} n={7} speed={1.1} />
      {/* river with glittering sun path, boats and floating diyas */}
      <rect x={-500} y={520} width={2920} height={330} fill="#6f9fb8" stroke={INK} strokeWidth={5} />
      <path d={`M 860,540 L 1060,540 L 1160,840 L 760,840 Z`} fill="#ffd27a" opacity={0.35} />
      {Array.from({ length: 14 }).map((_, i) => <path key={i} d={`M ${-300 + i * 180},${560 + (i % 5) * 54} q 24,-8 50,0 t 50,0`} stroke="#fff" strokeOpacity={0.5} strokeWidth={3} fill="none" />)}
      {[0, 1].map((i) => {
        const bx = 500 + i * 900 + Math.sin(f / 70 + i) * 14;
        return (
          <g key={i} transform={`translate(${bx},${640 + i * 40 + Math.sin(f / 40 + i) * 3})`}>
            <path d="M -130,0 Q 0,40 130,0 L 110,-26 L -110,-26 Z" fill={i ? "#2f7f7a" : "#c8503f"} stroke={INK} strokeWidth={4.5} />
            <path d="M -110,-26 L 110,-26" stroke="#f2c200" strokeWidth={6} />
            <path d="M 10,-26 V -150 L 90,-34 Z" fill="#f4efe6" stroke={INK} strokeWidth={4} />
          </g>
        );
      })}
      {/* city silhouette on the far bank + temple */}
      <Shikhara x={240} y={540} s={0.7} f={f} tone="#e6b88a" flag="#c8281e" />
      <Shikhara x={1700} y={540} s={0.55} f={f} tone="#efd0a0" flag="#e8742a" />
      {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={560 + i * 120} y={440 - (i % 3) * 34} width={96} height={110} fill="#b8887a" stroke={INK} strokeWidth={4} opacity={0.85} />)}
      <BgCrowd x1={200} x2={1700} y={760} f={f} density="low" seed={12} scale={0.26} women={0.5} />
      {/* ghat: wide stone steps up to the promenade */}
      <rect x={-500} y={820} width={2920} height={40} fill="#a99a82" stroke={INK} strokeWidth={5} />
      <GhatSteps x={-300} y={900} w={2520} n={2} tone="#cdb48a" />
      {floorBand(900, "#cdb48a", "#b8a078")}
      {Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M ${-300 + i * 200},900 l -20,300`} stroke={INK} strokeOpacity={0.12} strokeWidth={3} />)}
    </g>
  );
};
const ghatLayers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  return [
    lay("gh-chhatri", 960, <g transform="translate(1380,960)"><path d="M -150,-300 Q 0,-400 150,-300 Z" fill="#c9a64a" stroke={INK} strokeWidth={5} /><path d="M -130,-300 v 300 M 130,-300 v 300" stroke="#7a5a36" strokeWidth={12} /><path d="M 0,-300 v -30" stroke={INK} strokeWidth={5} /><rect x={-110} y={-30} width={220} height={26} fill="#9a6a43" stroke={INK} strokeWidth={4.5} /></g>),
    lay("gh-diyas", 910, <g>{[0, 1, 2, 3, 4].map((i) => <Diya key={i} x={300 + i * 70} y={880 + (i % 2) * 8} f={f + i * 5} s={0.8} />)}</g>),
    lay("gh-pigeons", 990, <g>{[0, 1, 2, 3, 4, 5].map((i) => <Pigeon key={i} x={600 + i * 64} y={992 + (i % 2) * 14} f={f} mode={i % 3 ? "peck" : "walk"} ph={i * 3} tone={i % 2 ? "#8f8a9a" : "#c9c4cc"} />)}</g>),
    lay("gh-cow", 1040, <Cow x={200} y={1044} f={f} kind="gir" mode="rest" s={0.8} />),
    lay("gh-marigold", 1020, <Marigold x={1700} y={1024} n={6} />),
    lay("gh-garland", 940, <Garland x1={1240} x2={1520} y={690} f={f} />),
  ];
};
export const gangaGhat: SceneDef = {
  id: "ganga-ghat",
  name: "गंगा घाट (सूर्योदय)",
  en: "Ganga ghat at sunrise",
  blurb: "सुनहरी नदी, नावें, मंदिर के शिखर, तैरते दीये, कबूतर और घाट की सीढ़ियाँ",
  time: "सूर्योदय",
  floor: { y0: 930, y1: 1050, s0: 0.97, s1: 1.05 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "ghat-L", kind: "stand", x: 400, y: 990, face: 1, why: "घाट पर गंगा की ओर देख रहा है", roles: ["*"] },
    { id: "ghat-M", kind: "stand", x: 900, y: 1020, face: 1, why: "घाट पर सूर्योदय देख रहा है", roles: ["*"] },
    { id: "chhatri", kind: "sit", seatKind: "plank", x: 1380, y: 962, seatH: 34, face: -1, why: "छतरी के नीचे तख़्त पर बैठा है", roles: ["*"] },
    { id: "ghat-R", kind: "stand", x: 1700, y: 1000, face: -1, why: "घाट के दाएँ किनारे पर", roles: ["*"] },
  ],
  blocked: [{ x: 1290, y: 930, w: 190, h: 40 }],
  points: { river: { x: 960, y: 650 }, sky: { x: 960, y: 120 }, sun: { x: 960, y: 470 } },
  entrances: { left: { x: -120, y: 990 }, right: { x: 2040, y: 1000 } },
  Back: ghatBack,
  layers: ghatLayers,
  Overlay: ({ ctx }) => (
    <g style={{ mixBlendMode: "screen" }} opacity={0.8 - ctx.blackout}>
      <path d="M 700,-40 L 1220,-40 L 1500,1100 L 420,1100 Z" fill="rgba(255,210,140,0.07)" />
    </g>
  ),
  grade: { warm: "rgba(255,170,100,0.18)", dark: 0.1 },
};

// ═════════════ 9 · City flat (middle-class apartment) ═════════════
const flatBack: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <rect x={-500} y={-300} width={2920} height={1200} fill="#f1e4c8" />
      <rect x={-500} y={720} width={2920} height={40} fill="#c9a064" stroke={INK} strokeWidth={4} />
      <path d="M -500,60 H 2420" stroke={INK} strokeOpacity={0.12} strokeWidth={4} />
      {/* window with grill, curtain and a view of the neighbouring building */}
      <rect x={120} y={190} width={340} height={400} fill="#b9d7e8" stroke={INK} strokeWidth={6} />
      <rect x={160} y={400} width={90} height={190} fill="#c9a8a0" stroke={INK} strokeWidth={4} opacity={0.8} />
      <rect x={300} y={330} width={120} height={260} fill="#d8b8a0" stroke={INK} strokeWidth={4} opacity={0.8} />
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${160 + i * 70},190 V 590`} stroke={INK} strokeWidth={4} />)}
      <path d="M 120,390 H 460" stroke={INK} strokeWidth={4} />
      <path d="M 100,170 H 480 V 220 Q 440,260 400,220 Q 360,260 320,220 Q 280,260 240,220 Q 200,260 160,220 Q 130,250 100,220 Z" fill="#d6336c" stroke={INK} strokeWidth={4.5} opacity={0.95} />
      <PoojaShelf x={620} y={430} f={f} />
      <Calendar x={780} y={250} />
      <FamilyPhotos x={880} y={260} />
      <WallClock x={1190} y={220} f={f} />
      <Almirah x={1300} y={880} w={180} h={560} color="#6f8aa4" />
      <WallPosters x={1060} y={520} seed={7} />
      {/* dining / kitchen side */}
      <rect x={1500} y={160} width={500} height={720} fill="#d8e8d0" stroke={INK} strokeWidth={5} />
      <path d="M 1500,430 H 2000 M 1500,500 H 2000 M 1500,570 H 2000" stroke="#fff" strokeWidth={3} opacity={0.6} />
      <rect x={1560} y={300} width={400} height={20} fill="#9a6a43" stroke={INK} strokeWidth={4} />
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={1580 + i * 74} y={248} width={54} height={52} rx={8} fill={["#cfd5db", "#b9894a", "#d9503f", "#cfd5db", "#e3b341"][i]} stroke={INK} strokeWidth={3.5} />)}
      {/* tile floor */}
      <rect x={-500} y={880} width={2920} height={400} fill="#cfc6b0" stroke={INK} strokeWidth={5} />
      {Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M ${-300 + i * 280},880 l -140,300`} stroke={INK} strokeOpacity={0.14} strokeWidth={3} />)}
      <path d="M -500,990 H 2420" stroke={INK} strokeOpacity={0.14} strokeWidth={3} />
      <path d="M 640,990 q 200,24 440,0 l -30,70 q -190,24 -380,0 Z" fill="#b8524a" stroke={INK} strokeWidth={4} opacity={0.85} />
    </g>
  );
};
const flatLayers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  return [
    lay("fl-fan", 100, <CeilingFan x={900} y={64} f={f} speed={1} />),
    lay("fl-tv", 900, <g><rect x={560} y={820} width={250} height={70} fill="#6a4a38" stroke={INK} strokeWidth={5} /><OldTV x={680} y={820} f={f} /></g>),
    lay("fl-sofa", 922, <Sofa x={1010} y={922} w={520} color="#7a4f45" />),
    lay("fl-chair1", 962, <Stool x={1640} y={962} h={74} color="#2f6a9a" />),
    lay("fl-table", 960, <g><rect x={1700} y={820} width={220} height={16} rx={4} fill="#b88459" stroke={INK} strokeWidth={5} /><rect x={1712} y={836} width={14} height={126} fill="#8a5a38" stroke={INK} strokeWidth={4} /><rect x={1894} y={836} width={14} height={126} fill="#8a5a38" stroke={INK} strokeWidth={4} /></g>),
    lay("fl-cooker", 830, <g><rect x={1520} y={780} width={420} height={36} fill="#9a9aa6" stroke={INK} strokeWidth={5} /><PressureCooker x={1700} y={780} f={f} /><Chulha x={1850} y={780} f={f} lit pot="#aeb7c0" /></g>),
    lay("fl-plant", 950, <g><Matka x={500} y={952} s={0.7} lid={false} /><path d="M 500,860 q -30,-50 -60,-60 M 500,860 q 10,-60 40,-80 M 500,860 q 40,-30 70,-30" stroke="#4f8a4a" strokeWidth={8} fill="none" strokeLinecap="round" /></g>),
    lay("fl-cat", 1010, <Dog x={380} y={1012} f={f} mode="sit" coat="#e8dcc4" s={0.7} />),
  ];
};
export const cityFlat: SceneDef = {
  id: "city-flat",
  name: "शहर का फ़्लैट (मध्यमवर्गीय)",
  en: "Middle-class city flat",
  blurb: "ड्रॉइंग रूम: सोफ़ा, पुराना टीवी, पूजा का कोना, स्टील की अलमारी, छत का पंखा और रसोई",
  time: "शाम",
  floor: { y0: 930, y1: 1040, s0: 0.97, s1: 1.04 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "sofa-L", kind: "sit", seatKind: "sofa", x: 860, y: 922, seatH: 84, face: -1, why: "सोफ़े पर बैठकर टीवी देख रहा है", roles: ["*"] },
    { id: "sofa-R", kind: "sit", seatKind: "sofa", x: 1150, y: 922, seatH: 84, face: -1, why: "सोफ़े के दूसरे सिरे पर बैठा है", roles: ["*"] },
    { id: "chair", kind: "sit", seatKind: "stool", x: 1640, y: 962, seatH: 74, face: 1, why: "डाइनिंग कुर्सी पर बैठा है", roles: ["*"] },
    { id: "kitchen", kind: "stand", x: 1770, y: 1000, face: 1, why: "रसोई के काउंटर पर खाना बना रही है", roles: ["*"], counter: true },
    { id: "door", kind: "stand", x: 240, y: 1000, face: 1, why: "दरवाज़े के पास", roles: ["*"] },
    { id: "centre", kind: "stand", x: 980, y: 1025, face: -1, why: "कमरे के बीच खड़ा है", roles: ["*"] },
  ],
  blocked: [{ x: 780, y: 880, w: 460, h: 40 }, { x: 1230, y: 880, w: 150, h: 70 }, { x: 1520, y: 760, w: 420, h: 60 }],
  points: { pot: { x: 1700, y: 700 }, door: { x: 140, y: 800 }, tv: { x: 680, y: 740 }, sky: { x: 960, y: 40 } },
  entrances: { left: { x: -120, y: 1000 }, right: { x: 2040, y: 1020 } },
  Back: flatBack,
  layers: flatLayers,
  grade: { warm: "rgba(255,226,170,0.12)", dark: 0.1 },
};

// ═════════════ 10 · Village pond ═════════════
const pondBack: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <Sky id="pd-sky" top="#8fcbe8" bottom="#fdf0cf" y1={620} />
      <Sun x={240} y={170} r={46} />
      <Cloud x={900} y={130} f={f} s={1.2} speed={0.06} />
      <Birds f={f} y={240} n={5} />
      <CropField x={-300} y={520} w={1200} h={120} kind="paddy" f={f} />
      <CropField x={900} y={520} w={1400} h={120} kind="sugarcane" f={f} />
      <MangoTree x={200} y={720} s={1.1} f={f} />
      <BanyanTree x={1560} y={760} s={1.0} f={f} />
      <Palm x={900} y={700} h={420} f={f} ph={2} lean={20} />
      {floorBand(790, "#9bbd6a", "#86a85a")}
      <Pond x={760} y={880} w={760} h={140} f={f} />
      {[0, 1, 2].map((i) => <Fish key={i} x={620 + i * 130} y={886 + (i % 2) * 18} f={f} ph={i * 2} dir={i % 2 ? 1 : -1} c={["#e3b341", "#cfd8de", "#e8742a"][i]} s={0.5} />)}
      <Duck x={560} y={874} f={f} water s={0.7} />
      <Duck x={940} y={888} f={f} water s={0.62} dir={-1} />
      <Cow x={760} y={940} f={f} kind="buffalo" mode="wallow" s={0.5} />
      <path d="M -500,1010 H 2420" stroke="#8a6f4a" strokeWidth={0} />
      {/* dusty path in front */}
      <rect x={-500} y={970} width={2920} height={300} fill="#cdae7a" stroke={INK} strokeWidth={5} />
    </g>
  );
};
const pondLayers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  return [
    lay("pd-chabutra", 1010, <g transform="translate(1480,1010)"><rect x={-200} y={-50} width={400} height={50} fill="#cfc0a0" stroke={INK} strokeWidth={5} /><rect x={-190} y={-60} width={380} height={14} fill="#e0d2b0" stroke={INK} strokeWidth={4} /></g>),
    lay("pd-stone", 985, <g transform="translate(1020,985)"><ellipse cx={0} cy={2} rx={120} ry={12} fill="rgba(43,29,51,0.2)" /><path d="M -110,0 L -90,-44 L 100,-50 L 120,0 Z" fill="#bfb6a8" stroke={INK} strokeWidth={5} /><path d="M -60,-46 q 40,-24 90,-4 l -4,-20 q -40,-14 -84,4 Z" fill="#d6336c" stroke={INK} strokeWidth={4} /></g>),
    lay("pd-matka", 1000, <WaterPots x={1180} y={1000} />),
    lay("pd-cb", 1021.4, <CharpaiBack x={420} y={1022} />),
    lay("pd-cf", 1022.6, <CharpaiFront x={420} y={1022} at={420} />),
    lay("pd-frog", 975, <Frog x={560} y={978} f={f} />),
    lay("pd-bf1", 700, <Butterfly x={1000} y={700} f={f} c="#e8742a" />),
    lay("pd-bf2", 700, <Butterfly x={1300} y={760} f={f} ph={3} c="#f0c419" s={0.8} />),
    lay("pd-goat", 1040, <Donkey x={1750} y={1044} f={f} mode="graze" s={0.8} load />),
    lay("pd-hen", 1050, <g />),
  ];
};
export const villagePond: SceneDef = {
  id: "village-pond",
  name: "गाँव का तालाब",
  en: "Village pond",
  blurb: "तालाब में भैंस, बत्तखें, कमल; आम-बरगद की छाँव, धान और गन्ने के खेत, कपड़े धोने का पत्थर",
  time: "दोपहर",
  floor: { y0: 975, y1: 1060, s0: 0.98, s1: 1.05 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "path-L", kind: "stand", x: 260, y: 1010, face: 1, why: "तालाब की ओर जाती पगडंडी पर", roles: ["*"] },
    { id: "washing", kind: "stand", x: 1020, y: 1020, face: -1, why: "कपड़े धोने के पत्थर के पास", roles: ["*"] },
    { id: "chabutra", kind: "sit", seatKind: "plank", x: 1480, y: 1010, seatH: 50, face: -1, why: "बरगद के चबूतरे पर बैठा है", roles: ["*"] },
    { id: "charpai", kind: "sit", seatKind: "charpai", x: 420, y: 1022, seatH: 50, face: 1, why: "आम की छाँव में चारपाई पर", roles: ["*"] },
    { id: "field", kind: "stand", x: 1700, y: 1040, face: -1, why: "खेत से लौट रहा है", roles: ["*"] },
  ],
  blocked: [{ x: 920, y: 945, w: 200, h: 44 }, { x: 290, y: 996, w: 270, h: 40 }, { x: 1290, y: 975, w: 400, h: 40 }],
  points: { pond: { x: 760, y: 880 }, sky: { x: 960, y: 100 } },
  entrances: { left: { x: -120, y: 1010 }, right: { x: 2040, y: 1040 } },
  Back: pondBack,
  layers: pondLayers,
  grade: { warm: "rgba(255,236,180,0.1)", dark: 0.08 },
};

export const INDIA_SCENES_B = [rajasthanHaveli, sabziMandi, gangaGhat, cityFlat, villagePond];
export const SCENE_B_PARTS = { Bench, Steam, TiledRoof, GoodsPile, Almirah, Chulha, shade, Hand: Handcart };
