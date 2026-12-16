#!/usr/bin/env python3
"""alignment.json -> Hindi .srt (separate file, never burned in). Times come from the aligned narration (master clock)."""
import json, sys
al = json.load(open(sys.argv[1], encoding="utf-8")); out = sys.argv[2]
def ts(t):
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"
cues = []
for it in al["items"]:
    words = it["text"].split(); n = len(words); wt = it.get("words") or []
    # chunk display words into <= 2 lines of ~38 chars
    chunks, cur = [], []
    for w in words:
        if cur and len(" ".join(cur + [w])) > 76: chunks.append(cur); cur = []
        cur.append(w)
    if cur: chunks.append(cur)
    idx = 0
    for k, ch in enumerate(chunks):
        a, b = idx, idx + len(ch); idx = b
        def at(j, end=False):
            if not wt: return it["t0"] + (it["t1"] - it["t0"]) * (j / n)
            q = min(len(wt) - 1, int(j * len(wt) / n)) if not end else min(len(wt) - 1, max(0, int(round(j * len(wt) / n)) - 1))
            return wt[q]["t1" if end else "t0"]
        t0 = it["t0"] if k == 0 else at(a); t1 = it["t1"] if k == len(chunks) - 1 else at(b, True)
        t1 = max(t1, t0 + 0.8) if k == len(chunks) - 1 else max(t1, t0 + 0.5)
        L = " ".join(ch)
        if len(L) > 38:  # balance in two lines
            mid = len(ch) // 2; L = " ".join(ch[:mid]) + "\n" + " ".join(ch[mid:])
        cues.append([t0, t1, L])
for k in range(len(cues) - 1): cues[k][1] = min(cues[k][1], cues[k + 1][0] - 0.02)
with open(out, "w", encoding="utf-8") as f:
    for i, (a, b, t) in enumerate(cues, 1): f.write(f"{i}\n{ts(a)} --> {ts(max(b, a + 0.3))}\n{t}\n\n")
print("srt cues:", len(cues))
