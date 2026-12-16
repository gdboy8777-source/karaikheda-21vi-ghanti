import type { CharSpec } from "./types";
import { rng } from "./math";
import type { IArch } from "./indiaCast";

// ═════════════════════════════════════════════════════════════════════════════════════
//  INDIAN EDITION V3 — genre archetypes: apparitions (three distinct silhouettes + movement identities),
//  a tantrik, a police inspector, a street thug. Same rig, same attachment points.
//  Tag "ghost" → apparition rendering (cold tint, glow, floating bob). Tag "legless" → legs dissolve into mist.
// ═════════════════════════════════════════════════════════════════════════════════════
type R = ReturnType<typeof rng>;
const faces = ["oval", "round", "long", "square", "heart"] as const;
const fam = (r: R, o: Partial<CharSpec> = {}): Partial<CharSpec> => ({ face: r.pick(faces), brow: "thin", nose: "normal", ...o });
const M = (label: string, en: string, region: string, tags: string[], age: CharSpec["age"], gen: (r: R) => Partial<CharSpec>, names?: string[]): IArch => ({ label, en, region, tags, age, gender: "m", gen, names });
const F = (label: string, en: string, region: string, tags: string[], age: CharSpec["age"], gen: (r: R) => Partial<CharSpec>, names?: string[]): IArch => ({ label, en, region, tags, age, gender: "f", gen, names });

export const INDIA_ARCHS_V3: Record<string, IArch> = {
  // tall, long black hair, white sari, drifts without legs
  bhootni_chudail: F("चुड़ैल (सफ़ेद साड़ी, खुले बाल)", "Chudail apparition — white sari, loose hair, legless", "north", ["ghost", "legless", "female", "passerby"], "adult", (r) =>
    fam(r, { skin: "#cdd5dc", build: "slim", scale: 1.1, hair: "long", hairColor: "#0b0810", outfit: "saree-nivi", top: "#e8e4ee", bottom: "#eeeaf2", accent: "#9aa3c4", footwear: "barefoot", wrinkles: false, jewel: "none", face: "long", brow: "arched" }), ["रूपा की आत्मा", "काली छाया"]),
  // gaunt elder spirit in tattered dhoti-kurta, walks with feet visible, grey beard
  pret_baba: M("प्रेत (फटी धोती-कुर्ता, सफ़ेद दाढ़ी)", "Pret — gaunt elder spirit, tattered dhoti-kurta", "north", ["ghost", "male", "passerby"], "elder", (r) =>
    fam(r, { skin: "#b6bcc4", build: "slim", scale: 1.06, hair: "bald", hairColor: "#c9c6cc", beard: "beard", beardColor: "#d8d5da", wrinkles: true, outfit: "dhoti-kurta", top: "#d8d2c4", bottom: "#e6e0d2", accent: "#a89f8a", footwear: "barefoot", face: "long", brow: "thick" }), ["बूढ़ा प्रेत", "पुराना मालिक"]),
  // small child spirit, red frock faded, twin plaits, drifts
  bhoot_bachcha: F("बच्ची की आत्मा (फीकी लाल फ्रॉक)", "Child spirit — faded red frock, twin plaits, legless", "north", ["ghost", "legless", "kid", "female", "passerby"], "child", (r) =>
    fam(r, { skin: "#d3d9de", build: "slim", hair: "twin", hairColor: "#0b0810", outfit: "frock", top: "#b9585a", bottom: "#b9585a", accent: "#d9d4dc", footwear: "barefoot", ribbon: "#8e4a52", face: "round" }), ["गुड़िया की आत्मा", "नन्ही परछाईं"]),
  tantrik_baba: M("तांत्रिक बाबा (भगवा, त्रिपुंड)", "Tantrik in saffron with tripund", "north", ["worker", "male", "passerby", "elder"], "elder", (r) =>
    fam(r, { skin: "#8a5a3c", build: "mid", hair: "long", hairColor: "#2b2328", beard: "beard", beardColor: "#2b2328", outfit: "dhoti-kurta", top: "#d9822b", bottom: "#c9731f", accent: "#7a1f1f", footwear: "barefoot", tilak: "line", brow: "thick" }), ["तांत्रिक भैरवनाथ"]),
  inspector_in: M("इंस्पेक्टर साहब (खाकी, चश्मा)", "Police inspector — khaki, spectacles, watch", "north", ["worker", "male", "passerby"], "adult", (r) =>
    fam(r, { skin: r.pick(["#c68e5f", "#b07a4d", "#d8a678"]), build: "mid", hair: "short", hairColor: "#1d1520", beard: "moustache", beardColor: "#1d1520", glasses: true, outfit: "khaki-uniform", top: "#b5a36b", bottom: "#8f8460", accent: "#c9a94a", footwear: "shoes", watch: true, brow: "thick" }), ["इंस्पेक्टर राठौर", "इंस्पेक्टर यादव", "इंस्पेक्टर चौहान"]),
  gali_gunda: M("गली का गुंडा (काली कमीज़, गमछा)", "Street thug in black shirt with gamchha", "north", ["worker", "male", "passerby", "customer"], "adult", (r) =>
    fam(r, { skin: r.pick(["#9a6a43", "#82563a", "#b07a4d"]), build: "stocky", scale: 1.04, hair: "crop", hairColor: "#1d1520", beard: "stubble", beardColor: "#1d1520", outfit: "shirt-pant", top: "#26232c", bottom: "#3a3a46", accent: "#c24b3a", gamchha: true, footwear: "sandal", brow: "thick", nose: "broad" }), ["भैया लल्लन", "गब्बर सिंह", "पप्पू पहलवान"]),
};
