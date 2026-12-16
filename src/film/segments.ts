import type { Action, CharSpec, Emotion, GestureName, PropKind, RoleSlot, SceneDef, Story } from "../engine/types";
import { CAST_PATCHES } from "../engine/cast";
import { STORY_BY_KEY } from "../engine/stories";
import { FPS } from "../engine/consts";
import { makeAangan, makeBada, registerScene } from "./scenes";
import type { AanganOpts, BadaOpts } from "./scenes";

// ═════════════════════════════════════════════════════════════════════════
//  Segment plan: the film is a chain of separately-compiled mini-stories (one per location/time),
//  all driven by the SAME master narration clock. Each item of the script (data/script_items.json)
//  maps to exactly one narrate/say action, whose cue = the aligned audio window of that item.
// ═════════════════════════════════════════════════════════════════════════
export interface AlItem { i: number; kind: string; speaker: string; text: string; t0: number; t1: number }
export interface Alignment { meta: { durationSec: number; durationFrames: number; titleSpoken?: boolean; titleSpan?: number[] | null }; items: AlItem[] }

type X = {
  emo?: Emotion; emo2?: Emotion; mix?: number; g?: GestureName; to?: string | string[]; pointAt?: string;
  pre?: Action[]; w?: Action[]; who?: string;
};
export interface Seg {
  id: string; a: number; b: number; note: string;
  scene: (rel: (i: number) => number) => SceneDef;
  roles: RoleSlot[];
  items: Record<number, X>;
  map?: Record<string, string>;
  mood?: "calm" | "dread" | "grief" | "noir"; weather?: "rain";
  handheld?: number; flashback?: boolean; open?: Action[];
}

// ── recurring characters: one look per role id, identical in every scene ───────────────────────
const patch = (id: string, p: Partial<CharSpec>) => { CAST_PATCHES[id] = p; };
patch("mohan", { name: "मोहन", hair: "oil-part", hairColor: "#1d1a22", beard: "none", wrinkles: false, glasses: false, outfit: "shirt-pant", top: "#5e7da8", bottom: "#4a4a52", gamchha: true, footwear: "sandal", build: "mid" });
patch("mohanC", { name: "मोहन", hair: "crop", hairColor: "#1d1a22" });
patch("amma", { name: "अम्मा" });
patch("ammaC", { name: "अम्मा (बचपन)" });
patch("baba", { name: "बाबूजी", beard: "moustache", beardColor: "#2b1d33", wrinkles: true, outfit: "dhoti-kurta", top: "#b9a77d", bottom: "#efe8d4", hair: "short" });
patch("kaka", { name: "जगता काका" });
patch("jagat", { name: "जगत सिंह", build: "stocky", beard: "handlebar", beardColor: "#2b1d33", hair: "oil-part", hairColor: "#2b1d33", outfit: "kurta-pajama", top: "#7a4a3a", bottom: "#efe8d4" });
patch("nathua", { name: "नथुआ", beard: "none", wrinkles: false, outfit: "dhoti-kurta", top: "#f2efe6", topLight: "#ffffff", bottom: "#f2efe6", hair: "short", hairColor: "#4a3826", build: "slim", footwear: "barefoot", gamchha: false });
patch("nmaa", { name: "नथुआ की माँ" });

const R = (id: string, pool: string, spot: string, extra: Partial<RoleSlot> = {}): RoleSlot => ({ id, pool: [pool], spot, ...extra });
const MOHAN = (spot: string, e: Partial<RoleSlot> = {}) => R("mohan", "up_kisan", spot, e);
const AMMA = (spot: string, e: Partial<RoleSlot> = {}) => R("amma", "gaon_grihini", spot, e);
const KAKA = (spot: string, e: Partial<RoleSlot> = {}) => R("kaka", "kisan_dubla_buzurg", spot, e);
const JAGAT = (spot: string, e: Partial<RoleSlot> = {}) => R("jagat", "lala_ji", spot, e);
const NATHUA = (spot: string, e: Partial<RoleSlot> = {}) => R("nathua", "up_kisan", spot, e);
const BABA = (spot: string, e: Partial<RoleSlot> = {}) => R("baba", "up_kisan", spot, e);

let SCN = 0;
const aang = (tod: "day" | "dusk" | "night", o: AanganOpts = {}) => (rel: (i: number) => number) => makeAangan(`aangan-${tod}-${++SCN}`, tod, o, rel);
const bada = (o: Omit<BadaOpts, "id">, f?: (rel: (i: number) => number) => Partial<BadaOpts>) => (rel: (i: number) => number) => makeBada({ ...o, ...(f ? f(rel) : {}), id: `bada-${o.tod}-${++SCN}` });

const walk = (who: string, to: string | { near: string; gap?: number }): Action => ({ t: "walk", who, to });
const enter = (who: string, to: string | { near: string; gap?: number }, from = "left"): Action => ({ t: "enter", who, from, to });
const emo = (who: string, e: Emotion): Action => ({ t: "emote", who, emo: e });
const look = (who: string, at: string, dur = 60): Action => ({ t: "look", who, at, dur });
const react = (who: string, kind: "nod" | "shake" | "laugh" | "gasp" | "sigh" | "tilt", dur?: number): Action => ({ t: "react", who, kind, dur });
const grab = (who: string, target: string): Action => ({ t: "strike", who, target, kind: "grab" });
const post = (who: string, mode: "upright" | "lie" | "sleep" | "wake" | "collapse" | "kneel" | "huddle", dur = 40): Action => ({ t: "posture", who, mode, dur });
const shot = (mode: string, who?: string, level = 0.8, dur = 90): Action => ({ t: "fx", kind: "shot", mode, who, level, dur });
const scare = (mode: "flash" | "slam" | "zoom" | "shadow", who?: string): Action => ({ t: "fx", kind: "scare", mode, who, level: 0.7, dur: 40 });
const cond = (who: string, kind: "dirt" | "tears" | "pale" | "sweat", site?: "arm" | "face" | "torso"): Action => ({ t: "condition", who, kind, site, level: 0.8 });
const pr = (...p: PropKind[]) => ({ props: p });

export const POS = (al: Alignment, id: number) => al.items.findIndex((x) => x.i === id);
export const ITEM = (al: Alignment, id: number) => al.items[POS(al, id)];

export const SEGS: Seg[] = [
  { id: "s01-cry-at-night", a: 1, b: 17, note: "night: Mohan raises the alarm, Amma's face changes, the voice of the dead father", scene: aang("night"), mood: "dread", handheld: 0.5,
    roles: [MOHAN("yard", { }), AMMA("verandah")],
    items: {
      1: { emo: "terrified", g: "beckon", to: "amma", pre: [emo("mohan", "terrified")] },
      2: { emo: "worried", g: "open", w: [walk("amma", { near: "mohan", gap: 280 })] },
      3: { emo: "nervous", g: "point", pointAt: "sky" },
      4: { emo: "irritated", g: "shrug" },
      5: { emo: "terrified", g: "explain" },
      6: { w: [emo("amma", "terrified"), look("amma", "mohan", 70)] },
      7: { w: [grab("amma", "mohan")] },
      8: { emo: "restrained-anger", emo2: "terrified", mix: 0.5, g: "explain" },
      9: { emo: "nervous", g: "open" },
      10: { w: [emo("mohan", "shock"), look("mohan", "sky", 60), scare("shadow", "mohan")] },
      11: { w: [emo("mohan", "terrified")] },
      12: { w: [emo("mohan", "grief")] },
      13: { w: [emo("mohan", "shock"), look("mohan", "amma", 60)] },
      14: { w: [scare("slam", "mohan"), emo("amma", "terrified")] },
      15: { w: [grab("amma", "mohan")] },
      16: { w: [emo("amma", "terrified"), look("mohan", "amma", 80)] },
      17: { w: [emo("mohan", "dazed"), look("mohan", "sky", 90)] },
    } },

  { id: "s01b-it-did-not-happen-suddenly", a: 18, b: 19, note: "dusk: the narrator steps back from the night to an old village secret (barn at dusk, empty)", scene: bada({ tod: "dusk", rope: "up", bell: "none" }),
    roles: [MOHAN("gate")], items: { 18: { w: [emo("mohan", "worried"), look("mohan", "last", 70)] }, 19: { w: [walk("mohan", "mid"), emo("mohan", "nervous")] } } },

  { id: "s00-intro", a: 0, b: 0, note: "dusk wide of the family courtyard; Mohan introduces himself (spoken after item 19 in the recording)", scene: aang("dusk"), roles: [MOHAN("gate")], items: { 0: { w: [walk("mohan", "verandah")] } } },

  { id: "s02-bada-intro", a: 20, b: 22, note: "dusk: the buffalo yard — twenty buffaloes, twenty-one stakes, the last one always empty", scene: bada({ tod: "dusk", rope: "up", bell: "none" }),
    roles: [MOHAN("gate")],
    items: { 20: { w: [walk("mohan", "tied")] }, 21: { w: [emo("mohan", "tired"), react("mohan", "nod")] }, 22: { w: [walk("mohan", "near-last"), look("mohan", "sky", 50)] } } },

  { id: "s03-childhood", a: 23, b: 28, note: "childhood flashback: Baba counts the buffaloes and stops at the last stake", scene: bada({ tod: "dusk", rope: "up", bell: "none" }), flashback: true,
    roles: [R("baba", "up_kisan", "gate"), R("mohanC", "gaon_ladka", "gate")], map: { MOHAN: "mohanC", FATHER: "baba" },
    items: {
      23: { w: [walk("baba", "near-last"), walk("mohanC", "at-last")] },
      24: { emo: "happy", g: "point", to: "baba", pointAt: "last" },
      25: { emo: "neutral", g: "explain", to: "mohanC" },
      26: { emo: "disbelief", g: "open", to: "baba" },
      27: { emo: "forced-smile", g: "rest", to: "mohanC" },
      28: { w: [emo("mohanC", "laugh"), react("mohanC", "laugh", 60)] },
    } },

  { id: "s04-rope-and-kaka", a: 29, b: 45, note: "evening: Mohan finds the fallen muddy rope and questions Jagta Kaka", scene: bada({ tod: "dusk", rope: "down", bell: "none" }, (rel) => ({ fallAt: rel(32) + 60 })), mood: "dread",
    roles: [MOHAN("gate"), KAKA("mid")],
    items: {
      29: { w: [walk("mohan", "tied"), emo("mohan", "irritated")] },
      30: { w: [react("mohan", "shake", 60)] },
      31: { w: [emo("mohan", "happy"), react("mohan", "laugh", 50)] },
      32: { w: [walk("mohan", "near-last")] },
      33: { w: [look("mohan", "last", 90), emo("mohan", "surprised")] },
      34: { w: [emo("mohan", "suspicious")] },
      35: { w: [walk("mohan", "tied")] },
      36: { emo: "nervous", g: "explain", to: "kaka" },
      37: { emo: "grumpy", g: "point", to: "mohan" },
      38: { emo: "embarrassed", g: "scratch", to: "kaka" },
      39: { emo: "angry", g: "point", to: "mohan" },
      40: { emo: "laugh", g: "shrug", to: "kaka" },
      41: { w: [emo("kaka", "grumpy")] },
      42: { w: [emo("kaka", "worried"), look("kaka", "last", 60)] },
      43: { emo: "worried", emo2: "restrained-anger", mix: 0.4, g: "explain", to: "mohan" },
      44: { emo: "disbelief", g: "open", to: "kaka" },
      45: { w: [walk("kaka", "gate"), emo("mohan", "dazed")] },
    } },

  { id: "s05-dinner", a: 46, b: 54, note: "night: Mohan eats while Amma cooks; at Nathua's name her hands freeze", scene: aang("night"), mood: "dread",
    roles: [MOHAN("charpai", { props: ["plate"] }), AMMA("piri-cook", { props: ["ladle"] })],
    items: {
      46: { w: [{ t: "eat", who: "mohan", bites: 2 }] },
      47: { emo: "nervous", g: "open", to: "amma" },
      48: { w: [emo("amma", "shock"), look("amma", "mohan", 80)] },
      49: { emo: "worried", emo2: "restrained-anger", mix: 0.4, g: "rest", to: "mohan" },
      50: { emo: "worried", g: "explain", to: "amma" },
      51: { emo: "restrained-anger", g: "open", to: "mohan" },
      52: { emo: "nervous", g: "open", to: "amma" },
      53: { w: [emo("amma", "sad"), react("amma", "sigh", 60)] },
      54: { emo: "tired", g: "rest", to: "mohan" },
    } },

  { id: "s06-rain-yard", a: 55, b: 56, note: "rainy evening: Mohan ties up the buffaloes and shuts the yard", scene: bada({ tod: "rain-eve", rope: "up", bell: "none" }), weather: "rain",
    roles: [MOHAN("gate")], items: { 55: { w: [walk("mohan", "mid")] }, 56: { w: [walk("mohan", "tied"), walk("mohan", "gate")] } } },

  { id: "s07-lantern", a: 57, b: 61, note: "1 a.m.: Mohan insists on checking the rope, takes the lantern and goes", scene: aang("night"), mood: "dread",
    roles: [MOHAN("yard", { props: ["lantern"] }), AMMA("verandah")],
    items: {
      57: { w: [emo("mohan", "nervous"), look("mohan", "sky", 60)] },
      58: { emo: "nervous", g: "point", to: "amma", pointAt: "sky" },
      59: { emo: "worried", g: "beckon", to: "mohan" },
      60: { emo: "irritated", g: "explain", to: "amma" },
      61: { w: [walk("mohan", "gate"), emo("amma", "terrified")] },
    } },

  { id: "s08-bell-in-dark", a: 62, b: 73, note: "night: the yard is silent; a bell, a swaying rope and no one there", scene: bada({ tod: "night", rope: "sway", bell: "none", ghostPad: true }, (rel) => ({ swayFrom: rel(72) + 20 })), mood: "dread", handheld: 0.35,
    roles: [MOHAN("gate", pr("lantern"))],
    items: {
      62: { w: [walk("mohan", "mid")] },
      63: { w: [walk("mohan", "tied"), post("mohan", "kneel", 120)] },
      64: { w: [scare("flash", "mohan"), emo("mohan", "surprised")] },
      65: { w: [look("mohan", "last", 60), emo("mohan", "nervous")] },
      66: { w: [look("mohan", "last", 60)] },
      67: { w: [emo("mohan", "worried")] },
      68: { w: [scare("shadow", "mohan")] },
      69: { w: [emo("mohan", "terrified"), shot("creep", "mohan")] },
      70: { w: [walk("mohan", "near-last")] },
      71: { w: [look("mohan", "last", 90), emo("mohan", "shock")] },
      72: { w: [shot("crash-zoom", "mohan")] },
      73: { w: [emo("mohan", "terrified")] },
    } },

  { id: "s09-fathers-voice", a: 74, b: 86, note: "night: the voice of the dead father, the muddy handprint, the run", scene: bada({ tod: "night", rope: "sway", bell: "none", ghostPad: true, swayFrom: 0 }), mood: "dread", handheld: 0.9,
    roles: [MOHAN("near-last", pr("lantern"))],
    items: {
      74: { w: [emo("mohan", "worried"), look("mohan", "door", 70)] },
      75: { w: [scare("shadow", "mohan"), emo("mohan", "shock")] },
      76: { w: [look("mohan", "door", 60)] },
      77: { w: [emo("mohan", "grief")] },
      78: { w: [scare("slam", "mohan")] },
      79: { w: [emo("mohan", "terrified"), cond("mohan", "pale")] },
      80: { w: [emo("mohan", "terrified")] },
      81: { w: [emo("mohan", "grief")] },
      82: { w: [scare("zoom", "mohan")] },
      83: { w: [react("mohan", "gasp", 40), look("mohan", "last", 40)] },
      84: { w: [emo("mohan", "shock")] },
      85: { w: [cond("mohan", "dirt", "arm"), emo("mohan", "terrified"), shot("heartbeat", "mohan")] },
      86: { w: [walk("mohan", "gate")] },
    } },

  { id: "s10-doorstep", a: 87, b: 93, note: "Mohan runs home; Amma weeps at the door and names Nathua", scene: aang("night"), mood: "dread", handheld: 0.4,
    roles: [AMMA("verandah"), MOHAN("gate", { hidden: true, props: ["lantern"] })],
    items: {
      87: { w: [enter("mohan", { near: "amma", gap: 300 })] },
      88: { emo: "angry", emo2: "worried", mix: 0.5, g: "point", to: "mohan" },
      89: { emo: "terrified", g: "explain", to: "amma" },
      90: { w: [emo("amma", "crying"), cond("amma", "tears", "face")] },
      91: { emo: "crying", g: "chest", to: "mohan" },
      92: { emo: "nervous", g: "open", to: "amma" },
      93: { emo: "worried", g: "beckon", to: "mohan" },
    } },

  { id: "s11-three-am", a: 94, b: 106, note: "3 a.m.: sleepless; bare footsteps in the yard; a voice in Amma's own voice", scene: aang("night", { prints: [94, 99] }), mood: "dread", handheld: 0.45,
    roles: [MOHAN("charpai"), AMMA("charpai-b")],
    items: {
      94: { w: [post("mohan", "lie", 50), post("amma", "lie", 50), emo("mohan", "tired")] },
      95: { w: [emo("mohan", "nervous")] },
      98: { w: [emo("mohan", "terrified")] },
      100: { w: [scare("shadow", "mohan")] },
      101: { w: [look("mohan", "amma", 70)] },
      103: { w: [emo("amma", "terrified"), react("amma", "gasp", 60)] },
      104: { w: [scare("slam", "amma")] },
      105: { w: [grab("amma", "mohan"), emo("mohan", "pained")] },
      106: { w: [emo("mohan", "tired"), emo("amma", "tired")] },
    } },

  { id: "s12-morning", a: 107, b: 109, note: "next morning: Amma sits Mohan down to tell the story", scene: aang("day"),
    roles: [AMMA("charpai"), MOHAN("yard")],
    items: { 107: { w: [{ t: "sit", who: "mohan", spot: "charpai-b" }] }, 108: { emo: "worried", g: "explain", to: "mohan" }, 109: { emo: "nervous", g: "rest", to: "amma" } } },

  { id: "s13-nathua", a: 110, b: 116, note: "flashback: Nathua, keeper of the buffaloes, and his brass bell", scene: bada({ tod: "dusk", rope: "up", bell: "none" }), flashback: true,
    roles: [NATHUA("gate", pr("stick")), BABA("far", { })], map: { NATHUA: "nathua" },
    items: {
      110: { w: [walk("nathua", "mid")] },
      111: { w: [emo("nathua", "happy")] },
      112: { w: [walk("nathua", "tied"), emo("nathua", "happy")] },
      113: { w: [look("nathua", "baba", 60), react("baba", "nod", 50)] },
      114: { w: [walk("nathua", "near-last")] },
      115: { w: [react("nathua", "nod", 60)] },
      116: { emo: "happy", g: "explain", to: "baba" },
    } },

  { id: "s14-ledger", a: 117, b: 122, note: "flashback: Jagat Singh's false ledger; Nathua keeps the true account", scene: aang("day"), flashback: true,
    roles: [JAGAT("charpai", pr("notebook", "pen")), NATHUA("gate", { hidden: true, props: ["notebook", "pen"] })],
    items: {
      117: { w: [{ t: "write", who: "jagat", dur: 140 }] },
      118: { w: [emo("jagat", "menacing")] },
      119: { w: [enter("nathua", { near: "jagat", gap: 330 }), look("nathua", "jagat", 80), emo("nathua", "suspicious")] },
      120: { w: [emo("jagat", "forced-smile")] },
      121: { w: [{ t: "write", who: "nathua", dur: 150 }] },
      122: { w: [emo("jagat", "angry"), look("jagat", "nathua", 80)] },
    } },

  { id: "s15-tied-at-night", a: 123, b: 133, note: "flashback night: the false accusation; Nathua is tied to the last stake; young Amma is shut in", scene: bada({ tod: "night", rope: "up", bell: "none" }), flashback: true, mood: "dread", handheld: 0.4,
    roles: [NATHUA("mid"), JAGAT("gate", { hidden: true }), R("ammaC", "gaon_ladki", "far", { hidden: true })], map: { NATHUA: "nathua" },
    items: {
      123: { w: [enter("jagat", { near: "nathua", gap: 330 }), emo("jagat", "angry")] },
      124: { w: [emo("jagat", "angry"), emo("nathua", "shock")] },
      125: { emo: "terrified", g: "open", to: "jagat" },
      126: { w: [emo("jagat", "menacing")] },
      127: { w: [grab("jagat", "nathua"), walk("nathua", "at-last"), post("nathua", "kneel", 80)] },
      128: { w: [enter("ammaC", "far", "right"), emo("ammaC", "worried")] },
      129: { w: [emo("ammaC", "crying"), look("ammaC", "nathua", 80)] },
      130: { w: [emo("ammaC", "crying"), look("ammaC", "gate", 60)] },
      131: { w: [{ t: "apparate", who: "ammaC", mode: "vanish", dur: 30 }, emo("nathua", "grief")] },
      132: { emo: "terrified", g: "reach-out", to: "gate" },
      133: { w: [emo("nathua", "dazed")] },
    } },

  { id: "s16-empty-morning", a: 134, b: 137, note: "flashback morning: empty stake, lathi and bell left behind; the village story; Nathua's mother waits", scene: bada({ tod: "day", rope: "up", bell: "hang" }), flashback: true,
    roles: [JAGAT("gate"), R("nmaa", "kisan_dadi_khet", "last-sit")],
    items: { 134: { w: [walk("jagat", "mid"), look("jagat", "last", 80)] }, 135: { w: [look("jagat", "last", 60)] }, 136: { w: [emo("jagat", "forced-smile"), walk("jagat", "tied")] }, 137: { w: [emo("nmaa", "sad"), look("nmaa", "gate", 120)] } } },

  { id: "s17-after-story", a: 138, b: 140, note: "morning: Mohan silent; Amma explains Baba's guilt", scene: aang("day"),
    roles: [AMMA("charpai"), MOHAN("charpai-b")],
    items: { 138: { w: [emo("mohan", "shock")] }, 139: { emo: "disbelief", g: "open", to: "amma" }, 140: { emo: "grief", g: "chest", to: "mohan" } } },

  { id: "s18-the-bell", a: 141, b: 148, note: "Amma brings the cloth bag with Nathua's brass bell; the name beneath the mud", scene: aang("day"),
    roles: [AMMA("charpai", { props: ["bag"] }), MOHAN("yard")],
    items: { 141: { w: [walk("amma", "verandah")] }, 142: { w: [walk("amma", { near: "mohan", gap: 200 }), { t: "give", from: "amma", to: "mohan", prop: "bag", by: "none" }] }, 143: { w: [emo("mohan", "surprised")] }, 144: { emo: "sad", g: "explain", to: "mohan" }, 145: { w: [look("mohan", "amma", 40)] } } },

  { id: "s19-jagat-at-the-door", a: 149, b: 158, note: "Jagat Singh knocks, questions Mohan and threatens him", scene: aang("day"), mood: "dread",
    roles: [MOHAN("yard"), AMMA("verandah"), JAGAT("gate", { hidden: true })],
    items: {
      149: { w: [look("mohan", "gate", 60), emo("mohan", "suspicious")] },
      150: { w: [enter("jagat", { near: "mohan", gap: 340 }), emo("amma", "worried")] },
      151: { emo: "suspicious", g: "open", to: "mohan" },
      152: { emo: "restrained-anger", g: "chest", to: "jagat" },
      153: { emo: "forced-smile", g: "open", to: "mohan" },
      154: { emo: "angry", g: "point", to: "jagat" },
      155: { w: [emo("jagat", "menacing")] },
      156: { emo: "angry", g: "point", to: "mohan" },
      157: { emo: "angry", g: "chest", to: "jagat" },
      158: { w: [walk("jagat", "gate"), look("jagat", "mohan", 60)] },
    } },

  { id: "s20-diary", a: 159, b: 167, note: "dusk: Amavasya tonight; Baba's diary instructs how to return Nathua's name", scene: aang("dusk"), mood: "dread",
    roles: [AMMA("charpai"), MOHAN("pump")],
    items: { 159: { w: [emo("amma", "worried")] }, 160: { emo: "worried", g: "explain", to: "mohan" }, 161: { emo: "nervous", g: "open", to: "amma" }, 162: { emo: "worried", g: "explain", to: "mohan" }, 163: { w: [walk("mohan", "verandah")] }, 164: { w: [emo("mohan", "nervous")] }, 166: { w: [look("mohan", "amma", 60)] }, 167: { w: [react("mohan", "nod", 50), react("amma", "nod", 50)] } } },

  { id: "s21-walk-to-yard", a: 168, b: 172, note: "night: Mohan and Amma walk to the yard under a moonless sky; dogs bark", scene: aang("night"), mood: "dread", handheld: 0.2,
    roles: [MOHAN("yard", { }), AMMA("verandah", { props: ["lantern"] })],
    items: { 168: { w: [emo("mohan", "restrained-anger"), react("mohan", "nod", 50)] }, 169: { w: [walk("amma", { near: "mohan", gap: 200 }), walk("mohan", "gate"), walk("amma", "gate")] }, 170: { w: [look("mohan", "sky", 80)] }, 171: { w: [look("amma", "gate", 80)] }, 172: { w: [emo("mohan", "nervous")] } } },

  { id: "s22-the-keeper", a: 173, b: 207, note: "midnight in the yard: the man at the last stake, the bell, the register, the bells ring, Jagat Singh confesses, Nathua is released", scene: bada({ tod: "night", rope: "up", bell: "hang", ghostPad: true }, (rel) => ({ bellAt: rel(187) + 90, allBells: rel(191), ringAt: [rel(207) + 6] })), mood: "dread", handheld: 0.15,
    roles: [MOHAN("gate", pr("pen")), AMMA("gate", { props: ["lantern", "notebook"] }), NATHUA("last-sit", { }), JAGAT("gate", { hidden: true })], map: { NATHUA: "nathua" },
    items: {
      173: { w: [enter("mohan", "gate"), enter("amma", { near: "mohan", gap: 180 })] },
      174: { w: [emo("mohan", "shock")] },
      175: { w: [emo("mohan", "worried"), walk("mohan", "mid"), walk("amma", { near: "mohan", gap: 180 })] },
      176: { w: [look("mohan", "last", 80), emo("amma", "shock")] },
      177: { w: [shot("creep", "mohan")] },
      178: { w: [emo("mohan", "nervous")] },
      179: { w: [grab("mohan", "amma")] },
      180: { emo: "crying", g: "reach-out", to: "nathua" },
      181: { w: [{ t: "stand", who: "nathua" }] },
      183: { emo: "sad", g: "rest" },
      184: { emo: "crying", g: "chest", to: "nathua" },
      185: { w: [emo("nathua", "sad")] },
      186: { emo: "sad", g: "open" },
      187: { w: [walk("mohan", "near-last")] },
      188: { w: [{ t: "give", from: "amma", to: "mohan", prop: "notebook", by: "none" }] },
      189: { w: [emo("mohan", "shock")] },
      190: { w: [{ t: "write", who: "mohan", dur: 120 }] },
      191: { w: [shot("shake", "mohan"), scare("flash", "mohan")] },
      192: { w: [look("mohan", "gate", 40)] },
      193: { w: [enter("jagat", "gate", "left"), emo("jagat", "shock")] },
      194: { w: [emo("jagat", "terrified")] },
      195: { w: [emo("jagat", "terrified")] },
      196: { emo: "terrified", g: "reach-out", to: "nathua" },
      197: { w: [{ t: "walk", who: "nathua", to: "near-last" }, emo("nathua", "possessed")] },
      198: { w: [cond("nathua", "dirt", "face")] },
      199: { w: [post("jagat", "kneel", 50)] },
      200: { emo: "crying", g: "clutch", to: "nathua" },
      201: { w: [look("nathua", "jagat", 60), emo("nathua", "sad")] },
      202: { w: [look("nathua", "mohan", 60)] },
      203: { emo: "sad", g: "open", to: "mohan" },
      204: { w: [walk("nathua", "at-last")] },
      205: { w: [emo("mohan", "tired")] },
      206: { w: [{ t: "apparate", who: "nathua", mode: "vanish", dur: 40 }] },
      207: { w: [emo("mohan", "relieved")] },
    } },

  { id: "s23-panchayat", a: 208, b: 211, note: "next day: Jagat Singh confesses before the panchayat; Amma finally names her brother", scene: aang("day"),
    roles: [JAGAT("yard"), AMMA("verandah"), MOHAN("gate"), KAKA("shed")],
    items: { 208: { w: [post("jagat", "kneel", 60), emo("jagat", "sad")] }, 209: { w: [emo("jagat", "grief"), look("kaka", "jagat", 80)] }, 210: { w: [walk("amma", { near: "jagat", gap: 260 }), emo("amma", "crying")] }, 211: { w: [emo("mohan", "relieved")] } } },

  { id: "s24-the-door-bell", a: 212, b: 234, note: "a night later: the brass bell at the door, mud under the door, writing in mud, and a bell inside the house", scene: aang("night", { door: { bell: 216, mud: 221, write: 223 } }), mood: "dread", handheld: 0.7,
    roles: [MOHAN("charpai"), AMMA("verandah", { hidden: true })],
    items: {
      212: { w: [emo("mohan", "tired")] },
      213: { w: [post("mohan", "wake", 40), emo("mohan", "nervous")] },
      214: { w: [look("mohan", "gate", 60)] },
      216: { w: [{ t: "stand", who: "mohan" }, walk("mohan", "verandah")] },
      217: { w: [look("mohan", "verandah", 60), emo("mohan", "shock")] },
      219: { w: [look("mohan", "gate", 50), look("mohan", "shed", 50)] },
      221: { w: [walk("mohan", "yard"), emo("mohan", "terrified")] },
      223: { w: [look("mohan", "verandah", 80), shot("heartbeat", "mohan")] },
      224: { w: [scare("zoom", "mohan")] },
      225: { w: [emo("mohan", "terrified")] },
      226: { w: [enter("amma", { near: "mohan", gap: 220 }, "left"), emo("amma", "shock")] },
      227: { emo: "terrified", g: "beckon", to: "mohan" },
      228: { emo: "nervous", g: "open", to: "amma" },
      229: { w: [emo("amma", "terrified")] },
      231: { w: [scare("shadow", "mohan"), emo("mohan", "terrified")] },
      232: { w: [look("mohan", "amma", 60)] },
      233: { emo: "terrified", g: "clutch", to: "mohan" },
      234: { w: [scare("slam", "amma")] },
    } },

  { id: "s25-ending", a: 235, b: 243, note: "closing: the keeper still waits; Mohan never turns around; the question to the viewer", scene: aang("night"), mood: "dread",
    roles: [MOHAN("charpai")],
    items: { 235: { w: [emo("mohan", "tired")] }, 236: { w: [look("mohan", "sky", 80), emo("mohan", "nervous")] }, 237: { w: [scare("shadow", "mohan"), emo("mohan", "terrified")] }, 238: { w: [emo("mohan", "terrified")] }, 239: { w: [emo("mohan", "grief")] }, 240: { w: [emo("mohan", "sad")] }, 241: { w: [emo("mohan", "sad"), shot("creep", "mohan")] }, 242: { w: [emo("mohan", "worried")] }, 243: { w: [emo("mohan", "forced-smile"), react("mohan", "nod", 40)] } } },
];

// ── build the compile-ready Story for a segment ───────────────────────────────────────────────
const DEFAULT_MAP: Record<string, string> = { MOHAN: "mohan", MOTHER: "amma", FATHER: "baba", "JAGTA KAKA": "kaka", "JAGAT SINGH": "jagat", NATHUA: "nathua" };

export function buildStory(seg: Seg, al: Alignment, startF: number): { story: Story; sceneId: string; cues: { start: number; end: number }[] } {
  const rel = (i: number) => Math.round(ITEM(al, i).t0 * FPS) - startF;
  const scene = seg.scene(rel);
  registerScene(scene);
  const ids = new Set(seg.roles.map((r) => r.id));
  const beats: Action[] = [];
  if (seg.mood) beats.push({ t: "fx", kind: "mood", mode: seg.mood, level: 0.8 });
  if (seg.weather) beats.push({ t: "fx", kind: "weather", mode: "rain", level: 0.55 });
  const cues: { start: number; end: number }[] = [];
  for (let p = POS(al, seg.a); p <= POS(al, seg.b); p++) {
    const it = al.items[p];
    const i = it.i;
    const x = seg.items[i] ?? {};
    cues.push({ start: Math.round(it.t0 * FPS) - startF, end: Math.round(it.t1 * FPS) - startF });
    const map = { ...DEFAULT_MAP, ...(seg.map ?? {}) };
    let spk = x.who ?? map[it.speaker];
    const speaks = (it.kind === "say" || it.kind === "reported") && spk && ids.has(spk);
    const speech: Action = speaks
      ? { t: "say", who: spk, to: x.to, text: it.text, emo: x.emo, emo2: x.emo2, mix: x.mix, g: x.g, pointAt: x.pointAt }
      : { t: "narrate", text: it.text };
    if (x.pre?.length) beats.push(...x.pre);
    beats.push(x.w?.length ? { t: "par", actions: [speech, ...x.w] } : speech);
  }
  const story: Story = { key: `film-${seg.id}`, title: seg.id, en: seg.note, scene: scene.id, logline: seg.note, roles: seg.roles, beats, genre: "horror" };
  STORY_BY_KEY[story.key] = story;
  return { story, sceneId: scene.id, cues };
}
