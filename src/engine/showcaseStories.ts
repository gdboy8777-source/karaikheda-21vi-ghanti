import type { Action, Emotion, GestureName, Story } from "./types";

// Visual-upgrade showcase stories: pure data, same story model as the originals (deterministic, seed-cast).
type Extra = { emo?: Emotion; emo2?: Emotion; mix?: number; g?: GestureName; pointAt?: string };
const say = (who: string, to: string | string[], text: string, x: Extra = {}): Action => ({ t: "say", who, to, text, ...x });
const nar = (text: string, dur?: number): Action => ({ t: "narrate", text, dur });

export const SHOWCASE_STORIES: Story[] = [
  {
    key: "show-sit-bench",
    title: "বেঞ্চে বসা ও ওঠা — ভারী শরীর বনাম বয়স্ক মানুষ",
    en: "Bench: sit & rise (heavy build vs. careful elder)",
    scene: "tea-stall",
    logline: "একই বেঞ্চে দুজন আলাদাভাবে বসে — একজন ধপ করে, একজন হাত ভর দিয়ে সাবধানে।",
    roles: [
      { id: "grandpa", pool: ["grandpa"], spot: "front-counter" },
      { id: "farmer", pool: ["farmer"], spot: "street" },
      { id: "seller", pool: ["chaiwala"], spot: "counter" },
    ],
    beats: [
      { t: "sit", who: "grandpa", spot: "bench-R" },
      say("grandpa", "seller", "আস্তে বাবা, আমাদের বয়সে সব আস্তে আস্তেই ভালো।", { emo: "happy" }),
      { t: "wait", frames: 14 },
      { t: "stand", who: "grandpa" },
      { t: "sit", who: "farmer", spot: "bench-L" },
      say("farmer", "seller", "উফ্‌, সারাদিন হেঁটে পা ভেঙে আসছে! এক কাপ চা দাও।", { emo: "tired" }),
      { t: "wait", frames: 14 },
      { t: "stand", who: "farmer" },
      { t: "wait", frames: 14 },
    ],
  },
  {
    key: "show-sit-cot-stool",
    title: "খাট ও মোড়ায় বসা",
    en: "Bed (soft, edge compression) and stool",
    scene: "rainy-home",
    logline: "নরম খাটের কিনারায় বসে নিচু হয়ে ভর দিয়ে, উঠে দাঁড়িয়ে হেঁটে যায়।",
    roles: [{ id: "nani", pool: ["grandma"], spot: "by-door" }, { id: "kid", pool: ["boyChild"], spot: "mid" }],
    beats: [
      { t: "sit", who: "nani", spot: "cot-edge" },
      say("nani", "kid", "আয় বাবা, কাছে বস। বৃষ্টিটা আজ থামবে না মনে হয়।", { emo: "worried" }),
      { t: "wait", frames: 16 },
      { t: "stand", who: "nani" },
      { t: "wait", frames: 12 },
    ],
  },
  {
    key: "show-sit-floor",
    title: "পিঁড়ি ও চারপাই",
    en: "Piri (cross-legged) and charpai",
    scene: "courtyard",
    logline: "উঠানে নিচু পিঁড়িতে পা গুটিয়ে বসা; তারপর চারপাইয়ের দড়ির উপর বসা।",
    roles: [{ id: "nani", pool: ["grandma"], spot: "door-step" }, { id: "uncle", pool: ["uncle"], spot: "yard-right" }],
    beats: [
      { t: "sit", who: "nani", spot: "pidi" },
      say("nani", "uncle", "রোদটা আজ বেশ মিঠে, না রে?", { emo: "happy" }),
      { t: "wait", frames: 14 },
      { t: "stand", who: "nani" },
      { t: "sit", who: "uncle", spot: "charpai" },
      say("uncle", "nani", "চারপাইটা এখনো দিব্যি টানটান আছে।", { emo: "relieved" }),
      { t: "wait", frames: 14 },
      { t: "stand", who: "uncle" },
      { t: "wait", frames: 10 },
    ],
  },
  {
    key: "show-sofa",
    title: "সোফা — নরম গদি ও পিঠের ঠেস",
    en: "Sofa: cushion response and backrest support",
    scene: "flat",
    logline: "তিনজন সোফায় আলাদা ভঙ্গিতে বসে — একজন হেলান দিয়ে, একজন সামনে ঝুঁকে।",
    roles: [
      { id: "dad", pool: ["officeman"], spot: "mid" },
      { id: "kid", pool: ["boyChild"], spot: "kitchen-door" },
    ],
    beats: [
      { t: "par", actions: [{ t: "sit", who: "dad", spot: "sofa-L" }, { t: "sit", who: "kid", spot: "sofa-R" }] },
      say("dad", "kid", "আজ কোনো কাজ নয়, দুজন মিলে একটু টিভি দেখি।", { emo: "relieved" }),
      say("kid", "dad", "আব্বু, আমি কার্টুন দেখব!", { emo: "joy" }),
      { t: "wait", frames: 16 },
      { t: "par", actions: [{ t: "stand", who: "dad" }, { t: "stand", who: "kid" }] },
      { t: "wait", frames: 10 },
    ],
  },
  {
    key: "show-ladder",
    title: "বাঁশের মই বেয়ে ওঠা ও নামা",
    en: "Bamboo ladder: mount, climb, talk on the rungs, descend",
    scene: "courtyard",
    logline: "হাত-পা রাংয়ে বেঁধে, তিন-বিন্দু অবলম্বনে মই বেয়ে চালে ওঠে; উপর থেকে কথা বলে; সাবধানে নামে।",
    roles: [{ id: "farmer", pool: ["farmer"], spot: "yard-center" }, { id: "mother", pool: ["mother"], spot: "kitchen" }],
    beats: [
      nar("চালের টিন সরে গেছে। বৃষ্টির আগেই ঠিক করতে হবে।", 50),
      { t: "climb", who: "farmer", ladder: "bamboo-ladder", to: 4 },
      say("farmer", "mother", "নিচ থেকে মইটা একটু ধরে রাখো!", { emo: "worried" }),
      say("mother", "farmer", "ধরে আছি, সাবধানে!", { emo: "nervous" }),
      { t: "wait", frames: 18 },
      { t: "climb", who: "farmer", ladder: "bamboo-ladder", to: "bottom" },
      say("farmer", "mother", "হয়ে গেছে। আজ আর ভয় নেই!", { emo: "relieved" }),
    ],
  },
  {
    key: "show-acting",
    title: "অভিনয় — মিশ্র আবেগ ও আলাদা প্রতিক্রিয়া",
    en: "Acting: nervous, held-back anger, grief, shame, relief",
    scene: "courtyard",
    logline: "একটি দুঃসংবাদের উঠানে চারজন একই কথায় চারভাবে প্রতিক্রিয়া দেখায়।",
    roles: [
      { id: "father", pool: ["uncle"], spot: "yard-center" },
      { id: "mother", pool: ["mother"], spot: "door-step" },
      { id: "son", pool: ["teenBoy"], spot: "yard-right" },
      { id: "nani", pool: ["grandma"], spot: "pidi" },
    ],
    beats: [
      say("father", ["mother", "son", "nani"], "জমির কাগজ আজ হাতছাড়া হয়ে গেল।", { emo: "sad", emo2: "restrained-anger", mix: 0.4 }),
      say("mother", "father", "এখন... এখন আমরা কী করব?", { emo: "nervous", g: "fidget" }),
      say("son", "father", "আমি যদি আরও আগে বলতাম...", { emo: "embarrassed" }),
      say("nani", "father", "চুপ কর সবাই। যা হওয়ার হয়েছে, বেঁচে তো আছি।", { emo: "disappointed", emo2: "relieved", mix: 0.35 }),
      say("father", "nani", "ঠিক বলেছ মা। অন্তত মাথার ওপর ছাদটা আছে।", { emo: "forced-smile", emo2: "sad", mix: 0.3 }),
    ],
  },
];
