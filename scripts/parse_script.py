#!/usr/bin/env python3
"""Parse the speaker-labelled Hindi script into ordered items (data/script_items.json).
Speaker labels are metadata only (never spoken). Order of items == order of speech in the narration audio."""
import json, re, sys
src, out = sys.argv[1], sys.argv[2]
t = open(src, encoding="utf-8-sig").read().replace("\r\n", "\n").replace("\r", "\n")
title = re.search(r"^TITLE:\s*(.+)$", t, re.M)
items = []
for m in re.finditer(r"^\[([^\]\n]+)\]\n(.*?)(?=^\[|\Z)", t, re.M | re.S):
    label, text = m.group(1).strip(), " ".join(m.group(2).split())
    if label.startswith("INSTRUCTION") or not text:
        continue
    head, _, sub = [p.strip() for p in label.partition("—")]
    kind = "say"
    if head == "NARRATOR": kind = "narr"
    elif "INNER THOUGHT" in sub: kind = "inner"
    elif head in ("UNKNOWN VOICE", "FATHER'S VOICE"): kind = "unseen"
    elif "REPORTED" in sub: kind = "reported"
    elif "DIARY" in sub: kind = "diary"
    items.append({"i": len(items), "label": label, "speaker": head, "sub": sub, "kind": kind, "text": text})
json.dump({"title": title.group(1).strip() if title else "", "items": items}, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
from collections import Counter
print("items:", len(items), dict(Counter(i["kind"] for i in items)), "words:", sum(len(i["text"].split()) for i in items))
