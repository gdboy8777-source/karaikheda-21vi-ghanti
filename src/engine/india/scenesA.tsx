import React from "react";
import type { Layer, SceneCtx, SceneDef } from "../types";
import { Bench, INK, Rain, Stool, TinRoof, Birds, Cloud, Hen } from "../furniture";
import { CharpaiBack, CharpaiFront, ClothLine, Piri, WaterPots, CorrugatedTin, BambooFence, Haystack } from "../assets";
import { speedProfile } from "../vehicles";
import { Bunting, CropField, DungCakes, ElectricPole, GoodsPile, HandPump, Chulha, Diya, Garland, Matka, MarketStall, NeemTree, PlasterWall, ShopBoard, Doorway, BarredWindow, Jharokha, ThatchLeanTo, TiledRoof, Tandoor, Tulsi, WallPosters, Wires, WaterTank, StationBoard, Thali, SteelUtensils } from "./kit";
import { AutoRickshaw, Bicycle, ERickshaw, Truck, Bus, TrainSet, Scooter, Motorcycle } from "./vehicles";
import { Cow, Dog, Pigeon, Monkey, Squirrel, Parrot } from "./animals";
import { BgCrowd, LightSpill, Puddle, Sky, Sun } from "./common";

const lay = (key: string, y: number, node: React.ReactNode): Layer => ({ key, y, node });
const dirt = (y: number, c1: string, c2: string) => (
  <g>
    <rect x={-500} y={y} width={2920} height={1300 - y} fill={c1} stroke={INK} strokeWidth={5} />
    <rect x={-500} y={y + 90} width={2920} height={1300} fill={c2} opacity={0.5} />
    {Array.from({ length: 16 }).map((_, i) => (
      <path key={i} d={`M ${-300 + i * 150},${y + 40 + (i % 3) * 36} q 30,-6 56,2`} stroke={INK} strokeOpacity={0.14} strokeWidth={3} fill="none" />
    ))}
  </g>
);

// ═════════════ 1 · UP village courtyard (aangan) ═════════════
export type UpTod = "day" | "dusk" | "night";
export const upBackN = (tod: UpTod, ctx: SceneCtx) => {
  const f = ctx.f;
  const night = tod === "night";
  return (
    <g>
      <Sky id="up-sky" top={night ? "#070b22" : tod === "dusk" ? "#5b4a8a" : "#9fd0ea"} bottom={night ? "#26305e" : tod === "dusk" ? "#f7a85a" : "#fbe7c2"} y1={640} />
      {!night && <Sun x={tod === "dusk" ? 420 : 1560} y={tod === "dusk" ? 470 : 190} r={tod === "dusk" ? 70 : 52} />}
      {night && Array.from({ length: 46 }).map((_, i) => <circle key={i} cx={(i * 397) % 1900 + 10} cy={(i * 131) % 330 + 14} r={i % 7 === 0 ? 2.6 : 1.6} fill="#fff6d8" opacity={0.5 + 0.4 * Math.sin(f / 18 + i)} />)}
      {!night && <Cloud x={420} y={150} f={f} s={1.1} speed={0.08} />}
      {!night && <Cloud x={1100} y={90} f={f} s={0.8} speed={0.05} />}
      {!night && <Birds f={f} y={250} n={4} speed={1.2} />}
      <CropField x={-300} y={540} w={2500} h={110} kind="wheat" f={f} />
      <NeemTree x={1230} y={700} s={1.15} f={f} />
      <NeemTree x={1760} y={700} s={0.9} f={f} ph={2} />
      {/* boundary mud wall with dung-cake stack and a gate gap */}
      <PlasterWall x={-100} y={640} w={2200} h={230} tone="#d6b48a" peel={0.5} damp={0.5} />
      <path d="M -100,640 h 2200" stroke={INK} strokeWidth={8} />
      <rect x={1010} y={652} width={240} height={220} fill="#bfae8f" opacity={0.0} />
      {/* main house: mud walls, country-tile roof, verandah with thatched lean-to */}
      <PlasterWall x={40} y={380} w={640} h={500} tone="#cfa77a" peel={0.7} damp={0.6} />
      <TiledRoof x={40} y={380} w={640} h={110} />
      <ThatchLeanTo x={70} y={700} w={560} h={72} />
      <Doorway x={250} y={880} w={120} h={230} color="#5b6f8c" />
      <Doorway x={470} y={880} w={110} h={220} color="#8a5a38" curtain="#d9503f" />
      <BarredWindow x={560} y={520} w={80} h={100} frame="#6b8f9a" />
      <WallPosters x={84} y={470} seed={1} />
      <path d="M 120,880 h 520" stroke={INK} strokeOpacity={0.2} strokeWidth={12} />
      {/* electric wire with meter box on a pole, as in the village */}
      <ElectricPole x={900} y={700} h={460} />
      <Wires x1={900} x2={-60} y={240} sag={50} />
      <Wires x1={900} x2={1980} y={240} sag={60} />
      {/* shed for cattle on the right */}
      <TinRoof x={1380} y={560} w={520} h={90} color="#a8a29a" slope={26} />
      <rect x={1396} y={606} width={14} height={270} fill="#7a5a36" stroke={INK} strokeWidth={4} />
      <rect x={1880} y={606} width={14} height={270} fill="#7a5a36" stroke={INK} strokeWidth={4} />
      <Haystack x={1830} y={880} s={0.8} />
      {/* yard floor: lipai-plastered earth */}
      {dirt(870, "#d9b88e", "#cfa77a")}
      <ellipse cx={1080} cy={930} rx={150} ry={22} fill="none" stroke="#b78e5f" strokeWidth={5} opacity={0.5} />
      <ellipse cx={1080} cy={930} rx={96} ry={13} fill="none" stroke="#b78e5f" strokeWidth={4} opacity={0.5} />
    </g>
  );
};
const upBack: SceneDef["Back"] = ({ ctx }) => upBackN("day", ctx);
const upLayers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  return [
    lay("up-dung", 880, <DungCakes x={140} y={880} />),
    lay("up-matka", 905, <g><Matka x={760} y={906} s={0.9} /><Matka x={810} y={910} s={0.75} lid={false} /></g>),
    lay("up-tulsi", 900, <Tulsi x={330} y={940} f={f} />),
    lay("up-fence", 870, <BambooFence x={20} y={880} w={0} h={0} />),
    lay("up-pump", 930, <HandPump x={1000} y={930} f={f} />),
    lay("up-chulha", 960, <Chulha x={700} y={960} f={f} />),
    lay("up-piri", 959, <Piri x={585} y={960} h={46} />),
    lay("up-cb", 961.4, <CharpaiBack x={1260} y={962} />),
    lay("up-cf", 962.6, <CharpaiFront x={1260} y={962} at={1260} />),
    lay("up-line", 760, <ClothLine x1={1100} x2={1400} y={660} f={f} />),
    lay("up-buffalo", 985, <Cow x={1640} y={986} f={f} kind="buffalo" mode="graze" s={0.85} />),
    lay("up-calf", 1000, <Cow x={1490} y={1000} f={f} kind="calf" mode="stand" ph={2} />),
    lay("up-hen", 1010, <Hen x={880} y={1012} f={f} wander={120} chick />),
    lay("up-dog", 1005, <Dog x={380} y={1006} f={f} mode="sleep" coat="#c9a064" />),
    lay("up-pots", 975, <WaterPots x={1180} y={972} />),
    lay("up-diya", 905, <Diya x={332} y={866} f={f} s={0.7} />),
    lay("up-squirrel", 700, <Squirrel x={1050} y={650} f={f} />),
  ];
};
export const upCourtyard: SceneDef = {
  id: "up-courtyard",
  name: "उत्तर प्रदेश का आँगन",
  en: "Uttar Pradesh village courtyard",
  blurb: "मिट्टी का घर, खपरैल की छत, हैंडपंप, चूल्हा, चारपाई और बाहर पशुओं का छप्पर — सुबह की धूप",
  time: "सुबह",
  floor: { y0: 900, y1: 1030, s0: 0.96, s1: 1.04 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "gate", kind: "stand", x: 150, y: 990, face: 1, why: "आँगन के फाटक पर खड़ा है", roles: ["*"] },
    { id: "verandah", kind: "stand", x: 340, y: 972, face: 1, why: "बरामदे के सामने तुलसी के पास खड़ा है", roles: ["*"] },
    { id: "pump", kind: "stand", x: 930, y: 990, face: 1, why: "हैंडपंप पर पानी भरने आया है", roles: ["*"] },
    { id: "yard", kind: "stand", x: 1000, y: 1010, face: -1, why: "आँगन के बीच खड़ा है", roles: ["*"] },
    { id: "piri-cook", kind: "sit", seatKind: "piri", x: 585, y: 960, seatH: 46, face: 1, why: "चूल्हे के पास पीढ़ी पर बैठकर खाना बना रही है", roles: ["*"] },
    { id: "charpai", kind: "sit", seatKind: "charpai", x: 1260, y: 962, seatH: 50, face: -1, why: "आँगन की चारपाई पर बैठा है", roles: ["*"] },
    { id: "shed", kind: "stand", x: 1420, y: 1010, face: 1, why: "पशुओं के छप्पर के पास", roles: ["*"] },
  ],
  blocked: [{ x: 620, y: 900, w: 170, h: 66 }, { x: 940, y: 880, w: 120, h: 60 }, { x: 1130, y: 940, w: 270, h: 40 }],
  points: { pot: { x: 700, y: 812 }, pump: { x: 1000, y: 790 }, door: { x: 250, y: 800 }, sky: { x: 960, y: 120 }, charpai: { x: 1260, y: 930 } },
  entrances: { left: { x: -120, y: 990 }, right: { x: 2040, y: 1010 } },
  Back: upBack,
  layers: upLayers,
  Overlay: ({ ctx }) => (
    <g style={{ mixBlendMode: "screen" }} opacity={0.85 - ctx.blackout}>
      {[0, 1].map((i) => (
        <path key={i} d={`M ${1500 + i * 220},-40 L ${1580 + i * 220},-40 L ${700 + i * 220},1100 L ${560 + i * 220},1100 Z`} fill={`rgba(255,226,160,${0.07 - i * 0.02})`} />
      ))}
    </g>
  ),
  grade: { warm: "rgba(255,214,150,0.12)", dark: 0.12 },
};

// ═════════════ 2 · Punjab highway dhaba (dusk) ═════════════
const dhabaBack: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  const bus = speedProfile([[0, 5.2], [100000, 5.2]]);
  return (
    <g>
      <Sky id="dh-sky" top="#5b4a8a" bottom="#f7a85a" y1={700} />
      <Sun x={430} y={470} r={74} color="#ffd27a" glow="#ff9a3c" />
      <Birds f={f} y={230} n={6} speed={1.5} />
      <CropField x={-300} y={540} w={2600} h={150} kind="mustard" f={f} />
      {/* highway with a passing bus: wheel turn comes from the real distance travelled */}
      <rect x={-500} y={690} width={2920} height={120} fill="#5a5762" stroke={INK} strokeWidth={5} />
      <path d="M -500,750 H 2420" stroke="#f4efe6" strokeWidth={6} strokeDasharray="60 44" />
      <Bus x={((bus.s(f) * 1 + 400) % 3600) - 600} y={792} f={f} odo={bus.s(f)} speed={bus.v(f)} kind="state" dest="अमृतसर – दिल्ली" riders={5} dir={1} />
      <rect x={-500} y={808} width={2920} height={80} fill="#b8a077" stroke={INK} strokeWidth={4} />
      {/* dhaba: tin roof, painted sign, string of bulbs */}
      <PlasterWall x={140} y={360} w={1080} h={520} tone="#e9c07a" peel={0.55} />
      <TinRoof x={110} y={420} w={1160} h={110} color="#8f8a95" slope={34} />
      <CorrugatedTin x={140} y={430} w={1080} h={46} color="#a8a29a" rust={0.5} />
      <ShopBoard x={380} y={470} w={560} h={90} text="पंजाबी ढाबा" sub="खाना • चाय • चारपाई  |  24 घंटे" bg="#c8281e" fg="#ffe9a0" />
      <Bunting x1={160} x2={1200} y={600} f={f} />
      {[220, 420, 620, 820, 1020, 1160].map((bx, i) => (
        <g key={bx}>
          <path d={`M ${bx},560 v ${30 + (i % 2) * 18}`} stroke={INK} strokeWidth={3} />
          <circle cx={bx} cy={596 + (i % 2) * 18} r={11} fill="#ffe08a" stroke={INK} strokeWidth={2.5} />
          <circle cx={bx} cy={596 + (i % 2) * 18} r={30} fill="#ffb347" opacity={0.16} />
        </g>
      ))}
      <WallPosters x={160} y={640} seed={2} />
      {dirt(880, "#cdae7a", "#bd9c68")}
    </g>
  );
};
const dhabaLayers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  return [
    lay("dh-tandoor", 940, <Tandoor x={330} y={940} f={f} />),
    lay("dh-utensils", 940, <SteelUtensils x={440} y={940} />),
    lay("dh-cb1", 961.4, <CharpaiBack x={720} y={962} w={300} />),
    lay("dh-t1", 962, <g><rect x={690} y={918} width={60} height={14} fill="#9a6a43" stroke={INK} strokeWidth={3.5} /><Thali x={720} y={914} /></g>),
    lay("dh-cf1", 962.6, <CharpaiFront x={720} y={962} w={300} at={720} />),
    lay("dh-cb2", 981.4, <CharpaiBack x={1060} y={982} w={300} />),
    lay("dh-cf2", 982.6, <CharpaiFront x={1060} y={982} w={300} at={1060} />),
    lay("dh-truck", 1000, <Truck x={1620} y={1000} f={f} odo={0} speed={0} load body="#2f6f9a" />),
    lay("dh-dog", 1010, <Dog x={520} y={1012} f={f} mode="sit" coat="#b88a5a" />),
    lay("dh-cooler", 940, <g><Matka x={1210} y={944} s={1.0} /><Stool x={1210} y={944} h={34} /></g>),
    lay("dh-tyres", 950, <g>{[0, 1, 2].map((i) => <ellipse key={i} cx={1330} cy={944 - i * 26} rx={46} ry={16} fill="#2a2630" stroke={INK} strokeWidth={4} />)}</g>),
  ];
};
export const punjabDhaba: SceneDef = {
  id: "punjab-dhaba",
  name: "पंजाबी ढाबा (हाईवे)",
  en: "Punjab highway dhaba at dusk",
  blurb: "सरसों के खेतों के पास हाईवे ढाबा — तंदूर, चारपाइयाँ, सजा हुआ ट्रक और डूबता सूरज",
  time: "शाम",
  floor: { y0: 905, y1: 1075, s0: 0.97, s1: 1.05 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "tandoor", kind: "stand", x: 470, y: 1010, face: 1, why: "तंदूर पर रोटियाँ सेंक रहा है", roles: ["*"], counter: true },
    { id: "charpai-1", kind: "sit", seatKind: "charpai", x: 720, y: 962, seatH: 50, face: -1, why: "चारपाई पर बैठकर खाना खा रहा है", roles: ["*"] },
    { id: "charpai-2", kind: "sit", seatKind: "charpai", x: 1060, y: 982, seatH: 50, face: 1, why: "चारपाई पर थकान उतार रहा है", roles: ["*"] },
    { id: "truck", kind: "stand", x: 1440, y: 1020, face: -1, why: "ट्रक के पास खड़ा है", roles: ["*"] },
    { id: "road", kind: "stand", x: 880, y: 1050, face: 1, why: "ढाबे के आगे खड़ा है", roles: ["*"] },
    { id: "gate", kind: "stand", x: 120, y: 1000, face: 1, why: "ढाबे में आ रहा है", roles: ["*"] },
  ],
  blocked: [{ x: 270, y: 900, w: 130, h: 60 }, { x: 600, y: 940, w: 260, h: 40 }, { x: 940, y: 958, w: 260, h: 40 }, { x: 1300, y: 900, w: 100, h: 70 }],
  points: { table: { x: 720, y: 900 }, tandoor: { x: 340, y: 800 }, sky: { x: 960, y: 120 }, truck: { x: 1560, y: 760 } },
  entrances: { left: { x: -120, y: 1000 }, right: { x: 2040, y: 1030 } },
  Back: dhabaBack,
  layers: dhabaLayers,
  Overlay: ({ ctx }) => (
    <g style={{ mixBlendMode: "screen" }} opacity={0.8 - ctx.blackout}>
      <rect x={-100} y={500} width={2200} height={600} fill="rgba(255,150,60,0.10)" />
    </g>
  ),
  grade: { warm: "rgba(255,150,70,0.16)", dark: 0.2 },
};

// ═════════════ 3 · Old Delhi gali ═════════════
const EBASE = 4400;
const eAt = (f: number) => 2250 - ((f * 3.4) % EBASE);
const galiBack: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <Sky id="dl-sky" top="#9cc7e0" bottom="#f1dfc0" y1={500} />
      {/* facades: three storeys with jharokhas, balconies, water tanks and a tangle of wires */}
      <PlasterWall x={-100} y={110} w={760} h={780} tone="#d89a74" peel={0.7} brick damp={0.3} />
      <PlasterWall x={660} y={60} w={700} h={830} tone="#e3c08a" peel={0.5} />
      <PlasterWall x={1360} y={140} w={760} h={750} tone="#b7c9b0" peel={0.65} damp={0.4} />
      <Jharokha x={100} y={200} w={170} tone="#d9a066" />
      <Jharokha x={420} y={330} w={160} tone="#c98a5a" />
      <Jharokha x={820} y={160} w={180} tone="#e0b27a" />
      <Jharokha x={1110} y={310} w={170} tone="#d9a066" />
      <Jharokha x={1560} y={230} w={170} tone="#a8b79a" />
      <BarredWindow x={240} y={470} w={100} h={120} frame="#6b8f9a" lit />
      <BarredWindow x={1470} y={480} w={100} h={120} frame="#a14f3b" />
      <BarredWindow x={1780} y={440} w={90} h={120} frame="#6b8f9a" lit />
      <WaterTank x={560} y={116} s={1.1} />
      <WaterTank x={1900} y={150} s={1} />
      <ClothLine x1={640} x2={880} y={410} f={f} />
      <Wires x1={-100} x2={1000} y={180} sag={90} n={4} />
      <Wires x1={600} x2={2100} y={230} sag={110} n={4} />
      <Wires x1={-100} x2={2100} y={330} sag={60} n={3} />
      {/* ground floor shops */}
      <rect x={-100} y={650} width={2200} height={240} fill="#7a5a46" stroke={INK} strokeWidth={5} opacity={0.0} />
      <g>
        <rect x={40} y={620} width={520} height={260} fill="#3a2a22" stroke={INK} strokeWidth={5} />
        <ShopBoard x={60} y={560} w={480} h={60} text="श्री लाला मसाला भंडार" bg="#c8281e" />
        {[0, 1, 2].map((i) => <GoodsPile key={i} x={130 + i * 130} y={862} kind={(["chilli", "onion", "lemon"] as const)[i]} w={110} />)}
        <rect x={600} y={640} width={460} height={240} fill="#4a3328" stroke={INK} strokeWidth={5} />
        <ShopBoard x={620} y={580} w={420} h={60} text="कचौड़ी – जलेबी" sub="गरमागरम • रोज़ सुबह" bg="#f2b800" fg={INK} />
        <path d="M 640,860 q 40,-90 80,0 q 40,-80 80,0 q 40,-86 80,0" fill="#e8742a" stroke={INK} strokeWidth={4} />
        <rect x={1100} y={640} width={420} height={240} fill="#3a4a4a" stroke={INK} strokeWidth={5} />
        <ShopBoard x={1120} y={580} w={380} h={60} text="नया दर्ज़ी हाउस" sub="सूट • शेरवानी • ब्लाउज़" bg="#1f6f8b" />
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${1160 + i * 90},660 v 80`} stroke="#d9708a" strokeWidth={22} />)}
        <rect x={1560} y={650} width={380} height={230} fill="#5a3a2a" stroke={INK} strokeWidth={5} />
        <ShopBoard x={1580} y={590} w={340} h={58} text="सरदार चाय स्टॉल" bg="#2e7d5b" />
      </g>
      <WallPosters x={540} y={700} seed={3} />
      {/* lane with an open drain and uneven repair patches */}
      {dirt(880, "#b8ad98", "#9d927e")}
      <path d="M -500,1010 H 2420" stroke="#6b665c" strokeWidth={22} />
      <path d="M -500,1010 H 2420" stroke="#4a463f" strokeWidth={6} strokeDasharray="16 10" />
      <ellipse cx={780} cy={968} rx={80} ry={9} fill="#7a7468" opacity={0.6} />
    </g>
  );
};
const galiLayers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  const x = eAt(f);
  const odo = f * 3.4;
  return [
    lay("dl-crowd", 905, <BgCrowd x1={60} x2={1880} y={906} f={f} density="medium" seed={4} scale={0.5} />),
    lay("dl-stool", 955, <Stool x={520} y={956} h={48} color="#a4713f" />),
    lay("dl-scooter", 960, <Scooter x={150} y={962} f={f} odo={0} speed={0} dir={1} color="#3b6ea5" />),
    lay("dl-mono", 700, <Monkey x={1300} y={620} f={f} mode="scratch" />),
    lay("dl-pigeon1", 940, <Pigeon x={860} y={942} f={f} mode="peck" />),
    lay("dl-pigeon2", 944, <Pigeon x={910} y={946} f={f} mode="walk" ph={3} />),
    lay("dl-erick", 1050, <ERickshaw x={x} y={1050} f={f} odo={odo} speed={3.4} dir={-1} body="#1f6f8b" />),
    lay("dl-puddle", 900, <Puddle x={1000} y={985} w={160} f={f} />),
  ];
};
export const delhiGali: SceneDef = {
  id: "delhi-gali",
  name: "पुरानी दिल्ली की गली",
  en: "Old Delhi gali",
  blurb: "तंग गली, झरोखे, तारों का जाल, हिंदी बोर्ड, मसाले-जलेबी की दुकानें — बीच से ई-रिक्शा निकलता है",
  time: "सुबह",
  floor: { y0: 905, y1: 1062, s0: 0.97, s1: 1.05 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "gali-L", kind: "stand", x: 700, y: 975, face: -1, why: "गली के बाएँ सिरे पर", roles: ["*"] },
    { id: "gali-R", kind: "stand", x: 1650, y: 975, face: -1, why: "गली के दाएँ सिरे पर", roles: ["*"] },
    { id: "masala", kind: "stand", x: 340, y: 935, face: 1, why: "मसाले की दुकान पर तौलवा रहा है", roles: ["*"], counter: true },
    { id: "jalebi", kind: "stand", x: 840, y: 940, face: 1, why: "जलेबी की दुकान पर", roles: ["*"], counter: true },
    { id: "stool", kind: "sit", seatKind: "stool", x: 520, y: 956, seatH: 48, face: 1, why: "दुकान के आगे स्टूल पर बैठा है", roles: ["*"] },
    { id: "mid", kind: "stand", x: 1120, y: 965, face: 1, why: "गली के बीच खड़ा है", roles: ["*"] },
  ],
  blocked: [{ x: 50, y: 900, w: 190, h: 66 }, { x: 460, y: 920, w: 120, h: 40 }],
  points: { shop: { x: 330, y: 800 }, sky: { x: 960, y: 100 }, lane: { x: 960, y: 980 } },
  entrances: { left: { x: -120, y: 960 }, right: { x: 2040, y: 960 } },
  Back: galiBack,
  layers: galiLayers,
  movers: [{ id: "erick", label: "ई-रिक्शा", w: 300, d: 40, at: (f) => ({ x: eAt(f), y: 1042 }) }],
  grade: { warm: "rgba(255,226,170,0.1)", dark: 0.16 },
};

// ═════════════ 4 · Mumbai chawl gallery in the monsoon ═════════════
const chawlBack: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <Sky id="mc-sky" top="#5a6b86" bottom="#a9b5c4" y1={700} />
      {/* distant skyline + a local train crossing the viaduct */}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={1180 + i * 110} y={330 + (i % 3) * 50} width={90} height={400} fill="#7a869a" stroke={INK} strokeWidth={4} opacity={0.75} />
      ))}
      <rect x={1040} y={560} width={1100} height={26} fill="#6b6b78" stroke={INK} strokeWidth={4} />
      <g transform="translate(0,0) scale(0.42)">
        <TrainSet x={((f * 6.5) % 4400) * 1 - 400} y={1400} f={f} odo={f * 6.5} speed={6.5} coaches={3} loco={false} dir={1} />
      </g>
      {/* chawl body: walls, tile roof, columns with jaali railing, doors */}
      <PlasterWall x={-100} y={330} w={2200} h={560} tone="#d7a98a" peel={0.75} damp={0.7} brick />
      <TiledRoof x={-60} y={340} w={2120} h={110} color="#9c5a3a" />
      <rect x={-100} y={880} width={2200} height={30} fill="#9a8f84" stroke={INK} strokeWidth={5} />
      <Doorway x={300} y={880} w={120} h={250} color="#2e7d9a" curtain="#d6336c" />
      <Doorway x={700} y={880} w={120} h={250} color="#8a5a38" />
      <Doorway x={1120} y={880} w={130} h={254} color="#3a2a22" open={1} />
      <LightSpill x={1120} y={880} w={130} h={250} />
      <rect x={1060} y={650} width={120} height={230} fill="#ffd27a" opacity={0.55} />
      <WallPosters x={430} y={560} seed={4} />
      <ShopBoard x={760} y={372} w={330} h={54} text="श्री गणेश चॉल" sub="बिल्डिंग नं. 7 • परेल" bg="#8e2a3a" fg="#ffe9a0" />
      <rect x={236} y={604} width={130} height={34} fill="#f4efe6" stroke={INK} strokeWidth={3.5} />
      <text x={301} y={629} textAnchor="middle" fontSize={22} fontWeight={700} fill={INK}>सावंत निवास</text>
      <BarredWindow x={520} y={500} w={90} h={100} frame="#a14f3b" lit />
      <Wires x1={-100} x2={2100} y={300} sag={50} n={3} />
      <ClothLine x1={740} x2={1020} y={560} f={f} />
      {/* gallery floor + gutter */}
      <rect x={-500} y={908} width={2920} height={200} fill="#8f8a8a" stroke={INK} strokeWidth={5} />
      {Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M ${-400 + i * 190},908 l -30,200`} stroke={INK} strokeOpacity={0.14} strokeWidth={3} />)}
      <ellipse cx={1500} cy={1000} rx={170} ry={14} fill="#7a96b0" opacity={0.7} />
    </g>
  );
};
const chawlLayers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  return [
    lay("mc-bench", 962, <Bench x={700} y={962} w={300} h={74} wood="#8a5a38" />),
    lay("mc-bucket", 930, <g><path d="M 140,880 L 200,880 L 192,936 L 148,936 Z" fill="#4a78b8" stroke={INK} strokeWidth={4} /><path d="M 220,892 L 272,892 L 266,938 L 226,938 Z" fill="#cfd5db" stroke={INK} strokeWidth={4} /></g>),
    lay("mc-puddle", 1000, <Puddle x={1500} y={1002} w={300} f={f} />),
    lay("mc-puddle2", 1005, <Puddle x={1100} y={1004} w={180} f={f + 9} />),
    lay("mc-umbrellas", 940, <g><path d="M 1320,880 q 50,-80 100,0 Z" fill="#d9503f" stroke={INK} strokeWidth={4} /><path d="M 1370,880 v 58" stroke={INK} strokeWidth={4} /></g>),
    lay("mc-cat", 1010, <g transform="translate(980,1008)"><ellipse cx={0} cy={0} rx={30} ry={8} fill="rgba(43,29,51,0.2)" /><path d="M -22,-4 Q -26,-30 0,-32 Q 26,-30 24,-4 Z" fill="#d98a45" stroke={INK} strokeWidth={3.5} /><circle cx={22} cy={-30} r={12} fill="#d98a45" stroke={INK} strokeWidth={3.5} /></g>),
  ];
};
const chawlFront: React.FC<{ ctx: { f: number } }> = ({ ctx }) => (
  <g>
    {/* foreground gallery railing & columns: frames the shot (drawn over the actors on purpose) */}
    {[-40, 640, 1320, 2000].map((x) => (
      <g key={x}>
        <rect x={x - 22} y={330} width={44} height={620} fill="#c9b79e" stroke={INK} strokeWidth={5} />
        <path d={`M ${x - 22},330 L ${x - 40},300 H ${x + 40} L ${x + 22},330`} fill="#b8a58a" stroke={INK} strokeWidth={5} />
      </g>
    ))}
    <rect x={-100} y={930} width={2200} height={12} fill="#6b6b78" stroke={INK} strokeWidth={4} />
    {Array.from({ length: 64 }).map((_, i) => <path key={i} d={`M ${-80 + i * 34},942 v 60`} stroke={INK} strokeWidth={3} opacity={0.5} />)}
    <rect x={-100} y={1000} width={2200} height={10} fill="#6b6b78" stroke={INK} strokeWidth={4} />
    <Rain f={ctx.f} x={1180} y={0} w={900} h={1100} n={140} speed={34} opacity={0.5} seed="chawl-r" />
  </g>
);
export const mumbaiChawl: SceneDef = {
  id: "mumbai-chawl",
  name: "मुंबई की चॉल (मानसून)",
  en: "Mumbai chawl gallery in the monsoon",
  blurb: "चॉल की गैलरी, जालीदार रेलिंग, खुला दरवाज़ा जिससे गर्म रोशनी बाहर गिर रही है, बाहर मूसलाधार बारिश और दूर लोकल ट्रेन",
  time: "बरसाती शाम",
  floor: { y0: 925, y1: 1000, s0: 0.98, s1: 1.04 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "door", kind: "stand", x: 1120, y: 950, face: -1, why: "अपने घर की चौखट पर खड़ा है", roles: ["*"] },
    { id: "gallery-L", kind: "stand", x: 330, y: 960, face: 1, why: "गैलरी के बाएँ हिस्से में", roles: ["*"] },
    { id: "bench", kind: "sit", seatKind: "bench", x: 700, y: 962, seatH: 74, face: 1, why: "गैलरी की बेंच पर बारिश देख रहा है", roles: ["*"] },
    { id: "gallery-M", kind: "stand", x: 930, y: 975, face: 1, why: "गैलरी के बीच", roles: ["*"] },
    { id: "rain-edge", kind: "stand", x: 1560, y: 990, face: -1, why: "बारिश के किनारे पर खड़ा है", roles: ["*"] },
  ],
  blocked: [{ x: 540, y: 905, w: 320, h: 60 }, { x: 130, y: 880, w: 160, h: 60 }],
  points: { door: { x: 1120, y: 760 }, handle: { x: 1090, y: 760 }, sky: { x: 960, y: 100 }, towel: { x: 1050, y: 800 } },
  entrances: { left: { x: -120, y: 970 }, right: { x: 2040, y: 985 } },
  Back: chawlBack,
  layers: chawlLayers,
  Front: chawlFront,
  Overlay: ({ ctx }) => (
    <g>
      <rect x={-100} y={-100} width={2200} height={1300} fill="rgba(34,54,86,0.28)" />
      <Rain f={ctx.f} x={-100} y={0} w={2200} h={1100} n={90} speed={30} opacity={0.35} seed="chawl-o" />
    </g>
  ),
  grade: { warm: "rgba(120,150,200,0.1)", dark: 0.26 },
};

// ═════════════ 5 · Railway platform ═════════════
const TRAIN = speedProfile([[0, 0], [140, 0], [420, 7.5], [100000, 7.5]]);
const stationBack: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <Sky id="st-sky" top="#8fbbd8" bottom="#f6dcae" y1={640} />
      <Sun x={300} y={240} r={46} />
      <Cloud x={1200} y={130} f={f} s={1.2} speed={0.1} />
      {/* far town + footbridge */}
      {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={-60 + i * 130} y={420 + (i % 3) * 34} width={104} height={240} fill="#a79aa8" stroke={INK} strokeWidth={4} opacity={0.7} />)}
      <g>
        <rect x={500} y={330} width={900} height={22} fill="#6b6b78" stroke={INK} strokeWidth={5} />
        <path d="M 500,352 L 600,560 M 1400,352 L 1300,560" stroke={INK} strokeWidth={9} />
        {Array.from({ length: 16 }).map((_, i) => <path key={i} d={`M ${520 + i * 56},352 l 28,60 l 28,-60`} stroke={INK} strokeWidth={4} fill="none" opacity={0.7} />)}
      </g>
      {/* train on the far track: stands, then pulls out; wheels turn with the real distance */}
      <TrainSet x={1500 + TRAIN.s(f)} y={720} f={f} odo={TRAIN.s(f)} speed={TRAIN.v(f)} coaches={4} dir={1} />
      <rect x={-500} y={724} width={2920} height={24} fill="#5a5762" stroke={INK} strokeWidth={4} />
      {Array.from({ length: 50 }).map((_, i) => <rect key={i} x={-480 + i * 62} y={736} width={36} height={8} fill="#8a6a4a" />)}
      {/* platform: yellow safety line, canopy pillars, station board */}
      <rect x={-500} y={752} width={2920} height={140} fill="#cfc6b4" stroke={INK} strokeWidth={5} />
      <rect x={-500} y={752} width={2920} height={20} fill="#f2c200" stroke={INK} strokeWidth={4} />
      <rect x={-500} y={892} width={2920} height={300} fill="#b8ad98" stroke={INK} strokeWidth={5} />
      {Array.from({ length: 30 }).map((_, i) => <path key={i} d={`M ${-440 + i * 120},892 l 14,300`} stroke={INK} strokeOpacity={0.12} strokeWidth={3} />)}
      {[160, 780, 1400, 1980].map((x) => (
        <g key={x}>
          <rect x={x - 16} y={150} width={32} height={742} fill="#4a5a7a" stroke={INK} strokeWidth={5} />
          <path d={`M ${x - 80},150 H ${x + 80} L ${x + 60},118 H ${x - 60} Z`} fill="#6b7a9a" stroke={INK} strokeWidth={4.5} />
        </g>
      ))}
      <rect x={-100} y={92} width={2200} height={60} fill="#6b7a9a" stroke={INK} strokeWidth={5} />
      <StationBoard x={1000} y={170} name="जयपुर जं." en="JAIPUR JN" />
      <ShopBoard x={1500} y={360} w={270} h={44} text="प्लेटफ़ॉर्म 2" bg="#1f4a8f" />
      <path d="M 1450,260 V 330" stroke={INK} strokeWidth={4} />
    </g>
  );
};
const stationLayers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  return [
    lay("st-bench1", 962, <Bench x={470} y={962} w={330} h={74} wood="#5a6a8a" />),
    lay("st-bench2", 964, <Bench x={1240} y={964} w={330} h={74} wood="#5a6a8a" />),
    lay("st-crowd", 905, <BgCrowd x1={60} x2={1860} y={908} f={f} density="medium" seed={9} scale={0.5} />),
    lay("st-chai", 940, <MarketStall x={1740} y={940} w={260} goods={[]} awning="#2e7d5b" board="चाय–समोसा" />),
    lay("st-trolley", 990, <g transform="translate(900,990)"><rect x={-80} y={-70} width={160} height={30} fill="#d9503f" stroke={INK} strokeWidth={4} /><rect x={-70} y={-110} width={140} height={40} fill="#c9a064" stroke={INK} strokeWidth={4} /><circle cx={-50} cy={-26} r={14} fill="#2a2630" stroke={INK} strokeWidth={3} /><circle cx={50} cy={-26} r={14} fill="#2a2630" stroke={INK} strokeWidth={3} /></g>),
    lay("st-bags", 970, <g><rect x={700} y={934} width={64} height={46} rx={8} fill="#3b6ea5" stroke={INK} strokeWidth={4} /><rect x={776} y={944} width={50} height={36} rx={8} fill="#c9573b" stroke={INK} strokeWidth={4} /></g>),
    lay("st-pigeon", 1000, <Pigeon x={1000} y={1004} f={f} mode="peck" />),
    lay("st-parrot", 300, <Parrot x={1700} y={300} f={f} />),
  ];
};
export const railwayPlatform: SceneDef = {
  id: "railway-platform",
  name: "रेलवे प्लेटफ़ॉर्म",
  en: "Railway platform with departing train",
  blurb: "स्टेशन बोर्ड, बेंचें, चाय का ठेला, फुटओवर ब्रिज और धीरे-धीरे चलती ट्रेन — विदाई का दृश्य",
  time: "सुबह",
  floor: { y0: 930, y1: 1030, s0: 0.97, s1: 1.04 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "bench-L", kind: "sit", seatKind: "bench", x: 470, y: 962, seatH: 74, face: 1, why: "ट्रेन के इंतज़ार में बेंच पर बैठा है", roles: ["*"] },
    { id: "bench-R", kind: "sit", seatKind: "bench", x: 1240, y: 964, seatH: 74, face: -1, why: "बेंच पर बैठकर प्लेटफ़ॉर्म देख रहा है", roles: ["*"] },
    { id: "edge", kind: "stand", x: 1000, y: 945, face: 1, why: "पीली रेखा के पास खड़ा है, ट्रेन देख रहा है", roles: ["*"] },
    { id: "stall", kind: "stand", x: 1660, y: 975, face: 1, why: "चाय के ठेले पर", roles: ["*"], counter: true },
    { id: "plat-L", kind: "stand", x: 220, y: 990, face: 1, why: "प्लेटफ़ॉर्म पर टहल रहा है", roles: ["*"] },
    { id: "plat-M", kind: "stand", x: 880, y: 1020, face: 1, why: "सामान के पास", roles: ["*"] },
  ],
  blocked: [{ x: 300, y: 905, w: 340, h: 60 }, { x: 1070, y: 907, w: 340, h: 60 }, { x: 600, y: 930, w: 180, h: 54 }],
  points: { train: { x: 1400, y: 560 }, stall: { x: 1740, y: 800 }, sky: { x: 960, y: 100 } },
  entrances: { left: { x: -120, y: 990 }, right: { x: 2040, y: 1000 } },
  Back: stationBack,
  layers: stationLayers,
  grade: { warm: "rgba(255,230,180,0.1)", dark: 0.12 },
};

export const INDIA_SCENES_A = [upCourtyard, punjabDhaba, delhiGali, mumbaiChawl, railwayPlatform];
// referenced so every shared component is exercised by at least one scene (tree-shaking-safe re-export)
export const SCENE_A_PARTS = { AutoRickshaw, Bicycle, Motorcycle, Garland };
