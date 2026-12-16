// Compile every film segment and audit it against the aligned narration: cue/line start drift, compile issues, overshoot.
import { getSeg, AL, TOTAL } from "../src/film/Film";
import { SEGS } from "../src/film/segments";
let bad = 0;
console.log(`total frames ${TOTAL} (${(TOTAL / 30).toFixed(1)}s) items ${AL.items.length}`);
SEGS.forEach((s, k) => {
  try {
    const b = getSeg(k);
    const tl = b.tl;
    const errs = tl.issues.filter((i) => i.level === "error");
    const drift = tl.sync.filter((x) => Math.abs(x.drift) > 2);
    const len = b.end - b.start;
    const over = tl.duration - len;
    // every spoken line / narration must start exactly at its cue
    const lateLines = tl.lines.filter((l) => !l.cue).length + tl.narr.filter((n) => !n.cue).length;
    const hh = (s.handheld ?? 0) > 0 ? len : 0;
    console.log(`${s.id.padEnd(22)} items ${s.a}-${s.b} frames ${b.start}-${b.end} (${(len / 30).toFixed(1)}s) lines ${tl.lines.length} narr ${tl.narr.length} err ${errs.length} drift ${drift.length} over ${over} nocue ${lateLines} hh ${hh}`);
    errs.slice(0, 6).forEach((e) => console.log("   ERR ", e.msg));
    drift.slice(0, 6).forEach((e) => console.log("   DRIFT", e.what, e.frame, e.drift));
    if (errs.length || drift.length || lateLines) bad++;
  } catch (e) { bad++; console.log(s.id, "THROW", (e as Error).message.slice(0, 300)); }
});
console.log("segments with problems:", bad);
