import React from "react";
import { AbsoluteFill } from "remotion";
import { EpisodeFrame } from "../engine/Episode";
import { compile } from "../engine/timeline";
import type { Action, RoleSlot, Story } from "../engine/types";
import { STORY_BY_KEY } from "../engine/stories";
import { FONT } from "../engine/fonts";
import "./segments"; // registers the film's recurring-character look patches
import { makeBada, registerScene } from "./scenes";

// ═════════════════════════════════════════════════════════════════════════
//  Three original YouTube thumbnail illustrations (1280×720). Purpose-staged shots (not film frames) in the same
//  Indian engine style, with large drawn elements (bell, numeral, glow) and Devanagari typography.
//  No spoilers: nothing about Nathua's fate, the confession, or the ending is shown.
// ═════════════════════════════════════════════════════════════════════════
const mk = (key: string, scene: ReturnType<typeof makeBada>, roles: RoleSlot[], beats: Action[]) => {
  registerScene(scene);
  const story: Story = { key, title: key, en: key, scene: scene.id, logline: key, roles, beats: [{ t: "fx", kind: "mood", mode: "dread", level: 0.9 }, ...beats], genre: "horror" };
  STORY_BY_KEY[key] = story;
  return compile(key, 7);
};
const night = (id: string, extra: Partial<Parameters<typeof makeBada>[0]> = {}) => makeBada({ id, tod: "night", rope: "sway", swayFrom: 0, bell: "ring", ringAt: [10, 60, 110], ghostPad: true, ...extra });

const t1 = mk("thumb-1", night("th-bada-1"), [{ id: "mohan", pool: ["up_kisan"], spot: "mid", props: ["lantern"] }], [{ t: "par", actions: [{ t: "emote", who: "mohan", emo: "terrified" }, { t: "look", who: "mohan", at: "last", dur: 120 }] }, { t: "wait", frames: 120 }]);
const t2 = mk("thumb-2", night("th-bada-2", { bell: "none", rope: "up" }), [{ id: "mohan", pool: ["up_kisan"], spot: "mid" }, { id: "amma", pool: ["gaon_grihini"], spot: "tied", props: ["lantern"] }], [{ t: "par", actions: [{ t: "walk", who: "amma", to: { near: "mohan", gap: 150 } }, { t: "emote", who: "mohan", emo: "shock" }] }, { t: "strike", who: "amma", target: "mohan", kind: "grab" }, { t: "emote", who: "amma", emo: "terrified" }, { t: "wait", frames: 100 }]);
const t3 = mk("thumb-3", night("th-bada-3", { rope: "sway", bell: "ring" }), [{ id: "mohan", pool: ["up_kisan"], spot: "gate", props: ["lantern"] }], [{ t: "emote", who: "mohan", emo: "worried" }, { t: "wait", frames: 140 }]);

const Frame: React.FC<{ tl: typeof t1; f: number; scale: number; ox: string; dx?: number; dy?: number }> = ({ tl, f, scale, ox, dx = 0, dy = 0 }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: ox, transform: `scale(${(1280 / 1920) * scale}) translate(${dx}px, ${dy}px)` }}>
    <EpisodeFrame tl={tl} f={f} handheld={0} bubbles={false} boil={false} grain={false} debug={false} v2 captions={false} />
  </div>
);

const Headline: React.FC<{ lines: { t: string; size: number; color: string }[]; style: React.CSSProperties }> = ({ lines, style }) => (
  <div style={{ position: "absolute", fontFamily: FONT, fontWeight: 700, lineHeight: 1.12, ...style }}>
    {lines.map((l, i) => (
      <div key={i} style={{ fontSize: l.size, color: l.color, WebkitTextStroke: "10px #1a1020", paintOrder: "stroke fill", textShadow: "0 8px 0 #1a1020, 0 0 36px rgba(255,150,40,0.45)" }}>{l.t}</div>
    ))}
  </div>
);

const BrassBell: React.FC<{ size: number; style: React.CSSProperties; glow?: boolean }> = ({ size, style, glow }) => (
  <svg width={size} height={size * 1.15} viewBox="-200 -230 400 460" style={{ position: "absolute", filter: glow ? "drop-shadow(0 0 40px rgba(255,190,70,0.9))" : undefined, ...style }}>
    <path d="M 0,-210 V -150" stroke="#1a1020" strokeWidth={16} strokeLinecap="round" />
    <circle cy={-214} r={18} fill="none" stroke="#1a1020" strokeWidth={12} />
    <path d="M -120,150 Q -132,-20 -40,-130 Q 0,-150 40,-130 Q 132,-20 120,150 Z" fill="#f0b73e" stroke="#1a1020" strokeWidth={14} strokeLinejoin="round" />
    <path d="M -86,110 Q -96,-10 -36,-96" stroke="#fff4c0" strokeWidth={16} fill="none" strokeLinecap="round" opacity={0.85} />
    <ellipse cx={0} cy={158} rx={120} ry={16} fill="#a56d1c" stroke="#1a1020" strokeWidth={10} />
    <circle cy={178} r={22} fill="#a56d1c" stroke="#1a1020" strokeWidth={9} />
  </svg>
);

const Vignette: React.FC = () => <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 48%, rgba(8,4,16,0.72) 100%)" }} />;

/** 1 · close-up: Mohan's terrified face, lantern glow, brass bell, the numeral hook */
export const Thumb1: React.FC = () => (
  <AbsoluteFill style={{ background: "#0b0a14", overflow: "hidden" }}>
    <Frame tl={t1} f={100} scale={2.15} ox="40% 62%" dx={-210} dy={-40} />
    <Vignette />
    <BrassBell size={300} glow style={{ right: 70, top: 300, transform: "rotate(14deg)" }} />
    <Headline style={{ right: 40, top: 26, textAlign: "right" }} lines={[{ t: "21वीं घंटी", size: 150, color: "#ffd45a" }, { t: "कौन बजाता था?", size: 84, color: "#ffffff" }]} />
  </AbsoluteFill>
);

/** 2 · two-character conflict: Amma silences Mohan; a dead father's voice from the dark */
export const Thumb2: React.FC = () => (
  <AbsoluteFill style={{ background: "#0b0a14", overflow: "hidden" }}>
    <Frame tl={t2} f={110} scale={1.75} ox="42% 66%" dx={-160} dy={-60} />
    <Vignette />
    <div style={{ position: "absolute", right: 36, top: 40, fontFamily: FONT, fontWeight: 600, fontSize: 50, color: "#e6ebf1", textShadow: "0 4px 0 #0b1030", background: "rgba(8,12,34,0.7)", border: "3px solid rgba(200,212,230,0.55)", borderRadius: 30, padding: "10px 30px", transform: "rotate(2deg)" }}>“बेटा, दरवाज़ा खोल ना…”</div>
    <Headline style={{ right: 36, bottom: 30, textAlign: "right" }} lines={[{ t: "मरे पिताजी की", size: 82, color: "#ffffff" }, { t: "आवाज़ थी वो!", size: 112, color: "#ff5a4a" }]} />
  </AbsoluteFill>
);

/** 3 · environment & mystery: twenty buffaloes, twenty-one stakes, one bell ringing by itself */
export const Thumb3: React.FC = () => (
  <AbsoluteFill style={{ background: "#0b0a14", overflow: "hidden" }}>
    <Frame tl={t3} f={96} scale={1.06} ox="50% 60%" dx={0} dy={-10} />
    <Vignette />
    <div style={{ position: "absolute", left: 48, top: 20, fontFamily: FONT, fontWeight: 700, fontSize: 70, color: "#fff", WebkitTextStroke: "9px #1a1020", paintOrder: "stroke fill", textShadow: "0 7px 0 #1a1020" }}>बीस भैंसें…</div>
    <div style={{ position: "absolute", right: 38, top: 0, fontFamily: FONT, fontWeight: 700, fontSize: 250, lineHeight: 1.0, color: "#ffd45a", WebkitTextStroke: "14px #1a1020", paintOrder: "stroke fill", textShadow: "0 10px 0 #1a1020, 0 0 60px rgba(255,170,40,0.8)" }}>21</div>
    <div style={{ position: "absolute", right: 46, top: 250, fontFamily: FONT, fontWeight: 700, fontSize: 76, color: "#ffffff", WebkitTextStroke: "9px #1a1020", paintOrder: "stroke fill", textShadow: "0 7px 0 #1a1020" }}>घंटियाँ!</div>
  </AbsoluteFill>
);
