import type { Action, Emotion, GestureName, Story } from "../types";
import type { LocationProfile } from "./stories";

// INDIAN EDITION V2 — stories set outside the Hindi belt (dialogue stays Hindi so it reads with the existing bubble/font system).
type Extra = { emo?: Emotion; emo2?: Emotion; mix?: number; g?: GestureName; pointAt?: string };
const say = (who: string, to: string | string[], text: string, x: Extra = {}): Action => ({ t: "say", who, to, text, ...x });
const nar = (text: string, dur?: number): Action => ({ t: "narrate", text, dur });
const task = (who: string, kind: "sweep" | "stir" | "knead" | "fold" | "shake", dur?: number): Action => ({ t: "task", who, kind, dur });

export const INDIA_STORIES_V2: Story[] = [
  {
    key: "in-kerala",
    title: "केरल की बरसाती शाम",
    en: "Monsoon evening in a Kerala tharavad",
    scene: "kerala-tharavad",
    logline: "नादुमुट्टम में गिरती बारिश, नीलविलक्कू की लौ, भीगकर लौटा घर का मुखिया और केले के पत्ते पर परोसा गरम खाना।",
    roles: [
      { id: "amma", pool: ["kerala_chechi"], spot: "peedam", props: ["towel", "plate"] },
      { id: "uncle", pool: ["kerala_chettan"], spot: "stool" },
      { id: "arrival", pool: ["kerala_chettan"], spot: "gate", hidden: true, wet: true },
    ],
    beats: [
      nar("कर्कटकम की बारिश। तरवाड़ के बीच खुले आँगन में पानी की धार गिर रही है और बरामदे में नीलविलक्कू की लौ काँप रही है।"),
      say("uncle", "amma", "आज तो बादल थमने का नाम ही नहीं ले रहे। बच्चे अभी तक नहीं लौटे?", { emo: "worried", g: "open" }),
      say("amma", "uncle", "आते ही होंगे। छतरी भी नहीं ले गए थे... मैंने चावल चढ़ा दिए हैं।", { emo: "nervous", g: "talk" }),
      { t: "event", name: "thunder" },
      { t: "par", actions: [{ t: "enter", who: "arrival", from: "left", to: { near: "amma", gap: 300 } }, nar("तभी गेट से एक भीगा हुआ आदमी दौड़ता हुआ बरामदे की ओर आया।")] },
      say("arrival", "amma", "अम्मा! पूरा भीग गया। रास्ते में बस भी बीच में ही रुक गई।", { emo: "irritated", g: "explain" }),
      task("arrival", "shake"),
      say("amma", "arrival", "अरे राम! पहले ये तौलिया लो, सिर पोंछ लो। सर्दी लग जाएगी।", { emo: "worried", g: "beckon" }),
      { t: "give", from: "amma", to: "arrival", prop: "towel", by: "none" },
      { t: "use", who: "arrival", kind: "wipe" },
      { t: "react", who: "arrival", kind: "sigh" },
      say("arrival", "amma", "आह... अब जाकर चैन मिला।", { emo: "relieved" }),
      say("uncle", "arrival", "आओ, बैठो। गरम-गरम सद्या खाकर थकान उतार लो।", { emo: "happy", g: "open" }),
      { t: "give", from: "arrival", to: "amma", prop: "towel", by: "none" },
      { t: "give", from: "amma", to: "arrival", prop: "plate", by: "none" },
      { t: "eat", who: "arrival", bites: 2 },
      say("arrival", ["amma", "uncle"], "बारिश में घर की रसोई की ख़ुशबू... इससे बड़ी कोई नेमत नहीं।", { emo: "joy" }),
      nar("बाहर बारिश बरसती रही, भीतर लौ की रोशनी में पूरा परिवार एक साथ मुस्कुरा रहा था."),
    ],
  },
  {
    key: "in-temple-street",
    title: "मंदिर वाली गली की सुबह",
    en: "Morning on a Tamil temple street",
    scene: "temple-street",
    logline: "गोपुरम की छाया, दरवाज़े पर ताज़ा कोलम, फ़िल्टर कॉफ़ी की भाप और सुबह की सैर पर निकले बुज़ुर्ग।",
    roles: [
      { id: "vendor", pool: ["tamil_coffee_wala"], spot: "coffee", props: ["cup"] },
      { id: "paati", pool: ["tamil_paati"], spot: "door", props: ["broom"] },
      { id: "thatha", pool: ["tamil_thatha"], spot: "gate", hidden: true },
    ],
    beats: [
      nar("सुबह की पहली घंटी। मंदिर के गोपुरम पर धूप उतर रही है और गली में फ़िल्टर कॉफ़ी की महक फैली है।"),
      task("paati", "sweep", 100),
      say("vendor", "paati", "पाटी, आज कोलम बहुत सुंदर बना है! कौन-सा नया डिज़ाइन है?", { emo: "happy", g: "point" }),
      say("paati", "vendor", "पोंगल पास आ रहा है न, तो पुलि कोलम सीख रही हूँ। तू अपनी कॉफ़ी देख, उबल न जाए।", { emo: "laugh", g: "explain" }),
      { t: "par", actions: [{ t: "enter", who: "thatha", from: "left", to: { near: "vendor", gap: 300 } }, nar("तभी सफ़ेद वेष्टी और माथे पर विभूति लगाए एक बुज़ुर्ग सैर करते हुए पहुँचे।")] },
      say("thatha", "vendor", "मुरुगन, एक स्ट्रॉन्ग कॉफ़ी। दावरा-टंबलर में, झाग के साथ।", { emo: "happy", g: "chest" }),
      say("vendor", "thatha", "अभी लीजिए, थाथा! पाँच मिनट में पूरी गली को कॉफ़ी की ख़ुशबू से भर देता हूँ।", { emo: "joy", g: "open" }),
      { t: "give", from: "vendor", to: "thatha", prop: "cup", by: "none" },
      { t: "use", who: "thatha", kind: "drink" },
      say("thatha", ["vendor", "paati"], "वाह! कॉफ़ी वही जो इस गली की हो। सुबह बन गई।", { emo: "relieved" }),
      nar("गोपुरम की घंटियाँ बजती रहीं और गली में कॉफ़ी की भाप धूप में घुलती गई."),
    ],
  },
];

export const INDIA_PROFILES_V2: Record<string, LocationProfile> = {
  "in-kerala": { region: "केरल – मध्य केरल का तरवाड़ (उदाहरण)", setting: "नालुकेट्टु (चौकोर आँगन वाला घर)", climate: "दक्षिण-पश्चिम मानसून (जून–सितंबर)", architecture: "गहरी ढलवाँ खपरैल छत, नक्काशीदार लकड़ी के खंभे, लैटेराइट कुर्सी, खुला नादुमुट्टम", dress: "मुंडु, कसावु साड़ी", transport: "—", signage: "—", food: "सद्या (केले के पत्ते पर)", vegetation: "नारियल, केला", customs: "नीलविलक्कू, उरुली में फूल", hero: ["बारिश के पर्दे के बीच से भीगे आदमी का आना (लौ + बारिश)", "तौलिए से पोंछते हाथ का क्लोज़-अप"] },
  "in-temple-street": { region: "तमिलनाडु – मायलापुर जैसी मंदिर-गली (प्रतीकात्मक)", setting: "मंदिर की चारदीवारी और थिन्नई वाले पुराने घर", climate: "गर्म, सुबह की नमी", architecture: "गोपुरम, लाल-सफ़ेद धारियों वाली दीवार, थिन्नई, खपरैल", dress: "वेष्टी, नौ-गज साड़ी", transport: "साइकिल-रिक्शा, एंबेसडर टैक्सी", signage: "‘कॉफ़ी हाउस’ (हिंदी में लिखा बोर्ड)", food: "फ़िल्टर कॉफ़ी, इडली", vegetation: "नारियल", customs: "दरवाज़े पर कोलम, विभूति", hero: ["गोपुरम की छाया में कॉफ़ी की भाप (लो-एंगल)", "साइकिल-रिक्शा का वाइड ट्रैकिंग"] },
};
