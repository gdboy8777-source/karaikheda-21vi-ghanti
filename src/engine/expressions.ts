import { FACES, mixFace, type Face } from "./skeleton";
import type { BaseEmotion, Emotion, GestureName } from "./types";

// ═════════════════════════════════════════════════════════════════════════════════════════════
//  V5 EXPRESSION & ACTING LIBRARY
//  Every preset is a point in the layered face-performance space (brows L/R, lids, lower-lid tension, cheek, jaw,
//  lip press / curl / width / asymmetry, nostrils, tears, pallor, flush, sweat, quiver, gaze) plus an acting pairing
//  (gaze behaviour, body lean, breathing, default gesture) and an optional micro-expression "leak".
//  Authored presets are counted separately from procedural blends (see exprStats()).
// ═════════════════════════════════════════════════════════════════════════════════════════════
export type ExprCat = "social" | "positive" | "negative" | "fear" | "grief" | "anger" | "deception" | "listening" | "pain" | "horror" | "fatigue";
export type GazeMode = "lock" | "avoid" | "down" | "up" | "side" | "dart" | "far" | "close";
export type Breath = "normal" | "held" | "shallow" | "deep" | "ragged" | "sigh";
export interface Act {
  gaze?: GazeMode;
  lean?: number; // -1 recoil … +1 lean-in (applied as a body lean while the expression is active)
  breath?: Breath;
  g?: GestureName; // default gesture when the story gives none
  freeze?: boolean; // almost no secondary motion (fear freeze, shock)
}
type Raw = readonly [ExprCat, string, string, Partial<Face>, Act?, string?];
const F = (o: Partial<Face>): Partial<Face> => o;

const RAW = {
  // ───────────────────────── everyday neutral & social
  "attentive": ["social", "ध्यान से देखना", "Neutral attentive", F({ browLy: -2, browRy: -2, lidL: 0, lidR: 0, smile: 0.04, cheek: 0.05 }), { gaze: "lock" }],
  "polite-smile": ["social", "विनम्र मुस्कान", "Polite smile", F({ browLy: -1, browRy: -1, lidL: 0.1, lidR: 0.1, smile: 0.35, mouthW: 0.95 }), { gaze: "lock" }],
  "genuine-smile": ["social", "दिल से मुस्कान", "Genuine smile", F({ browLy: -3, browRy: -3, browLa: 5, browRa: 5, lidL: 0.24, lidR: 0.24, smile: 0.72, cheek: 0.65, cheekTense: 0.6, blush: 0.45 })],
  "fake-smile": ["social", "बनावटी मुस्कान", "Fake smile", F({ browLy: 0, browRy: 0, lidL: 0.02, lidR: 0.02, smile: 0.6, mouthW: 1.22, cheek: 0, skew: 0.1, lidTense: 0.1 }), { gaze: "lock" }, "contempt"],
  "suppressed-smile": ["social", "दबी हुई हँसी", "Suppressed smile", F({ browLy: -2, browRy: -3, lidL: 0.18, lidR: 0.16, smile: 0.2, skew: 0.35, lipPress: 0.55, cheek: 0.3, blush: 0.5 }), { gaze: "avoid" }],
  "awkward-smile": ["social", "झेंपी मुस्कान", "Awkward smile", F({ browLy: -4, browRy: -2, browLa: 11, browRa: 7, lidL: 0.05, lidR: 0.08, smile: 0.38, skew: -0.22, mouthW: 0.9, sweat: 0.25, blush: 0.4 }), { gaze: "avoid", g: "scratch" }],
  "warm-welcome": ["social", "आत्मीय स्वागत", "Warm welcome", F({ browLy: -4, browRy: -4, browLa: 4, browRa: 4, lidL: 0.14, lidR: 0.14, smile: 0.55, cheek: 0.35, mouthW: 1.08 }), { gaze: "lock", lean: 0.2, g: "open" }],
  "curious": ["social", "जिज्ञासा", "Curious", F({ browLy: -3, browRy: -11, browRa: 5, lidL: -0.04, lidR: -0.1, smile: 0.06, skew: 0.15, o: 0.1 }), { gaze: "lock", lean: 0.3 }],
  "thoughtful": ["social", "सोच में डूबा", "Thoughtful", F({ browLy: -2, browLa: 6, browRy: -8, browRa: 2, lidL: 0.2, lidR: 0.12, smile: -0.08, lipPress: 0.35, gazeY: -0.5 }), { gaze: "up", g: "chest" }],
  "amused": ["social", "मज़ा लेता हुआ", "Amused", F({ browLy: -3, browRy: -5, lidL: 0.28, lidR: 0.25, smile: 0.5, skew: 0.35, cheek: 0.5, cheekTense: 0.4 })],
  "confident": ["social", "आत्मविश्वास", "Confident", F({ browLy: -2, browRy: -2, lidL: 0.2, lidR: 0.2, smile: 0.26, skew: 0.2, jaw: -0.1 }), { gaze: "lock", lean: 0.15 }],
  "easy-calm": ["social", "सहज शांति", "Easy calm", F({ browLy: 0, browRy: 0, lidL: 0.2, lidR: 0.2, smile: 0.12, mouthW: 0.98 }), { breath: "deep" }],
  "polite-refusal": ["social", "विनम्र इनकार", "Polite refusal", F({ browLy: -2, browLa: 8, browRy: -2, browRa: 8, lidL: 0.1, lidR: 0.1, smile: 0.1, lipPress: 0.35 }), { gaze: "lock", g: "open" }],

  // ───────────────────────── positive
  "relief-wash": ["positive", "राहत की साँस", "Relief washes over", F({ browLy: -3, browLa: 12, browRy: -3, browRa: 12, lidL: 0.5, lidR: 0.5, smile: 0.35, o: 0.08, jaw: 0.25 }), { breath: "sigh", gaze: "down" }],
  "joy-burst": ["positive", "ख़ुशी का उफ़ान", "Burst of joy", F({ browLy: -10, browRy: -10, browLa: 8, browRa: 8, lidL: 0.4, lidR: 0.4, smile: 1, mouthW: 1.2, cheek: 1, cheekTense: 0.9, blush: 0.7, o: 0.15 }), { g: "open" }],
  "pride": ["positive", "गर्व", "Pride", F({ browLy: -6, browRy: -6, lidL: 0.3, lidR: 0.3, smile: 0.3, jaw: -0.3, mouthW: 0.95, flush: 0.12 }), { gaze: "far", lean: 0.1, g: "chest" }],
  "affection": ["positive", "स्नेह", "Affection", F({ browLy: -3, browLa: 8, browRy: -3, browRa: 8, lidL: 0.35, lidR: 0.35, smile: 0.5, cheek: 0.4, blush: 0.55 }), { gaze: "lock", lean: 0.2 }],
  "tenderness": ["positive", "ममता", "Tenderness", F({ browLy: -4, browLa: 12, browRy: -4, browRa: 12, lidL: 0.45, lidR: 0.45, smile: 0.32, tear: 0.18, cheek: 0.25 }), { gaze: "lock", lean: 0.25 }],
  "hope": ["positive", "उम्मीद", "Hope", F({ browLy: -8, browLa: 14, browRy: -8, browRa: 14, lidL: -0.05, lidR: -0.05, smile: 0.15, o: 0.06, tear: 0.1 }), { gaze: "up", breath: "held" }],
  "gratitude": ["positive", "कृतज्ञता", "Gratitude", F({ browLy: -3, browLa: 9, browRy: -3, browRa: 9, lidL: 0.3, lidR: 0.3, smile: 0.38, tear: 0.32, blush: 0.4 }), { gaze: "lock", g: "fold" }],
  "excitement": ["positive", "उत्साह", "Excitement", F({ browLy: -12, browRy: -12, lidL: -0.12, lidR: -0.12, smile: 0.8, mouthW: 1.1, o: 0.2, blush: 0.55 }), { lean: 0.35, g: "open" }],
  "mischief": ["positive", "शरारत", "Mischief", F({ browLy: -2, browRy: -9, browRa: 6, lidL: 0.3, lidR: 0.12, smile: 0.62, skew: 0.6, cheek: 0.3 }), { gaze: "side" }],
  "contentment": ["positive", "संतोष", "Contentment", F({ browLy: -2, browRy: -2, lidL: 0.55, lidR: 0.55, smile: 0.4, cheek: 0.25 }), { breath: "deep" }],
  "reassurance": ["positive", "तसल्ली देना", "Reassuring", F({ browLy: -3, browLa: 8, browRy: -3, browRa: 8, lidL: 0.22, lidR: 0.22, smile: 0.35, cheek: 0.2 }), { gaze: "lock", lean: 0.3, g: "open" }],
  "admiration": ["positive", "प्रशंसा", "Admiration", F({ browLy: -7, browRy: -7, lidL: -0.08, lidR: -0.08, smile: 0.3, o: 0.12 }), { gaze: "lock" }],
  "triumph": ["positive", "जीत की चमक", "Triumph", F({ browLy: -4, browRy: -4, browLa: -4, browRa: -4, lidL: 0.28, lidR: 0.28, smile: 0.75, skew: 0.3, mouthW: 1.15, jaw: -0.2 }), { g: "chest" }],
  "bashful-pleased": ["positive", "शर्माती ख़ुशी", "Bashful pleasure", F({ browLy: -4, browLa: 9, browRy: -4, browRa: 9, lidL: 0.3, lidR: 0.3, smile: 0.5, skew: 0.25, blush: 1, cheek: 0.3 }), { gaze: "down", g: "fidget" }],

  // ───────────────────────── negative
  "quiet-disappointment": ["negative", "चुपचाप निराशा", "Quiet disappointment", F({ browLy: -1, browLa: 12, browRy: -1, browRa: 12, lidL: 0.38, lidR: 0.38, smile: -0.32, lipPress: 0.2 }), { gaze: "down", breath: "sigh" }],
  "contempt": ["negative", "तिरस्कार", "Contempt", F({ browLy: -2, browRy: 1, lidL: 0.4, lidR: 0.3, smile: 0.0, skew: 0.75, curl: 0.85, nostril: 0.2 }), { gaze: "lock", lean: -0.1 }],
  "disgust": ["negative", "घिन", "Disgust", F({ browLy: 3, browLa: -8, browRy: 3, browRa: -8, lidL: 0.45, lidR: 0.45, smile: -0.55, mouthW: 0.7, curl: 0.7, nostril: 1, lidTense: 0.5 }), { lean: -0.5, gaze: "side" }],
  "jealousy": ["negative", "जलन", "Jealousy", F({ browLy: 2, browLa: -6, browRy: 3, browRa: -4, lidL: 0.4, lidR: 0.4, smile: -0.25, lipPress: 0.5, flush: 0.15 }), { gaze: "side" }],
  "guilt": ["negative", "अपराध-बोध", "Guilt", F({ browLy: -3, browLa: 16, browRy: -3, browRa: 16, lidL: 0.35, lidR: 0.35, smile: -0.25, lipPress: 0.3, sweat: 0.15 }), { gaze: "down", lean: -0.2 }],
  "shame": ["negative", "शर्मिंदगी", "Shame", F({ browLy: -1, browLa: 13, browRy: -1, browRa: 13, lidL: 0.5, lidR: 0.5, smile: -0.2, blush: 1, flush: 0.3, jaw: -0.2 }), { gaze: "down", lean: -0.4, g: "cover-face" }],
  "regret": ["negative", "पछतावा", "Regret", F({ browLy: -3, browLa: 18, browRy: -3, browRa: 18, lidL: 0.42, lidR: 0.42, smile: -0.4, lipPress: 0.25, tear: 0.12 }), { gaze: "down", breath: "sigh" }],
  "embarrassed-giggle": ["negative", "झेंपकर हँसना", "Embarrassed giggle", F({ browLy: -4, browLa: 10, browRy: -4, browRa: 10, lidL: 0.35, lidR: 0.35, smile: 0.6, skew: 0.2, blush: 1, cheek: 0.35 }), { gaze: "avoid", g: "scratch" }],
  "resentment": ["negative", "भीतर की कड़वाहट", "Resentment", F({ browLy: 3, browLa: -9, browRy: 3, browRa: -9, lidL: 0.35, lidR: 0.35, smile: -0.35, lipPress: 0.65, jaw: -0.3 }), { gaze: "side" }],
  "sulk": ["negative", "मुँह फुलाना", "Sulking", F({ browLy: 1, browLa: 6, browRy: 1, browRa: 6, lidL: 0.3, lidR: 0.3, smile: -0.55, mouthW: 0.8, jaw: 0.2, o: 0.05, blush: 0.4 }), { gaze: "side", lean: -0.2 }],
  "stubborn": ["negative", "ज़िद", "Stubborn", F({ browLy: 4, browLa: -10, browRy: 4, browRa: -10, lidL: 0.25, lidR: 0.25, smile: -0.1, lipPress: 0.6, jaw: -0.45 }), { gaze: "lock" }],
  "unimpressed": ["negative", "बेअसर नज़र", "Unimpressed", F({ browLy: 1, browRy: 1, lidL: 0.48, lidR: 0.48, smile: -0.12, mouthW: 0.85 }), { gaze: "lock" }],
  "confusion": ["negative", "उलझन", "Confusion", F({ browLy: -9, browLa: 10, browRy: 2, browRa: -4, lidL: 0.05, lidR: 0.2, smile: -0.12, skew: -0.3, o: 0.1, mouthW: 0.85 }), { gaze: "dart", lean: 0.1 }],
  "skeptical": ["negative", "संदेह भरी भौंह", "Skeptical", F({ browLy: 2, browLa: -4, browRy: -12, browRa: 6, lidL: 0.35, lidR: 0.1, smile: -0.05, skew: -0.4, lipPress: 0.25 }), { gaze: "lock", lean: -0.15 }],
  "bewildered": ["negative", "हक्का-बक्का", "Bewildered", F({ browLy: -12, browLa: 8, browRy: -8, browRa: 4, lidL: -0.12, lidR: -0.08, smile: -0.1, o: 0.3, jaw: 0.5 }), { gaze: "dart" }],

  // ───────────────────────── fear & suspense
  "nervous-anticipation": ["fear", "घबराहट भरी प्रतीक्षा", "Nervous anticipation", F({ browLy: -6, browLa: 12, browRy: -6, browRa: 12, lidL: -0.03, lidR: -0.03, smile: -0.1, lipPress: 0.2, sweat: 0.3 }), { gaze: "dart", g: "fidget", breath: "shallow" }],
  "dread": ["fear", "आशंका का बोझ", "Dread", F({ browLy: -9, browLa: 17, browRy: -9, browRa: 17, lidL: -0.08, lidR: -0.08, smile: -0.42, pallor: 0.5, jaw: 0.15 }), { gaze: "far", breath: "held", lean: -0.2 }],
  "panic": ["fear", "बदहवासी", "Panic", F({ browLy: -17, browLa: 14, browRy: -17, browRa: 14, lidL: -0.3, lidR: -0.3, smile: -0.5, o: 0.85, jaw: 0.9, pallor: 0.6, sweat: 1, nostril: 0.6 }), { gaze: "dart", breath: "ragged", lean: -0.6 }],
  "fear-freeze": ["fear", "डर से जम जाना", "Fear freeze", F({ browLy: -14, browLa: 10, browRy: -14, browRa: 10, lidL: -0.25, lidR: -0.25, smile: -0.2, o: 0.12, pallor: 0.65, jaw: 0.2 }), { gaze: "lock", breath: "held", freeze: true }],
  "startled": ["fear", "चौंक पड़ना", "Startled", F({ browLy: -18, browRy: -18, lidL: -0.3, lidR: -0.3, smile: -0.1, o: 0.62, jaw: 0.6 }), { lean: -0.6, breath: "held" }],
  "unease": ["fear", "बेचैनी", "Unease", F({ browLy: -3, browLa: 9, browRy: -4, browRa: 8, lidL: 0.05, lidR: 0.05, smile: -0.15, lipPress: 0.25 }), { gaze: "side", breath: "shallow" }],
  "wary-watching": ["fear", "सतर्क निगाह", "Wary watching", F({ browLy: 1, browLa: -4, browRy: -6, browRa: 5, lidL: 0.34, lidR: 0.12, smile: -0.08, lipPress: 0.3 }), { gaze: "lock", lean: -0.15 }],
  "paranoid-scan": ["fear", "चौकन्नी तलाश", "Paranoid scanning", F({ browLy: -8, browRy: -8, browLa: 6, browRa: 6, lidL: -0.12, lidR: -0.12, smile: -0.15, lipPress: 0.2, sweat: 0.4 }), { gaze: "dart", breath: "shallow" }],
  "frightened-witness": ["fear", "सहमा हुआ गवाह", "Frightened witness", F({ browLy: -8, browLa: 18, browRy: -8, browRa: 18, lidL: 0.05, lidR: 0.05, smile: -0.45, pallor: 0.55, quiver: 0.6, tear: 0.3 }), { gaze: "avoid", lean: -0.4, breath: "shallow" }],
  "hiding-fear": ["fear", "डर छुपाना", "Hiding fear", F({ browLy: -3, browLa: 9, browRy: -3, browRa: 9, lidL: 0.05, lidR: 0.05, smile: 0.18, lipPress: 0.5, sweat: 0.35, pallor: 0.2 }), { gaze: "lock", breath: "shallow" }, "dread"],
  "spooked-listening": ["fear", "आहट सुनकर", "Heard a noise", F({ browLy: -7, browLa: 6, browRy: -7, browRa: 6, lidL: -0.1, lidR: -0.1, smile: -0.05, o: 0.12, pallor: 0.25 }), { gaze: "side", lean: -0.35, breath: "held", freeze: true }],
  "trembling-fear": ["fear", "काँपता डर", "Trembling fear", F({ browLy: -10, browLa: 16, browRy: -10, browRa: 16, lidL: 0.0, lidR: 0.0, smile: -0.5, quiver: 1, pallor: 0.5, sweat: 0.5, tear: 0.2 }), { gaze: "far", breath: "ragged" }],
  "cornered": ["fear", "घिरा हुआ", "Cornered", F({ browLy: -12, browLa: 15, browRy: -12, browRa: 15, lidL: -0.2, lidR: -0.2, smile: -0.35, lipPress: 0.2, nostril: 0.7, sweat: 0.7, pallor: 0.4 }), { gaze: "dart", lean: -0.5, breath: "ragged" }],

  // ───────────────────────── grief & emotional pain
  "quiet-sadness": ["grief", "ख़ामोश उदासी", "Quiet sadness", F({ browLy: -3, browLa: 15, browRy: -3, browRa: 15, lidL: 0.34, lidR: 0.34, smile: -0.38, tear: 0.1 }), { gaze: "down", breath: "sigh" }],
  "numbness": ["grief", "सुन्न पड़ जाना", "Numbness", F({ browLy: 1, browRy: 1, lidL: 0.5, lidR: 0.5, smile: -0.08, mouthW: 0.92, pallor: 0.35 }), { gaze: "far", freeze: true, breath: "shallow" }],
  "longing": ["grief", "टीस भरी चाहत", "Longing", F({ browLy: -4, browLa: 13, browRy: -4, browRa: 13, lidL: 0.36, lidR: 0.36, smile: 0.08, tear: 0.12 }), { gaze: "far", breath: "sigh" }],
  "loneliness": ["grief", "अकेलापन", "Loneliness", F({ browLy: 0, browLa: 11, browRy: 0, browRa: 11, lidL: 0.42, lidR: 0.42, smile: -0.25, mouthW: 0.9 }), { gaze: "far", lean: -0.2 }],
  "trying-not-to-cry": ["grief", "रोना रोकते हुए", "Trying not to cry", F({ browLy: -3, browLa: 21, browRy: -3, browRa: 21, lidL: 0.18, lidR: 0.18, smile: -0.5, lipPress: 0.6, quiver: 0.8, tear: 0.6, jaw: -0.3, nostril: 0.3 }), { gaze: "up", breath: "shallow" }, "silent-tears"],
  "silent-tears": ["grief", "चुपचाप आँसू", "Silent tears", F({ browLy: -2, browLa: 17, browRy: -2, browRa: 17, lidL: 0.55, lidR: 0.55, smile: -0.55, tear: 1, quiver: 0.3 }), { gaze: "down", breath: "ragged" }],
  "sobbing": ["grief", "सिसकियाँ", "Sobbing", F({ browLy: -3, browLa: 23, browRy: -3, browRa: 23, lidL: 0.78, lidR: 0.78, smile: -0.8, o: 0.55, jaw: 0.8, tear: 1, quiver: 0.9, flush: 0.4, nostril: 0.4 }), { breath: "ragged", lean: -0.2, g: "cover-face" }],
  "wailing": ["grief", "बिलख-बिलखकर रोना", "Wailing", F({ browLy: 0, browLa: 24, browRy: 0, browRa: 24, lidL: 0.88, lidR: 0.88, smile: -0.9, o: 1, jaw: 1, tear: 1, flush: 0.55, lidTense: 0.8 }), { breath: "ragged", g: "clutch" }],
  "elder-holding-back": ["grief", "बुज़ुर्ग का ज़ब्त", "Elder holding back tears", F({ browLy: -2, browLa: 15, browRy: -2, browRa: 15, lidL: 0.25, lidR: 0.25, smile: -0.2, lipPress: 0.72, tear: 0.45, jaw: -0.35, quiver: 0.4 }), { gaze: "far", breath: "held" }],
  "heartbroken": ["grief", "टूटा हुआ दिल", "Heartbroken", F({ browLy: -1, browLa: 20, browRy: -1, browRa: 20, lidL: 0.5, lidR: 0.5, smile: -0.7, tear: 0.7, pallor: 0.25, quiver: 0.5 }), { gaze: "down", lean: -0.3, g: "clutch" }],
  "mourning": ["grief", "मातम की गंभीरता", "Mourning", F({ browLy: 0, browLa: 16, browRy: 0, browRa: 16, lidL: 0.5, lidR: 0.5, smile: -0.5, tear: 0.55, pallor: 0.3 }), { gaze: "down", breath: "sigh" }],
  "bittersweet": ["grief", "भीगी मुस्कान", "Bittersweet smile", F({ browLy: -3, browLa: 14, browRy: -3, browRa: 14, lidL: 0.35, lidR: 0.35, smile: 0.22, tear: 0.4, cheek: 0.2 }), { gaze: "far" }],

  // ───────────────────────── anger & conflict
  "quiet-anger": ["anger", "धीमा ग़ुस्सा", "Quiet anger", F({ browLy: 4, browLa: -14, browRy: 4, browRa: -14, lidL: 0.28, lidR: 0.28, smile: -0.3, lipPress: 0.5, nostril: 0.35 }), { gaze: "lock" }],
  "explosive-anger": ["anger", "आग-बबूला", "Explosive anger", F({ browLy: 7, browLa: -22, browRy: 7, browRa: -22, lidL: 0.15, lidR: 0.15, smile: -0.7, o: 0.6, jaw: 1, flush: 1, browKnit: 1, nostril: 1, lidTense: 0.7 }), { lean: 0.5, g: "point", breath: "ragged" }],
  "swallowing-anger": ["anger", "ग़ुस्सा पी जाना", "Swallowing anger", F({ browLy: 4, browLa: -10, browRy: 4, browRa: -10, lidL: 0.3, lidR: 0.3, smile: -0.1, lipPress: 0.85, jaw: -0.5, nostril: 0.6, flush: 0.35 }), { gaze: "avoid", freeze: true, g: "clutch" }, "quiet-anger"],
  "cold-fury": ["anger", "ठंडा क्रोध", "Cold fury", F({ browLy: 3, browLa: -9, browRy: 3, browRa: -9, lidL: 0.42, lidR: 0.42, smile: 0.02, lipPress: 0.45, pallor: 0.3, lidTense: 0.5 }), { gaze: "lock", freeze: true }],
  "scolding": ["anger", "डाँट", "Scolding", F({ browLy: 4, browLa: -12, browRy: 4, browRa: -12, lidL: 0.26, lidR: 0.26, smile: -0.35, o: 0.3, jaw: 0.35, mouthW: 0.95, browKnit: 0.5 }), { gaze: "lock", lean: 0.35, g: "point" }],
  "indignation": ["anger", "आहत स्वाभिमान", "Indignation", F({ browLy: -2, browLa: -8, browRy: 3, browRa: -10, lidL: 0.12, lidR: 0.18, smile: -0.4, nostril: 0.55, lipPress: 0.3, flush: 0.5 }), { gaze: "lock", lean: 0.2, g: "chest" }],
  "frustration": ["anger", "झुँझलाहट", "Frustration", F({ browLy: 3, browLa: -4, browRy: 3, browRa: -4, lidL: 0.32, lidR: 0.32, smile: -0.42, jaw: 0.2, flush: 0.3, browKnit: 0.7, sweat: 0.2 }), { g: "scratch", breath: "sigh" }],
  "bitterness": ["anger", "कड़वा तंज़", "Bitter", F({ browLy: 1, browLa: -3, browRy: 0, browRa: -3, lidL: 0.38, lidR: 0.38, smile: -0.45, skew: 0.35, curl: 0.45, lipPress: 0.2 }), { gaze: "side" }],
  "defiance": ["anger", "अकड़", "Defiance", F({ browLy: 3, browLa: -8, browRy: 3, browRa: -8, lidL: 0.22, lidR: 0.22, smile: 0.1, skew: 0.45, jaw: -0.4, lipPress: 0.2 }), { gaze: "lock", lean: 0.25, g: "chest" }],
  "seething": ["anger", "भीतर उबलना", "Seething", F({ browLy: 5, browLa: -16, browRy: 5, browRa: -16, lidL: 0.35, lidR: 0.35, smile: -0.4, lipPress: 0.7, nostril: 0.8, flush: 0.7, jaw: -0.4, browKnit: 0.8 }), { gaze: "lock", freeze: true, breath: "ragged" }],
  "threatening": ["anger", "धमकी भरी नज़र", "Threatening", F({ browLy: 5, browLa: -17, browRy: 5, browRa: -17, lidL: 0.4, lidR: 0.4, smile: 0.15, skew: 0.4, mouthW: 1.1, nostril: 0.3, pallor: 0.1 }), { gaze: "lock", lean: 0.4 }],

  // ───────────────────────── deception & concealed emotion
  "lying": ["deception", "झूठ बोलते हुए", "Lying", F({ browLy: -1, browLa: 6, browRy: -2, browRa: 3, lidL: 0.05, lidR: 0.05, smile: 0.28, lipPress: 0.2, sweat: 0.35 }), { gaze: "avoid", g: "adjust" }, "dread"],
  "pretending-nothing-happened": ["deception", "जैसे कुछ हुआ ही नहीं", "Pretending nothing happened", F({ browLy: -3, browLa: 7, browRy: -3, browRa: 7, lidL: 0.08, lidR: 0.08, smile: 0.3, lipPress: 0.25, mouthW: 0.95, sweat: 0.2 }), { gaze: "avoid", breath: "shallow" }, "dread"],
  "manipulative-soft": ["deception", "मीठी चालाकी", "Manipulative softness", F({ browLy: -2, browLa: 9, browRy: -2, browRa: 9, lidL: 0.3, lidR: 0.3, smile: 0.32, skew: -0.2, mouthW: 0.95 }), { gaze: "lock", lean: 0.3, g: "open" }, "contempt"],
  "sly-glance": ["deception", "तिरछी नज़र", "Sly glance", F({ browLy: -1, browRy: -6, browRa: 4, lidL: 0.4, lidR: 0.2, smile: 0.2, skew: 0.5, gazeX: 0.8 }), { gaze: "side" }],
  "concealed-hurt": ["deception", "बहू का छुपा दर्द", "Daughter-in-law hiding hurt", F({ browLy: -3, browLa: 13, browRy: -3, browRa: 13, lidL: 0.25, lidR: 0.25, smile: 0.28, lipPress: 0.3, tear: 0.3, quiver: 0.25 }), { gaze: "down", breath: "shallow" }, "silent-tears"],
  "pretending-happy": ["deception", "परिवार के सामने ख़ुश दिखना", "Pretending to be happy", F({ browLy: -2, browLa: 8, browRy: -2, browRa: 8, lidL: 0.1, lidR: 0.1, smile: 0.66, mouthW: 1.12, cheek: 0.0, tear: 0.15 }), { gaze: "avoid", g: "talk" }, "silent-tears"],
  "parent-hiding-worry": ["deception", "माता-पिता की छुपी चिंता", "Parent concealing worry", F({ browLy: -2, browLa: 10, browRy: -2, browRa: 10, lidL: 0.15, lidR: 0.15, smile: 0.25, lipPress: 0.15, mouthW: 0.95 }), { gaze: "lock", breath: "held" }, "dread"],
  "guilt-after-lie": ["deception", "झूठ के बाद का अपराध-बोध", "Guilt after a lie", F({ browLy: -2, browLa: 12, browRy: -2, browRa: 12, lidL: 0.3, lidR: 0.3, smile: -0.1, lipPress: 0.35, sweat: 0.5, flush: 0.15 }), { gaze: "down", lean: -0.2 }],
  "innocent-act": ["deception", "भोला बनना", "Playing innocent", F({ browLy: -7, browLa: 9, browRy: -7, browRa: 9, lidL: -0.06, lidR: -0.06, smile: 0.15, o: 0.06 }), { gaze: "lock", g: "open" }, "contempt"],
  "evasive": ["deception", "बात टालना", "Evasive", F({ browLy: -1, browLa: 5, browRy: -2, browRa: 3, lidL: 0.15, lidR: 0.1, smile: 0.08, lipPress: 0.2, sweat: 0.25 }), { gaze: "avoid", lean: -0.2 }],
  "suspect-avoiding-eyes": ["deception", "आँखें चुराता संदिग्ध", "Suspect avoiding eye contact", F({ browLy: 0, browLa: 6, browRy: 0, browRa: 6, lidL: 0.3, lidR: 0.3, smile: -0.1, lipPress: 0.35, sweat: 0.4, pallor: 0.15 }), { gaze: "avoid", lean: -0.25, breath: "shallow" }],
  "bluff": ["deception", "झाँसा", "Bluffing", F({ browLy: -2, browRy: -2, lidL: 0.18, lidR: 0.18, smile: 0.35, skew: 0.3, jaw: -0.2 }), { gaze: "lock" }, "dread"],

  // ───────────────────────── listening & reactions
  "listening-attentive": ["listening", "ध्यान से सुनना", "Listening attentively", F({ browLy: -3, browRy: -3, lidL: 0.02, lidR: 0.02, smile: 0.02 }), { gaze: "lock", lean: 0.15 }],
  "listening-concerned": ["listening", "चिंता से सुनना", "Listening with concern", F({ browLy: -4, browLa: 13, browRy: -4, browRa: 13, lidL: 0.1, lidR: 0.1, smile: -0.2 }), { gaze: "lock", lean: 0.3 }],
  "listening-skeptical": ["listening", "शक से सुनना", "Listening sceptically", F({ browLy: 2, browLa: -3, browRy: -8, browRa: 5, lidL: 0.35, lidR: 0.15, smile: -0.08, skew: -0.3 }), { gaze: "lock", lean: -0.1 }],
  "unexpected-news": ["listening", "अचानक ख़बर सुनना", "Receiving unexpected news", F({ browLy: -13, browRy: -13, browLa: 3, browRa: 3, lidL: -0.2, lidR: -0.2, smile: -0.1, o: 0.38, pallor: 0.25, jaw: 0.5 }), { gaze: "lock", freeze: true, breath: "held", lean: -0.2 }],
  "listening-empathy": ["listening", "हमदर्दी से सुनना", "Listening with empathy", F({ browLy: -3, browLa: 15, browRy: -3, browRa: 15, lidL: 0.25, lidR: 0.25, smile: -0.05, tear: 0.15 }), { gaze: "lock", lean: 0.3 }],
  "listening-doubt": ["listening", "भरोसा न होना", "Listening in doubt", F({ browLy: -2, browLa: 6, browRy: -4, browRa: 2, lidL: 0.28, lidR: 0.22, smile: -0.12, lipPress: 0.3 }), { gaze: "side" }],
  "listening-amused": ["listening", "मुस्कुराकर सुनना", "Listening, amused", F({ browLy: -3, browRy: -3, lidL: 0.2, lidR: 0.2, smile: 0.35, skew: 0.2, cheek: 0.3 }), { gaze: "lock" }],
  "listening-tense": ["listening", "तनाव में सुनना", "Listening tensely", F({ browLy: -1, browLa: 7, browRy: -1, browRa: 7, lidL: 0.12, lidR: 0.12, smile: -0.12, lipPress: 0.45, jaw: -0.3 }), { gaze: "lock", freeze: true }],
  "listening-distracted": ["listening", "ध्यान भटका हुआ", "Distracted listening", F({ browLy: 0, browRy: 0, lidL: 0.3, lidR: 0.3, smile: 0, mouthW: 0.95 }), { gaze: "side" }],
  "processing": ["listening", "बात समझते हुए", "Processing what was said", F({ browLy: -4, browLa: 4, browRy: -2, browRa: 2, lidL: 0.14, lidR: 0.1, smile: -0.05, lipPress: 0.25, gazeY: -0.4 }), { gaze: "up" }],
  "bad-news-sinks-in": ["listening", "बुरी ख़बर का असर", "Bad news sinks in", F({ browLy: -6, browLa: 15, browRy: -6, browRa: 15, lidL: 0.0, lidR: 0.0, smile: -0.4, pallor: 0.6, tear: 0.2, jaw: 0.2 }), { gaze: "far", freeze: true, breath: "held" }],
  "nod-understanding": ["listening", "समझकर सिर हिलाना", "Understanding", F({ browLy: -3, browRy: -3, lidL: 0.18, lidR: 0.18, smile: 0.18 }), { gaze: "lock" }],

  // ───────────────────────── physical pain & illness
  "sharp-pain": ["pain", "तेज़ दर्द", "Sharp pain", F({ browLy: 5, browLa: 18, browRy: 5, browRa: 18, lidL: 0.8, lidR: 0.8, smile: -0.8, lipPress: 0.4, lidTense: 0.9, cheek: 0.7, jaw: 0.3 }), { breath: "held", lean: -0.2 }],
  "dull-ache": ["pain", "टीसता दर्द", "Dull ache", F({ browLy: 1, browLa: 12, browRy: 1, browRa: 12, lidL: 0.42, lidR: 0.42, smile: -0.4, mouthW: 0.9 }), { gaze: "down", breath: "sigh" }],
  "headache": ["pain", "सिरदर्द", "Headache", F({ browLy: 3, browLa: 6, browRy: 3, browRa: 6, lidL: 0.6, lidR: 0.6, smile: -0.3, browKnit: 0.8, lidTense: 0.6 }), { gaze: "down", g: "adjust" }],
  "nausea": ["pain", "मितली", "Nausea", F({ browLy: -1, browLa: 10, browRy: -1, browRa: 10, lidL: 0.4, lidR: 0.4, smile: -0.4, pallor: 0.85, sweat: 0.6, o: 0.1, jaw: 0.25 }), { gaze: "down", breath: "shallow" }],
  "fever-weak": ["pain", "बुखार की कमज़ोरी", "Feverish weakness", F({ browLy: 0, browLa: 9, browRy: 0, browRa: 9, lidL: 0.58, lidR: 0.58, smile: -0.18, flush: 0.7, sweat: 0.7, blush: 0.6 }), { gaze: "far", breath: "ragged", lean: -0.2 }],
  "dizzy": ["pain", "चक्कर", "Dizzy", F({ browLy: -3, browLa: 8, browRy: -3, browRa: 8, lidL: 0.62, lidR: 0.45, smile: -0.2, pallor: 0.6, o: 0.1, gazeX: 0.5 }), { gaze: "dart", breath: "shallow" }],
  "breathless": ["pain", "साँस फूलना", "Out of breath", F({ browLy: -4, browLa: 8, browRy: -4, browRa: 8, lidL: 0.25, lidR: 0.25, smile: -0.2, o: 0.45, jaw: 0.85, sweat: 0.8, flush: 0.4 }), { breath: "ragged", lean: -0.2 }],
  "wince": ["pain", "कराह दबाना", "Wince", F({ browLy: 4, browLa: 14, browRy: 4, browRa: 14, lidL: 0.9, lidR: 0.9, smile: -0.6, lipPress: 0.6, lidTense: 1, cheek: 0.9, nostril: 0.5 }), { breath: "held" }],
  "toothache": ["pain", "दाँत का दर्द", "Toothache", F({ browLy: 2, browLa: 10, browRy: 2, browRa: 10, lidL: 0.5, lidR: 0.5, smile: -0.35, jawShift: 0.6, cheekTense: 0.6, lipPress: 0.3 }), { g: "cover-face" }],
  "faint-weakness": ["pain", "बेहोशी की कगार", "About to faint", F({ browLy: -2, browLa: 10, browRy: -2, browRa: 10, lidL: 0.72, lidR: 0.7, smile: -0.2, pallor: 0.95, sweat: 0.7, o: 0.12, gazeY: 0.4 }), { gaze: "far", lean: -0.3, breath: "shallow" }],

  // ───────────────────────── supernatural / horror
  "possessed-smile": ["horror", "वशीभूत मुस्कान", "Possessed smile", F({ browLy: 3, browLa: -10, browRy: -9, browRa: 10, lidL: -0.35, lidR: -0.35, smile: 0.95, mouthW: 1.3, skew: 0.3, pallor: 0.3 }), { gaze: "lock", freeze: true }],
  "hollow-stare": ["horror", "खोखली नज़र", "Hollow stare", F({ browLy: -2, browRy: -2, lidL: -0.15, lidR: -0.15, smile: 0, mouthW: 0.95, pallor: 0.5, cheek: 0 }), { gaze: "lock", freeze: true, breath: "shallow" }],
  "ghostly-calm": ["horror", "भुतहा शांति", "Ghostly calm", F({ browLy: 0, browLa: 4, browRy: 0, browRa: 4, lidL: 0.3, lidR: 0.3, smile: 0.0, pallor: 0.75 }), { gaze: "far", freeze: true }],
  "uncanny-grin": ["horror", "डरावनी हँसी", "Uncanny grin", F({ browLy: -6, browRy: -6, lidL: -0.3, lidR: -0.3, smile: 1, mouthW: 1.38, cheek: 0, pallor: 0.35, o: 0.1 }), { gaze: "lock", freeze: true }],
  "demonic-rage": ["horror", "राक्षसी क्रोध", "Demonic rage", F({ browLy: 8, browLa: -24, browRy: 8, browRa: -24, lidL: -0.15, lidR: -0.15, smile: -0.3, o: 0.5, jaw: 1, nostril: 1, flush: 0.5, pallor: 0.35, browKnit: 1 }), { gaze: "lock", lean: 0.4 }],
  "trance": ["horror", "सम्मोहन", "Trance", F({ browLy: -1, browRy: -1, lidL: 0.5, lidR: 0.5, smile: 0.05, gazeY: -0.7, pallor: 0.3 }), { gaze: "up", freeze: true, breath: "deep" }],
  "silent-scream": ["horror", "चीख़", "Scream", F({ browLy: -6, browLa: 18, browRy: -6, browRa: 18, lidL: 0.85, lidR: 0.85, smile: -0.9, o: 1, jaw: 1, tear: 0.6, lidTense: 0.7, pallor: 0.3 }), { breath: "ragged", lean: -0.4 }],
  "wide-eyed-terror": ["horror", "आँखें फटी की फटी", "Wide-eyed terror", F({ browLy: -19, browLa: 12, browRy: -19, browRa: 12, lidL: -0.4, lidR: -0.4, smile: -0.6, o: 0.5, jaw: 0.8, pallor: 0.85, sweat: 0.8 }), { gaze: "lock", freeze: true, breath: "held", lean: -0.4 }],
  "struggling-possession": ["horror", "वश से जूझता", "Struggling against possession", F({ browLy: 5, browLa: -12, browRy: -10, browRa: 12, lidL: -0.2, lidR: 0.3, smile: 0.4, skew: 0.6, jawShift: 0.5, quiver: 0.7, tear: 0.4, pallor: 0.45 }), { gaze: "dart", breath: "ragged" }],
  "cold-whisper": ["horror", "बर्फ़ीली फुसफुसाहट", "Cold whisper", F({ browLy: 1, browLa: -3, browRy: 1, browRa: -3, lidL: 0.42, lidR: 0.42, smile: 0.1, lipPress: 0.2, o: 0.1, pallor: 0.6 }), { gaze: "lock", lean: 0.3 }],
  "haunted-memory": ["horror", "भुतहा याद", "Haunted by memory", F({ browLy: -5, browLa: 14, browRy: -5, browRa: 14, lidL: 0.15, lidR: 0.15, smile: -0.3, pallor: 0.5, sweat: 0.3, gazeY: -0.3 }), { gaze: "far", breath: "held" }],
  "dissociation": ["horror", "होश में पर बेसुध", "Dissociation", F({ browLy: 0, browRy: 0, lidL: 0.55, lidR: 0.4, smile: -0.05, pallor: 0.4, o: 0.08 }), { gaze: "far", freeze: true }],

  // ───────────────────────── fatigue, sleep, recovery
  "exhausted": ["fatigue", "थककर चूर", "Exhausted", F({ browLy: 1, browLa: 9, browRy: 1, browRa: 9, lidL: 0.6, lidR: 0.6, smile: -0.15, mouthW: 0.92, jaw: 0.1, pallor: 0.15 }), { gaze: "down", breath: "sigh", lean: -0.2 }],
  "drowsy": ["fatigue", "ऊँघती आँखें", "Drowsy", F({ browLy: 0, browRy: 0, lidL: 0.76, lidR: 0.76, smile: 0.0, o: 0.06, jaw: 0.2 }), { gaze: "down", breath: "deep" }],
  "bored": ["fatigue", "ऊब", "Bored", F({ browLy: 2, browRy: 2, lidL: 0.5, lidR: 0.5, smile: -0.14, mouthW: 0.88, jawShift: 0.3 }), { gaze: "side", breath: "sigh" }],
  "daydreaming": ["fatigue", "ख़यालों में गुम", "Daydreaming", F({ browLy: -3, browRy: -3, lidL: 0.4, lidR: 0.4, smile: 0.16, gazeY: -0.5 }), { gaze: "up" }],
  "groggy-waking": ["fatigue", "नींद से जागना", "Groggy waking", F({ browLy: 3, browLa: 7, browRy: 3, browRa: 7, lidL: 0.7, lidR: 0.62, smile: -0.15, o: 0.15, jaw: 0.4, blush: 0.4 }), { gaze: "far", breath: "deep" }],
  "weary-resignation": ["fatigue", "थका समझौता", "Weary resignation", F({ browLy: 0, browLa: 10, browRy: 0, browRa: 10, lidL: 0.46, lidR: 0.46, smile: -0.2, mouthW: 0.88 }), { gaze: "far", breath: "sigh" }],
  "micro-sleep": ["fatigue", "झपकी", "Micro-sleep nod", F({ browLy: 0, browRy: 0, lidL: 0.92, lidR: 0.92, smile: 0.02, o: 0.1, jaw: 0.3 }), { breath: "deep" }],
  "after-hardship-calm": ["fatigue", "कठिन दौर के बाद सुकून", "Calm after hardship", F({ browLy: -2, browLa: 8, browRy: -2, browRa: 8, lidL: 0.42, lidR: 0.42, smile: 0.25, tear: 0.15 }), { gaze: "far", breath: "deep" }],
} as const satisfies Record<string, Raw>;

export type ExprId = keyof typeof RAW;
export interface ExprDef { id: ExprId; cat: ExprCat; hi: string; en: string; face: Face; act: Act; leak?: ExprId }

const NEUTRAL = FACES.neutral;
export const EXPRESSIONS: Record<ExprId, ExprDef> = Object.fromEntries(
  (Object.entries(RAW) as [ExprId, Raw][]).map(([id, r]) => [id, { id, cat: r[0], hi: r[1], en: r[2], face: { ...NEUTRAL, ...r[3] } as Face, act: r[4] ?? {}, leak: r[5] as ExprId | undefined } satisfies ExprDef]),
) as Record<ExprId, ExprDef>;
export const EXPR_IDS = Object.keys(EXPRESSIONS) as ExprId[];
export const EXPR_CATS: { id: ExprCat; hi: string; en: string }[] = [
  { id: "social", hi: "रोज़मर्रा / सामाजिक", en: "Everyday & social" },
  { id: "positive", hi: "सकारात्मक भाव", en: "Positive" },
  { id: "negative", hi: "नकारात्मक भाव", en: "Negative" },
  { id: "fear", hi: "डर और सस्पेंस", en: "Fear & suspense" },
  { id: "grief", hi: "दुख और भावनात्मक पीड़ा", en: "Grief & emotional pain" },
  { id: "anger", hi: "ग़ुस्सा और टकराव", en: "Anger & conflict" },
  { id: "deception", hi: "छल और छुपे भाव", en: "Deception & concealed emotion" },
  { id: "listening", hi: "सुनना और प्रतिक्रिया", en: "Listening & reactions" },
  { id: "pain", hi: "शारीरिक पीड़ा / बीमारी", en: "Physical pain & illness" },
  { id: "horror", hi: "अलौकिक / भय", en: "Supernatural & horror" },
  { id: "fatigue", hi: "थकान, नींद, सुकून", en: "Fatigue, sleep & recovery" },
];

export const isExpr = (e: string): e is ExprId => Object.prototype.hasOwnProperty.call(EXPRESSIONS, e);
/** Face controls for any emotion id (legacy base emotion or V5 authored expression). */
export const faceOf = (e: Emotion): Face => (isExpr(e) ? EXPRESSIONS[e].face : FACES[e as BaseEmotion]);
export const actOf = (e: Emotion | undefined): Act | undefined => (e && isExpr(e) ? EXPRESSIONS[e].act : undefined);

// ───────── gaze behaviour (deterministic saccades; the director's look-at stays the base)
const h01 = (s: string, n: number) => {
  let h = 2166136261 ^ n;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10007) / 10007;
};
export function gazeOffset(mode: GazeMode | undefined, id: string, f: number, side = 1): { x: number; y: number } {
  if (!mode || mode === "lock") return { x: 0, y: 0 };
  const seg = Math.floor(f / 22);
  const u = (f % 22) / 22;
  const ease = Math.min(1, u * 6); // quick saccade, then hold
  switch (mode) {
    case "avoid": return { x: -0.85 * side, y: 0.35 + 0.15 * Math.sin(seg) }; // gaze slips away, brief returns
    case "down": return { x: 0.1 * Math.sin(seg), y: 0.85 };
    case "up": return { x: 0.25 * side, y: -0.7 };
    case "side": return { x: 0.9 * side, y: 0.05 };
    case "far": return { x: 0.15 * Math.sin(seg * 1.7), y: -0.1 };
    case "close": return { x: 0, y: 0.5 };
    case "dart": {
      const a = h01(id, seg), b = h01(id + "y", seg), pa = h01(id, seg - 1), pb = h01(id + "y", seg - 1);
      return { x: ((pa + (a - pa) * ease) * 2 - 1) * 0.95, y: ((pb + (b - pb) * ease) * 2 - 1) * 0.5 };
    }
  }
  return { x: 0, y: 0 };
}

/** Micro-expression leak: a brief flash (5–7 frames) of the concealed emotion, at deterministic irregular intervals. */
export function leakWeight(id: string, f: number, period = 74): number {
  const k = Math.floor(f / period);
  const start = k * period + Math.floor(h01(id, k) * (period - 12)) + 4;
  const d = f - start;
  if (d < 0 || d > 6) return 0;
  return Math.sin((d / 6) * Math.PI) * 0.55;
}

export function applyActing(fc: Face, emo: Emotion, id: string, f: number, side = 1): Face {
  if (!isExpr(emo)) return fc;
  const def = EXPRESSIONS[emo];
  let out = fc;
  if (def.leak) {
    const w = leakWeight(id, f);
    if (w > 0) out = mixFace(out, EXPRESSIONS[def.leak].face, w);
  }
  const g = gazeOffset(def.act.gaze, id, f, side);
  if (g.x || g.y) out = { ...out, gazeX: (out.gazeX ?? 0) + g.x, gazeY: (out.gazeY ?? 0) + g.y };
  return out;
}

export function exprStats() {
  const byCat: Record<string, number> = {};
  EXPR_IDS.forEach((i) => (byCat[EXPRESSIONS[i].cat] = (byCat[EXPRESSIONS[i].cat] ?? 0) + 1));
  return { authored: EXPR_IDS.length, legacyBase: Object.keys(FACES).length, byCat, withLeak: EXPR_IDS.filter((i) => EXPRESSIONS[i].leak).length };
}

/** Pairwise distance in the full channel space – QA uses it to prove presets are not near-duplicates. */
const DIST_KEYS: [keyof Face, number][] = [["browLy", 1 / 8], ["browLa", 1 / 10], ["browRy", 1 / 8], ["browRa", 1 / 10], ["lidL", 3], ["lidR", 3], ["smile", 3], ["skew", 1.5], ["mouthW", 2], ["cheek", 1.5], ["o", 3], ["lipPress", 2], ["jaw", 2], ["jawShift", 1], ["curl", 2], ["nostril", 1.5], ["tear", 2], ["pallor", 1.5], ["flush", 1], ["lidTense", 1.5], ["cheekTense", 1], ["gazeX", 1], ["gazeY", 1], ["sweat", 1], ["quiver", 1.5], ["browKnit", 1]];
export function faceDistance(a: Face, b: Face): number {
  let s = 0;
  for (const [k, w] of DIST_KEYS) {
    const d = (((a[k] as number | undefined) ?? 0) - ((b[k] as number | undefined) ?? 0)) * w;
    s += d * d;
  }
  return Math.sqrt(s);
}

/** Controlled blend space: within-category pairs plus "mixed feelings" cross pairs (deception/grief/positive). Procedural – never counted as authored. */
export function blendSpace(minDist = 0.9): { a: ExprId; b: ExprId; t: number; face: Face }[] {
  const out: { a: ExprId; b: ExprId; t: number; face: Face }[] = [];
  for (let i = 0; i < EXPR_IDS.length; i++) {
    for (let j = i + 1; j < EXPR_IDS.length; j++) {
      const A = EXPRESSIONS[EXPR_IDS[i]], B = EXPRESSIONS[EXPR_IDS[j]];
      const mixed = (A.cat === "deception" || B.cat === "deception" || A.cat === "grief" || B.cat === "positive") && A.cat !== B.cat;
      if (A.cat !== B.cat && !mixed) continue;
      const face = mixFace(A.face, B.face, 0.5);
      // keep only blends that are visibly different from both parents
      if (faceDistance(face, A.face) < minDist || faceDistance(face, B.face) < minDist) continue;
      out.push({ a: A.id, b: B.id, t: 0.5, face });
    }
  }
  return out;
}
