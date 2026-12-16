import type React from "react";
import type { ApparateMode, CondKind, CondSite, FxKind, PostureMode, StrikeKind } from "./genre/model";

export type Pt = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };

export type BaseEmotion =
  | "neutral"
  | "happy"
  | "worried"
  | "grumpy"
  | "surprised"
  | "tired"
  | "sad"
  | "laugh"
  | "shy"
  | "angry"
  | "irritated"
  | "suspicious"
  | "disbelief"
  | "embarrassed"
  | "nervous"
  | "relieved"
  | "forced-smile"
  | "joy"
  | "disappointed"
  | "restrained-anger"
  // ── V3 genre emotions
  | "terrified"
  | "pained"
  | "crying"
  | "grief"
  | "shock"
  | "menacing"
  | "dazed"
  | "possessed"
  | "sleeping";

/** V5: base emotions + the authored expression/acting library (engine/expressions.ts). */
export type Emotion = BaseEmotion | import("./expressions").ExprId;

export type Hand = "L" | "R"; // L = screen-left, R = screen-right
export type MouthShape = "closed" | "A" | "O" | "E" | "teeth";

export type PropKind =
  | "cup"
  | "money"
  | "newspaper"
  | "towel"
  | "umbrella"
  | "umbrella-open"
  | "basket"
  | "fish"
  | "tray"
  | "plate"
  | "bowl"
  | "phone"
  | "book"
  | "stick"
  | "oar"
  | "candle"
  | "bag"
  | "bat"
  | "notebook"
  | "pen"
  | "broom"
  | "ladle"
  | "lantern";

export type GestureName =
  | "rest"
  | "talk"
  | "open"
  | "explain"
  | "point"
  | "chest"
  | "shrug"
  | "beckon"
  | "wave"
  | "scratch"
  | "clap"
  | "fan"
  | "count"
  | "fold"
  | "adjust"
  | "fidget"
  // ── V3
  | "strike"
  | "shield"
  | "clutch"
  | "cover-face"
  | "reach-out";

export type Age = "child" | "teen" | "adult" | "elder";
export type Build = "slim" | "mid" | "stocky";

/**
 * V5 body profile: independent, bounded anatomy parameters (all optional; 1 = the legacy "mid" body, 0 = none).
 * Build stays valid; when a profile is present it overrides the coarse Build width/belly rules.
 */
export interface BodyProfile {
  family?: string; // label only (catalogue / reports)
  height?: number; // 0.78..1.18  stature (legs + torso + partly arms)
  legLen?: number; // 0.85..1.15 extra leg proportion on top of height
  torsoLen?: number; // 0.85..1.15
  armLen?: number; // 0.85..1.15
  shoulder?: number; // 0.7..1.4 shoulder breadth
  chest?: number; // 0.7..1.5 ribcage / chest depth-width
  waist?: number; // 0.6..1.8
  belly?: number; // 0..1.8 abdomen projection
  hip?: number; // 0.7..1.7
  upperArm?: number; // 0.6..1.9 upper-arm volume
  forearm?: number; // 0.6..1.7
  thigh?: number; // 0.6..1.9
  calf?: number; // 0.6..1.6
  neck?: number; // 0.6..1.8
  head?: number; // 0.9..1.12 head fullness
  posture?: number; // -1 (stooped) .. 1 (erect)
  muscle?: number; // 0..1 definition lines on arms / chest
}

/** V5 socioeconomic + garment-condition axes (respectful, independent of body, skin, caste or region). */
export type EconClass = "affluent" | "upper-middle" | "middle" | "lower-middle" | "working" | "informal" | "rural-smallholder" | "micro-business" | "migrant" | "care-worker" | "precarious" | "risen";
export type GarmentState = "new" | "everyday" | "faded" | "repaired" | "patched" | "hand-me-down" | "work-stained" | "dusty" | "wet" | "festival" | "formal" | "school-worn" | "uniform";
export interface Condition {
  econ: EconClass;
  garment: GarmentState;
  /** 0..1 – fabric age/wear (fading, soft folds) */
  wear?: number;
  /** footwear condition: 0 new … 1 worn-through */
  footWear?: number;
  /** fit: -1 loose/hand-me-down … 0 tailored … 1 tight */
  fit?: number;
}
export type HairStyle =
  | "short"
  | "crop"
  | "bun"
  | "braid"
  | "long"
  | "bald"
  | "tupi"
  | "hijab"
  | "ghomta"
  | "gamchha-head"
  | "twin"
  // ── Indian edition additions (additive – rig attachment points are unchanged)
  | "pagri"
  | "topi"
  | "dupatta"
  | "oil-part"
  | "jooda"
  | "plait"
  | "bob"
  | "curly"
  | "ponytail";
export type Beard = "none" | "moustache" | "beard" | "stubble" | "handlebar" | "goatee";
export type Outfit =
  | "lungi-genji"
  | "lungi-shirt"
  | "panjabi"
  | "shirt-pant"
  | "saree"
  | "salwar"
  | "frock"
  | "uniform-boy"
  | "uniform-girl"
  | "tshirt-pant"
  // ── Indian edition additions
  | "kurta-pajama"
  | "dhoti-kurta"
  | "saree-nivi"
  | "salwar-dupatta"
  | "lehenga"
  | "sherwani"
  | "khaki-uniform"
  | "kurta-jeans";

export type FaceShape = "oval" | "round" | "long" | "square" | "heart";

export interface CharSpec {
  id: string;
  name: string;
  archetype: string;
  archetypeLabel: string;
  tags: string[];
  age: Age;
  gender: "m" | "f";
  build: Build;
  scale: number;
  skin: string;
  hair: HairStyle;
  hairColor: string;
  beard: Beard;
  beardColor: string;
  glasses: boolean;
  wrinkles: boolean;
  outfit: Outfit;
  top: string;
  topLight: string;
  bottom: string;
  accent: string;
  footwear: "barefoot" | "sandal" | "shoes";
  gamchha: boolean;
  backpack: boolean;
  ribbon?: string;
  color: string; // bubble accent
  // ── Indian edition: controlled design variation (all optional → Bangladesh edition specs stay valid)
  region?: string;
  face?: FaceShape;
  brow?: "thin" | "normal" | "thick" | "arched";
  nose?: "small" | "normal" | "broad" | "sharp";
  bindi?: string;
  tilak?: "none" | "u" | "line" | "dot";
  sindoor?: boolean;
  jewel?: "none" | "nosepin" | "earrings" | "both";
  bangles?: string;
  mangalsutra?: boolean;
  shawl?: string;
  sweater?: string;
  watch?: boolean;
  body?: BodyProfile; // V5 anatomy
  cond?: Condition; // V5 socioeconomic / garment condition
  wet?: number; // 0..1 starting wetness (rain arrival) – dried by wipe/shake tasks
}

export type BdSceneId = "tea-stall" | "courtyard" | "ghat" | "bazaar" | "flat" | "rainy-home" | "street" | "lane";
export type IndiaSceneId = "up-courtyard" | "punjab-dhaba" | "delhi-gali" | "mumbai-chawl" | "railway-platform" | "rajasthan-haveli" | "sabzi-mandi" | "ganga-ghat" | "city-flat" | "village-pond" | "kerala-tharavad" | "temple-street" | "police-thana" | "hospital-ward" | "kolkata-gali";
export type SceneId = BdSceneId | IndiaSceneId;

export interface Spot {
  id: string;
  kind: "stand" | "sit";
  x: number;
  y: number;
  seatH?: number;
  /** furniture type for kind:"sit" (bench, stool, chair, bed, charpai, piri, sofa, plank). Inferred from the id when omitted. */
  seatKind?: import("./seats").SeatKind;
  face: -1 | 1;
  why: string; // "reasoning of existence" – why a person is here
  roles: string[]; // archetype tags allowed here ("*" = anyone)
  floats?: boolean; // moves with the boat
  counter?: boolean; // stands behind a counter: customers keep their depth line when approaching
}

/** A climbable object (ladder). `lean` = horizontal shift of the top relative to the base (sign = lean direction = climber facing). */
export interface Climbable {
  id: string;
  kind: "bamboo" | "wood" | "metal";
  base: Pt;
  height: number;
  lean: number;
  rungs: number;
  why: string;
}

export interface SceneCtx {
  f: number;
  doorOpen: number;
  blackout: number;
  candle: number;
  flash: number;
  lightAt?: Pt;
}

export interface Layer {
  key: string;
  y: number;
  node: React.ReactNode;
}

/** A moving obstacle (vehicle, cart…) – its floor footprint is known for every frame. */
export interface Mover {
  id: string;
  label: string;
  w: number; // footprint length along x
  d: number; // footprint depth (floor plane)
  at: (f: number) => Pt;
}

export interface SceneDef {
  id: SceneId;
  name: string;
  en: string;
  blurb: string;
  time: string;
  floor: { y0: number; y1: number; s0: number; s1: number };
  spots: Spot[];
  blocked: Rect[];
  points: Record<string, Pt>;
  entrances: Record<string, Pt>;
  bounds: { x0: number; x1: number };
  Back: React.FC<{ ctx: SceneCtx }>;
  layers: (ctx: SceneCtx) => Layer[];
  Front?: React.FC<{ ctx: SceneCtx }>;
  Overlay?: React.FC<{ ctx: SceneCtx }>;
  grade: { warm: string; dark: number };
  floatAt?: (f: number) => number;
  movers?: Mover[];
  climbables?: Climbable[];
  /** optional per-scene light intensity (shafts / motes / wash multipliers; default 1) */
  light?: { shafts?: number; motes?: number; wash?: number };
  /** foreground (Front) occlusion policy. "face-safe" (default): the Front layer is clipped around protected faces. "intentional": scene deliberately occludes (documented per scene). */
  frontOcclusion?: "face-safe" | "intentional";
}

// ───────── script (story) model ─────────
export type Target = string | Pt;

export type Action =
  | { t: "narrate"; text: string; dur?: number }
  | {
      t: "say";
      who: string;
      to?: string | string[];
      text: string;
      emo?: Emotion;
      emo2?: Emotion; // secondary feeling for mixed emotions
      mix?: number; // weight of emo2 (0..1)
      g?: GestureName;
      pointAt?: string;
      gap?: number;
    }
  | { t: "emote"; who: string; emo: Emotion }
  | { t: "enter"; who: string; from: string; to: string | { near: string; gap?: number } }
  | { t: "walk"; who: string; to: string | { near: string; gap?: number } }
  | { t: "sit"; who: string; spot: string }
  | { t: "climb"; who: string; ladder: string; to: "top" | "bottom" | number; tempo?: number }
  | { t: "stand"; who: string }
  | { t: "give"; from: string; to: string; prop: PropKind; by?: "giver" | "receiver" | "none" }
  | { t: "take"; who: string; prop: PropKind; from: string }
  | { t: "use"; who: string; kind: "drink" | "wipe" | "count" }
  | { t: "put"; who: string; prop: PropKind; at: string }
  | { t: "write"; who: string; dur?: number }
  | { t: "eat"; who: string; bites?: number }
  | { t: "task"; who: string; kind: "sweep" | "stir" | "knead" | "fold" | "shake"; dur?: number }
  | { t: "door"; who: string; op: "open" | "close" }
  | { t: "drop"; who: string; prop: PropKind }
  | { t: "react"; who: string; kind: "nod" | "shake" | "laugh" | "gasp" | "sigh" | "tilt"; dur?: number }
  | { t: "look"; who: string; at: string; dur: number }
  | { t: "event"; name: "blackout" | "candle" | "lights" | "door-open" | "door-close" | "thunder" }
  | { t: "wait"; frames: number }
  // ── V3 genre actions (additive; old story JSON stays valid)
  | { t: "fx"; kind: FxKind; mode?: string; level?: number; dur?: number; who?: string; delay?: number }
  | { t: "apparate"; who: string; mode: ApparateMode; dur?: number }
  | { t: "posture"; who: string; mode: PostureMode; dur?: number; dir?: 1 | -1; lift?: number }
  | { t: "condition"; who: string; kind: CondKind; site?: CondSite; level?: number; off?: boolean }
  | { t: "strike"; who: string; target: string; kind: StrikeKind; hurt?: CondKind; site?: CondSite }
  | { t: "par"; actions: Action[] }
  | { t: "seq"; actions: Action[] };

export interface RoleSlot {
  id: string;
  pool: string[]; // archetype ids – seed picks one → variation
  spot: string;
  props?: PropKind[];
  wet?: boolean; // arrives soaked (rain) – Indian edition
  hidden?: boolean; // not on screen at the start (will "enter")
}

export interface Story {
  key: string;
  title: string;
  en: string;
  scene: SceneId;
  logline: string;
  roles: RoleSlot[];
  beats: Action[];
  lab?: { test: number; title: string };
  genre?: "horror" | "crime" | "thriller" | "emotional" | "family";
  /** production phone-call composition (split / pip / video / shared two-shot). See call.ts */
  call?: import("./call").CallSpec;
}

export interface CastMember {
  id: string;
  spec: CharSpec;
  spot: string;
  props: PropKind[];
  hidden: boolean;
  profile: import("./profiles").Profile;
}
