import React from "react";
import type { Climbable, Layer, Rect, SceneCtx, SceneDef, SceneId, Spot } from "../types";
import { Piri, BambooFence, CharpaiBack, CharpaiFront, ClothLine, DryingMat, Haystack, Ladder, TeaShelf, TubeWell, WaterPots, CorrugatedTin } from "../assets";

// Scene upgrades (blueprint §6): extra layers / spots / climbables are ADDED to the existing scenes – the original artwork stays untouched.
interface Extra {
  spots?: Spot[];
  blocked?: Rect[];
  climbables?: Climbable[];
  layers?: (ctx: SceneCtx) => Layer[];
  light?: React.FC<{ ctx: SceneCtx }>;
}

/** one light direction per shot: sun from the upper-left. Soft shafts only – the palette is NOT repainted. */
const SunShafts: React.FC<{ ctx: SceneCtx; x?: number; a?: number; warm?: string }> = ({ ctx, x = 300, a = 0.1, warm = "255,236,170" }) => (
  <g style={{ mixBlendMode: "screen" }} opacity={0.9 - ctx.blackout}>
    {[0, 1, 2].map((i) => (
      <path key={i} d={`M ${x + i * 260},-40 L ${x + i * 260 + 120},-40 L ${x + i * 260 + 520},1100 L ${x + i * 260 + 300},1100 Z`} fill={`rgba(${warm},${a * (1 - i * 0.28) * (0.85 + Math.sin(ctx.f / 90 + i) * 0.15)})`} />
    ))}
  </g>
);

export const COURTYARD_LADDER: Climbable = { id: "bamboo-ladder", kind: "bamboo", base: { x: 900, y: 905 }, height: 560, lean: -120, rungs: 9, why: "ঘরের চালে ওঠার বাঁশের মই" };

const EXTRAS: Partial<Record<SceneId, Extra>> = {
  courtyard: {
    spots: [{ id: "charpai", kind: "sit", seatKind: "charpai", x: 1130, y: 884, seatH: 50, face: 1, why: "উঠানে চারপাইয়ে বসে জিরোচ্ছে", roles: ["elder", "family"] }],
    blocked: [{ x: 1000, y: 868, w: 260, h: 26 }],
    climbables: [COURTYARD_LADDER],
    layers: (ctx) => [
      { key: "x-fence", y: 797, node: <BambooFence x={770} y={800} w={470} h={86} /> },
      { key: "x-tubewell", y: 846, node: <TubeWell x={1000} y={846} f={ctx.f} /> },
      { key: "x-mat", y: 900, node: <DryingMat x={410} y={948} w={230} /> },
      { key: "x-line", y: 700, node: <ClothLine x1={1330} x2={1530} y={590} f={ctx.f} /> },
      { key: "x-hay", y: 975, node: <Haystack x={1660} y={972} s={0.8} /> },
      { key: "x-pots", y: 972, node: <WaterPots x={790} y={968} /> },
      { key: "x-ladder", y: COURTYARD_LADDER.base.y - 1, node: <Ladder c={COURTYARD_LADDER} /> },
      { key: "x-charpai-b", y: 883.4, node: <CharpaiBack x={1130} y={884} /> },
      { key: "x-charpai-f", y: 884.6, node: <CharpaiFront x={1130} y={884} at={1130} /> },
    ],
    light: ({ ctx }) => <SunShafts ctx={ctx} x={-120} a={0.09} />,
  },
  "tea-stall": {
    layers: (ctx) => [{ key: "x-teashelf", y: 600, node: <TeaShelf x={330} y={438} f={ctx.f} /> }],
    light: ({ ctx }) => <SunShafts ctx={ctx} x={900} a={0.07} warm="255,226,160" />,
  },
  lane: { layers: () => [{ key: "x-tin", y: 380, node: <CorrugatedTin x={40} y={300} w={170} h={80} rust={0.6} /> }] },
};

export function upgradeScene(s: SceneDef): SceneDef {
  const ex = EXTRAS[s.id];
  if (!ex) return s;
  const O0 = s.Overlay;
  const L = ex.light;
  return {
    ...s,
    spots: [...s.spots, ...(ex.spots ?? [])],
    blocked: [...s.blocked, ...(ex.blocked ?? [])],
    climbables: [...(s.climbables ?? []), ...(ex.climbables ?? [])],
    layers: (ctx) => [...s.layers(ctx).map((l) => (s.id === "courtyard" && l.key === "pidi" ? { ...l, node: <Piri x={690} y={895} h={46} /> } : l)), ...(ex.layers?.(ctx) ?? [])],
    Overlay: L || O0 ? ({ ctx }) => (<g>{O0 && <O0 ctx={ctx} />}{L && <L ctx={ctx} />}</g>) : undefined,
  };
}
