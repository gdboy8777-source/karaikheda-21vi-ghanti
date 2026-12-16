// ════════════════════════════════════════════════════════════════════════════════════════════
//  HINDI LIP-SYNC · V3
//  Devanagari text  →  normalisation  →  syllable / phoneme analysis (schwa deletion, conjuncts,
//  nukta, anusvara, chandrabindu, halant)  →  articulatory viseme groups  →  weighted timing track.
//
//  The track is a plain, deterministic data structure (no network, no Date, no random) so the
//  renderer, QA and the Studio all see exactly the same mouth for the same (text, start, end).
//
//  Quality is always reported honestly:
//    "approx-text"      – text-derived timing spread over the line window (no audio evidence inside the line)
//    "audio-segment"    – line window comes from real audio segmentation; inside the window still text-derived
//    "word-aligned"     – word boundaries from a TTS provider / forced aligner, phonemes spread inside each word
//    "phoneme-aligned"  – phoneme boundaries supplied by the aligner
// ════════════════════════════════════════════════════════════════════════════════════════════

export type VisemeKey =
  | "REST" // closed neutral
  | "MBP" // bilabial closure  p b m (+ph bh)
  | "FV" // labiodental        f v
  | "A" // open central vowel  aa
  | "E" // wide / front        i ii e y
  | "MID" // schwa / mid        a(ə)
  | "O" // rounded             o au
  | "U" // tight rounded       u uu
  | "TD" // dental / alveolar   t d n l r  (tongue tip visible)
  | "RET" // retroflex          ṭ ḍ ṇ ṛ (tongue retracted, jaw slightly lower)
  | "SIB" // sibilant / palatal  s sh ch j z (teeth)
  | "KG" // velar / glottal     k g h
  | "BREATH"
  | "GASP"
  | "SOB"
  | "LAUGH";

export type Quality = "approx-text" | "audio-segment" | "word-aligned" | "phoneme-aligned";

export interface Phoneme {
  ph: string; // romanised phoneme (for diagnostics)
  v: VisemeKey;
  w: number; // relative duration weight
  vowel: boolean;
  word: number; // index into words[]
}

export interface VisSeg {
  k: VisemeKey; // dominant shape (vowel, closure or standalone consonant)
  on?: VisemeKey; // onset consonant flavour absorbed into the segment (tongue / teeth cue)
  f0: number; // absolute frame (fractional)
  f1: number;
  ph: string; // phonemes covered, e.g. "k+aa"
  word: number;
  stress?: number; // 0..1 emphasis (long vowel)
}

export interface WordRec {
  text: string;
  f0: number;
  f1: number;
}

export interface VisemeTrack {
  lang: "hi-IN";
  speakerId?: string;
  voiceId?: string;
  source: string; // original transcript
  normalized: string; // what the analyser actually read
  words: WordRec[];
  segs: VisSeg[];
  quality: Quality;
  confidence: number; // approx-text 0.35 · audio-segment 0.55 · word-aligned 0.85 · phoneme-aligned 0.95
  audioId?: string;
  audioOffset?: number; // frames
  f0: number;
  f1: number;
  overrides?: Record<number, { k?: VisemeKey; f0?: number; f1?: number }>;
  prosody?: { emotion?: string; rate?: number };
}

// ───────────────────────── tables ─────────────────────────
type PT = [string, VisemeKey, number]; // [roman, viseme, duration weight]
const C: Record<string, PT> = {
  क: ["k", "KG", 0.55], ख: ["kh", "KG", 0.8], ग: ["g", "KG", 0.55], घ: ["gh", "KG", 0.8], ङ: ["ng", "KG", 0.7],
  च: ["ch", "SIB", 0.7], छ: ["chh", "SIB", 0.9], ज: ["j", "SIB", 0.65], झ: ["jh", "SIB", 0.85], ञ: ["ny", "SIB", 0.7],
  ट: ["T", "RET", 0.55], ठ: ["Th", "RET", 0.8], ड: ["D", "RET", 0.55], ढ: ["Dh", "RET", 0.8], ण: ["N", "RET", 0.7],
  त: ["t", "TD", 0.55], थ: ["th", "TD", 0.8], द: ["d", "TD", 0.55], ध: ["dh", "TD", 0.8], न: ["n", "TD", 0.7],
  प: ["p", "MBP", 0.65], फ: ["ph", "MBP", 0.85], ब: ["b", "MBP", 0.65], भ: ["bh", "MBP", 0.9], म: ["m", "MBP", 0.8],
  य: ["y", "E", 0.5], र: ["r", "TD", 0.5], ल: ["l", "TD", 0.6], ळ: ["L", "RET", 0.6], व: ["v", "FV", 0.55],
  श: ["sh", "SIB", 0.85], ष: ["Sh", "SIB", 0.85], स: ["s", "SIB", 0.8], ह: ["h", "KG", 0.6],
  // nukta forms (precomposed code points)
  "\u0958": ["q", "KG", 0.6], "\u0959": ["kh", "KG", 0.8], "\u095A": ["gh", "KG", 0.7], "\u095B": ["z", "SIB", 0.75],
  "\u095C": ["R", "RET", 0.4], "\u095D": ["Rh", "RET", 0.55], "\u095E": ["f", "FV", 0.8], "\u095F": ["y", "E", 0.5],
};
const NUKTA = "\u093C";
const NUKTA_MAP: Record<string, string> = { क: "\u0958", ख: "\u0959", ग: "\u095A", ज: "\u095B", ड: "\u095C", ढ: "\u095D", फ: "\u095E", य: "\u095F" };
const VIRAMA = "\u094D";
const ANUSVARA = "\u0902";
const CHANDRABINDU = "\u0901";
const VISARGA = "\u0903";
const AVAGRAHA = "\u093D";

// independent vowels
const IV: Record<string, PT[]> = {
  अ: [["a", "MID", 0.6]], आ: [["aa", "A", 1.35]], इ: [["i", "E", 0.7]], ई: [["ii", "E", 1.3]], उ: [["u", "U", 0.7]], ऊ: [["uu", "U", 1.3]],
  ऋ: [["ri", "E", 0.8]], ए: [["e", "E", 1.2]], ऐ: [["ai", "A", 0.8], ["e", "E", 0.7]], ओ: [["o", "O", 1.3]], औ: [["a", "A", 0.7], ["u", "O", 0.8]],
  ऑ: [["O", "O", 1.0]], ऍ: [["E", "E", 0.9]],
};
// dependent vowel signs (mātrā)
const MV: Record<string, PT[]> = {
  "\u093E": IV["आ"], "\u093F": IV["इ"], "\u0940": IV["ई"], "\u0941": IV["उ"], "\u0942": IV["ऊ"], "\u0943": IV["ऋ"],
  "\u0947": IV["ए"], "\u0948": IV["ऐ"], "\u094B": IV["ओ"], "\u094C": IV["औ"], "\u0949": IV["ऑ"], "\u0945": IV["ऍ"], "\u0946": IV["ए"], "\u094A": IV["ओ"],
};
const SCHWA: PT = ["a", "MID", 0.6];

const DIGIT_WORDS = ["शून्य", "एक", "दो", "तीन", "चार", "पाँच", "छह", "सात", "आठ", "नौ"];
const LATIN: Record<string, [VisemeKey, number, boolean]> = {
  a: ["A", 1.0, true], e: ["E", 0.9, true], i: ["E", 0.8, true], o: ["O", 1.0, true], u: ["U", 0.8, true], y: ["E", 0.6, true],
  b: ["MBP", 0.6, false], p: ["MBP", 0.6, false], m: ["MBP", 0.7, false], f: ["FV", 0.7, false], v: ["FV", 0.6, false], w: ["U", 0.5, false],
  s: ["SIB", 0.7, false], z: ["SIB", 0.7, false], c: ["SIB", 0.7, false], x: ["SIB", 0.8, false], j: ["SIB", 0.7, false],
  t: ["TD", 0.55, false], d: ["TD", 0.55, false], n: ["TD", 0.6, false], l: ["TD", 0.55, false], r: ["TD", 0.5, false],
  k: ["KG", 0.55, false], g: ["KG", 0.55, false], q: ["KG", 0.55, false], h: ["KG", 0.5, false],
};

/** Per-word pronunciation overrides (space separated romanised phonemes). Extend for names / regional / loan words. */
export const PRONUNCIATION_OVERRIDES: Record<string, string> = {
  "इंस्पेक्टर": "i n s p E k T a r",
  "ज़िंदगी": "z i n d a g ii",
  "पुलिस": "p u l i s",
  "थाना": "Th aa n aa",
};
const ROMAN_TO_V: Record<string, [VisemeKey, number, boolean]> = {};
for (const k of Object.keys(C)) ROMAN_TO_V[C[k][0]] = [C[k][1], C[k][2], false];
for (const k of Object.keys(IV)) for (const [rom, v, w] of IV[k]) ROMAN_TO_V[rom] = [v, w, true];
ROMAN_TO_V["E"] = ["E", 0.9, true];
ROMAN_TO_V["O"] = ["O", 1.0, true];

// ───────────────────────── normalisation ─────────────────────────
const MARK = /\{(breath|gasp|sob|laugh)\}/g;

/** remove inline performance markers ({breath} {gasp} {sob} {laugh}) – used for display text */
export const stripMarkers = (t: string) => t.replace(MARK, "").replace(/\s{2,}/g, " ").trim();
export const hasDevanagari = (t: string) => /[\u0900-\u097F]/.test(t);

export function normalizeHindi(text: string): string {
  let t = text.normalize("NFC");
  t = t.replace(/क\u093C/g, "\u0958").replace(/ख\u093C/g, "\u0959").replace(/ग\u093C/g, "\u095A").replace(/ज\u093C/g, "\u095B").replace(/ड\u093C/g, "\u095C").replace(/ढ\u093C/g, "\u095D").replace(/फ\u093C/g, "\u095E").replace(/य\u093C/g, "\u095F");
  t = t.replace(/[\u0966-\u096F]/g, (d) => String(d.charCodeAt(0) - 0x966));
  t = t.replace(/\d/g, (d) => " " + DIGIT_WORDS[+d] + " ");
  t = t.replace(/[\u0964\u0965]/g, " | ").replace(/\.{2,}|…/g, " … ").replace(/[,;:–—-]/g, " , ").replace(/[?!]/g, " | ").replace(/\./g, " | ");
  t = t.replace(/[“”"'‘’()[\]]/g, " ");
  return t.replace(/\s+/g, " ").trim();
}

// ───────────────────────── analysis ─────────────────────────
interface Unit {
  c: PT[]; // onset consonants (cluster)
  v: PT[] | null; // vowel (null = no vowel)
  schwa: boolean; // vowel is the inherent schwa
  nasal: boolean;
}

function analyseDevanagariWord(word: string): Unit[] {
  const ch = [...word];
  const units: Unit[] = [];
  let i = 0;
  while (i < ch.length) {
    const c = ch[i];
    if (c === AVAGRAHA) {
      i++;
      continue;
    }
    if (IV[c]) {
      units.push({ c: [], v: IV[c], schwa: c === "अ", nasal: false });
      i++;
      continue;
    }
    if (C[c]) {
      const take = (base: string): PT => {
        if (ch[i] === NUKTA) {
          i++;
          return C[NUKTA_MAP[base] ?? base];
        }
        return C[base];
      };
      i++;
      const cons: PT[] = [take(c)];
      while (ch[i] === VIRAMA && i + 1 < ch.length && C[ch[i + 1]]) {
        const b = ch[i + 1];
        i += 2;
        cons.push(take(b));
      }
      if (ch[i] === VIRAMA) {
        i++;
        units.push({ c: cons, v: null, schwa: false, nasal: false });
        continue;
      }
      if (ch[i] && MV[ch[i]]) {
        units.push({ c: cons, v: MV[ch[i]], schwa: false, nasal: false });
        i++;
      } else units.push({ c: cons, v: [SCHWA], schwa: true, nasal: false });
      continue;
    }
    if (c === ANUSVARA || c === CHANDRABINDU) {
      if (units.length) units[units.length - 1].nasal = true;
      i++;
      continue;
    }
    if (c === VISARGA) {
      if (units.length) units[units.length - 1].c.push(["h", "KG", 0.4]);
      i++;
      continue;
    }
    i++;
  }
  // schwa deletion (right-to-left): word-final schwa is silent; medial  V C [ə] C V → V C C V
  const n = units.length;
  const hasV = (u?: Unit) => !!u && u.v !== null;
  if (n > 1) {
    const last = units[n - 1];
    if (last.schwa && last.c.length) last.v = null;
  }
  for (let k = n - 2; k >= 1; k--) {
    const u = units[k];
    if (!u.schwa || !u.c.length) continue;
    if (hasV(units[k - 1]) && hasV(units[k + 1])) u.v = null;
  }
  return units;
}

export function wordPhonemes(word: string, wordIdx: number): Phoneme[] {
  const ov = PRONUNCIATION_OVERRIDES[word];
  if (ov) {
    return ov.split(" ").map((r) => {
      const [v, w, vowel] = ROMAN_TO_V[r] ?? (["MID", 0.6, true] as [VisemeKey, number, boolean]);
      return { ph: r, v, w, vowel, word: wordIdx };
    });
  }
  const out: Phoneme[] = [];
  if (/[A-Za-z]/.test(word)) {
    // Hinglish / English word → letter-level approximation (documented pronunciation policy)
    for (const c of word.toLowerCase()) {
      const e = LATIN[c];
      if (e) out.push({ ph: c, v: e[0], w: e[1], vowel: e[2], word: wordIdx });
    }
    return out;
  }
  const units = analyseDevanagariWord(word);
  const nUnits = units.length;
  units.forEach((u, ui) => {
    for (const [ph, v, w] of u.c) out.push({ ph, v, w: w * (u.c.length > 1 ? 1.1 : 1), vowel: false, word: wordIdx });
    if (u.v) for (const [ph, v, w] of u.v) out.push({ ph, v, w: w * (ui === nUnits - 1 && u.v[0][1] !== "MID" ? 1.15 : 1), vowel: true, word: wordIdx });
    if (u.nasal) out.push({ ph: "m~", v: ui === nUnits - 1 ? "MBP" : "TD", w: ui === nUnits - 1 ? 0.5 : 0.4, vowel: false, word: wordIdx });
  });
  return out;
}

const PAUSE_W: Record<string, number> = { ",": 2, "|": 3.5, "…": 5.5 };
const OVL = "\u27E6";

interface Tok {
  kind: "word" | "pause" | "overlay";
  text: string;
  ph?: Phoneme[];
  w?: number;
  v?: VisemeKey;
}

function tokenise(norm: string, rawMarkers: string[]): { toks: Tok[]; words: string[] } {
  const toks: Tok[] = [];
  const words: string[] = [];
  for (const part of norm.split(" ")) {
    if (!part) continue;
    if (PAUSE_W[part] !== undefined) {
      toks.push({ kind: "pause", text: part, w: PAUSE_W[part] });
      continue;
    }
    if (part.startsWith(OVL)) {
      const m = rawMarkers.shift() ?? "breath";
      toks.push({ kind: "overlay", text: m, v: m.toUpperCase() as VisemeKey, w: m === "breath" ? 3 : m === "laugh" ? 6 : 4 });
      continue;
    }
    const idx = words.length;
    const ph = wordPhonemes(part, idx);
    if (!ph.length) continue;
    words.push(part);
    toks.push({ kind: "word", text: part, ph });
  }
  return { toks, words };
}

export interface BuildOpts {
  speakerId?: string;
  voiceId?: string;
  quality?: Quality;
  audioId?: string;
  audioOffset?: number;
  rate?: number;
  emotion?: string;
}

const QUALITY_CONF: Record<Quality, number> = { "approx-text": 0.35, "audio-segment": 0.55, "word-aligned": 0.85, "phoneme-aligned": 0.95 };

/** Build the timed viseme track of one spoken line occupying absolute frames [f0, f1]. */
export function buildHindiTrack(source: string, f0: number, f1: number, o: BuildOpts = {}): VisemeTrack {
  const markers: string[] = [];
  const marked = source.replace(MARK, (_m, g: string) => {
    markers.push(g);
    return " " + OVL + " ";
  });
  const norm = normalizeHindi(marked);
  const { toks, words } = tokenise(norm, markers);

  type Raw = { k: VisemeKey; w: number; ph: string; word: number; vowel: boolean; kind: "ph" | "pause" | "overlay" };
  const raw: Raw[] = [];
  raw.push({ k: "REST", w: 0.8, ph: "_", word: -1, vowel: false, kind: "pause" });
  toks.forEach((t, ti) => {
    if (t.kind === "pause") raw.push({ k: "REST", w: t.w!, ph: t.text, word: -1, vowel: false, kind: "pause" });
    else if (t.kind === "overlay") raw.push({ k: t.v!, w: t.w!, ph: t.text, word: -1, vowel: false, kind: "overlay" });
    else {
      t.ph!.forEach((p) => raw.push({ k: p.v, w: p.w, ph: p.ph, word: p.word, vowel: p.vowel, kind: "ph" }));
      const nxt = toks[ti + 1];
      if (nxt && nxt.kind === "word") raw.push({ k: "REST", w: 0.18, ph: "·", word: -2, vowel: false, kind: "pause" });
    }
  });
  const lastR = raw[raw.length - 1];
  raw.push({ k: "REST", w: lastR.kind === "pause" && lastR.w >= 3 ? 0.3 : 0.9, ph: "_", word: -1, vowel: false, kind: "pause" });

  // merge consonants into vowels (visible articulation); MBP / FV keep their own segment (visible closure)
  type Seg = { k: VisemeKey; on?: VisemeKey; w: number; ph: string[]; word: number; stress: number };
  const segs: Seg[] = [];
  let carry: Raw[] = [];
  const flushCarry = () => {
    carry.forEach((c) => segs.push({ k: c.k, w: c.w, ph: [c.ph], word: c.word, stress: 0 }));
    carry = [];
  };
  for (let i = 0; i < raw.length; i++) {
    const r = raw[i];
    if (r.kind !== "ph") {
      flushCarry();
      segs.push({ k: r.k, w: r.w, ph: [r.ph], word: r.word, stress: 0 });
      continue;
    }
    if (r.vowel) {
      const s: Seg = { k: r.k, w: r.w, ph: [r.ph], word: r.word, stress: r.w > 1.2 ? 0.8 : 0.3 };
      const keep: Raw[] = [];
      for (const c of carry) {
        if (c.k === "MBP" || c.k === "FV") keep.push(c);
        else {
          s.on = c.k;
          s.w += c.w * 0.75;
          s.ph.unshift(c.ph);
        }
      }
      keep.forEach((c) => segs.push({ k: c.k, w: c.w, ph: [c.ph], word: c.word, stress: 0 }));
      carry = [];
      const prev = segs[segs.length - 1];
      if (prev && prev.word === s.word && prev.k === s.k && !s.on && prev.word >= 0) {
        prev.w += s.w; // diphthong / long vowel of one shape → one segment
        prev.ph.push(...s.ph);
      } else segs.push(s);
      continue;
    }
    if (r.k === "MBP" || r.k === "FV") {
      flushCarry();
      segs.push({ k: r.k, w: r.w, ph: [r.ph], word: r.word, stress: 0 });
      continue;
    }
    const nxt = raw[i + 1];
    if (nxt && nxt.kind === "ph" && nxt.word === r.word) carry.push(r);
    else {
      const prev = segs[segs.length - 1];
      if (carry.length) {
        carry.push(r);
        flushCarry();
      } else if (prev && prev.word === r.word && ["MID", "A", "E", "O", "U"].includes(prev.k)) {
        prev.w += r.w * 0.6;
        prev.ph.push(r.ph);
      } else segs.push({ k: r.k, w: r.w, ph: [r.ph], word: r.word, stress: 0 });
    }
  }
  flushCarry();

  const merged: Seg[] = [];
  for (const s of segs) {
    if (s.ph.length === 1 && s.ph[0] === "·") {
      if (merged.length) merged[merged.length - 1].w += s.w * 0.5;
      continue;
    }
    merged.push(s);
  }

  const total = merged.reduce((n, s) => n + s.w, 0) || 1;
  const span = Math.max(1, f1 - f0);
  let cur = f0;
  const outSegs: VisSeg[] = merged.map((s) => {
    const dur = (s.w / total) * span;
    const seg: VisSeg = { k: s.k, on: s.on, f0: cur, f1: cur + dur, ph: s.ph.join("+"), word: s.word, stress: s.stress };
    cur += dur;
    return seg;
  });
  if (outSegs.length) outSegs[outSegs.length - 1].f1 = f1;
  const wordRecs: WordRec[] = words.map((w, i) => {
    const ss = outSegs.filter((s) => s.word === i);
    return { text: w, f0: ss.length ? ss[0].f0 : f0, f1: ss.length ? ss[ss.length - 1].f1 : f0 };
  });
  const q = o.quality ?? "approx-text";
  return {
    lang: "hi-IN", speakerId: o.speakerId, voiceId: o.voiceId, source, normalized: norm, words: wordRecs, segs: outSegs,
    quality: q, confidence: QUALITY_CONF[q], audioId: o.audioId, audioOffset: o.audioOffset, f0, f1,
    prosody: { emotion: o.emotion, rate: o.rate },
  };
}

// ───────────────────────── alignment ingestion ─────────────────────────
export interface WordTiming {
  text?: string;
  t0: number; // seconds, relative to the audio file
  t1: number;
}

/**
 * Re-time a track from provider / forced-aligner word timestamps (seconds). The phoneme segments of each
 * word are redistributed inside that word's true window; gaps between words become REST.
 * `lineStartSec` is the audio time that corresponds to timeline frame `offsetFrames`.
 */
export function applyWordTimings(track: VisemeTrack, timings: WordTiming[], fps: number, offsetFrames: number, lineStartSec = 0): VisemeTrack {
  const byWord = new Map<number, VisSeg[]>();
  track.segs.forEach((s) => {
    if (s.word >= 0) {
      if (!byWord.has(s.word)) byWord.set(s.word, []);
      byWord.get(s.word)!.push(s);
    }
  });
  const nW = Math.min(track.words.length, timings.length);
  const segs: VisSeg[] = [];
  let cursor = track.f0;
  const rest = (a: number, b: number) => {
    if (b - a > 0.05) segs.push({ k: "REST", f0: a, f1: b, ph: "_", word: -1 });
  };
  const fr = (t: number) => offsetFrames + (t - lineStartSec) * fps;
  for (let i = 0; i < nW; i++) {
    const ws = byWord.get(i) ?? [];
    if (!ws.length) continue;
    const a = Math.max(cursor, fr(timings[i].t0));
    const b = Math.max(a + 0.5, fr(timings[i].t1));
    rest(cursor, a);
    const w0 = ws[0].f0;
    const wLen = ws[ws.length - 1].f1 - w0 || 1;
    ws.forEach((s) => segs.push({ ...s, f0: a + ((s.f0 - w0) / wLen) * (b - a), f1: a + ((s.f1 - w0) / wLen) * (b - a) }));
    cursor = b;
  }
  rest(cursor, Math.max(cursor, track.f1));
  const words = track.words.map((w, i) => (i < nW ? { ...w, f0: fr(timings[i].t0), f1: fr(timings[i].t1) } : w));
  return { ...track, segs, words, f1: Math.max(track.f1, cursor), quality: "word-aligned", confidence: QUALITY_CONF["word-aligned"] };
}

/** Manual correction: nudge a segment boundary / force a viseme. The neighbouring segment follows so the track stays gap-free. */
export function applyOverride(track: VisemeTrack, idx: number, patch: { k?: VisemeKey; f0?: number; f1?: number }): VisemeTrack {
  const segs = track.segs.map((s) => ({ ...s }));
  const s = segs[idx];
  if (!s) return track;
  if (patch.k) s.k = patch.k;
  if (patch.f0 !== undefined) {
    s.f0 = patch.f0;
    if (segs[idx - 1]) segs[idx - 1].f1 = patch.f0;
  }
  if (patch.f1 !== undefined) {
    s.f1 = patch.f1;
    if (segs[idx + 1]) segs[idx + 1].f0 = patch.f1;
  }
  return { ...track, segs, overrides: { ...(track.overrides ?? {}), [idx]: patch } };
}

// ───────────────────────── sampling / mouth parameters ─────────────────────────
export interface MouthParams {
  w: number; // half width multiplier
  open: number; // 0 closed … 1 wide open (jaw)
  round: number; // 0 wide … 1 pursed
  teethTop: number;
  teethBot: number;
  tongue: number; // 0 hidden … 1 tip raised / visible
  press: number; // lip compression (closures)
}
const P = (w: number, open: number, round: number, teethTop: number, teethBot: number, tongue: number, press: number): MouthParams => ({ w, open, round, teethTop, teethBot, tongue, press });
export const VISEME_PARAMS: Record<VisemeKey, MouthParams> = {
  REST: P(0.62, 0.0, 0, 0, 0, 0, 0.2),
  MBP: P(0.6, 0.0, 0.1, 0, 0, 0, 1),
  FV: P(0.72, 0.16, 0, 0.9, 0, 0, 0),
  A: P(0.88, 1.0, 0.1, 0.35, 0.0, 0.25, 0),
  E: P(1.12, 0.3, 0, 0.8, 0.35, 0.1, 0),
  MID: P(0.78, 0.52, 0.1, 0.3, 0, 0.3, 0),
  O: P(0.5, 0.78, 0.95, 0, 0, 0.15, 0),
  U: P(0.4, 0.38, 1, 0, 0, 0, 0),
  TD: P(0.84, 0.34, 0, 0.7, 0.1, 0.9, 0),
  RET: P(0.8, 0.42, 0.1, 0.4, 0, 0.7, 0),
  SIB: P(1.0, 0.18, 0, 1, 0.8, 0, 0),
  KG: P(0.78, 0.5, 0.1, 0.2, 0, 0.55, 0),
  BREATH: P(0.7, 0.26, 0.3, 0, 0, 0, 0),
  GASP: P(0.7, 0.92, 0.7, 0.2, 0, 0, 0),
  SOB: P(1.0, 0.35, 0, 0.3, 0.1, 0, 0),
  LAUGH: P(1.2, 0.8, 0, 0.9, 0.4, 0.3, 0),
};

export const VISEME_GROUP_LABEL: Record<VisemeKey, string> = {
  REST: "rest", MBP: "bilabial", FV: "labiodental", A: "open", E: "wide/front", MID: "mid/schwa", O: "rounded", U: "tight-round", TD: "dental/alveolar",
  RET: "retroflex", SIB: "sibilant", KG: "velar/glottal", BREATH: "breath", GASP: "gasp", SOB: "sob", LAUGH: "laugh",
};

export interface VisSample {
  k: VisemeKey;
  prev: VisemeKey;
  next: VisemeKey;
  on?: VisemeKey;
  onAmt: number;
  p: MouthParams; // blended, co-articulated parameters
  seg: number; // segment index (-1 = outside)
  speaking: boolean;
}

const mixP = (a: MouthParams, b: MouthParams, t: number): MouthParams => ({
  w: a.w + (b.w - a.w) * t, open: a.open + (b.open - a.open) * t, round: a.round + (b.round - a.round) * t,
  teethTop: a.teethTop + (b.teethTop - a.teethTop) * t, teethBot: a.teethBot + (b.teethBot - a.teethBot) * t,
  tongue: a.tongue + (b.tongue - a.tongue) * t, press: a.press + (b.press - a.press) * t,
});
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** Frames by which the picture leads the sound (anticipation / co-articulation). */
export const LEAD_FRAMES = 1.5;

export function segIndexAt(track: VisemeTrack, f: number): number {
  const segs = track.segs;
  if (!segs.length || f < segs[0].f0 || f > segs[segs.length - 1].f1) return -1;
  let lo = 0;
  let hi = segs.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (segs[mid].f0 <= f) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

export function sampleTrack(track: VisemeTrack, frame: number): VisSample {
  const f = frame + LEAD_FRAMES;
  const i = segIndexAt(track, f);
  if (i < 0) return { k: "REST", prev: "REST", next: "REST", onAmt: 0, p: VISEME_PARAMS.REST, seg: -1, speaking: false };
  const s = track.segs[i];
  const prev = track.segs[i - 1]?.k ?? "REST";
  const next = track.segs[i + 1]?.k ?? "REST";
  const dur = Math.max(0.01, s.f1 - s.f0);
  const u = (f - s.f0) / dur;
  const prevDur = i > 0 ? track.segs[i - 1].f1 - track.segs[i - 1].f0 : dur;
  const nextDur = track.segs[i + 1] ? track.segs[i + 1].f1 - track.segs[i + 1].f0 : dur;
  // symmetric cross-fade around every boundary → the shape is continuous in time (no popping)
  const hIn = Math.max(0.4, Math.min(1.6, dur / 2, prevDur / 2));
  const hOut = Math.max(0.4, Math.min(1.6, dur / 2, nextDur / 2));
  let p = VISEME_PARAMS[s.k];
  if (f - s.f0 < hIn) p = mixP(VISEME_PARAMS[prev], p, ease(0.5 + (f - s.f0) / (2 * hIn)));
  else if (s.f1 - f < hOut) p = mixP(VISEME_PARAMS[next], p, ease(0.5 + (s.f1 - f) / (2 * hOut)));
  if (s.k === "MBP" && u > 0.15 && u < 0.85) p = VISEME_PARAMS.MBP; // closures are held at full strength
  let onAmt = 0;
  if (s.on) {
    onAmt = ease(u / 0.18) * (1 - ease((u - 0.2) / 0.3));
    const po = VISEME_PARAMS[s.on];
    p = mixP(p, { ...po, open: p.open * 0.7 + po.open * 0.3, w: p.w }, onAmt * 0.55);
  }
  return { k: s.k, prev, next, on: s.on, onAmt, p, seg: i, speaking: s.k !== "REST" };
}

/** Legacy five-value shape (closed|A|O|E|teeth) so every old consumer keeps working. */
export function legacyShape(k: VisemeKey): "closed" | "A" | "O" | "E" | "teeth" {
  switch (k) {
    case "A": case "MID": case "KG": case "RET": case "GASP": return "A";
    case "O": case "U": return "O";
    case "E": case "SOB": return "E";
    case "SIB": case "TD": case "FV": case "LAUGH": return "teeth";
    default: return "closed";
  }
}

export function legacyVisemes(t: VisemeTrack): Array<"closed" | "A" | "O" | "E" | "teeth"> {
  const out: Array<"closed" | "A" | "O" | "E" | "teeth"> = [];
  for (const s of t.segs) {
    const m = legacyShape(s.k);
    if (out[out.length - 1] !== m) out.push(m);
  }
  return out.length ? out : ["closed"];
}

/** Diagnostics used by Studio and QA. */
export function trackStats(t: VisemeTrack) {
  const segs = t.segs;
  const closed = segs.filter((s) => s.k === "REST" || s.k === "MBP").reduce((n, s) => n + (s.f1 - s.f0), 0);
  const total = Math.max(1e-6, t.f1 - t.f0);
  const hist: Partial<Record<VisemeKey, number>> = {};
  segs.forEach((s) => (hist[s.k] = (hist[s.k] ?? 0) + (s.f1 - s.f0)));
  let mono = true;
  let overlap = 0;
  for (let i = 1; i < segs.length; i++) {
    if (segs[i].f0 < segs[i - 1].f0 - 1e-6) mono = false;
    if (segs[i].f0 < segs[i - 1].f1 - 1e-4) overlap++;
  }
  return { n: segs.length, closedFrac: closed / total, hist, monotonic: mono, overlaps: overlap, inRange: segs.every((s) => s.f0 >= t.f0 - 1e-6 && s.f1 <= t.f1 + 1e-6) };
}
