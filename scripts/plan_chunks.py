import json, math, sys
al = json.load(open("data/timing/alignment.json", encoding="utf-8")); n = int(sys.argv[1]) if len(sys.argv) > 1 else 20
total = math.ceil(al["meta"]["durationSec"] * 30) + 36; size = math.ceil(total / n); ch = []
for k in range(n):
    a = k * size; b = min(total - 1, a + size - 1)
    if a <= b: ch.append({"k": f"{k:02d}", "a": a, "b": b})
json.dump({"total": total, "chunks": ch}, open("plan.json", "w")); print(json.dumps({"include": ch}))
open("/dev/stderr", "w").write(f"total frames {total}, {len(ch)} chunks of {size}\n")
