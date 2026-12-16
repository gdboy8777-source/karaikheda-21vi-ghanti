#!/usr/bin/env python3
"""Align the written Hindi script to the recorded narration (the audio is the master clock).
usage: align_narration.py narration.wav data/script_items.json out_alignment.json asr_words.json
1) faster-whisper (Hindi) word timestamps  2) script<->ASR token alignment  3) snap to real speech onsets/offsets (ffmpeg silencedetect)
Nothing is time-stretched or shifted; all times are seconds on the original audio timeline."""
import json, os, re, subprocess, sys, unicodedata, difflib, wave
wav, items_path, out_path, asr_path = sys.argv[1:5]
FPS = 30
def norm(w):
    w = unicodedata.normalize("NFC", w).replace("\u093c", "").replace("\u0901", "\u0902").replace("\u0929", "\u0928")
    return re.sub(r"[^\u0900-\u097F0-9A-Za-z]", "", w).replace("\u0964", "")
def split_words(text):
    return [w for w in re.split(r"[\s\-\u2014\u2013]+", text.replace("...", " ").replace("\u2026", " ")) if norm(w)]

# ---------- 1. ASR ----------
os.makedirs(os.path.dirname(asr_path) or ".", exist_ok=True); os.makedirs(os.path.dirname(out_path) or ".", exist_ok=True)
if not os.path.exists(asr_path):
    from faster_whisper import WhisperModel
    model = WhisperModel(os.environ.get("WHISPER_MODEL", "large-v3"), device="cpu", compute_type="int8", cpu_threads=os.cpu_count() or 2)
    segs, info = model.transcribe(wav, language="hi", word_timestamps=True, beam_size=1, vad_filter=False, condition_on_previous_text=False)
    words = []
    for s in segs:
        for w in s.words or []:
            words.append({"w": w.word.strip(), "t0": round(w.start, 3), "t1": round(w.end, 3)})
        print(f"asr {s.end:7.1f}s", flush=True)
    json.dump({"model": os.environ.get("WHISPER_MODEL", "large-v3"), "words": words}, open(asr_path, "w", encoding="utf-8"), ensure_ascii=False)
asr = json.load(open(asr_path, encoding="utf-8"))["words"]
asr = [a for a in asr if norm(a["w"])]
B = [norm(a["w"]) for a in asr]

# ---------- audio meta ----------
w = wave.open(wav); sr, n = w.getframerate(), w.getnframes(); dur = n / sr
# ---------- 2. script tokens ----------
data = json.load(open(items_path, encoding="utf-8"))
toks = []  # (item, idx, text)
tit = split_words(data.get("title", ""))
for k, wd in enumerate(tit): toks.append((-1, k, wd))
for it in data["items"]:
    for k, wd in enumerate(split_words(it["text"])): toks.append((it["i"], k, wd))
A = [norm(t[2]) for t in toks]
anchor = {}  # script token -> asr token
sm = difflib.SequenceMatcher(None, A, B, autojunk=False)
blocks = sm.get_matching_blocks()
for a, b, size in blocks:
    for k in range(size): anchor[a + k] = (b + k, 1.0)
def ratio(x, y): return difflib.SequenceMatcher(None, x, y).ratio()
def nw(a0, a1, b0, b1):
    m, n_ = a1 - a0, b1 - b0
    if m == 0 or n_ == 0 or m * n_ > 40000: return
    S = [[0.0] * (n_ + 1) for _ in range(m + 1)]; P = [[0] * (n_ + 1) for _ in range(m + 1)]
    for i in range(1, m + 1): S[i][0] = -0.5 * i; P[i][0] = 1
    for j in range(1, n_ + 1): S[0][j] = -0.5 * j; P[0][j] = 2
    for i in range(1, m + 1):
        for j in range(1, n_ + 1):
            r = ratio(A[a0 + i - 1], B[b0 + j - 1]); sc = (r - 0.45) * 2 if r >= 0.55 else -1.0
            best = (S[i - 1][j - 1] + sc, 0); up = (S[i - 1][j] - 0.5, 1); lf = (S[i][j - 1] - 0.5, 2)
            S[i][j], P[i][j] = max(best, up, lf, key=lambda z: z[0])
    i, j = m, n_
    while i > 0 or j > 0:
        p = P[i][j]
        if i > 0 and j > 0 and p == 0:
            r = ratio(A[a0 + i - 1], B[b0 + j - 1])
            if r >= 0.55: anchor[a0 + i - 1] = (b0 + j - 1, r)
            i -= 1; j -= 1
        elif i > 0 and (p == 1 or j == 0): i -= 1
        else: j -= 1
prev_a = prev_b = 0
for a, b, size in blocks:
    nw(prev_a, a, prev_b, b); prev_a, prev_b = a + size, b + size
# ---------- 3. times per script token (interpolate where unanchored) ----------
T = [None] * len(toks)
for k, (j, r) in anchor.items(): T[k] = (asr[j]["t0"], asr[j]["t1"], r)
known = [k for k in range(len(toks)) if T[k]]
def per_char(): return 0.075
for idx in range(len(toks)):
    if T[idx]: continue
    lo = max([k for k in known if k < idx], default=None); hi = min([k for k in known if k > idx], default=None)
    L = len(A[idx]) + 1
    if lo is not None and hi is not None:
        span0, span1 = T[lo][1], T[hi][0]; ks = range(lo + 1, hi); tot = sum(len(A[k]) + 1 for k in ks)
        c0 = sum(len(A[k]) + 1 for k in range(lo + 1, idx)); a = span0 + (span1 - span0) * c0 / tot; b = span0 + (span1 - span0) * (c0 + L) / tot
    elif lo is not None:
        c0 = sum(len(A[k]) + 1 for k in range(lo + 1, idx)); a = T[lo][1] + c0 * per_char(); b = a + L * per_char()
    else:
        c0 = sum(len(A[k]) + 1 for k in range(idx, hi)); a = max(0, T[hi][0] - c0 * per_char()); b = a + L * per_char()
    T[idx] = (round(a, 3), round(b, 3), 0.0)
# ---------- silence boundaries ----------
p = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", wav, "-af", "silencedetect=noise=-36dB:d=0.14", "-f", "null", "-"], capture_output=True, text=True)
s_start = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", p.stderr)]
s_end = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", p.stderr)]
def snap(t, cands, tol):
    c = [x for x in cands if abs(x - t) <= tol]
    return min(c, key=lambda x: abs(x - t)) if c else t
# ---------- items ----------
res, last_end = [], 0.0
title_ratio = [T[k][2] for k in range(len(tit))]
title_present = bool(tit) and (sum(1 for r in title_ratio if r >= 0.6) / len(tit)) >= 0.5
pos = len(tit)
for it in data["items"]:
    ks = [pos + k for k in range(len(split_words(it["text"])))]; pos += len(ks)
    t0 = snap(T[ks[0]][0], s_end, 0.30); t1 = snap(T[ks[-1]][1], s_start, 0.30)
    t0 = max(t0, last_end - 0.02); t1 = max(t1, t0 + 0.25); last_end = t1
    conf = sum(1 for k in ks if T[k][2] >= 0.6) / len(ks)
    res.append({**it, "t0": round(t0, 3), "t1": round(t1, 3), "match": round(conf, 3),
                "words": [{"w": toks[k][2], "t0": T[k][0], "t1": T[k][1], "r": round(T[k][2], 2)} for k in ks]})
# monotonic word times inside each item and clipped to the item window
for it in res:
    prevt = it["t0"]
    for wd in it["words"]:
        wd["t0"] = round(min(max(wd["t0"], prevt), it["t1"]), 3); wd["t1"] = round(min(max(wd["t1"], wd["t0"] + 0.04), it["t1"] + 0.05), 3); prevt = wd["t1"]
meta = {"file": "narration.wav", "sampleRate": sr, "channels": w.getnchannels(), "sampleWidthBytes": w.getsampwidth(), "samples": n,
        "durationSec": round(dur, 4), "fps": FPS, "durationFrames": int(-(-dur * FPS // 1)),
        "titleSpoken": title_present, "titleSpan": [T[0][0], T[len(tit) - 1][1]] if title_present else None,
        "firstSpeechSec": res[0]["t0"], "items": len(res), "lowMatchItems": [r["i"] for r in res if r["match"] < 0.5],
        "meanMatch": round(sum(r["match"] for r in res) / len(res), 3), "asrWords": len(asr), "scriptWords": len(toks),
        "silenceBoundaries": {"onsets": len(s_end), "offsets": len(s_start)}}
json.dump({"meta": meta, "items": res}, open(out_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps(meta, ensure_ascii=False, indent=1))
