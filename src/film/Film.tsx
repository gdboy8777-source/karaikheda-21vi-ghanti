import React, { useMemo } from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { loadFont as loadKalam } from "@remotion/google-fonts/Kalam";
import { EpisodeView } from "../engine/Episode";
import { compile } from "../engine/timeline";
import type { Timeline } from "../engine/timeline";
import { FPS } from "../engine/consts";
import { FONT } from "../engine/fonts";
import alignmentJson from "../../data/timing/alignment.json";
import { ITEM, POS, SEGS, buildStory } from "./segments";
import type { Alignment, Seg } from "./segments";

const { fontFamily: HAND } = loadKalam("normal", { weights: ["400"], subsets: ["devanagari", "latin"] });
export const AL = alignmentJson as unknown as Alignment;
export const TAIL = 36; // frames of picture after the last spoken word (fade-out only; audio is never padded or moved)
export const TOTAL = Math.ceil(AL.meta.durationSec * FPS) + TAIL;

/** frame at which each segment starts: inside the pause before its first item, so cuts never land on a spoken syllable */
export function segStarts(): number[] {
  return SEGS.map((s, k) => {
    if (k === 0) return 0;
    const prev = AL.items[POS(AL, s.a) - 1];
    const cur = AL.items[POS(AL, s.a)];
    const t = Math.min(cur.t0 - 0.5, (prev.t1 + cur.t0) / 2);
    return Math.max(Math.round(t * FPS), Math.round(prev.t1 * FPS) + 1);
  });
}
const STARTS = segStarts();
const ENDS = SEGS.map((_, k) => (k + 1 < SEGS.length ? STARTS[k + 1] : TOTAL));

export interface Built { seg: Seg; tl: Timeline; start: number; end: number; items: Alignment["items"] }
const cache = new Map<number, Built>();
export function getSeg(k: number): Built {
  let b = cache.get(k);
  if (!b) {
    const seg = SEGS[k];
    const { story, cues } = buildStory(seg, AL, STARTS[k]);
    const dur = ENDS[k] - STARTS[k];
    const tl = compile(story.key, 7, { audio: { cues, durationFrames: dur } });
    tl.duration = Math.min(tl.duration, dur); // picture of a segment ends exactly where the next one starts (fade-out inside the pause)
    b = { seg, tl, start: STARTS[k], end: ENDS[k], items: AL.items.slice(POS(AL, seg.a), POS(AL, seg.b) + 1) };
    cache.set(k, b);
  }
  return b;
}

// ───────────────────── film-level overlays (never used for ordinary narration) ─────────────────────
const sec = (t: number, start: number) => Math.round(t * FPS) - start;

const VoiceCaption: React.FC<{ text: string; kind: string; f0: number; f1: number }> = ({ text, kind, f0, f1 }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [f0, f0 + 8, f1 - 8, f1], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (o <= 0) return null;
  const ghost = kind === "unseen";
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 70, display: "flex", justifyContent: "center", opacity: o, pointerEvents: "none" }}>
      <div style={{
        fontFamily: FONT, fontWeight: 600, fontSize: ghost ? 54 : 42, letterSpacing: ghost ? 2 : 0, fontStyle: ghost ? "normal" : "italic",
        color: ghost ? "#dfe6ee" : "#fff3df", textShadow: ghost ? "0 3px 0 #0b1030" : "0 2px 0 #2b1d33",
        background: ghost ? "rgba(8,12,34,0.55)" : "rgba(43,29,51,0.55)", padding: "10px 34px", borderRadius: 26, border: ghost ? "2px solid rgba(190,205,225,0.4)" : "2px dashed rgba(255,243,223,0.6)",
        transform: `translateY(${Math.sin(f / 7) * (ghost ? 2 : 0)}px)`,
      }}>
        {ghost ? "🔔 " : "💭 "}{text}
      </div>
    </div>
  );
};

const Flashback: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <AbsoluteFill style={{ background: "rgba(190,150,100,0.12)", mixBlendMode: "multiply" }} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(60,30,10,0.3) 100%)" }} />
  </AbsoluteFill>
);

const Bell: React.FC<{ mud: number; name: number }> = ({ mud, name }) => (
  <svg width={720} height={720} viewBox="-200 -230 400 460">
    <ellipse cx={0} cy={196} rx={150} ry={22} fill="rgba(0,0,0,0.45)" />
    <path d="M 0,-210 V -150" stroke="#2b1d33" strokeWidth={14} strokeLinecap="round" />
    <circle cy={-214} r={16} fill="none" stroke="#2b1d33" strokeWidth={10} />
    <path d="M -120,150 Q -132,-20 -40,-130 Q 0,-150 40,-130 Q 132,-20 120,150 Z" fill="#d9a63b" stroke="#2b1d33" strokeWidth={10} strokeLinejoin="round" />
    <path d="M -86,110 Q -96,-10 -36,-96" stroke="#fff1b0" strokeWidth={14} fill="none" strokeLinecap="round" opacity={0.7} />
    <path d="M -120,150 H 120" stroke="#2b1d33" strokeWidth={10} />
    <ellipse cx={0} cy={158} rx={120} ry={16} fill="#8a5a18" stroke="#2b1d33" strokeWidth={8} />
    <circle cy={176} r={20} fill="#8a5a18" stroke="#2b1d33" strokeWidth={7} />
    <path d="M -70,40 H 70 M -78,70 H 78" stroke="#8a5a18" strokeWidth={6} opacity={0.6} />
    <text x={0} y={30} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={64} fill="#5a3a10" stroke="#fff1b0" strokeWidth={1.2} opacity={name}>नथुआ</text>
    <g opacity={mud}>
      <path d="M -122,150 Q -134,-20 -42,-132 Q 0,-152 42,-132 Q 134,-20 122,150 Z" fill="#5a3f27" stroke="#2b1d33" strokeWidth={6} />
      {Array.from({ length: 16 }).map((_, i) => <circle key={i} cx={-80 + ((i * 53) % 160)} cy={-90 + ((i * 37) % 230)} r={8 + (i % 4) * 5} fill="#6e4d2f" />)}
    </g>
  </svg>
);

const BellInsert: React.FC<{ f0: number; fWipe0: number; fWipe1: number; f1: number }> = ({ f0, fWipe0, fWipe1, f1 }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [f0, f0 + 10, f1 - 8, f1], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (o <= 0) return null;
  const mud = interpolate(f, [fWipe0, fWipe1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const name = interpolate(f, [fWipe1 - 10, fWipe1 + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: o, background: "radial-gradient(ellipse at 50% 48%, #5a4026 0%, #20150c 70%, #0c0805 100%)", alignItems: "center", justifyContent: "center" }}>
      <div style={{ transform: `scale(${1 + (f - f0) * 0.0006}) rotate(${Math.sin(f / 22) * 1.2}deg)` }}><Bell mud={mud} name={name} /></div>
    </AbsoluteFill>
  );
};

const DiaryInsert: React.FC<{ text: string; f0: number; f1: number }> = ({ text, f0, f1 }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [f0 - 4, f0 + 10, f1 - 10, f1 + 6], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (o <= 0) return null;
  const n = Math.round(interpolate(f, [f0 + 6, f1 - 20], [0, [...text].length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const shown = [...text].slice(0, n).join("");
  return (
    <AbsoluteFill style={{ opacity: o, background: "radial-gradient(ellipse at 50% 50%, #2a2118 0%, #0e0a07 100%)", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 1280, minHeight: 640, background: "linear-gradient(#e9d6a8,#dcc48f)", border: "6px solid #2b1d33", borderRadius: 10, boxShadow: "0 30px 80px rgba(0,0,0,0.6)", padding: "48px 70px", transform: `rotate(-1.2deg)`, backgroundImage: "repeating-linear-gradient(transparent 0 71px, rgba(120,80,40,0.28) 71px 73px)" }}>
        <div style={{ fontFamily: HAND, fontSize: 52, lineHeight: "73px", color: "#2a1a10", letterSpacing: 0.4 }}>{shown}<span style={{ opacity: f % 20 < 10 ? 1 : 0 }}>|</span></div>
      </div>
    </AbsoluteFill>
  );
};

const TitleCard: React.FC<{ title: string; f1: number }> = ({ title, f1 }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 14, f1 - 16, f1], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (o <= 0) return null;
  return (
    <AbsoluteFill style={{ opacity: o, alignItems: "center", justifyContent: "center", background: "radial-gradient(ellipse at 50% 50%, rgba(12,10,28,0.78), rgba(5,4,14,0.96))" }}>
      <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 92, lineHeight: 1.25, textAlign: "center", color: "#ffe9b0", textShadow: "0 0 30px rgba(255,170,60,0.55), 0 6px 0 #2b1d33", padding: "0 140px" }}>{title}</div>
    </AbsoluteFill>
  );
};

const SegView: React.FC<{ k: number }> = ({ k }) => {
  const b = useMemo(() => getSeg(k), [k]);
  const { seg, tl, items } = b;
  return (
    <AbsoluteFill>
      <EpisodeView tl={tl} handheld={seg.handheld ?? 0} bubbles boil={false} grain debug={false} v2 captions={false} />
      {seg.flashback && <Flashback />}
      {items.filter((it) => it.kind === "unseen" || it.kind === "inner").map((it) => (
        <VoiceCaption key={it.i} text={it.text} kind={it.kind} f0={sec(it.t0, b.start)} f1={sec(it.t1, b.start)} />
      ))}
      {seg.id === "s18-the-bell" && (
        <BellInsert f0={sec(ITEM(AL, 145).t0, b.start)} fWipe0={sec(ITEM(AL, 147).t0, b.start)} fWipe1={sec(ITEM(AL, 147).t1, b.start)} f1={sec(ITEM(AL, 148).t1, b.start) + 14} />
      )}
      {seg.id === "s20-diary" && <DiaryInsert text={ITEM(AL, 165).text} f0={sec(ITEM(AL, 165).t0, b.start)} f1={sec(ITEM(AL, 165).t1, b.start)} />}
      {k === 0 && AL.meta.titleSpoken && AL.meta.titleSpan && <TitleCard title="हमारे गाँव में रात को 21वीं घंटी कौन बजाता था?" f1={Math.round(AL.meta.titleSpan[1] * FPS) + 20} />}
    </AbsoluteFill>
  );
};

export const Film: React.FC = () => (
  <AbsoluteFill style={{ background: "#0c0a14" }}>
    {SEGS.map((s, k) => (
      <Sequence key={s.id} from={STARTS[k]} durationInFrames={ENDS[k] - STARTS[k]} name={s.id}>
        <SegView k={k} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
