import type { Action, Emotion, GestureName, Story } from "../types";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  INDIAN EDITION — Hindi stories (pure data, same story model as the Bangladesh edition).
//  Roles are seeded from the Indian archetype library → the same story can be shot again with different people.
// ═════════════════════════════════════════════════════════════════════════════════════════
type Extra = { emo?: Emotion; emo2?: Emotion; mix?: number; g?: GestureName; pointAt?: string };
const say = (who: string, to: string | string[], text: string, x: Extra = {}): Action => ({ t: "say", who, to, text, ...x });
const nar = (text: string, dur?: number): Action => ({ t: "narrate", text, dur });
const task = (who: string, kind: "sweep" | "stir" | "knead" | "fold" | "shake", dur?: number): Action => ({ t: "task", who, kind, dur });

export interface LocationProfile {
  region: string;
  setting: string;
  climate: string;
  architecture: string;
  dress: string;
  transport: string;
  signage: string;
  food: string;
  vegetation: string;
  customs: string;
  hero: string[]; // planned money shots (blueprint §11)
}

export const INDIA_STORIES: Story[] = [
  {
    key: "in-dhaba",
    title: "हाईवे ढाबे की शाम",
    en: "Evening at the highway dhaba",
    scene: "punjab-dhaba",
    logline: "सरसों के खेतों के किनारे ढाबा — थका हुआ ट्रक ड्राइवर, गरम रोटी और चाय।",
    roles: [
      { id: "owner", pool: ["chaiwala_in", "halwai"], spot: "tandoor", props: ["plate", "cup"] },
      { id: "driver", pool: ["truck_sardar"], spot: "gate", hidden: true },
      { id: "boy", pool: ["delivery_boy"], spot: "charpai-2" },
    ],
    beats: [
      nar("शाम ढल रही है। हाईवे के किनारे इस ढाबे के तंदूर में आग अभी भी दहक रही है।"),
      say("owner", "boy", "अरे छोटू, आज तो पूरा दिन भागा है तू। चाय पिएगा?", { emo: "happy", g: "open" }),
      { t: "par", actions: [{ t: "enter", who: "driver", from: "left", to: "road" }, nar("तभी एक थका हुआ ट्रक ड्राइवर ढाबे में दाखिल हुआ।")] },
      say("driver", "owner", "{owner} भाई, पेट में चूहे कूद रहे हैं। गरम रोटी और दाल मिलेगी?", { emo: "tired", g: "chest" }),
      say("owner", "driver", "बिलकुल सरदार जी! तंदूर से अभी उतरी हैं, बैठिए चारपाई पर।", { emo: "happy", g: "open" }),
      { t: "sit", who: "driver", spot: "charpai-1" },
      { t: "walk", who: "owner", to: { near: "driver", gap: 280 } },
      { t: "give", from: "owner", to: "driver", prop: "plate", by: "none" },
      say("driver", "owner", "वाह! ख़ुशबू से ही थकान उतर गई।", { emo: "joy" }),
      { t: "eat", who: "driver", bites: 2 },
      say("boy", "driver", "सरदार जी, आप कहाँ से आ रहे हैं?", { emo: "surprised", g: "point" }),
      say("driver", "boy", "लुधियाना से, बेटा। दिल्ली तक माल पहुँचाना है, रात भर चलना पड़ेगा।", { emo: "tired", g: "explain" }),
      { t: "walk", who: "owner", to: { near: "boy", gap: 280 } },
      { t: "give", from: "owner", to: "boy", prop: "cup", by: "none" },
      { t: "use", who: "boy", kind: "drink" },
      { t: "walk", who: "owner", to: "tandoor" },
      say("boy", "owner", "आह! ढाबे की चाय का कोई जवाब नहीं।", { emo: "relieved" }),
      say("owner", ["driver", "boy"], "ये ट्रक वाले भाई लोग ही तो हमारे ढाबे की जान हैं!", { emo: "laugh", g: "wave" }),
      nar("हाईवे की बत्तियाँ जल उठीं, और ढाबे की महफ़िल रात में घुलती चली गई।"),
    ],
  },
  {
    key: "in-monsoon",
    title: "मानसून की शाम",
    en: "Monsoon evening at the chawl",
    scene: "mumbai-chawl",
    logline: "बारिश में भीगकर घर लौटा आदमी — हाथ झटकना, तौलिए से चेहरा पोंछना और गरम चाय।",
    roles: [
      { id: "mother", pool: ["maa", "marathi_kaki"], spot: "door", props: ["towel", "cup"] },
      { id: "neighbour", pool: ["marathi_kaki", "dadi"], spot: "bench" },
      { id: "arrival", pool: ["babu_clerk", "commuter_m", "seth_ji"], spot: "rain-edge", hidden: true, wet: true },
    ],
    beats: [
      nar("मुंबई का मानसून। चॉल की गैलरी के बाहर सड़क पर बारिश की चादर तनी है, और दूर से लोकल ट्रेन की आवाज़ आ रही है।"),
      say("neighbour", "mother", "आज तो आसमान फट पड़ा है। कब से बरस रहा है, रुकने का नाम ही नहीं ले रहा।", { emo: "worried" }),
      say("mother", "neighbour", "इनकी ऑफ़िस से आने की बेला हो गई है... छाता भी साथ नहीं ले गए थे।", { emo: "nervous", g: "adjust" }),
      { t: "event", name: "thunder" },
      { t: "par", actions: [{ t: "enter", who: "arrival", from: "right", to: { near: "mother", gap: 300 } }, nar("तभी, बारिश के परदे को चीरता हुआ वो पूरी तरह भीगा हुआ दरवाज़े पर पहुँचा।")] },
      say("arrival", "mother", "उफ़्फ़! पूरा भीग गया। स्टेशन से यहाँ तक दस मिनट में ही नहा लिया।", { emo: "irritated" }),
      task("arrival", "shake"),
      say("mother", "arrival", "देखो तो हाल! ये लो, पहले तौलिए से चेहरा पोंछ लो, वरना सर्दी लग जाएगी।", { emo: "worried", g: "open" }),
      { t: "give", from: "mother", to: "arrival", prop: "towel", by: "none" },
      { t: "use", who: "arrival", kind: "wipe" },
      { t: "react", who: "arrival", kind: "sigh" },
      say("arrival", "mother", "आह... अब जाकर थोड़ी जान में जान आई।", { emo: "relieved" }),
      { t: "give", from: "mother", to: "arrival", prop: "cup", by: "none" },
      { t: "use", who: "arrival", kind: "drink" },
      say("arrival", "mother", "अदरक वाली चाय... इसी के लिए तो भागा-भागा घर आया था।", { emo: "joy", emo2: "relieved", mix: 0.4 }),
      say("neighbour", "arrival", "भाई साहब, बारिश में अगली बार छाता ज़रूर रखना!", { emo: "laugh", g: "point" }),
      nar("बाहर बारिश चलती रही, भीतर चाय की भाप में पूरा घर मुस्कुरा रहा था।"),
    ],
  },
  {
    key: "in-aangan",
    title: "आँगन की सुबह",
    en: "Morning in the village aangan",
    scene: "up-courtyard",
    logline: "चूल्हे पर दाल, चारपाई पर दादी, झाड़ू लगाती पड़ोसन और स्कूल को भागता बच्चा।",
    roles: [
      { id: "bahu", pool: ["up_bahu", "gaon_grihini"], spot: "piri-cook", props: ["ladle"] },
      { id: "dadi", pool: ["dadi", "safed_saree_amma"], spot: "charpai" },
      { id: "padosan", pool: ["gaon_grihini", "khet_mazdoor_aurat"], spot: "verandah", props: ["broom"] },
      { id: "kid", pool: ["gaon_ladka", "gaon_ladki"], spot: "gate", hidden: true },
    ],
    beats: [
      nar("उत्तर प्रदेश का एक गाँव। सुबह की धूप आँगन में उतर आई है, चूल्हे से धुआँ उठ रहा है।"),
      task("bahu", "stir", 130),
      say("dadi", "bahu", "बहू, दाल में ज़रा हींग का तड़का ज़्यादा देना। आज बच्चे को स्कूल जाना है।", { emo: "grumpy", g: "point" }),
      say("bahu", "dadi", "जी अम्मा जी, बस दो मिनट और।", { emo: "shy" }),
      task("padosan", "sweep", 140),
      say("padosan", "dadi", "काकी, रात की ओस से पूरा आँगन गीला हो गया है। मैं ज़रा झाड़ू लगा दूँ।", { emo: "happy", g: "open" }),
      { t: "par", actions: [{ t: "enter", who: "kid", from: "left", to: { near: "dadi", gap: 240 } }, nar("तभी बस्ता लटकाए {kid} फाटक से दौड़ता हुआ आया।")] },
      say("kid", "dadi", "दादी, देर हो गई! मास्टर जी आज इम्तिहान लेंगे!", { emo: "nervous", g: "explain" }),
      say("dadi", "kid", "अरे रुक, रुक! पहले चूल्हे से गरम रोटी तो खा ले, भूखे पेट कौन पढ़ता है।", { emo: "worried" }),
      task("bahu", "stir", 90),
      say("bahu", "kid", "आ बेटा, बस दाल उतर गई। बैठकर खा लेना।", { emo: "happy" }),
      say("kid", ["dadi", "bahu"], "ठीक है... पर जल्दी देना!", { emo: "forced-smile" }),
      nar("आँगन में हँसी, धुआँ और दाल की ख़ुशबू एक साथ घुल गई।"),
    ],
  },
  {
    key: "in-gali",
    title: "पुरानी दिल्ली की गली",
    en: "A morning in Old Delhi gali",
    scene: "delhi-gali",
    logline: "मसाले का मोलभाव, जलेबी का दोना और बीच गली से निकलता ई-रिक्शा।",
    roles: [
      { id: "lala", pool: ["lala_ji"], spot: "masala", props: ["bag"] },
      { id: "buyer", pool: ["maa", "mumbai_bai", "gaon_grihini"], spot: "gali-L", props: ["money"] },
      { id: "halwai", pool: ["halwai"], spot: "jalebi", props: ["plate"] },
      { id: "kid", pool: ["school_boy", "gaon_ladka"], spot: "mid", hidden: true },
    ],
    beats: [
      nar("पुरानी दिल्ली की तंग गली। ऊपर तारों का जाल है, नीचे दुकानों से मसालों और ताज़ा जलेबी की महक आ रही है।"),
      say("buyer", "lala", "लाला जी, लाल मिर्च का क्या भाव है आजकल?", { emo: "neutral", g: "point" }),
      say("lala", "buyer", "बहन जी, आपके लिए तो सबसे बढ़िया वाली — दो सौ रुपये किलो।", { emo: "happy", g: "open" }),
      say("buyer", "lala", "दो सौ?! पिछले हफ़्ते तो एक सौ अस्सी थी। कुछ कम कीजिए!", { emo: "disbelief", g: "shrug" }),
      say("lala", "buyer", "अच्छा-अच्छा, आप कहती हैं तो एक सौ नब्बे लगा देता हूँ। पर बस आपके लिए।", { emo: "forced-smile" }),
      { t: "give", from: "lala", to: "buyer", prop: "bag", by: "receiver" },
      { t: "give", from: "buyer", to: "lala", prop: "money", by: "none" },
      { t: "use", who: "lala", kind: "count" },
      { t: "par", actions: [{ t: "enter", who: "kid", from: "right", to: "gali-R" }, nar("उधर गली के नुक्कड़ से एक बच्चा जलेबी की ख़ुशबू पर खिंचा चला आया।")] },
      say("kid", "halwai", "हलवाई चाचा, एक दोना गरम जलेबी!", { emo: "joy", g: "point" }),
      { t: "give", from: "halwai", to: "kid", prop: "plate", by: "none" },
      { t: "eat", who: "kid", bites: 2 },
      say("kid", "halwai", "अम्म... मीठा ऐसा कि दिन बन गया!", { emo: "laugh" }),
      say("buyer", "lala", "ठीक है लाला जी, अगले हफ़्ते फिर आऊँगी।", { emo: "happy", g: "wave" }),
      nar("गली में सुबह की चहल-पहल यूँ ही चलती रही।"),
    ],
  },
  {
    key: "in-station",
    title: "प्लेटफ़ॉर्म पर विदाई",
    en: "Farewell on the platform",
    scene: "railway-platform",
    logline: "माँ का दिया हुआ टिफ़िन, चाय की आख़िरी चुस्की और धीरे-धीरे सरकती ट्रेन।",
    roles: [
      { id: "maa", pool: ["maa", "dadi"], spot: "bench-L", props: ["bag"] },
      { id: "son", pool: ["college_boy", "delivery_boy"], spot: "plat-L", hidden: true },
      { id: "vendor", pool: ["chaiwala_in"], spot: "stall", props: ["cup"] },
    ],
    beats: [
      nar("सुबह का प्लेटफ़ॉर्म। लाउडस्पीकर पर घोषणा गूँज रही है, और बेंच पर बैठी एक माँ बार-बार घड़ी देख रही है।"),
      { t: "par", actions: [{ t: "enter", who: "son", from: "left", to: { near: "maa", gap: 270 } }, nar("बेटा सामान लेकर भागता हुआ पहुँचा।")] },
      say("son", "maa", "माँ, मैंने कहा था ना, आप स्टेशन मत आना। इतनी भीड़ में परेशान हो जाओगी।", { emo: "worried", g: "explain" }),
      say("maa", "son", "बेटा, माँ का दिल मानता है क्या? ये ले, रास्ते के लिए पराठे और अचार रख दिए हैं।", { emo: "forced-smile", g: "open" }),
      { t: "give", from: "maa", to: "son", prop: "bag", by: "none" },
      say("son", "maa", "माँ... आप भी ना।", { emo: "embarrassed", emo2: "sad", mix: 0.5 }),
      { t: "walk", who: "vendor", to: { near: "son", gap: 290 } },
      { t: "give", from: "vendor", to: "son", prop: "cup", by: "none" },
      say("vendor", "son", "भैया, चाय! ट्रेन आने में अभी दो मिनट बाकी हैं।", { emo: "happy", g: "wave" }),
      { t: "use", who: "son", kind: "drink" },
      { t: "walk", who: "vendor", to: "stall" },
      say("maa", "son", "पहुँचते ही फ़ोन करना। खाना टाइम पर खाना।", { emo: "sad", g: "chest" }),
      say("son", "maa", "हाँ माँ, जल्दी ही आऊँगा। आप अपना ख़याल रखना।", { emo: "sad", emo2: "relieved", mix: 0.3 }),
      { t: "wait", frames: 90 },
      nar("ट्रेन ने सीटी दी, और पहिये धीरे-धीरे घूमने लगे — एक माँ की नज़रें देर तक उसी तरफ़ टिकी रहीं।"),
      { t: "wait", frames: 120 },
    ],
  },
  {
    key: "in-mandi",
    title: "सब्ज़ी मंडी में मोलभाव",
    en: "Bargaining at the sabzi mandi",
    scene: "sabzi-mandi",
    logline: "ताज़ा टमाटर, तराज़ू, मोलभाव और आख़िर में हँसी-मज़ाक।",
    roles: [
      { id: "seller", pool: ["sabziwala", "sabziwali"], spot: "stall-1", props: ["bag"] },
      { id: "buyer", pool: ["maa", "mumbai_bai", "marathi_kaki"], spot: "lane-L", props: ["money"] },
      { id: "kid", pool: ["school_boy", "gaon_ladki"], spot: "lane-R", hidden: true },
    ],
    beats: [
      nar("सुबह की सब्ज़ी मंडी — आवाज़ें, रंग और ताज़ा हरी ख़ुशबू।"),
      say("seller", "buyer", "ले लो बहन जी, ताज़े टमाटर, खेत से सीधे! चालीस रुपये किलो!", { emo: "happy", g: "open" }),
      say("buyer", "seller", "चालीस? कल तो तीस के थे। पैंतीस में तौल दो ना।", { emo: "suspicious", g: "shrug" }),
      say("seller", "buyer", "बहन जी, बारिश में माल कम आया है। चलो, आपके लिए अड़तीस।", { emo: "forced-smile" }),
      say("buyer", "seller", "अच्छा ठीक है, दो किलो डाल दो।", { emo: "neutral" }),
      { t: "give", from: "seller", to: "buyer", prop: "bag", by: "receiver" },
      { t: "give", from: "buyer", to: "seller", prop: "money", by: "none" },
      { t: "use", who: "seller", kind: "count" },
      { t: "par", actions: [{ t: "enter", who: "kid", from: "right", to: { near: "buyer", gap: 200 } }, nar("तभी भीड़ में से एक बच्चा माँ को ढूँढता हुआ आया।")] },
      say("kid", "buyer", "मम्मी! मैं आपको पूरी मंडी में ढूँढ रहा था!", { emo: "nervous", g: "explain" }),
      say("buyer", "kid", "अरे, अपनी उँगली छोड़ना मत! चल, घर चलते हैं।", { emo: "worried", g: "beckon" }),
      say("seller", ["buyer", "kid"], "बच्चे को टमाटर पसंद हैं ना? कल फिर आना!", { emo: "laugh", g: "wave" }),
    ],
  },
  {
    key: "in-ghat",
    title: "घाट पर सूर्योदय",
    en: "Sunrise on the ghat",
    scene: "ganga-ghat",
    logline: "सुनहरी नदी, पंडित जी की कथा, नाविक का इशारा और पहली बार आई एक यात्री।",
    roles: [
      { id: "pandit", pool: ["pandit_ji", "sadhu"], spot: "chhatri", props: ["book"] },
      { id: "visitor", pool: ["college_girl", "office_madam", "punjabi_kudi"], spot: "ghat-L", props: ["phone"] },
      { id: "boatman", pool: ["mallah"], spot: "ghat-R", props: ["oar"] },
    ],
    beats: [
      nar("बनारस के घाट पर भोर की पहली किरण गंगा के पानी पर सोना बिखेर रही है।"),
      say("visitor", "pandit", "पंडित जी, सुना है इस घाट की सुबह दुनिया में सबसे अलग होती है।", { emo: "surprised", g: "open" }),
      say("pandit", "visitor", "बिटिया, ये आरती और सूरज की पहली किरण का संगम है। ज़रा नदी की ओर देखो।", { emo: "happy", g: "point", pointAt: "sun" }),
      { t: "look", who: "visitor", at: "sun", dur: 60 },
      say("visitor", "pandit", "सच में... शब्द कम पड़ रहे हैं।", { emo: "joy" }),
      say("boatman", "visitor", "दीदी, नाव में बैठकर देखिए, घाट और भी सुंदर लगेगा। सिर्फ़ सौ रुपये में पूरा चक्कर।", { emo: "happy", g: "beckon" }),
      say("visitor", "boatman", "ठीक है भैया, चलिए। बस एक फ़ोटो खींच लूँ।", { emo: "joy", g: "chest" }),
      say("pandit", ["visitor", "boatman"], "गंगा मैया सबका भला करें।", { emo: "neutral", g: "open" }),
      nar("दीयों की लौ पानी पर काँपती रही, और सुबह घाट की सीढ़ियों पर उतर आई।"),
    ],
  },
  {
    key: "in-flat",
    title: "फ़्लैट की शाम",
    en: "Evening in a city flat",
    scene: "city-flat",
    logline: "रसोई में कलछी, कुर्सी पर होमवर्क, सोफ़े पर दादी — हर कोई अपने काम में।",
    roles: [
      { id: "mom", pool: ["maa", "mumbai_bai", "office_madam"], spot: "kitchen", props: ["ladle", "plate"] },
      { id: "kid", pool: ["school_boy", "school_girl"], spot: "chair", props: ["notebook", "pen"] },
      { id: "dadi", pool: ["dadi", "nana_ji"], spot: "sofa-R" },
      { id: "dad", pool: ["babu_clerk", "seth_ji", "doctor_m"], spot: "sofa-L", props: ["newspaper"] },
    ],
    beats: [
      nar("शाम के सात बजे। टीवी पर समाचार चल रहे हैं, पंखा घूम रहा है और रसोई में कुकर की सीटी बज रही है।"),
      task("mom", "stir", 120),
      say("mom", "kid", "बेटा, होमवर्क हुआ? खाना पाँच मिनट में तैयार है।", { emo: "neutral", g: "point" }),
      { t: "write", who: "kid", dur: 110 },
      say("kid", "mom", "बस ये आख़िरी सवाल बचा है, मम्मी!", { emo: "nervous" }),
      say("dad", "dadi", "माँ, आज दफ़्तर में बड़ी अजीब बात हुई...", { emo: "worried" }),
      say("dadi", "dad", "बेटा, पहले खाना खा ले, फिर आराम से बताना।", { emo: "happy", g: "open" }),
      { t: "walk", who: "mom", to: { near: "dadi", gap: 280 } },
      { t: "give", from: "mom", to: "dadi", prop: "plate", by: "none" },
      { t: "walk", who: "mom", to: "kitchen" },
      { t: "eat", who: "dadi", bites: 2 },
      say("dadi", "mom", "बहू, तेरे हाथ का स्वाद आज भी वैसा ही है।", { emo: "joy" }),
      say("mom", "dadi", "आपका आशीर्वाद है, अम्मा जी।", { emo: "shy" }),
      nar("शहर की भागदौड़ के बीच, इस छोटे से फ़्लैट में पूरा घर बसता है।"),
    ],
  },
  {
    key: "in-call",
    title: "फ़ोन पर माँ-बेटे की बात",
    en: "Phone call between two rooms (two-shot, split, over-the-shoulder)",
    scene: "mumbai-chawl",
    logline: "गैलरी के दो छोर पर खड़े दो लोग फ़ोन पर बात करते हैं — दोनों बराबर सक्रिय रहते हैं।",
    roles: [
      { id: "maa", pool: ["maa", "marathi_kaki"], spot: "door", props: ["phone"] },
      { id: "son", pool: ["college_boy", "commuter_m"], spot: "gallery-L", props: ["phone"] },
    ],
    beats: [
      nar("बारिश की शाम। चॉल की गैलरी के दो छोर पर माँ और बेटा फ़ोन पर हैं।"),
      say("son", "maa", "हैलो माँ! मैं ऑफ़िस से निकल गया हूँ, बारिश बहुत तेज़ है।", { emo: "worried", g: "rest" }),
      { t: "look", who: "maa", at: "son", dur: 60 },
      say("maa", "son", "छाता लिया या नहीं? और हाँ, जल्दी आ जाना, खाना ठंडा हो जाएगा।", { emo: "nervous", g: "rest" }),
      { t: "react", who: "son", kind: "tilt", dur: 40 },
      say("son", "maa", "हाँ माँ, ले लिया है। बस दस मिनट में पहुँच रहा हूँ।", { emo: "relieved", g: "rest" }),
      { t: "react", who: "maa", kind: "nod", dur: 40 },
      say("maa", "son", "ठीक है बेटा, सँभलकर आना। मैं गरम चाय चढ़ा देती हूँ।", { emo: "happy", g: "rest" }),
      nar("फ़ोन कटा, पर बारिश की उस शाम दोनों के चेहरे पर सुकून था।"),
    ],
  },
  {
    key: "in-pond",
    title: "तालाब किनारे दोपहर",
    en: "Afternoon at the village pond",
    scene: "village-pond",
    logline: "कपड़े धोने का पत्थर, चारपाई पर बुज़ुर्ग और तालाब में नहाती भैंस।",
    roles: [
      { id: "woman", pool: ["gaon_grihini", "kaamwali", "khet_mazdoor_aurat"], spot: "washing", props: ["towel"] },
      { id: "elder", pool: ["dada_ji", "kisan_dadi_khet"], spot: "chabutra" },
      { id: "kid", pool: ["gaon_ladki", "gaon_ladka"], spot: "path-L", hidden: true },
    ],
    beats: [
      nar("दोपहर की धूप, तालाब का हरा पानी और बरगद की ठंडी छाँव।"),
      task("woman", "fold", 110),
      say("elder", "woman", "बहू, आज तो तालाब का पानी ख़ूब हरा है। लगता है बारिश जल्दी आएगी।", { emo: "neutral", g: "point" }),
      say("woman", "elder", "हाँ बाबा, भैंस भी सुबह से पानी से बाहर नहीं निकली।", { emo: "laugh" }),
      { t: "par", actions: [{ t: "enter", who: "kid", from: "left", to: { near: "woman", gap: 220 } }, nar("पगडंडी से एक बच्चा दौड़ता हुआ आया।")] },
      say("kid", "woman", "अम्मा, देखो! मैंने मछली पकड़ी... अरे, भाग गई!", { emo: "surprised", g: "explain" }),
      say("woman", "kid", "पगले, कपड़े गीले मत कर। चल, दादा जी के पास बैठ जा।", { emo: "worried", g: "beckon" }),
      say("elder", "kid", "आ जा, मैं तुझे बरगद की कहानी सुनाता हूँ।", { emo: "happy", g: "open" }),
      nar("तालाब पर बत्तखें तैरती रहीं और दोपहर आहिस्ता-आहिस्ता ढलती गई।"),
    ],
  },
];

export const INDIA_PROFILES: Record<string, LocationProfile> = {
  "in-dhaba": { region: "पंजाब / NH-44 (हरियाणा–पंजाब)", setting: "हाईवे किनारे ढाबा (ग्रामीण)", climate: "सर्दियों की शुरुआत की शाम, धुँधली धूप", architecture: "टिन की छत, ईंट-प्लास्टर, खुली चारपाइयाँ, तंदूर", dress: "कुर्ता-पजामा, दस्तार (पगड़ी), कड़ा, खाकी/सूती कपड़े", transport: "रंगा हुआ ट्रक, सरकारी बस", signage: "हिंदी/गुरमुखी सूचक; यहाँ हिंदी बोर्ड", food: "तंदूरी रोटी, दाल, चाय", vegetation: "सरसों के खेत", customs: "चारपाई पर बैठकर खाना, पहले मेहमान को पानी", hero: ["डूबते सूरज के सामने ट्रक और ढाबे की रोशनी", "चारपाई पर थाली – क्लोज़-अप"] },
  "in-monsoon": { region: "मुंबई (महाराष्ट्र) – परेल/गिरगाँव की चॉल", setting: "शहरी चॉल गैलरी", climate: "मानसून की शाम", architecture: "गैलरी, चौकोर स्तंभ, जालीदार रेलिंग, खपरैल, साझा आँगन", dress: "साड़ी, शर्ट-पैंट, सूती कपड़े, गमछा/तौलिया", transport: "लोकल ट्रेन (दूर वायाडक्ट पर)", signage: "देवनागरी (मराठी/हिंदी समान लिपि)", food: "अदरक की चाय", vegetation: "—", customs: "बारिश में दरवाज़े पर तौलिया, गैलरी में पड़ोसियों की बैठक", hero: ["खुले दरवाज़े से गर्म रोशनी, बाहर नीली बारिश", "भीगे चेहरे पर तौलिया – क्लोज़-अप"] },
  "in-aangan": { region: "उत्तर प्रदेश (पूर्वांचल/अवध)", setting: "ग्रामीण आँगन", climate: "सुबह की गुनगुनी धूप", architecture: "मिट्टी की दीवारें, खपरैल, छप्पर का बरामदा, बीच में आँगन, हैंडपंप", dress: "धोती-कुर्ता, साड़ी (सिर ढका), गमछा", transport: "—", signage: "—", food: "दाल-रोटी, चूल्हे का खाना", vegetation: "नीम, गेहूँ के खेत", customs: "आँगन में चारपाई, चूल्हे पर पीढ़ी पर बैठकर खाना बनाना", hero: ["धूप की किरणें और चूल्हे का धुआँ – वाइड"] },
  "in-gali": { region: "दिल्ली – पुरानी दिल्ली (चाँदनी चौक क्षेत्र)", setting: "घना बाज़ार वाली गली", climate: "सुबह, हल्की धुंध", architecture: "तीन मंज़िला पुरानी इमारतें, झरोखे, तारों का जाल, पानी की टंकियाँ", dress: "कुर्ता, शर्ट-पैंट, सलवार-सूट, साड़ी", transport: "ई-रिक्शा, स्कूटर", signage: "हाथ से रंगे हिंदी बोर्ड", food: "जलेबी, कचौड़ी, मसाले", vegetation: "—", customs: "मोलभाव, दुकानदार के सामने स्टूल", hero: ["गली का वाइड – परतों में दुकानें और ई-रिक्शा"] },
  "in-station": { region: "राजस्थान – जयपुर जंक्शन (प्रतीकात्मक)", setting: "रेलवे प्लेटफ़ॉर्म", climate: "सुबह", architecture: "लोहे के खंभे, छाया-छत, फुटओवर ब्रिज, पीली सुरक्षा-रेखा", dress: "शर्ट-पैंट, साड़ी, बैकपैक", transport: "इंजन + सवारी डिब्बे", signage: "हिंदी + अंग्रेज़ी स्टेशन बोर्ड", food: "चाय, समोसा", vegetation: "—", customs: "घर से टिफ़िन/पराठे देकर विदाई", hero: ["ट्रेन का धीरे-धीरे प्रस्थान, माँ का क्लोज़-अप"] },
  "in-mandi": { region: "उत्तर भारत की कस्बाई मंडी", setting: "सब्ज़ी–फूल मंडी", climate: "सुबह", architecture: "प्लास्टर की दीवारें, लकड़ी के ठेले, रंगीन छज्जे", dress: "मिश्रित (सब्ज़ीवाले, गृहिणियाँ)", transport: "हाथ-ठेला", signage: "हिंदी बोर्ड", food: "टमाटर, गोभी, नींबू, गेंदा", vegetation: "—", customs: "मोलभाव, थैला साथ लाना", hero: ["बाज़ार का रिवील – ठेले, भीड़, गाय"] },
  "in-ghat": { region: "उत्तर प्रदेश – काशी (वाराणसी) शैली का घाट", setting: "गंगा घाट", climate: "सूर्योदय", architecture: "पत्थर की सीढ़ियाँ, मंदिर के शिखर, छतरी (तख़्त)", dress: "धोती-कुर्ता, साड़ी, सलवार-सूट", transport: "नाव", signage: "—", food: "—", vegetation: "—", customs: "सुबह की आरती, दीया प्रवाह", hero: ["सूर्योदय की सिल्हूट वाइड", "तैरते दीयों का क्लोज़-अप"] },
  "in-flat": { region: "दिल्ली/नोएडा जैसा शहरी मध्यम वर्ग", setting: "फ़्लैट का ड्रॉइंग रूम", climate: "शाम", architecture: "ग्रिल वाली खिड़की, पूजा का कोना, स्टील की अलमारी", dress: "साड़ी, कुर्ता, शर्ट-पैंट, स्कूल यूनिफ़ॉर्म", transport: "—", signage: "कैलेंडर, घड़ी", food: "दाल-रोटी, कुकर", vegetation: "गमले", customs: "शाम की रसोई, बुज़ुर्ग को पहले खाना", hero: ["खिड़की से आती शाम की रोशनी में परिवार"] },
  "in-call": { region: "मुंबई – चॉल की गैलरी", setting: "दो कमरों/छोरों के बीच फ़ोन-कॉल", climate: "मानसून", architecture: "चॉल की गैलरी", dress: "साड़ी, शर्ट-पैंट", transport: "—", signage: "—", food: "चाय", vegetation: "—", customs: "बारिश में घर की फ़िक्र", hero: ["स्प्लिट-स्क्रीन: दो छोर, बीच में दीवार"] },
  "in-pond": { region: "पूर्वी उत्तर प्रदेश / बिहार का गाँव", setting: "गाँव का तालाब", climate: "दोपहर", architecture: "पत्थर का घाट, बरगद का चबूतरा", dress: "साड़ी, धोती-कुर्ता", transport: "—", signage: "—", food: "—", vegetation: "आम, बरगद, ताड़, धान, गन्ना", customs: "तालाब पर कपड़े धोना, बरगद के नीचे बैठक", hero: ["बरगद की छाँव और तालाब का वाइड"] },
};

import { INDIA_STORIES_V2, INDIA_PROFILES_V2 } from "./stories2";
INDIA_STORIES.push(...INDIA_STORIES_V2);
import { CALL_STORIES, CALL_SHARED_SPEC, CALL_PROFILES } from "./storiesCall";
// production phone-call stories + the legacy shared-location call now driven by the call compositor
INDIA_STORIES.push(...CALL_STORIES);
Object.assign(INDIA_PROFILES, CALL_PROFILES);
const legacyCall = INDIA_STORIES.find((x) => x.key === "in-call");
if (legacyCall) legacyCall.call = CALL_SHARED_SPEC;
Object.assign(INDIA_PROFILES, INDIA_PROFILES_V2);
