import type { BodyProfile, CharSpec, Condition } from "./types";
import { rng } from "./math";
import type { IArch } from "./indiaCast";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  INDIAN EDITION V5 — body-diverse, socio-economically varied archetype families.
//  Body (BodyProfile), social position (Condition), age, region and occupation are INDEPENDENT axes:
//  poor ≠ dirty, wealthy ≠ fair, heavy ≠ comic or villainous, muscular ≠ labour only, elderly ≠ weak.
//  Each family below is a hand-authored design (different silhouette, face family, garment form, gear).
// ═════════════════════════════════════════════════════════════════════════════════════════
type R = ReturnType<typeof rng>;

export const BODY: Record<string, BodyProfile> = {
  veryslim: { family: "very slim / underweight", height: 1, shoulder: 0.8, chest: 0.76, waist: 0.62, belly: 0, hip: 0.78, upperArm: 0.6, forearm: 0.68, thigh: 0.64, calf: 0.72, neck: 0.72, head: 1.04 },
  slim: { family: "slim / lean", shoulder: 0.9, chest: 0.88, waist: 0.8, belly: 0, hip: 0.88, upperArm: 0.8, forearm: 0.82, thigh: 0.82, calf: 0.85, neck: 0.85 },
  average: { family: "average", shoulder: 1, chest: 1, waist: 1, belly: 0.15, hip: 1, upperArm: 1, forearm: 1, thigh: 1, calf: 1, neck: 1 },
  soft: { family: "soft / rounded", shoulder: 0.96, chest: 1.08, waist: 1.15, belly: 0.5, hip: 1.12, upperArm: 1.12, forearm: 1, thigh: 1.12, calf: 0.98, neck: 1.08 },
  stocky: { family: "stocky", height: 0.94, shoulder: 1.12, chest: 1.15, waist: 1.18, belly: 0.55, hip: 1.05, upperArm: 1.2, forearm: 1.15, thigh: 1.2, calf: 1.1, neck: 1.3, legLen: 0.95 },
  heavy: { family: "heavy / overweight", shoulder: 1.05, chest: 1.22, waist: 1.4, belly: 1.0, hip: 1.25, upperArm: 1.32, forearm: 1.1, thigh: 1.35, calf: 1.12, neck: 1.28, head: 1.03, posture: 0.1 },
  veryheavy: { family: "very heavy / plus-size", height: 0.98, shoulder: 1.1, chest: 1.36, waist: 1.7, belly: 1.55, hip: 1.5, upperArm: 1.62, forearm: 1.28, thigh: 1.7, calf: 1.28, neck: 1.5, head: 1.05, posture: 0.15 },
  broad: { family: "broad-shouldered", shoulder: 1.32, chest: 1.25, waist: 1.0, belly: 0.2, hip: 0.95, upperArm: 1.3, forearm: 1.2, thigh: 1.1, calf: 1.05, neck: 1.35 },
  muscular: { family: "muscular / labour-built", shoulder: 1.3, chest: 1.38, waist: 0.88, belly: 0, hip: 0.92, upperArm: 1.62, forearm: 1.45, thigh: 1.32, calf: 1.25, neck: 1.5, muscle: 1, posture: 0.4 },
  short: { family: "short & compact", height: 0.8, torsoLen: 1.04, legLen: 0.92, armLen: 0.98, shoulder: 1, chest: 1.05, waist: 1.05, belly: 0.2, hip: 1.05, upperArm: 1, forearm: 1, thigh: 1.05, calf: 1, neck: 1.05, head: 1.06 },
  tall: { family: "tall & long-limbed", height: 1.16, legLen: 1.08, armLen: 1.08, shoulder: 0.88, chest: 0.84, waist: 0.76, belly: 0, hip: 0.82, upperArm: 0.78, forearm: 0.84, thigh: 0.78, calf: 0.82, neck: 1.0 },
  pear: { family: "pear-shaped", shoulder: 0.86, chest: 0.92, waist: 0.86, belly: 0.35, hip: 1.52, upperArm: 0.95, forearm: 0.9, thigh: 1.5, calf: 1.08 },
  apple: { family: "apple-shaped", shoulder: 1.02, chest: 1.28, waist: 1.55, belly: 1.2, hip: 0.96, upperArm: 1.05, forearm: 0.9, thigh: 0.82, calf: 0.78, neck: 1.2 },
  elderStoop: { family: "elder, stooped", height: 0.93, shoulder: 0.88, chest: 0.85, waist: 0.9, belly: 0.25, hip: 0.9, upperArm: 0.72, forearm: 0.78, thigh: 0.72, calf: 0.78, neck: 0.85, posture: -0.8, head: 1.02 },
  childRound: { family: "child, round", belly: 0.7, waist: 1.3, chest: 1.1, hip: 1.2, upperArm: 1.2, thigh: 1.2, calf: 1.05 },
  childSlight: { family: "child, slight", shoulder: 0.85, chest: 0.82, waist: 0.75, belly: 0, hip: 0.8, upperArm: 0.7, forearm: 0.75, thigh: 0.72, calf: 0.78 },
};

const faces = ["oval", "round", "long", "square", "heart"] as const;
const SK = ["#f0cca6", "#e6bd92", "#d8a678", "#c68e5f", "#b07a4d", "#9a6a43", "#82563a", "#6f4a33"];
const HAIRC = ["#1d1520", "#2b1d33", "#33241f", "#3d2b22"];
const GREY = ["#a39ca6", "#b9b4bd", "#8f8a95", "#d6d2d8"];
const skin = (r: R) => r.pick(SK); // deliberately independent of class / role
const body = (key: string, over: Partial<BodyProfile> = {}): BodyProfile => ({ ...BODY[key], ...over });
const cond = (econ: Condition["econ"], garment: Condition["garment"], wear = 0.4, fit = 0): Condition => ({ econ, garment, wear, fit });
const fam = (r: R, o: Partial<CharSpec> = {}): Partial<CharSpec> => ({ face: r.pick(faces), brow: "normal", nose: "normal", ...o });
const M = (label: string, en: string, region: string, tags: string[], age: CharSpec["age"], gen: (r: R) => Partial<CharSpec>, names?: string[]): IArch => ({ label, en, region, tags, age, gender: "m", gen, names });
const F = (label: string, en: string, region: string, tags: string[], age: CharSpec["age"], gen: (r: R) => Partial<CharSpec>, names?: string[]): IArch => ({ label, en, region, tags, age, gender: "f", gen, names });
const T_M = ["worker", "male", "passerby", "customer"];
const T_F = ["worker", "female", "passerby", "customer"];

export const INDIA_ARCHS_V5: Record<string, IArch> = {
  // ─────────── rural / agrarian
  kisan_dubla_buzurg: M("दुबले-पतले बुज़ुर्ग किसान", "Lean elderly smallholder farmer", "up", ["elder", "male", "passerby", "farmer"], "elder", (r) =>
    fam(r, { region: "up", skin: skin(r), build: "slim", scale: 0.97, hair: "bald", hairColor: r.pick(GREY), beard: "stubble", beardColor: "#cfcad2", wrinkles: true, outfit: "dhoti-kurta", top: "#cdbf9c", bottom: "#e6dfcc", accent: "#b5483a", gamchha: true, footwear: "barefoot", brow: "thick", body: body("elderStoop", { muscle: 0.2, forearm: 0.95 }), cond: cond("rural-smallholder", "repaired", 0.75, -0.3) }), ["रामआसरे", "बाबूराम", "चंद्रभान"]),
  patwari_babu: M("गाँव के पटवारी बाबू (पेट वाले)", "Village patwari — apple-shaped, ink-stained", "up", ["worker", "male", "passerby", "customer", "clerk"], "adult", (r) =>
    fam(r, { region: "up", skin: skin(r), build: "mid", hair: "oil-part", hairColor: r.pick(HAIRC), beard: "moustache", beardColor: "#1d1520", glasses: true, outfit: "shirt-pant", top: r.pick(["#d9d2bd", "#b9c9d6"]), bottom: "#4b4a52", accent: "#2d4a8f", footwear: "sandal", watch: true, body: body("apple"), cond: cond("lower-middle", "school-worn", 0.5, 0.35) }), ["पटवारी शर्मा", "बाबू रघुवर"]),
  zamindar_widow_matriarch: F("पुरानी हवेली की मालकिन (भारी देह)", "Haveli matriarch — heavy build, silk, quiet authority", "rajasthan", ["family", "female", "passerby", "elder"], "elder", (r) =>
    fam(r, { region: "rajasthan", skin: skin(r), build: "stocky", hair: "dupatta", hairColor: r.pick(GREY), glasses: true, wrinkles: true, outfit: "saree-nivi", top: "#7a2b4a", bottom: "#a8325f", accent: "#d8b04a", footwear: "sandal", bindi: undefined, bangles: "#d8b04a", jewel: "earrings", body: body("veryheavy", { posture: -0.1, height: 0.95 }), cond: cond("affluent", "formal", 0.1, 0) }), ["बड़ी ठकुराइन", "राजमाता", "सावित्री देवी"]),
  fisherman_kerala: M("मछुआरा (गठीला, धूप में तपा)", "Fisherman — lean-muscular, sun-weathered", "kerala", ["worker", "male", "passerby", "customer", "fisherman"], "adult", (r) =>
    fam(r, { region: "kerala", skin: r.pick(SK.slice(4)), build: "mid", hair: "short", hairColor: "#1d1520", beard: "stubble", beardColor: "#1d1520", outfit: "lungi-genji", top: "#e8e4da", bottom: r.pick(["#3b6ea5", "#2f7f7a", "#8e2a3a"]), accent: "#f4efe6", footwear: "barefoot", brow: "thick", body: body("muscular", { muscle: 0.75, height: 1.02, upperArm: 1.4 }), cond: cond("informal", "work-stained", 0.6, 0.1) }), ["वर्गीज़", "रवि", "जोसेफ़"]),

  // ─────────── urban work / informal economy
  mazdoor_gathila: M("निर्माण मज़दूर (गठीला)", "Construction labourer — muscular, dust-worn", "bihar", T_M.concat("labour"), "adult", (r) =>
    fam(r, { region: "bihar", skin: skin(r), build: "mid", hair: "crop", hairColor: "#1d1520", beard: "stubble", beardColor: "#1d1520", outfit: "lungi-shirt", top: r.pick(["#a99f8c", "#8aa0b3", "#b79c76"]), bottom: "#6d5f52", accent: "#c24b3a", gamchha: true, footwear: "barefoot", brow: "thick", nose: "broad", body: body("muscular"), cond: cond("informal", "dusty", 0.7, 0.1) }), ["मुन्ना", "लखन", "सुकालू"]),
  rickshaw_lamba_dubla: M("साइकिल रिक्शा वाला (लंबा, पतला)", "Cycle-rickshaw puller — tall, wiry", "city", T_M.concat("driver"), "adult", (r) =>
    fam(r, { skin: skin(r), build: "slim", hair: "short", hairColor: "#1d1520", beard: "moustache", beardColor: "#1d1520", outfit: "lungi-shirt", top: r.pick(["#c9c3b0", "#9fb0be"]), bottom: "#3b4a6b", accent: "#f0c419", gamchha: true, footwear: "sandal", face: "long", nose: "sharp", body: body("tall", { forearm: 1.05, calf: 1.0, thigh: 0.9 }), cond: cond("informal", "faded", 0.8, -0.2) }), ["पप्पू", "मंगल", "जुम्मन"]),
  safaikarmi: M("सफ़ाईकर्मी (वर्दी, दस्ताने)", "Municipal sanitation worker — uniform, gloves", "city", T_M.concat("labour"), "adult", (r) =>
    fam(r, { skin: skin(r), build: "mid", hair: "crop", hairColor: "#1d1520", outfit: "tshirt-pant", top: "#e8742a", bottom: "#3b4a6b", accent: "#f0c419", footwear: "sandal", body: body("average", { forearm: 1.1, upperArm: 1.1 }), cond: cond("working", "uniform", 0.55, 0) }), ["सुरेश", "बबलू", "महेंद्र"]),
  chaiwala_chhota: M("चायवाला (छोटा क़द, फुर्तीला)", "Tea-stall owner — short, quick, apron-gamchha", "city", T_M.concat("seller"), "adult", (r) =>
    fam(r, { skin: skin(r), build: "mid", hair: "short", hairColor: "#1d1520", beard: "moustache", beardColor: "#1d1520", outfit: "shirt-pant", top: r.pick(["#b9a98a", "#9fb6a8"]), bottom: "#5a4b3f", accent: "#c24b3a", gamchha: true, footwear: "sandal", body: body("short"), cond: cond("micro-business", "everyday", 0.5, 0) }), ["गुड्डू", "पिंटू भैया", "किशोरी"]),
  sabzi_wali_amma: F("सब्ज़ी वाली अम्मा (भारी, मज़बूत)", "Vegetable vendor — heavy-built, strong, shrewd", "up", T_F.concat("seller", "family"), "adult", (r) =>
    fam(r, { region: "up", skin: skin(r), build: "mid", hair: "jooda", hairColor: r.pick(HAIRC), outfit: "saree-nivi", top: r.pick(["#c9573b", "#2f7f7a", "#b8a03a"]), bottom: r.pick(["#d8c9a0", "#a8b6c8"]), accent: "#8e2a3a", footwear: "sandal", bindi: "#c8281e", sindoor: true, bangles: "#c8281e", jewel: "nosepin", face: "round", body: body("heavy", { upperArm: 1.5, posture: 0.4 }), cond: cond("micro-business", "everyday", 0.55, 0.2) }), ["सुगना", "फूलमती", "धनिया"]),
  ghar_ki_sahayika: F("घरेलू सहायिका (छोटी कद-काठी)", "Domestic worker — short, practical, repaired saree", "city", T_F.concat("family"), "adult", (r) =>
    fam(r, { skin: skin(r), build: "slim", hair: "jooda", hairColor: r.pick(HAIRC), outfit: "saree-nivi", top: r.pick(["#6b7f8c", "#a14f63", "#8e7a5a"]), bottom: r.pick(["#d8c9a0", "#b6a7c9", "#a9c3b5"]), accent: "#5b7a9c", footwear: "sandal", bindi: "#c8281e", bangles: "#c8281e", jewel: "nosepin", body: body("short", { belly: 0.1, upperArm: 0.9 }), cond: cond("care-worker", "repaired", 0.65, 0.05) }), ["कमला बाई", "रेशमा", "लक्ष्मी"]),
  pravasi_mazdoor: M("प्रवासी मज़दूर (पीठ पर थैला)", "Migrant worker — lean, kit-bag, dusty chappals", "bihar", T_M.concat("passenger", "labour"), "adult", (r) =>
    fam(r, { region: "bihar", skin: skin(r), build: "slim", hair: "crop", hairColor: "#1d1520", outfit: "shirt-pant", top: r.pick(["#9fb0be", "#c9b99a", "#8aa07a"]), bottom: "#4b4a52", accent: "#c24b3a", gamchha: true, backpack: true, footwear: "sandal", body: body("slim", { forearm: 1.0, calf: 1.0, shoulder: 0.95 }), cond: cond("migrant", "dusty", 0.7, -0.1) }), ["राजेश", "भोला", "धर्मेंद्र"]),
  footpath_buzurg: M("फुटपाथ पर रहने वाले बुज़ुर्ग (गरिमामय)", "Elder living on the pavement — dignified, patched shawl", "city", ["elder", "male", "passerby"], "elder", (r) =>
    fam(r, { skin: skin(r), build: "slim", scale: 0.96, hair: "bald", hairColor: "#d6d2d8", beard: "beard", beardColor: "#d6d2d8", wrinkles: true, glasses: true, outfit: "kurta-pajama", top: "#b5ad98", bottom: "#d8d2c0", accent: "#8a6f50", shawl: "#7a5a46", footwear: "barefoot", brow: "thick", body: body("elderStoop", { belly: 0, waist: 0.7 }), cond: cond("precarious", "patched", 0.85, -0.2) }), ["मास्टर जी", "हाजी साहब", "बाबा हरिदास"]),
  halwai_bhaari: M("हलवाई (भारी, गर्म तंदूर के पास)", "Sweet-maker — heavy-built, flour-dusted, nimble", "up", T_M.concat("seller"), "adult", (r) =>
    fam(r, { region: "up", skin: skin(r), build: "mid", hair: "short", hairColor: "#1d1520", beard: "moustache", beardColor: "#1d1520", outfit: "panjabi", top: "#f2ece0", bottom: "#e8e0cf", accent: "#c24b3a", footwear: "sandal", face: "round", body: body("heavy", { upperArm: 1.4, posture: 0.3 }), cond: cond("micro-business", "work-stained", 0.45, 0.25) }), ["बनवारी", "छेदी लाल"]),
  boorha_bunkar: M("बुनकर (करघे वाला कारीगर)", "Handloom weaver — slight, spectacled, patient hands", "up", T_M.concat("artisan"), "adult", (r) =>
    fam(r, { region: "up", skin: skin(r), build: "slim", hair: "oil-part", hairColor: r.pick(HAIRC), glasses: true, outfit: "kurta-pajama", top: r.pick(["#c9b99a", "#9fb6a8"]), bottom: "#e6dfcc", accent: "#2d4a8f", footwear: "sandal", body: body("veryslim", { posture: -0.3 }), cond: cond("working", "faded", 0.55, 0) }), ["अब्दुल", "इरशाद", "मुख्तार"]),

  // ─────────── middle class / professional
  vakil_lamba: M("वकील साहब (काला कोट, लंबे-पतले)", "Advocate — tall, slim, black coat & bands", "city", T_M.concat("professional"), "adult", (r) =>
    fam(r, { skin: skin(r), build: "slim", hair: "oil-part", hairColor: "#1d1520", beard: "moustache", beardColor: "#1d1520", glasses: r.chance(0.6), outfit: "shirt-pant", top: "#1f1c26", bottom: "#1f1c26", accent: "#f4efe6", footwear: "shoes", watch: true, face: "long", body: body("tall", { shoulder: 0.95 }), cond: cond("upper-middle", "formal", 0.2, 0) }), ["एडवोकेट माथुर", "वकील सिन्हा", "एडवोकेट बनर्जी"]),
  baniya_seth_veryheavy: M("सेठ जी (भारी देह, सोने की चेन)", "Wealthy trader — very heavy build, jovial, gold chain", "city", T_M.concat("business"), "adult", (r) =>
    fam(r, { skin: skin(r), build: "stocky", hair: "short", hairColor: "#1d1520", beard: "moustache", beardColor: "#1d1520", outfit: "kurta-pajama", top: r.pick(["#f2ead8", "#e8d6a8"]), bottom: "#f2ece0", accent: "#d8b04a", footwear: "shoes", watch: true, tilak: "line", face: "round", body: body("veryheavy"), cond: cond("affluent", "formal", 0.1, 0.3) }), ["सेठ गिरधारी", "लाला जगत नारायण", "सेठ बंसीलाल"]),
  corporate_madam: F("कॉर्पोरेट मैडम (लंबी, सलीकेदार)", "Corporate executive — tall, tailored, composed", "city", T_F.concat("professional"), "adult", (r) =>
    fam(r, { skin: skin(r), build: "slim", hair: r.pick(["bob", "ponytail"] as const), hairColor: r.pick(HAIRC), outfit: "kurta-jeans", top: r.pick(["#2d3b55", "#6d2b4a", "#3b6f6a"]), bottom: "#1f1c26", accent: "#d8b04a", footwear: "shoes", watch: true, glasses: r.chance(0.4), jewel: "earrings", body: body("tall", { shoulder: 0.95, chest: 0.92 }), cond: cond("affluent", "formal", 0.05, 0) }), ["अनन्या", "मेघना", "रूही"]),
  nurse_senior_heavy: F("वरिष्ठ नर्स सिस्टर (भारी, भरोसेमंद)", "Senior nurse sister — heavy-built, steady, white uniform", "city", T_F.concat("healthcare"), "adult", (r) =>
    fam(r, { skin: skin(r), build: "mid", hair: "bun", hairColor: r.pick(HAIRC), outfit: "salwar-dupatta", top: "#f4f6f8", bottom: "#f4f6f8", accent: "#1f6f8b", footwear: "shoes", watch: true, face: "round", body: body("heavy", { height: 0.97, upperArm: 1.25 }), cond: cond("lower-middle", "uniform", 0.3, 0.2) }), ["सिस्टर मैरी", "सिस्टर रेखा", "सिस्टर जोसफ़ीन"]),
  doctor_buzurg: M("बुज़ुर्ग डॉक्टर साहब", "Elderly physician — slim, silver hair, stethoscope era", "city", T_M.concat("healthcare", "elder"), "elder", (r) =>
    fam(r, { skin: skin(r), build: "slim", hair: "short", hairColor: "#d6d2d8", beard: "moustache", beardColor: "#d6d2d8", glasses: true, wrinkles: true, outfit: "shirt-pant", top: "#f4f6f8", bottom: "#4b4a52", accent: "#1f6f8b", footwear: "shoes", watch: true, body: body("slim", { posture: -0.3, height: 0.97 }), cond: cond("upper-middle", "formal", 0.35, 0) }), ["डॉक्टर वर्मा", "डॉक्टर नायर", "डॉक्टर बख़्शी"]),
  hawaldar_thaka: M("थका हुआ हवलदार (भारी, खाकी)", "Tired head constable — heavy-built, khaki, earnest", "city", T_M.concat("police"), "adult", (r) =>
    fam(r, { skin: skin(r), build: "stocky", hair: "crop", hairColor: "#1d1520", beard: "moustache", beardColor: "#1d1520", outfit: "khaki-uniform", top: "#b5a36b", bottom: "#8f8460", accent: "#c9a94a", footwear: "shoes", watch: true, brow: "thick", body: body("heavy", { belly: 1.15, height: 0.98 }), cond: cond("lower-middle", "uniform", 0.5, 0.35) }), ["हवलदार तिवारी", "हवलदार पांडे", "हवलदार सिंह"]),
  master_ji_pet: M("मास्टर जी (मध्यम वर्ग, चश्मे वाले)", "Schoolmaster — soft build, chalk-dusted shirt", "city", T_M.concat("teacher"), "adult", (r) =>
    fam(r, { skin: skin(r), build: "mid", hair: "oil-part", hairColor: r.pick(HAIRC), beard: "moustache", beardColor: "#1d1520", glasses: true, outfit: "shirt-pant", top: r.pick(["#c9d4e0", "#d8d2bd"]), bottom: "#4b4a52", accent: "#2d4a8f", footwear: "sandal", watch: true, body: body("soft"), cond: cond("middle", "everyday", 0.45, 0) }), ["मास्टर दीनानाथ", "शर्मा सर", "मास्टर जी"]),
  berozgar_graduate: M("बेरोज़गार ग्रेजुएट (लंबा, फ़ाइल लिए)", "Unemployed graduate — tall, thin, folder of certificates", "city", T_M.concat("youth"), "adult", (r) =>
    fam(r, { skin: skin(r), build: "slim", hair: "short", hairColor: "#1d1520", glasses: r.chance(0.4), outfit: "shirt-pant", top: r.pick(["#b9c9d6", "#d8d2bd"]), bottom: "#3b4a6b", accent: "#8a6f50", footwear: "shoes", body: body("tall", { height: 1.1, waist: 0.8 }), cond: cond("lower-middle", "faded", 0.7, -0.1) }), ["अंकित", "पंकज", "सौरभ"]),
  dukaan_malik_risen: M("दुकान मालिक — ठेले से दुकान तक", "Shop owner who started with a handcart — heavy, new shirt, old habits", "city", T_M.concat("seller", "business"), "adult", (r) =>
    fam(r, { skin: skin(r), build: "mid", hair: "oil-part", hairColor: "#1d1520", beard: "moustache", beardColor: "#1d1520", outfit: "shirt-pant", top: r.pick(["#e8e4da", "#b9d3c7"]), bottom: "#3b3a42", accent: "#d8b04a", footwear: "shoes", watch: true, gamchha: true, body: body("soft", { belly: 0.85, waist: 1.35 }), cond: cond("risen", "new", 0.1, 0.1) }), ["गुप्ता जी", "नंदकिशोर", "प्रकाश भाई"]),

  // ─────────── youth, children, elders
  pehlwan_akhara: M("अखाड़े का पहलवान (चौड़े कंधे)", "Akhara wrestler — broad, powerful, lungi & langot-line", "up", T_M.concat("athlete"), "adult", (r) =>
    fam(r, { region: "up", skin: skin(r), build: "stocky", hair: "bald", hairColor: "#1d1520", beard: "handlebar", beardColor: "#1d1520", outfit: "lungi-genji", top: "#e8e4da", bottom: "#c9573b", accent: "#e8742a", footwear: "barefoot", tilak: "line", brow: "thick", body: body("broad", { belly: 0.35, upperArm: 1.7, chest: 1.45, neck: 1.6, muscle: 0.9 }), cond: cond("working", "everyday", 0.3, 0.15) }), ["बजरंगी पहलवान", "दारा", "छोटे ख़लीफ़ा"]),
  gym_teen: M("जिम जाने वाला लड़का", "Gym-going teenager — fresh muscle, sports tee", "city", ["customer", "male", "passerby", "kid"], "teen", (r) =>
    fam(r, { skin: skin(r), build: "mid", hair: "crop", hairColor: "#1d1520", outfit: "tshirt-pant", top: r.pick(["#1f1c26", "#2d4a8f", "#c24b3a"]), bottom: "#3b3a42", accent: "#f4efe6", footwear: "shoes", watch: true, body: body("muscular", { muscle: 0.7, height: 1.0, upperArm: 1.4, chest: 1.25 }), cond: cond("middle", "new", 0.1, 0.4) }), ["जिम वाला रोहन", "विक्की", "कबीर"]),
  school_dubla: M("स्कूली बच्चा (दुबला, बड़ा बस्ता)", "Schoolboy — slight frame, oversized bag, faded uniform", "city", ["kid", "male", "customer", "passerby"], "child", (r) =>
    fam(r, { skin: skin(r), build: "slim", hair: "short", hairColor: "#1d1520", outfit: "uniform-boy", top: "#f4efe6", bottom: "#2d4a8f", accent: "#c24b3a", backpack: true, footwear: "sandal", face: "round", body: body("childSlight"), cond: cond("lower-middle", "school-worn", 0.7, -0.4) }), ["गोलू", "चिंटू", "मोनू"]),
  gol_matol_bachchi: F("गोल-मटोल नन्ही बच्ची", "Round-cheeked little girl — twin plaits, festival frock", "city", ["kid", "female", "customer", "passerby", "family"], "child", (r) =>
    fam(r, { skin: skin(r), build: "mid", hair: "twin", hairColor: "#1d1520", outfit: "frock", top: r.pick(["#d9708a", "#e3a83b", "#8e5aa8"]), bottom: "#fff3df", accent: "#f0c419", ribbon: "#d9503f", footwear: "sandal", face: "round", body: body("childRound"), cond: cond("middle", "festival", 0.2, 0.2) }), ["मुनिया", "चुनमुन", "परी"]),
  moti_dadi: F("मोटी-ताज़ी दादी माँ (हँसमुख, छड़ी के साथ)", "Heavy-set grandmother — warm, white hair, walks with a stick", "up", ["family", "elder", "female", "passerby"], "elder", (r) =>
    fam(r, { region: "up", skin: skin(r), build: "stocky", scale: 0.94, hair: "jooda", hairColor: r.pick(GREY), glasses: true, wrinkles: true, outfit: "saree-nivi", top: r.pick(["#a14f63", "#6b7f8c"]), bottom: r.pick(["#c9d4e0", "#d8c9a0"]), accent: "#8a6a3b", footwear: "sandal", bindi: "#c8281e", shawl: "#9a8a6a", face: "round", body: body("veryheavy", { height: 0.9, posture: -0.4, belly: 1.3 }), cond: cond("lower-middle", "faded", 0.6, 0.35) }), ["अम्मा जी", "फूफो", "नानी"]),
  bahu_sadharan: F("साधारण परिवार की बहू (सिर पर पल्लू)", "Daughter-in-law of a lower-middle family — slim, repaired suit", "up", ["family", "female", "customer", "passerby"], "adult", (r) =>
    fam(r, { region: "up", skin: skin(r), build: "slim", hair: "plait", hairColor: r.pick(HAIRC), outfit: "salwar-dupatta", top: r.pick(["#b9a0c9", "#a9c3b5", "#d9a0a0"]), bottom: r.pick(["#f2ece0", "#6d7a99"]), accent: r.pick(["#8e5aa8", "#2f7f7a"]), footwear: "sandal", bindi: "#c8281e", sindoor: true, bangles: "#c8281e", mangalsutra: true, body: body("slim", { hip: 0.95, posture: 0.1 }), cond: cond("lower-middle", "repaired", 0.5, 0.05) }), ["सरिता", "रूपा", "कविता"]),
  pear_shaped_maa: F("घर संभालती माँ (नाशपाती-आकार)", "Homemaker mother — pear-shaped, everyday cotton saree", "city", ["family", "female", "customer", "passerby"], "adult", (r) =>
    fam(r, { skin: skin(r), build: "mid", hair: "jooda", hairColor: r.pick(HAIRC), outfit: "saree-nivi", top: r.pick(["#2f7f7a", "#d9503f", "#8e5aa8"]), bottom: r.pick(["#d8c9a0", "#b6c9d6"]), accent: "#8a6a3b", footwear: "sandal", bindi: "#c8281e", sindoor: true, bangles: "#c8281e", mangalsutra: true, jewel: "earrings", body: body("pear"), cond: cond("middle", "everyday", 0.4, 0.1) }), ["मीना", "शोभा", "ऊषा"]),
  truck_driver_bhaari: M("ट्रक ड्राइवर (भारी, लंबे सफ़र का थका)", "Long-haul driver — heavy, tired, turbaned", "punjab", T_M.concat("driver"), "adult", (r) =>
    fam(r, { region: "sikh", skin: skin(r), build: "stocky", hair: "pagri", hairColor: "#1d1520", beard: "beard", beardColor: "#1d1520", outfit: "kurta-pajama", top: r.pick(["#5b7a9c", "#8e7a5a"]), bottom: "#e8e0cf", accent: "#e8742a", footwear: "sandal", brow: "thick", body: body("heavy", { belly: 1.2, posture: 0.1, neck: 1.5 }), cond: cond("working", "dusty", 0.55, 0.2) }), ["सरदार बलवंत", "जसबीर", "हरनाम"]),
  tapri_wali_chhoti: F("चाय की टपरी चलाने वाली दीदी", "Roadside tea-stall owner (woman) — short, brisk, steady", "city", T_F.concat("seller"), "adult", (r) =>
    fam(r, { skin: skin(r), build: "mid", hair: "jooda", hairColor: r.pick(HAIRC), outfit: "saree-nivi", top: r.pick(["#6b7f8c", "#c9573b"]), bottom: r.pick(["#d8c9a0", "#a8b6c8"]), accent: "#8a6f50", footwear: "sandal", bindi: "#c8281e", jewel: "earrings", body: body("short", { belly: 0.45, waist: 1.2 }), cond: cond("micro-business", "everyday", 0.5, 0.1) }), ["गीता दीदी", "रेखा"]),
};

/** For catalogues / QA: how a family is described on every independent axis. */
export function archAxes(id: string, seed = 7) {
  const a = INDIA_ARCHS_V5[id];
  const g = a.gen(rng(seed));
  return { id, label: a.label, en: a.en, region: a.region, age: a.age, gender: a.gender, body: g.body?.family ?? "—", econ: g.cond?.econ ?? "—", garment: g.cond?.garment ?? "—" };
}
