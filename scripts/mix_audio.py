#!/usr/bin/env python3
"""Mix: narration untouched on the master clock (t=0), music ~29 dB under narration and sidechain-ducked, a few low synthetic SFX.
usage: mix_audio.py narration.wav music.mp3 alignment.json video_seconds out.m4a"""
import json, re, subprocess, sys
narr, music, alp, vdur, out = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4]), sys.argv[5]
al = json.load(open(alp, encoding="utf-8")); T = {it["i"]: it for it in al["items"]}
def lufs(path):
    p = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", p)[-1])
ln, lm = lufs(narr), lufs(music); gain = (ln - 29.0) - lm
print(f"narration {ln:.1f} LUFS, music {lm:.1f} LUFS -> music gain {gain:.1f} dB (target 29 dB under narration)")
# SFX (kept very low): (item, kind)
sfx = [(69, "bell"), (191, "bells"), (207, "bell"), (217, "bell"), (231, "bell"), (72, "rustle")]
fc = ["[0:a]aresample=48000,pan=stereo|c0=c0|c1=c0,asplit=2[n1][n2]",
      f"[1:a]aresample=48000,aformat=channel_layouts=stereo,aloop=loop=-1:size=2000000000,atrim=0:{vdur:.3f},volume={gain:.2f}dB,afade=t=in:d=3,afade=t=out:st={vdur-6:.2f}:d=6[m]",
      "[m][n2]sidechaincompress=threshold=0.02:ratio=9:attack=20:release=700:makeup=1[md]",
      f"anoisesrc=color=brown:amplitude=0.5:sample_rate=48000:duration={vdur:.3f},lowpass=f=420,volume={ln-46-(-20):.1f}dB,aformat=channel_layouts=stereo[wind]"]
lab = ["[n1]", "[md]", "[wind]"]
for k, (i, kind) in enumerate(sfx):
    t = T[i]["t0"]
    if kind == "bell": e = "0.5*exp(-2.4*t)*(sin(2*PI*1180*t)+0.55*sin(2*PI*2410*t)+0.25*sin(2*PI*3550*t))"; d = 3
    elif kind == "bells": e = "0.35*exp(-1.1*t)*(sin(2*PI*1180*t)+sin(2*PI*1320*t)+sin(2*PI*1010*t)+0.5*sin(2*PI*2410*t))*(0.6+0.4*sin(2*PI*5*t))"; d = 5
    else: e = "0.0"; d = 0
    if not d: continue
    fc.append(f"aevalsrc='{e}':d={d}:s=48000,aformat=channel_layouts=stereo,volume={ln-34+20:.1f}dB,adelay={int(t*1000)}:all=1[s{k}]"); lab.append(f"[s{k}]")
fc.append("".join(lab) + f"amix=inputs={len(lab)}:normalize=0:duration=longest,apad=whole_dur={vdur:.3f},atrim=0:{vdur:.3f},alimiter=limit=0.95[out]")
subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", narr, "-i", music, "-filter_complex", ";".join(fc).replace("[n3]", ""), "-map", "[out]", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", out], check=True)
print("mixed ->", out)
