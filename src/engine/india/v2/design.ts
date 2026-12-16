import type { CharSpec } from "../../types";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  Character design DNA (V2). A deterministic function of the CharSpec: the SAME person always gets the SAME construction.
//  It selects *drawing* families only (jaw, eye lid, ear, nose lines, shoulder line, neck, fabric, hand habits).
//  It never changes rig dimensions → IK targets, foot planting and seat/ladder logic are untouched.
// ═════════════════════════════════════════════════════════════════════════════════════════
export type Fabric = "cotton" | "khadi" | "silk" | "brocade" | "denim" | "wool" | "synthetic" | "printed" | "embroidered" | "uniform";
export type JawKind = "round" | "square" | "pointed" | "heart" | "broad" | "soft";
export type HandStyle = "expressive" | "reserved" | "fidgety" | "tired" | "careful" | "hurried";
export type Shoulder = "square" | "sloped" | "narrow" | "broad";

export interface DesignV2 {
  head: number; // 0..11 head/face silhouette family
  body: number; // 0..11 body silhouette family (shoulder × neck × chest × waist)
  eye: number; // 0..5 eyelid / eye-shape family
  ear: number; // 0..3
  jaw: JawKind;
  shoulder: Shoulder;
  neck: number; // neck width multiplier
  chest: number; // -1 narrow … 1 deep
  fabric: Fabric;
  hands: HandStyle;
  juti: boolean; // curled-toe mojari / kolhapuri instead of a plain chappal
  worn: boolean; // visible repair / fading
  creaseDepth: number;
}

export function hash32(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return h >>> 0;
}
const pick = <T,>(arr: readonly T[], h: number, salt: number): T => arr[Math.floor(((Math.imul(h ^ (salt * 0x9e3779b1), 0x85ebca6b) >>> 7) % 9973) / 9973 * arr.length) % arr.length];

const lum = (hex: string) => {
  if (!hex.startsWith("#")) return 0.5;
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};

const cache = new Map<string, DesignV2>();
export function designV2(spec: CharSpec): DesignV2 {
  const key = spec.id + "|" + spec.archetype + "|" + spec.outfit + "|" + spec.top;
  const hit = cache.get(key);
  if (hit) return hit;
  const h = hash32(key);
  const head = h % 12;
  const body = (h >>> 5) % 12;
  const jaws: JawKind[] = ["round", "square", "pointed", "heart", "broad", "soft"];
  let jaw: JawKind = spec.face === "square" ? "square" : spec.face === "heart" ? "heart" : spec.face === "long" ? "pointed" : spec.face === "round" ? "soft" : pick(jaws, h, 3);
  if (head % 4 === 0 && spec.face === "oval") jaw = "broad";
  const shoulder: Shoulder = (["square", "sloped", "narrow", "broad"] as const)[body % 4];
  const o = spec.outfit;
  let fabric: Fabric = "cotton";
  const l = lum(spec.top);
  if (o === "khaki-uniform" || o === "uniform-boy" || o === "uniform-girl") fabric = "uniform";
  else if (o === "kurta-jeans") fabric = "khadi";
  else if (o === "sherwani" || o === "lehenga") fabric = "brocade";
  else if (o === "saree-nivi" || o === "saree") fabric = l < 0.45 || h % 3 === 0 ? "silk" : "cotton";
  else if (o === "salwar-dupatta" || o === "salwar") fabric = h % 2 ? "printed" : "embroidered";
  else if (o === "dhoti-kurta" || o === "kurta-pajama") fabric = h % 2 ? "khadi" : "cotton";
  else if (o === "tshirt-pant") fabric = "synthetic";
  else if (o === "shirt-pant") fabric = h % 3 === 0 ? "printed" : "cotton";
  else if (o === "frock") fabric = "printed";
  else if (o === "lungi-shirt" || o === "lungi-genji") fabric = "printed";
  if (spec.sweater) fabric = "wool";
  const hands = pick<HandStyle>(spec.age === "elder" ? ["tired", "careful", "reserved"] : spec.age === "child" ? ["fidgety", "expressive", "hurried"] : ["expressive", "reserved", "fidgety", "careful", "hurried"], h, 11);
  const d: DesignV2 = {
    head,
    body,
    eye: (h >>> 9) % 6,
    ear: (h >>> 13) % 4,
    jaw,
    shoulder,
    neck: spec.build === "stocky" ? 1.22 : spec.build === "slim" ? 0.88 : 1 + (((h >>> 17) % 5) - 2) * 0.05,
    chest: (((h >>> 21) % 5) - 2) / 2,
    fabric,
    hands,
    juti: (o === "sherwani" || o === "kurta-pajama" || o === "dhoti-kurta" || o === "lehenga") && spec.footwear === "sandal" && h % 3 !== 0,
    worn: h % 5 === 0 || spec.tags.includes("poor") || spec.tags.includes("labour"),
    creaseDepth: spec.age === "elder" ? 1 : spec.age === "adult" ? 0.55 : 0.15,
  };
  cache.set(key, d);
  return d;
}
