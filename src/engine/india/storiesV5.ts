import type { Action, Emotion, GestureName, Story } from "../types";

// INDIAN EDITION V5 — production stories that exercise the new body profiles, social-condition axes, the authored expression
// library (listener acting, micro-expression leaks, gaze), the new scenes and the open-umbrella prop. Hindi dialogue.
type Extra = { emo?: Emotion; emo2?: Emotion; mix?: number; g?: GestureName; pointAt?: string };
const say = (who: string, to: string | string[], text: string, x: Extra = {}): Action => ({ t: "say", who, to, text, ...x });
const nar = (text: string, dur?: number): Action => ({ t: "narrate", text, dur });
const emote = (who: string, emo: Emotion): Action => ({ t: "emote", who, emo });
const fx = (kind: Extract<Action, { t: "fx" }>["kind"], mode?: string, o: { level?: number; dur?: number; who?: string; delay?: number } = {}): Action => ({ t: "fx", kind, mode, ...o });

export const V5_STORIES: Story[] = [
  {
    key: "v5-thana",
    title: "थाने की रात",
    en: "Crime · Night interrogation (acting showcase: lying, leaks, restrained anger, collapse)",
    genre: "thriller",
    scene: "police-thana",
    logline: "रात के ग्यारह बजे का पूछताछ कक्ष — झूठ, चाबी और एक माँ का इलाज।",
    roles: [
      { id: "inspector", pool: ["inspector_in"], spot: "inspector-seat" },
      { id: "suspect", pool: ["berozgar_graduate", "pravasi_mazdoor"], spot: "suspect-seat" },
      { id: "constable", pool: ["hawaldar_thaka"], spot: "door" },
    ],
    beats: [
      nar("रात के ग्यारह बजे। थाने के पूछताछ कक्ष में बस ट्यूबलाइट की भिनभिनाहट थी।"),
      say("inspector", "suspect", "आख़िरी बार पूछ रहा हूँ {suspect} — कल रात दस बजे तुम कहाँ थे?", { emo: "cold-fury" }),
      say("suspect", "inspector", "साहब, मैं... मैं अपने कमरे पर ही था।", { emo: "lying" }),
      say("inspector", "suspect", "कमरे पर? तो गोदाम के पास तुम्हारी चप्पल कैसे मिली?", { emo: "skeptical" }),
      { t: "look", who: "constable", at: "suspect", dur: 40 },
      say("suspect", "inspector", "वो... वो तो किसी और ने...", { emo: "suspect-avoiding-eyes" }),
      say("constable", "inspector", "साहब, इसकी जेब से ये चाबी निकली है।", { emo: "wary-watching" }),
      say("inspector", "suspect", "अब भी झूठ बोलोगे?", { emo: "threatening" }),
      say("suspect", "inspector", "मैंने कुछ नहीं... मैं तो बस...", { emo: "panic" }),
      say("inspector", "suspect", "बस क्या?", { emo: "quiet-anger" }),
      say("suspect", "inspector", "मेरे पास और कोई रास्ता नहीं था साहब... माँ का इलाज...", { emo: "trying-not-to-cry" }),
      { t: "wait", frames: 24 },
      say("inspector", "suspect", "सच बोलो। हम सुन रहे हैं।", { emo: "weary-resignation" }),
      nar("उस रात ट्यूबलाइट देर तक जलती रही, और एक सच ने आख़िर अपना रास्ता ढूँढ लिया।"),
    ],
  },
  {
    key: "v5-ward",
    title: "वार्ड की सुबह",
    en: "Emotional drama · Government hospital ward (restrained grief, elder holding back, relief)",
    genre: "emotional",
    scene: "hospital-ward",
    logline: "सरकारी अस्पताल का जनरल वार्ड — अम्मा, बेटा, एक थकी हुई सिस्टर और ऑपरेशन का ख़र्च।",
    roles: [
      { id: "amma", pool: ["moti_dadi"], spot: "bed-edge" },
      { id: "beta", pool: ["pravasi_mazdoor"], spot: "bedside-stool" },
      { id: "sister", pool: ["nurse_senior_heavy"], spot: "nurse-desk" },
      { id: "doctor", pool: ["doctor_buzurg"], spot: "bed1-side", hidden: true },
    ],
    beats: [
      nar("सरकारी अस्पताल के जनरल वार्ड में सुबह की धूप जाली से उतर रही थी।"),
      say("amma", "beta", "अरे {beta}, तू रात भर यहीं बैठा रहा? जा, कुछ खा ले बेटा।", { emo: "tenderness" }),
      say("beta", "amma", "मैं ठीक हूँ अम्मा। तुम बस जल्दी ठीक हो जाओ।", { emo: "pretending-happy" }),
      say("sister", "beta", "सुनिए, डॉक्टर साहब राउंड पर आ रहे हैं। रिपोर्ट भी आ गई है।", { emo: "polite-smile" }),
      { t: "enter", who: "doctor", from: "left", to: "bed1-side" },
      say("doctor", "beta", "घबराने की बात नहीं है। ऑपरेशन हो जाएगा, बस कुछ ख़र्च आएगा।", { emo: "reassurance" }),
      say("beta", "doctor", "ख़र्च... कितना होगा डॉक्टर साहब?", { emo: "nervous-anticipation" }),
      say("doctor", "beta", "क़रीब सत्तर हज़ार।", { emo: "quiet-sadness" }),
      emote("beta", "bad-news-sinks-in"),
      say("amma", "beta", "रहने दे बेटा इलाज। मैंने तो अपनी उम्र जी ली।", { emo: "elder-holding-back" }),
      say("beta", "amma", "ऐसा मत कहो अम्मा... मैं कुछ न कुछ करूँगा।", { emo: "trying-not-to-cry" }),
      say("sister", "beta", "बेटा, सरकारी योजना का फ़ॉर्म मैं भर दूँगी। कल सुबह आ जाना।", { emo: "reassurance" }),
      say("beta", "sister", "आपका बहुत शुक्रिया सिस्टर।", { emo: "gratitude" }),
      nar("उस सुबह वार्ड में उम्मीद की एक छोटी-सी किरण भी उतरी थी।"),
    ],
  },
  {
    key: "v5-kolkata",
    title: "कोलकाता की शाम",
    en: "Light drama · Old Kolkata lane (playful acting, body diversity: short, very heavy, tall)",
    genre: "family",
    scene: "kolkata-gali",
    logline: "ट्राम की घंटी, भाड़ की चाय, रसगुल्ले की शर्त — और एक वकील साहब जिनकी मिठाई पर नज़र है।",
    roles: [
      { id: "chaiwala", pool: ["chaiwala_chhota"], spot: "chai-stall" },
      { id: "seth", pool: ["baniya_seth_veryheavy"], spot: "sweet-shop" },
      { id: "vakil", pool: ["vakil_lamba"], spot: "kerb", hidden: true },
    ],
    beats: [
      nar("शाम की हल्की उमस थी। पुरानी गली में ट्राम की घंटी दूर से सुनाई दे रही थी।"),
      say("seth", "chaiwala", "अरे {chaiwala}, आज मेरी दुकान का रसगुल्ला चखा या नहीं?", { emo: "pride" }),
      say("chaiwala", "seth", "सेठ जी, चाय वाला हूँ — मिठाई खाऊँगा तो चाय कौन बेचेगा?", { emo: "mischief" }),
      { t: "enter", who: "vakil", from: "right", to: { near: "chaiwala", gap: 300 } },
      say("vakil", "seth", "रसगुल्ले की बात हो रही है और मुझे बुलाया भी नहीं?", { emo: "curious" }),
      say("seth", "vakil", "वकील साहब! आपके लिए तो सबसे बड़ा रसगुल्ला रखा है।", { emo: "warm-welcome" }),
      say("vakil", "seth", "पर शर्त है — पहले चाय, फिर मिठाई। कोर्ट में यही नियम चलता है।", { emo: "amused" }),
      say("chaiwala", "vakil", "बिलकुल साहब, भाड़ की चाय अभी उतरी है।", { emo: "genuine-smile" }),
      say("seth", "chaiwala", "तो आज की चाय मेरी तरफ़ से, और रसगुल्ले भी!", { emo: "joy-burst" }),
      nar("गली में चाय की भाप और हँसी एक साथ उठती रही।"),
    ],
  },
  {
    key: "v5-chhata",
    title: "बारिश में खुला छाता",
    en: "Mystery · Open umbrella in the rain (true canopy, wetness persistence, acting)",
    genre: "thriller",
    scene: "kolkata-gali",
    logline: "बारिश की शाम में पूरा खुला बड़ा छाता लिए एक अजनबी चाय की दुकान पर आता है।",
    roles: [
      { id: "chai", pool: ["tapri_wali_chhoti"], spot: "chai-stall" },
      { id: "ajnabi", pool: ["footpath_buzurg"], spot: "kerb", hidden: true, wet: true, props: ["umbrella-open"] },
    ],
    beats: [
      fx("weather", "rain", { level: 0.8, dur: 60 }),
      nar("बारिश तेज़ हो गई थी। गली सुनसान थी, बस चाय की भाप उठ रही थी।"),
      say("chai", "ajnabi", "{ajnabi} बाबा, इधर आ जाओ, भीग जाओगे!", { emo: "reassurance", g: "beckon" }),
      { t: "enter", who: "ajnabi", from: "right", to: { near: "chai", gap: 300 } },
      say("ajnabi", "chai", "बेटी, ये छाता तेरे बाप का दिया हुआ है। सालों से साथ है।", { emo: "bittersweet" }),
      say("chai", "ajnabi", "अरे वाह! इतना बड़ा छाता! पूरा गली-भर को ढक ले।", { emo: "admiration" }),
      say("ajnabi", "chai", "इसी के नीचे तेरी माँ से पहली बार बात हुई थी।", { emo: "longing" }),
      say("chai", "ajnabi", "आप... आप मेरे बाबूजी को जानते थे?", { emo: "unexpected-news" }),
      nar("बारिश उस शाम बहुत देर तक बरसती रही।"),
    ],
  },
];
