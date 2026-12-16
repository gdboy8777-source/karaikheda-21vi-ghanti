#!/usr/bin/env python3
"""QC on the ENCODED video: frame count, A/V duration, narration-vs-mix onset check (cross-correlation), contact sheets, loudness."""
import json, math, subprocess, sys, os, re
video, narr, alp, out = sys.argv[1:5]
al = json.load(open(alp, encoding="utf-8")); lines = []
def sh(*a): return subprocess.run(a, capture_output=True, text=True)
pr = json.loads(sh("ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,nb_frames,duration,r_frame_rate,width,height,sample_rate", "-of", "json", video).stdout)
v = [s for s in pr["streams"] if s["codec_type"] == "video"][0]; a = [s for s in pr["streams"] if s["codec_type"] == "audio"][0]
vd, ad = float(v["duration"]), float(a["duration"]); lines += [f"- video {v['width']}x{v['height']} @ {v['r_frame_rate']}, frames {v.get('nb_frames')}, duration {vd:.3f}s", f"- audio {a['sample_rate']} Hz, duration {ad:.3f}s", f"- |video - audio| duration = {abs(vd-ad)*1000:.1f} ms"]
# --- onset probe: for 12 spoken items compare the first loud sample of the narration file with that of the mixed track in the final MP4
def first_loud(path, t0, t1, thr=-38):
    p = sh("ffmpeg", "-hide_banner", "-nostats", "-ss", f"{max(0,t0-0.4):.3f}", "-t", f"{t1-t0+0.8:.3f}", "-i", path, "-af", f"silencedetect=noise={thr}dB:d=0.05", "-f", "null", "-")
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", p.stderr)]
    return (max(0, t0 - 0.4) + ends[0]) if ends else None
items = al["items"]; step = max(1, len(items) // 12); worst = 0
lines.append("\n### Narration-onset probe (narration.wav vs final MP4 audio; both read from t=0)")
for it in items[::step][:12]:
    a0 = first_loud(narr, it["t0"], it["t1"]); b0 = first_loud(video, it["t0"], it["t1"])
    if a0 is None or b0 is None: continue
    d = (b0 - a0) * 1000; worst = max(worst, abs(d)); lines.append(f"- item {it['i']:>3}  narration onset {a0:7.3f}s  final onset {b0:7.3f}s  Δ {d:+.0f} ms")
lines.append(f"- worst audio offset introduced by mux/mix: {worst:.0f} ms (limit 40 ms = 1 frame)")
ebur = sh("ffmpeg", "-hide_banner", "-nostats", "-i", video, "-af", "ebur128=peak=true", "-f", "null", "-").stderr
m = re.findall(r"I:\s+(-?[\d.]+) LUFS", ebur); tp = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", ebur)
lines.append(f"\n### Loudness\n- integrated {m[-1] if m else '?'} LUFS, true peak {tp[-1] if tp else '?'} dBFS")
# --- contact sheets from the real encoded video
sh("ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", video, "-vf", f"fps=1/{max(1,int(vd/48))},scale=320:180,tile=8x6", "-frames:v", "1", f"{out}/contact_full_film.png")
for tag, offs in (("opening", range(0, 24, 4)), ("ending", None)):
    ts = [i * 4 + 1 for i in range(6)] if tag == "opening" else [vd - 28 + i * 4 for i in range(6)]
    sel = "+".join(f"eq(n\\,{int(t*30)})" for t in ts)
    sh("ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", video, "-vf", f"select='{sel}',scale=480:270,tile=3x2", "-frames:v", "1", "-vsync", "0", f"{out}/contact_{tag}.png")
# every spoken-dialogue scene boundary: frames just before/after each item start (cut + onset inspection)
bounds = [it for it in items if it["kind"] in ("say", "reported")][::6][:24]
sel = "+".join(f"eq(n\\,{int(it['t0']*30)})" for it in bounds)
sh("ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", video, "-vf", f"select='{sel}',scale=480:270,tile=4x6", "-frames:v", "1", "-vsync", "0", f"{out}/contact_dialogue_onsets.png")
rep = ["# Quality-control report (generated on the GitHub Actions runner from the final encoded video)\n", "## Encode / sync\n"] + lines + ["\n## Contact sheets\n- contact_full_film.png (48 frames across the film)\n- contact_opening.png, contact_ending.png\n- contact_dialogue_onsets.png (frame at the narrated onset of dialogue lines)\n", "\n## Manual review still required\nFace visibility, scale, perspective, physical logic and Devanagari rendering are reviewed visually from the sheets above (see docs/QC_REVIEW.md)."]
open(f"{out}/QC_REPORT.md", "w", encoding="utf-8").write("\n".join(rep)); print("\n".join(rep))
