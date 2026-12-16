import type { Action, Emotion, GestureName, Story } from "../types";
import type { CallSpec } from "../call";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  INDIAN EDITION — production phone-call stories (two genuinely separate locations).
//  The compiler sees ONE timeline (one frame clock, one set of lip-sync tracks); EpisodeFrame's call compositor re-hosts each
//  participant into the scene of his / her own panel (see call.ts). `scene` + the role spots below are only the "main story" frame
//  (the caller's home), they are NOT where the other participant appears on screen.
// ═════════════════════════════════════════════════════════════════════════════════════════
type Extra = { emo?: Emotion; emo2?: Emotion; mix?: number; g?: GestureName };
const say = (who: string, to: string, text: string, x: Extra = {}): Action => ({ t: "say", who, to, text, ...x });
const nar = (text: string, dur?: number): Action => ({ t: "narrate", text, dur });

/** one Hindi script shared by every layout variant (so layouts are compared on identical performance + timing) */
const beats = (): Action[] => [
  nar("दो शहर, दो मौसम — बीच में सैकड़ों किलोमीटर, और हाथ में सिर्फ़ एक फ़ोन।"),
  say("son", "maa", "हैलो माँ! मैं पहुँच गया हूँ। यहाँ बहुत भीड़ है, पर मन नहीं लग रहा।", { emo: "happy", g: "rest" }),
  say("maa", "son", "बेटा, खाना खाया कि नहीं? देख, कितना दुबला हो गया होगा तू।", { emo: "worried", g: "rest" }),
  { t: "react", who: "son", kind: "tilt", dur: 36 },
  say("son", "maa", "खाया माँ, चिंता मत करो। आपकी तबीयत कैसी है?", { emo: "nervous", g: "rest" }),
  say("maa", "son", "मैं ठीक हूँ। बस तेरी आवाज़ सुन ली, अब सब ठीक है।", { emo: "relieved", g: "rest" }),
  { t: "wait", frames: 54 }, // an emotional silence: both faces stay on screen
  say("son", "maa", "माँ... मैं दिवाली पर घर आ रहा हूँ।", { emo: "joy", g: "rest" }),
  say("maa", "son", "सच? मैं तेरी पसंद का हलवा बनाऊँगी।", { emo: "joy", g: "rest" }),
  nar("फ़ोन कट गया। गली में बेटा मुस्कुराया, आँगन में माँ।"),
];

const mk = (key: string, title: string, en: string, scene: Story["scene"], maaPool: string[], maaSpot: string, sonSpot: string, call: CallSpec, logline: string): Story => ({
  key,
  title,
  en,
  scene,
  logline,
  roles: [
    { id: "maa", pool: maaPool, spot: maaSpot, props: ["phone"] },
    { id: "son", pool: ["college_boy", "commuter_m"], spot: sonSpot, props: ["phone"] },
  ],
  beats: beats(),
  call,
});

const VILLAGE = ["gaon_grihini", "kisan_dadi_khet"];

export const CALL_STORIES: Story[] = [
  mk(
    "in-call-village-city",
    "गाँव का आँगन ↔ दिल्ली की गली",
    "Phone call · village courtyard ↔ city street (equal split, solo insert on the emotional line)",
    "up-courtyard",
    VILLAGE,
    "verandah",
    "yard",
    {
      id: "village-city",
      layout: "split-v",
      a: { who: ["maa"], scene: "up-courtyard", at: "verandah" },
      b: { who: ["son"], scene: "delhi-gali", at: "mid" },
      inserts: [{ line: 5, who: "b" }],
    },
    "माँ गाँव के आँगन में, बेटा शहर की गली में — दोनों एक ही फ़्रेम में, अपनी-अपनी जगह।",
  ),
  mk(
    "in-call-rain-seam",
    "शहर का फ़्लैट ↔ मुंबई की बरसात",
    "Phone call · city flat ↔ monsoon chawl, split with a rain seam divider",
    "city-flat",
    ["maa", "marathi_kaki"],
    "door",
    "centre",
    {
      id: "rain-seam",
      layout: "split-divider",
      divider: "rain",
      a: { who: ["maa"], scene: "city-flat", at: "door" },
      b: { who: ["son"], scene: "mumbai-chawl", at: "rain-edge" },
    },
    "सूखे फ़्लैट में माँ, चॉल की बरसात में बेटा — बीच में बारिश की लकीर।",
  ),
  mk(
    "in-call-railway",
    "तरावड़ का बरामदा ↔ रेलवे प्लेटफ़ॉर्म",
    "Phone call · tharavad veranda ↔ railway platform, divided by railway tracks",
    "kerala-tharavad",
    ["kisan_dadi_khet", "gaon_grihini"],
    "veranda",
    "court",
    {
      id: "railway",
      layout: "split-divider",
      divider: "rail",
      a: { who: ["maa"], scene: "kerala-tharavad", at: "veranda" },
      b: { who: ["son"], scene: "railway-platform", at: "edge" },
    },
    "बरसाती शाम का बरामदा और सुबह का प्लेटफ़ॉर्म — बीच में रेल की पटरियाँ।",
  ),
  mk(
    "in-call-pip",
    "तस्वीर के भीतर तस्वीर",
    "Phone call · picture-in-picture (speaker-led), village main ↔ city inset",
    "up-courtyard",
    VILLAGE,
    "verandah",
    "yard",
    { id: "pip", layout: "pip", dominant: "a", a: { who: ["maa"], scene: "up-courtyard", at: "verandah" }, b: { who: ["son"], scene: "delhi-gali", at: "mid" } },
    "माँ मुख्य फ़्रेम में, बेटा कोने की छोटी खिड़की में।",
  ),
  mk(
    "in-call-video",
    "वीडियो कॉल",
    "Video call · both faces inside device panels",
    "up-courtyard",
    VILLAGE,
    "verandah",
    "yard",
    { id: "video", layout: "video", a: { who: ["maa"], scene: "up-courtyard", at: "verandah" }, b: { who: ["son"], scene: "city-flat", at: "centre" } },
    "दो फ़ोन की स्क्रीन, दो चेहरे।",
  ),
  mk(
    "in-call-hsplit",
    "ऊपर-नीचे का स्प्लिट",
    "Phone call · horizontal split (space / height contrast)",
    "up-courtyard",
    VILLAGE,
    "verandah",
    "yard",
    { id: "hsplit", layout: "split-h", a: { who: ["maa"], scene: "up-courtyard", at: "verandah" }, b: { who: ["son"], scene: "delhi-gali", at: "mid" } },
    "ऊपर आँगन, नीचे गली।",
  ),
  mk(
    "in-call-unequal",
    "असमान स्प्लिट",
    "Phone call · unequal split, the son dominant",
    "up-courtyard",
    VILLAGE,
    "verandah",
    "yard",
    { id: "unequal", layout: "split-unequal", dominant: "b", a: { who: ["maa"], scene: "up-courtyard", at: "verandah" }, b: { who: ["son"], scene: "delhi-gali", at: "mid" } },
    "बेटा बड़े हिस्से में, माँ फिर भी पूरी दिखती हुई।",
  ),
];

/** the legacy single-location call (both at two ends of the chawl gallery): production shared-location layouts, no split */
export const CALL_SHARED_SPEC: CallSpec = {
  id: "chawl-shared",
  layout: "two-shot",
  a: { who: ["son"], scene: "mumbai-chawl" },
  b: { who: ["maa"], scene: "mumbai-chawl" },
  changes: [
    { line: 1, layout: "reaction-two-shot" },
    { line: 3, layout: "ots" },
  ],
};

/** location profiles (same shape as INDIA_PROFILES) for the call stories — each lists BOTH locations of the call */
const prof = (region: string, setting: string, climate: string, architecture: string): import("./stories").LocationProfile => ({
  region, setting, climate, architecture, dress: "साड़ी, कुर्ता, शर्ट-पैंट", transport: "—", signage: "दुकानों के देवनागरी बोर्ड", food: "चाय, हलवा", vegetation: "—", customs: "फ़ोन पर घर की फ़िक्र", hero: ["दो जगहें, एक फ़्रेम: स्प्लिट-स्क्रीन कॉल"],
});
export const CALL_PROFILES: Record<string, import("./stories").LocationProfile> = {
  "in-call-village-city": prof("उत्तर प्रदेश ↔ दिल्ली", "गाँव का आँगन और पुरानी दिल्ली की गली", "सुबह की धूप", "आँगन, छप्पर; गली की दुकानें"),
  "in-call-rain-seam": prof("शहर ↔ मुंबई", "शहरी फ़्लैट और बरसाती चॉल की गैलरी", "शाम / मानसून", "फ़्लैट; चॉल"),
  "in-call-railway": prof("केरल ↔ रेलवे स्टेशन", "तरावड़ का बरामदा और प्लेटफ़ॉर्म", "बरसाती शाम / सुबह", "तरावड़; प्लेटफ़ॉर्म"),
  "in-call-pip": prof("उत्तर प्रदेश ↔ दिल्ली", "आँगन (मुख्य) और गली (कोने की खिड़की)", "सुबह", "आँगन; गली"),
  "in-call-video": prof("उत्तर प्रदेश ↔ शहर", "वीडियो कॉल: आँगन और फ़्लैट", "सुबह / शाम", "आँगन; फ़्लैट"),
  "in-call-hsplit": prof("उत्तर प्रदेश ↔ दिल्ली", "ऊपर आँगन, नीचे गली", "सुबह", "आँगन; गली"),
  "in-call-unequal": prof("उत्तर प्रदेश ↔ दिल्ली", "असमान स्प्लिट: गली बड़ी, आँगन छोटा", "सुबह", "आँगन; गली"),
};
