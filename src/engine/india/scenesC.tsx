import React from "react";
import type { Layer, SceneDef } from "../types";
import { INK, Rain, Stool, Cloud, Birds } from "../furniture";
import { Piri } from "../assets";
import { PlasterWall, Doorway, ShopBoard, Tulsi, Diya, Marigold, NeemTree, ElectricPole, Wires, Garland } from "./kit";
import { Cow, Dog, Pigeon } from "./animals";
import { Puddle, Sky, Sun, BgCrowd, LightSpill } from "./common";
import { AutoRickshaw } from "./vehicles";
import { Ambassador, CycleRickshaw } from "./v2/vehicles2";
import { BananaLeafMeal, BrassLota, CarvedPillar, FilterCoffee, Gopuram, KeralaRoof, Kolam, Nilavilakku, PressureCooker, SewingMachine, TiffinCarrier, Urli, KeroseneLantern } from "./v2/props2";

const lay = (key: string, y: number, node: React.ReactNode): Layer => ({ key, y, node });

const Palm: React.FC<{ x: number; y: number; s?: number; f: number; ph?: number; lean?: number }> = ({ x, y, s = 1, f, ph = 0, lean = 24 }) => {
  const sw = Math.sin(f * 0.045 + ph) * 3;
  const top = { x: lean + sw * 0.6, y: -330 };
  const fronds = [-150, -118, -86, -58, -28, 8, 34, 62];
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d={`M -10,0 Q ${lean * 0.2},-170 ${top.x - 6},${top.y} L ${top.x + 6},${top.y} Q ${lean * 0.2 + 12},-170 10,0 Z`} fill="#8a6a4a" stroke={INK} strokeWidth={4.4} strokeLinejoin="round" />
      {Array.from({ length: 9 }).map((_, i) => (
        <path key={i} d={`M ${-8 + lean * 0.03 * i},${-i * 34} q 10,-4 20,0`} stroke={INK} strokeOpacity={0.3} strokeWidth={2.4} fill="none" />
      ))}
      {fronds.map((a, i) => {
        const r = ((a + sw * 2) * Math.PI) / 180;
        const L = 150 + (i % 3) * 18;
        const ex = top.x + Math.cos(r) * L;
        const ey = top.y + Math.sin(r) * L * 0.62 + 40;
        return (
          <g key={i}>
            <path d={`M ${top.x},${top.y} Q ${top.x + Math.cos(r) * L * 0.55},${top.y + Math.sin(r) * L * 0.5 - 30} ${ex},${ey}`} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
            <path d={`M ${top.x},${top.y} Q ${top.x + Math.cos(r) * L * 0.55},${top.y + Math.sin(r) * L * 0.5 - 30} ${ex},${ey}`} stroke={i % 2 ? "#3f8a3e" : "#4f9a45"} strokeWidth={5.6} fill="none" strokeLinecap="round" strokeDasharray="9 2.4" />
          </g>
        );
      })}
      <g fill="#b9a24a" stroke={INK} strokeWidth={2.6}>
        <circle cx={top.x - 8} cy={top.y + 12} r={8} />
        <circle cx={top.x + 8} cy={top.y + 14} r={8} />
      </g>
    </g>
  );
};
const BananaPlant: React.FC<{ x: number; y: number; s?: number; f: number; ph?: number }> = ({ x, y, s = 1, f, ph = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M -9,0 L -6,-90 L 6,-90 L 9,0 Z" fill="#9db56a" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    {[-1, -0.35, 0.3, 1].map((k, i) => {
      const sw = Math.sin(f * 0.05 + ph + i) * 3;
      return (
        <path key={i} d={`M 0,-90 Q ${k * 60},${-150 + Math.abs(k) * 30} ${k * 96 + sw},${-90 + Math.abs(k) * 50} Q ${k * 56},${-120 + Math.abs(k) * 30} 0,-90 Z`} fill={i % 2 ? "#5aa545" : "#6ab552"} stroke={INK} strokeWidth={3.6} strokeLinejoin="round" />
      );
    })}
  </g>
);
const flr = (y: number, c1: string, c2: string) => (
  <g>
    <rect x={-500} y={y} width={2920} height={1300 - y} fill={c1} stroke={INK} strokeWidth={5} />
    <rect x={-500} y={y + 100} width={2920} height={1300} fill={c2} opacity={0.5} />
  </g>
);

// ═════════════ Kerala tharavad: nalukettu courtyard in monsoon ═════════════
const keralaBack: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <Sky id="kl-sky" top="#7f9aa6" bottom="#c9d6d2" y1={620} />
      <Cloud x={300} y={120} f={f} s={1.5} speed={0.05} color="#aab6bd" />
      <Cloud x={1250} y={80} f={f} s={1.7} speed={0.04} color="#9eabb3" />
      <Palm x={90} y={700} s={1.25} f={f} lean={30} />
      <Palm x={1780} y={700} s={1.4} f={f} ph={2} lean={-30} />
      <Palm x={1560} y={700} s={1.0} f={f} ph={4} lean={22} />
      <BananaPlant x={1420} y={720} f={f} s={1.2} />
      <BananaPlant x={260} y={730} f={f} s={1} ph={2} />
      {/* main block: laterite-plinth wall + deep sloped roof + carved wooden veranda */}
      <KeralaRoof x={120} y={260} w={1680} h={130} />
      <rect x={140} y={402} width={1640} height={400} fill="#efe3c6" stroke={INK} strokeWidth={5} />
      <rect x={140} y={402} width={1640} height={16} fill="#5a3a22" stroke={INK} strokeWidth={4} />
      <rect x={140} y={760} width={1640} height={110} fill="#a8553a" stroke={INK} strokeWidth={5} />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M 140,${782 + i * 20} H 1780`} stroke={INK} strokeOpacity={0.25} strokeWidth={2} />
      ))}
      <PlasterWall x={140} y={420} w={1640} h={340} tone="#efe3c6" peel={0.15} damp={0.55} />
      {/* wooden doors and louvred windows */}
      <Doorway x={560} y={806} w={150} h={290} color="#6b3f22" />
      <Doorway x={1160} y={806} w={150} h={290} color="#6b3f22" />
      {[330, 880, 1500].map((wx, i) => (
        <g key={i}>
          <rect x={wx} y={470} width={120} height={150} fill="#7a4a2a" stroke={INK} strokeWidth={4.4} />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <path key={k} d={`M ${wx + 8},${482 + k * 22} L ${wx + 112},${474 + k * 22}`} stroke={INK} strokeOpacity={0.55} strokeWidth={4} />
          ))}
        </g>
      ))}
      {/* veranda: roof overhang, pillars, plinth */}
      <rect x={100} y={764} width={1720} height={20} fill="#5a3a22" stroke={INK} strokeWidth={4.4} />
      <rect x={100} y={862} width={1720} height={28} fill="#bdb09a" stroke={INK} strokeWidth={5} />
      <rect x={100} y={886} width={1720} height={14} fill="#8d8068" />
      {flr(900, "#d7cdb6", "#b9ad92")}
      {/* nadumuttam: sunken open court with laterite rim catching the rain */}
      <ellipse cx={960} cy={982} rx={330} ry={54} fill="#8c8068" stroke={INK} strokeWidth={5} />
      <ellipse cx={960} cy={982} rx={300} ry={44} fill="#6f9fb4" stroke={INK} strokeWidth={4} />
      <ellipse cx={960} cy={982} rx={300} ry={44} fill="#cfe6ef" opacity={0.25} />
      {Array.from({ length: 10 }).map((_, i) => (
        <ellipse key={i} cx={760 + ((i * 97 + f * (1.2 + (i % 3) * 0.3)) % 400)} cy={970 + (i % 4) * 11} rx={12 + (i % 3) * 5} ry={3.2} fill="none" stroke="#fff" strokeOpacity={0.6 - ((f + i * 11) % 24) / 40} strokeWidth={2} />
      ))}
    </g>
  );
};
const keralaLayers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  return [
    ...[200, 480, 760, 1060, 1360, 1640].map((px, i) => lay("kl-pil" + i, 893, <CarvedPillar x={px} y={893} h={330} />)),
    lay("kl-lamp", 975, <Nilavilakku x={1450} y={978} f={f} />),
    lay("kl-urli", 985, <Urli x={1590} y={990} f={f} s={0.95} />),
    lay("kl-tulsi", 930, <Tulsi x={230} y={1000} f={f} />),
    lay("kl-lota", 960, <BrassLota x={420} y={958} s={0.9} />),
    lay("kl-piri", 959, <Piri x={600} y={960} h={46} />),
    lay("kl-stool", 957, <Stool x={1300} y={958} h={48} color="#7a4a2a" />),
    lay("kl-meal", 962, <BananaLeafMeal x={1730} y={1022} s={0.9} />),
    lay("kl-lantern", 965, <KeroseneLantern x={96} y={968} f={f} lit />),
    lay("kl-cow", 1005, <Cow x={1760} y={1010} f={f} kind="white" mode="stand" s={0.8} ph={1} />),
    lay("kl-puddle", 1030, <Puddle x={420} y={1030} w={200} f={f} />),
    lay("kl-eave-rain", 1100, <Rain f={f} x={120} y={760} w={1700} h={300} n={34} speed={20} opacity={0.5} seed="kl-eave" />),
  ];
};
export const keralaTharavad: SceneDef = {
  id: "kerala-tharavad",
  name: "केरल का तरवाड़ (नालुकेट्टु आँगन)",
  en: "Kerala tharavad — nalukettu courtyard in monsoon",
  blurb: "ढलवाँ खपरैल की गहरी छत, नक्काशीदार लकड़ी के खंभे, बीच में खुला नादुमुट्टम जिसमें बारिश गिरती है, पीतल का नीलविलक्कू और केले-नारियल के पेड़",
  time: "बरसाती शाम",
  floor: { y0: 906, y1: 1030, s0: 0.96, s1: 1.05 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "gate", kind: "stand", x: 180, y: 1000, face: 1, why: "आँगन के द्वार पर खड़ा है", roles: ["*"] },
    { id: "veranda", kind: "stand", x: 420, y: 985, face: 1, why: "बरामदे में खंभे के पास खड़ा है", roles: ["*"] },
    { id: "peedam", kind: "sit", seatKind: "piri", x: 600, y: 960, seatH: 46, face: 1, why: "बरामदे में लकड़ी के पीढ़े पर बैठी है", roles: ["*"] },
    { id: "court", kind: "stand", x: 960, y: 1020, face: -1, why: "नादुमुट्टम के पास खड़ा है", roles: ["*"] },
    { id: "lamp", kind: "stand", x: 1380, y: 990, face: 1, why: "नीलविलक्कू के पास खड़ा है", roles: ["*"] },
    { id: "stool", kind: "sit", seatKind: "stool", x: 1300, y: 958, seatH: 48, face: -1, why: "बरामदे के स्टूल पर बैठा है", roles: ["*"] },
  ],
  blocked: [{ x: 1410, y: 950, w: 80, h: 34 }, { x: 1530, y: 955, w: 120, h: 40 }, { x: 640, y: 944, w: 130, h: 30 }],
  points: { pot: { x: 700, y: 830 }, door: { x: 560, y: 800 }, sky: { x: 960, y: 120 }, lamp: { x: 1450, y: 900 } },
  entrances: { left: { x: -120, y: 1000 }, right: { x: 2040, y: 1010 } },
  Back: keralaBack,
  layers: keralaLayers,
  Overlay: ({ ctx }) => <Rain f={ctx.f} x={0} y={0} w={1920} h={1080} n={90} speed={26} opacity={0.38} seed="kl-ov" />,
  grade: { warm: "rgba(150,190,170,0.12)", dark: 0.22 },
};

// ═════════════ Chennai / Mylapore-style temple street, morning ═════════════
const CBASE = 3900;
const cycAt = (f: number) => -420 + ((f * 2.2) % CBASE);
const templeBack: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <Sky id="tm-sky" top="#9bd1e8" bottom="#fde9c0" y1={640} />
      <Sun x={1500} y={170} r={46} />
      <Cloud x={700} y={110} f={f} s={1.1} speed={0.06} />
      <Birds f={f} y={230} n={5} speed={1.1} />
      <Gopuram x={520} y={690} s={1.06} />
      <Palm x={1100} y={690} s={1.1} f={f} lean={-20} />
      <Palm x={1730} y={690} s={1.2} f={f} ph={3} lean={26} />
      {/* temple compound wall with red-and-white vertical stripes (kavi-sunnam) */}
      <rect x={-60} y={640} width={1140} height={250} fill="#f4efe6" stroke={INK} strokeWidth={5} />
      {Array.from({ length: 30 }).map((_, i) => (
        <rect key={i} x={-50 + i * 38} y={650} width={19} height={230} fill="#d9573b" opacity={0.9} />
      ))}
      <rect x={-60} y={630} width={1140} height={18} fill="#e6d6b4" stroke={INK} strokeWidth={4.4} />
      {/* row of old houses with thinnai (raised veranda), tiled sloped roofs and wooden pillars */}
      <PlasterWall x={1100} y={450} w={820} h={440} tone="#e8c9a0" peel={0.5} damp={0.5} />
      <KeralaRoof x={1080} y={360} w={860} h={96} />
      <rect x={1100} y={800} width={820} height={100} fill="#b6603a" stroke={INK} strokeWidth={5} />
      <Doorway x={1330} y={820} w={130} h={250} color="#2e7d9a" />
      <Doorway x={1660} y={820} w={130} h={250} color="#8a3a2a" curtain="#e8a23a" />
      <ShopBoard x={1240} y={480} w={330} h={64} text="कॉफ़ी हाउस" sub="फ़िल्टर कॉफ़ी · इडली · वड़ा" bg="#2f6f4f" fg="#fff3df" />
      {flr(890, "#c9b693", "#b6a07c")}
      <rect x={-500} y={890} width={2920} height={26} fill="#a89878" opacity={0.5} />
    </g>
  );
};
const templeLayers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  const x = cycAt(f);
  return [
    lay("tm-crowd", 915, <BgCrowd x1={80} x2={900} y={917} f={f} density="medium" seed={9} scale={0.5} women={0.6} />),
    lay("tm-kolam1", 930, <Kolam x={1390} y={985} w={190} n={5} />),
    lay("tm-kolam2", 930, <Kolam x={1720} y={985} w={150} n={3} color="#f6d7e8" />),
    lay("tm-tulsi", 930, <Tulsi x={1840} y={950} f={f} />),
    lay("tm-pole", 760, <ElectricPole x={1000} y={930} h={420} />),
    lay("tm-wires", 400, <Wires x1={1000} x2={1980} y={520} sag={44} />),
    lay("tm-wires2", 400, <Wires x1={1000} x2={-80} y={520} sag={56} />),
    lay("tm-garland", 960, <g><Garland x1={1280} x2={1600} y={620} f={f} /><Marigold x={1360} y={930} n={6} /></g>),
    lay("tm-coffee", 972, <g><FilterCoffee x={1180} y={968} s={1.0} f={f} /><TiffinCarrier x={1230} y={970} s={0.8} /></g>),
    lay("tm-cooker", 972, <PressureCooker x={1500} y={972} f={f} />),
    lay("tm-sewing", 972, <SewingMachine x={1620} y={972} f={f} />),
    lay("tm-cow", 1000, <Cow x={780} y={1006} f={f} kind="gir" mode="graze" s={0.9} />),
    lay("tm-dog", 1010, <Dog x={110} y={1010} f={f} mode="sleep" coat="#b9854f" />),
    lay("tm-pig1", 945, <Pigeon x={660} y={948} f={f} mode="peck" />),
    lay("tm-ambassador", 948, <g transform="translate(360,948) scale(1.25)"><Ambassador x={0} y={0} f={f} odo={0} speed={0} dir={-1} /></g>),
    lay("tm-cyc", 1056, <g transform={`translate(${x},1058) scale(1.35)`}><CycleRickshaw x={0} y={0} f={f} odo={f * 2.2} speed={2.2} dir={1} passengers /></g>),
  ];
};
export const templeStreet: SceneDef = {
  id: "temple-street",
  name: "मंदिर वाली गली (चेन्नई शैली)",
  en: "Temple street, Tamil Nadu — morning",
  blurb: "गोपुरम, लाल-सफ़ेद धारियों वाली मंदिर की दीवार, थिन्नई वाले पुराने घर, दरवाज़े पर कोलम, फ़िल्टर-कॉफ़ी का ठेला और साइकिल-रिक्शा",
  time: "सुबह",
  floor: { y0: 925, y1: 1035, s0: 0.96, s1: 1.05 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "gate", kind: "stand", x: 240, y: 1000, face: 1, why: "मंदिर के द्वार की ओर जा रहा है", roles: ["*"] },
    { id: "wall", kind: "stand", x: 700, y: 985, face: 1, why: "मंदिर की दीवार के पास खड़ा है", roles: ["*"] },
    { id: "coffee", kind: "stand", x: 1180, y: 1005, face: 1, why: "कॉफ़ी के ठेले के सामने खड़ा है", roles: ["*"], counter: true },
    { id: "thinnai", kind: "sit", seatKind: "stool", x: 1560, y: 956, seatH: 48, face: -1, why: "घर की थिन्नई (चबूतरे) पर बैठा है", roles: ["*"] },
    { id: "door", kind: "stand", x: 1420, y: 1000, face: -1, why: "घर के दरवाज़े पर कोलम के पास खड़ी है", roles: ["*"] },
  ],
  blocked: [{ x: 1130, y: 950, w: 140, h: 30 }, { x: 1450, y: 950, w: 70, h: 30 }, { x: 1580, y: 940, w: 100, h: 40 }],
  points: { cup: { x: 1190, y: 900 }, sky: { x: 960, y: 100 }, door: { x: 1400, y: 820 } },
  entrances: { left: { x: -120, y: 1000 }, right: { x: 2040, y: 1005 } },
  Back: templeBack,
  layers: templeLayers,
  movers: [{ id: "cycrick", label: "साइकिल-रिक्शा", w: 400, d: 40, at: (f) => ({ x: cycAt(f), y: 1058 }) }, { id: "amb", label: "टैक्सी", w: 440, d: 30, at: () => ({ x: 360, y: 948 }) }],
  Overlay: ({ ctx }) => (
    <g opacity={0.8 - ctx.blackout}>
      <LightSpill x={0} y={0} w={1920} h={1080} color="255,226,160" a={0.05} />
    </g>
  ),
  grade: { warm: "rgba(255,214,150,0.12)", dark: 0.1 },
};
export const INDIA_SCENES_C = [keralaTharavad, templeStreet];
export const SCENE_C_PARTS = { AutoRickshaw, NeemTree, Diya, Cow, ShopBoard };
