import React from "react";
import type { Rect, SceneCtx } from "./types";
import type { Timeline } from "./timeline";
import { bubbleWindow, type ActorFrame, type FrameData } from "./perform";
import { bubbleSize, BUBBLE_FONT_PX, NAME_PX, type PlacedBubble } from "./bubbles";
import { faceRegion, headBox, type FaceRegion } from "./face";
import { FrontPass, WorldPass } from "./compose";
import { callGeo, callSessionOf, panelActors, panelCam, sharedCallCam, type CallGeo, type CallSession, type PanelCam, type PanelGeo, type DividerStyle } from "./call";
import { W, H } from "./consts";
import { lerp } from "./math";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  CALL COMPOSITOR (production). Pure builder (`buildCall`) + pure-SVG renderer (`CallScene`) used by EpisodeFrame, the Studio preview,
//  the QA suite and the exporter. Both panels are rendered from the SAME frame number; each panel runs the full world pass of its own
//  scene (haze, light, face-safe FX, foreground) with its own SVG-id prefix, its own camera and its own focus.
// ═════════════════════════════════════════════════════════════════════════════════════════
export interface PanelBuild {
  p: PanelGeo;
  actors: ActorFrame[];
  faces: FaceRegion[];
  cam: PanelCam;
  ctx: SceneCtx;
  idp: string;
  fw: Record<string, number>;
}
export interface CallBuild {
  session: CallSession;
  geo: CallGeo;
  panels: PanelBuild[];
  bubbles: PlacedBubble[];
  /** screen-space head boxes of every participant (for bubble placement + QA) */
  heads: { id: string; panel: "a" | "b"; box: Rect }[];
}

const toScreen = (b: PanelBuild, x: number, y: number) => ({ x: b.p.rect.x + b.p.rect.w / 2 + (x - b.cam.cx) * b.cam.z, y: b.p.rect.y + b.p.rect.h / 2 + (y - b.cam.cy) * b.cam.z });
export const panelTransform = (b: { p: PanelGeo; cam: PanelCam }) => `translate(${b.p.rect.w / 2} ${b.p.rect.h / 2}) scale(${b.cam.z}) translate(${-b.cam.cx} ${-b.cam.cy})`;

const hit = (a: Rect, b: Rect, pad = 0) => a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;

/** shared-location call layouts need only a camera; split-family layouts return a full panel build */
export function sharedCamOf(tl: Timeline, fd: FrameData, f: number): PanelCam | null {
  const s = callSessionOf(tl);
  if (!s) return null;
  const open = f >= s.f0 - 2 && f <= s.closeEnd;
  if (!open) return null;
  return sharedCallCam(tl, s, f, fd.actors, shared(s, f));
}
import { layoutAt, isSharedLayout, type CallLayoutKind } from "./call";
function shared(s: CallSession, f: number): CallLayoutKind {
  return layoutAt(s, f).kind;
}
export function isSharedAt(tl: Timeline, f: number): boolean {
  const s = callSessionOf(tl);
  return !!s && f >= s.f0 && f <= s.closeEnd && isSharedLayout(layoutAt(s, f).kind);
}

export function buildCall(tl: Timeline, fd: FrameData, f: number, primaryCam: PanelCam): CallBuild | null {
  const s = callSessionOf(tl);
  if (!s) return null;
  const geo = callGeo(tl, s, f);
  if (!geo) return null;
  const panels: PanelBuild[] = geo.panels.map((p) => {
    const actors = panelActors(tl, s, p.key, fd.actors);
    const faces = actors.map((a) => faceRegion(tl, a, f));
    const side: "a" | "b" | "solo" = geo.kind === "pip" || geo.kind === "video" ? "solo" : p.key;
    let cam = panelCam(tl, actors, f, p.rect, side, p.emph);
    if (p.key === "a" && geo.open < 1 && p.scene.id === tl.scene.id) {
      const u = geo.open;
      cam = { cx: lerp(primaryCam.cx, cam.cx, u), cy: lerp(primaryCam.cy, cam.cy, u), z: lerp(primaryCam.z, cam.z, u) };
    }
    const ctx: SceneCtx = p.scene.id === tl.scene.id ? fd.ctx : { f, doorOpen: 0, blackout: 0, candle: 0, flash: 0 };
    // per-panel focus: the participant is sharp (the DoF blur only ever touches the background plate); other panels never influence it
    const fw: Record<string, number> = {};
    for (const a of actors) fw[a.id] = 1;
    return { p, actors, faces, cam, ctx, idp: `p${p.key}-`, fw };
  });
  // painter order: PIP inset on top
  panels.sort((x, y) => x.p.z - y.p.z);
  const heads: CallBuild["heads"] = [];
  for (const b of panels)
    for (const r of b.faces) {
      const hb = headBox(r);
      const a = toScreen(b, hb.x0, hb.y0);
      const c = toScreen(b, hb.x1, hb.y1);
      heads.push({ id: r.id, panel: b.p.key, box: { x: a.x, y: a.y, w: c.x - a.x, h: c.y - a.y } });
    }
  // chrome that bubbles must avoid: panel name tags, call UI, device controls
  const chrome: Rect[] = [];
  for (const b of panels) {
    const r = b.p.rect;
    chrome.push({ x: r.x, y: r.y, w: Math.min(r.w, 520), h: 78 });
    if (b.p.frame === "device") chrome.push({ x: r.x, y: r.y + r.h - 150, w: r.w, h: 150 });
  }
  // speech bubbles — placed INSIDE the speaker's own panel (never over the divider or the other person's panel), outside every head box
  const bubbles: PlacedBubble[] = [];
  for (const l of fd.lines) {
    const who = tl.cast.find((c) => c.id === l.who);
    if (!who) continue;
    const pb = panels.find((b) => b.actors.some((a) => a.id === l.who));
    if (!pb) continue;
    const own = heads.find((h) => h.id === l.who)!;
    // an inset speaker speaks "into" the main panel's free corner
    const region: Rect = pb.p.frame === "inset" ? { x: 40, y: pb.p.rect.y + pb.p.rect.h + 18, w: W - 80, h: 400 } : pb.p.rect;
    const m = 22;
    const nm = tl.names[l.who];
    const maxT = Math.max(260, Math.min(560, region.w - 2 * m - 90));
    const box = bubbleSize(l.text, nm, maxT);
    const hx = own.box.x + own.box.w / 2;
    const cands: { x: number; y: number; side: PlacedBubble["tail"]["side"] }[] = [];
    // above the head, centred
    cands.push({ x: hx - box.w / 2, y: own.box.y - 30 - box.h, side: "bottom" });
    // beside the head (inner side first = towards the divider, then outer)
    const innerRight = pb.p.key === "a";
    const sideX = (right: boolean) => (right ? own.box.x + own.box.w + 34 : own.box.x - 34 - box.w);
    for (const right of innerRight ? [true, false] : [false, true]) cands.push({ x: sideX(right), y: own.box.y + 6, side: right ? "left" : "right" });
    // bottom of the panel over the torso (below hands / phone)
    cands.push({ x: region.x + (region.w - box.w) / 2, y: region.y + region.h - box.h - 130, side: "bottom" });
    cands.push({ x: region.x + m, y: region.y + 96, side: "left" });
    cands.push({ x: region.x + region.w - box.w - m, y: region.y + 96, side: "right" });
    const bad = (c: { x: number; y: number }) => {
      const r: Rect = { x: c.x, y: c.y, w: box.w, h: box.h };
      if (r.x < region.x + m || r.y < region.y + m || r.x + r.w > region.x + region.w - m || r.y + r.h > region.y + region.h - m) return true;
      for (const h of heads) if (hit(r, h.box, 16)) return true;
      for (const c2 of chrome) if (hit(r, c2, 6)) return true;
      for (const o of bubbles) if (hit(r, o, 12)) return true;
      return false;
    };
    const pick = cands.find((c) => !bad(c)) ?? cands[cands.length - 2];
    const bx = Math.max(region.x + m, Math.min(pick.x, region.x + region.w - box.w - m));
    const by = Math.max(region.y + m, Math.min(pick.y, region.y + region.h - box.h - m));
    const hy = own.box.y + own.box.h * 0.4;
    const below = by > own.box.y + own.box.h * 0.8; // bubble sits under the head → short upward tail that stops at the chin, never reaching the face
    const tail =
      below
        ? { bx: Math.max(bx + 40, Math.min(hx, bx + box.w - 40)), by: by, tx: Math.max(bx + 30, Math.min(hx, bx + box.w - 30)), ty: Math.max(own.box.y + own.box.h + 4, by - 90), side: "top" as const }
        : pick.side === "bottom"
        ? { bx: Math.max(bx + 40, Math.min(hx, bx + box.w - 40)), by: by + box.h, tx: Math.max(bx + 30, Math.min(hx, bx + box.w - 30)), ty: Math.min(own.box.y + 6, by + box.h + 70), side: "bottom" as const }
        : pick.side === "left"
          ? { bx: bx, by: by + Math.min(box.h - 30, 60), tx: own.box.x + own.box.w + 4, ty: hy, side: "left" as const }
          : { bx: bx + box.w, by: by + Math.min(box.h - 30, 60), tx: own.box.x - 4, ty: hy, side: "right" as const };
    bubbles.push({ lineId: l.id, who: l.who, x: bx, y: by, w: box.w, h: box.h, lines: box.lines, tail });
  }
  return { session: s, geo, panels, bubbles, heads };
}

// ───────────────────────── dividers ─────────────────────────
const Divider: React.FC<{ rect: Rect; style: DividerStyle; f: number; vertical: boolean }> = ({ rect: r, style, f, vertical }) => {
  if (r.w <= 0.5 || r.h <= 0.5) return null;
  const ink = "#2b1d33";
  if (style === "none" || !vertical)
    return (
      <g>
        <rect {...r} fill={ink} />
        <rect x={vertical ? r.x + r.w / 2 - 1 : r.x} y={vertical ? r.y : r.y + r.h / 2 - 1} width={vertical ? 2 : r.w} height={vertical ? r.h : 2} fill="#e3a83b" opacity={0.85} />
      </g>
    );
  const cx = r.x + r.w / 2;
  if (style === "wall") {
    const rows = Math.ceil(r.h / 54);
    return (
      <g>
        <rect {...r} fill="#6a4034" />
        {Array.from({ length: rows }).map((_, i) => (
          <g key={i}>
            <line x1={r.x} x2={r.x + r.w} y1={r.y + i * 54} y2={r.y + i * 54} stroke="#3c2420" strokeWidth={3} />
            <line x1={r.x + (i % 2 ? r.w * 0.3 : r.w * 0.68)} x2={r.x + (i % 2 ? r.w * 0.3 : r.w * 0.68)} y1={r.y + i * 54} y2={r.y + i * 54 + 54} stroke="#3c2420" strokeWidth={3} />
          </g>
        ))}
        <rect x={r.x} y={r.y} width={5} height={r.h} fill="#fff3df" opacity={0.18} />
        <rect x={r.x + r.w - 5} y={r.y} width={5} height={r.h} fill="#000" opacity={0.22} />
      </g>
    );
  }
  if (style === "rain") {
    const n = 20;
    return (
      <g>
        <rect {...r} fill="#1d2c44" />
        <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="#7fa6c4" opacity={0.18} />
        {Array.from({ length: n }).map((_, i) => {
          const y = ((f * (16 + (i % 5) * 4) + i * 131) % (H + 120)) - 60;
          const x = r.x + 4 + ((i * 37) % Math.max(1, r.w - 8));
          return <line key={i} x1={x} y1={y} x2={x - 6} y2={y + 54} stroke="#dbeaf4" strokeWidth={2.4} strokeLinecap="round" opacity={0.7} />;
        })}
        <rect x={r.x} y={r.y} width={3} height={r.h} fill="#dbeaf4" opacity={0.5} />
        <rect x={r.x + r.w - 3} y={r.y} width={3} height={r.h} fill="#dbeaf4" opacity={0.5} />
      </g>
    );
  }
  if (style === "rail") {
    const off = (f * 3.2) % 64;
    return (
      <g>
        <rect {...r} fill="#2d2630" />
        {Array.from({ length: Math.ceil(r.h / 64) + 2 }).map((_, i) => (
          <rect key={i} x={r.x + 4} y={r.y + i * 64 - off - 64} width={r.w - 8} height={14} rx={3} fill="#6b4a36" stroke="#1c1620" strokeWidth={2} />
        ))}
        <rect x={r.x + 11} y={r.y} width={9} height={r.h} fill="#aeb6bd" stroke="#1c1620" strokeWidth={2} />
        <rect x={r.x + r.w - 20} y={r.y} width={9} height={r.h} fill="#aeb6bd" stroke="#1c1620" strokeWidth={2} />
      </g>
    );
  }
  if (style === "door" || style === "window") {
    return (
      <g>
        <rect {...r} fill={style === "door" ? "#5a3b27" : "#3b4658"} />
        <rect x={r.x + 6} y={r.y} width={r.w - 12} height={r.h} fill={style === "door" ? "#7a5236" : "#a9c7da"} opacity={style === "door" ? 1 : 0.35} />
        {Array.from({ length: 9 }).map((_, i) => (
          <line key={i} x1={r.x + 6} x2={r.x + r.w - 6} y1={r.y + (i + 1) * (r.h / 10)} y2={r.y + (i + 1) * (r.h / 10)} stroke="#2b1d33" strokeWidth={4} />
        ))}
        <line x1={cx} x2={cx} y1={r.y} y2={r.y + r.h} stroke="#2b1d33" strokeWidth={5} />
      </g>
    );
  }
  // city-gap
  return (
    <g>
      <rect {...r} fill="#141024" />
      {Array.from({ length: 30 }).map((_, i) => (
        <rect key={i} x={r.x + 8 + (i % 2) * 22} y={r.y + 20 + i * 34} width={12} height={16} fill="#ffd27a" opacity={0.35 + 0.4 * ((i * 7) % 5) / 5} />
      ))}
    </g>
  );
};

// ───────────────────────── scene ─────────────────────────
export const CallScene: React.FC<{ tl: Timeline; f: number; build: CallBuild; v2: boolean; font: string; boilId?: string | null }> = ({ tl, f, build, v2, font, boilId }) => {
  const { geo, panels, session } = build;
  const devs = geo.panels.some((p) => p.frame === "device");
  const names = (b: PanelBuild) => tl.names[b.p.who[0]] ?? "";
  const answered = f >= session.answer;
  const ended = f >= session.hangup + 4;
  const sec = Math.max(0, Math.floor((f - session.answer) / 30));
  const timer = `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
  return (
    <g>
      <rect width={W} height={H} fill={devs ? "#1b1426" : "#120d1c"} />
      {devs && <rect width={W} height={H} fill="url(#call-bg)" />}
      {panels.map((b) => {
        const r = b.p.rect;
        if (r.w <= 1 || r.h <= 1) return null;
        const scene = b.p.scene;
        const device = b.p.frame === "device";
        const inset = b.p.frame === "inset";
        const rr = device ? 46 : inset ? 22 : 0;
        const clip = `${b.idp}clip`;
        const warm = scene.grade.warm;
        const camT = panelTransform(b);
        return (
          <g key={b.p.key}>
            {device && <rect x={r.x - 18} y={r.y - 18} width={r.w + 36} height={r.h + 36} rx={64} fill="#0d0a14" stroke="#4a3f5c" strokeWidth={4} />}
            {inset && <rect x={r.x - 6} y={r.y - 6} width={r.w + 12} height={r.h + 12} rx={28} fill="#fffaf0" stroke="#2b1d33" strokeWidth={4} />}
            <defs>
              <clipPath id={clip}>
                <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={rr} />
              </clipPath>
              <radialGradient id={`${b.idp}vig`} cx="0.47" cy="0.45" r="0.78">
                <stop offset="0" stopColor={warm} stopOpacity={0.5} />
                <stop offset="0.55" stopColor="#2b1834" stopOpacity={0} />
                <stop offset="1" stopColor="#2b1834" stopOpacity={Math.min(0.6, scene.grade.dark * 1.5)} />
              </radialGradient>
            </defs>
            <g clipPath={`url(#${clip})`}>
              <svg x={r.x} y={r.y} width={r.w} height={r.h} viewBox={`0 0 ${r.w} ${r.h}`}>
                <rect width={r.w} height={r.h} fill="#120d1c" />
                <g transform={camT}>
                  <WorldPass tl={tl} scene={scene} f={f} ctx={b.ctx} actors={b.actors} faces={b.faces} idp={b.idp} fw={b.fw} zoom={b.cam.z} v2={v2} boilId={boilId} />
                </g>
                <FrontPass scene={scene} ctx={b.ctx} faces={b.faces} idp={b.idp} frontTransform={camT} worldToScreen={camT} />
                <rect width={r.w} height={r.h} fill={`url(#${b.idp}vig)`} />
                {/* speaker emphasis: the listener's panel is only very slightly dimmed, never cropped or hidden */}
                <rect width={r.w} height={r.h} fill="#120d1c" opacity={0.1 * (1 - b.p.emph) * (geo.speaker ? 1 : 0.3)} />
              </svg>
              {b.p.emph > 0.02 && geo.kind !== "pip" && <rect x={r.x + 4} y={r.y + 4} width={r.w - 8} height={r.h - 8} rx={Math.max(0, rr - 4)} fill="none" stroke="#e3a83b" strokeWidth={7} opacity={0.85 * b.p.emph} />}
            </g>
            {/* name + place tag (top-left, outside every face box) */}
            {r.w > 200 && (
              <g>
                <rect x={r.x + 18} y={r.y + 16} width={Math.min(r.w - 36, 330)} height={46} rx={14} fill="rgba(43,29,51,0.82)" />
                <text x={r.x + 34} y={r.y + 47} fontFamily={font} fontWeight={700} fontSize={25} fill="#fff3df">
                  {names(b)}
                  <tspan fill="#e3a83b" fontWeight={600} fontSize={20}>{`  ·  ${scene.name}`}</tspan>
                </text>
              </g>
            )}
            {/* call state chip */}
            {r.w > 300 && geo.kind !== "pip" && (
              <g>
                {(() => {
                  const recv = b.p.key !== session.caller;
                  const label = ended ? "कॉल समाप्त" : !answered && recv ? "कॉल आ रही है…" : !answered ? "घंटी बज रही है…" : timer;
                  const col = ended ? "#d9503f" : !answered ? "#e3a83b" : "#4f8a4a";
                  const pulse = !answered && !ended ? 0.5 + 0.5 * Math.sin(f * 0.5) : 1;
                  return (
                    <g opacity={1}>
                      <rect x={r.x + r.w - 214} y={r.y + 16} width={196} height={46} rx={23} fill="rgba(43,29,51,0.82)" />
                      <circle cx={r.x + r.w - 190} cy={r.y + 39} r={8} fill={col} opacity={pulse} />
                      <text x={r.x + r.w - 172} y={r.y + 47} fontFamily={font} fontWeight={700} fontSize={22} fill="#fff3df">{label}</text>
                    </g>
                  );
                })()}
              </g>
            )}
            {device && (
              <g>
                <rect x={r.x + r.w / 2 - 70} y={r.y - 10} width={140} height={22} rx={11} fill="#0d0a14" />
                {[0, 1, 2].map((i) => (
                  <g key={i}>
                    <circle cx={r.x + r.w / 2 + (i - 1) * 110} cy={r.y + r.h - 62} r={32} fill={i === 1 ? "#d9503f" : "rgba(255,255,255,0.22)"} />
                    {i === 1 ? <path d={`M ${r.x + r.w / 2 - 14},${r.y + r.h - 56} q 14,-14 28,0`} stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" /> : <circle cx={r.x + r.w / 2 + (i - 1) * 110} cy={r.y + r.h - 62} r={10} fill="none" stroke="#fff" strokeWidth={4} />}
                  </g>
                ))}
              </g>
            )}
          </g>
        );
      })}
      {geo.divider && <Divider rect={geo.divider.rect} style={geo.divider.style} f={f} vertical={geo.divider.rect.h > geo.divider.rect.w} />}
    </g>
  );
};

export const CallDefs: React.FC = () => (
  <defs>
    <linearGradient id="call-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#2a1f3d" />
      <stop offset="1" stopColor="#14101f" />
    </linearGradient>
  </defs>
);
export { BUBBLE_FONT_PX, NAME_PX, bubbleWindow };
