import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { noise2D } from "@remotion/noise";
import type { Timeline } from "./timeline";
import type { Pt } from "./types";
import { FONT } from "./fonts";
import { layoutBubbles } from "./bubbles";
import { BubbleSvg } from "./BubbleSvg";
import { FPS, H, W } from "./consts";
import { focusWeights } from "./india/v2/cinema2";
import { planFrame } from "./frame";
import { FaceMaskDefs, FrontPass, WorldPass } from "./compose";
import { faceRegions } from "./face";
import { callSessionOf } from "./call";
import { CallDefs, CallScene, buildCall } from "./callCompose";
import { FxScreen, GenreDefs, applyShot, fxStateAt } from "./genre/fxLayer";

export { FPS, H, W };

export type EpisodeProps = {
  tl: Timeline;
  handheld: number;
  bubbles: boolean;
  boil: boolean;
  grain: boolean;
  debug: boolean;
  /** IndiaVisualProfileV2 production cinema (motivated camera + depth of field + atmosphere). Default on. */
  v2?: boolean;
  /** burn-in narration caption (off for the film: subtitles ship as a separate SRT) */
  captions?: boolean;
};

function handheldAt(tl: Timeline, f: number, i: number) {
  const t = f / 30;
  const dx = (noise2D("hx", t * 0.55, 0) * 11 + noise2D("hx2", t * 1.9, 5) * 4.5) * i;
  const dy = (noise2D("hy", t * 0.6, 1) * 9 + noise2D("hy2", t * 2.3, 7) * 3.5) * i;
  const rot = (noise2D("hr", t * 0.45, 2) * 0.55 + noise2D("hr2", t * 1.7, 9) * 0.18) * i;
  const zoom = 1 + (noise2D("hz", t * 0.35, 3) * 0.006 + Math.sin(t * 1.3) * 0.0025) * i;
  let kx = 0;
  let ky = 0;
  let kr = 0;
  for (const e of tl.events) {
    if (e.name !== "thunder" && e.name !== "door-open" && e.name !== "blackout" && e.name !== "rumble" && e.name !== "impact" && e.name !== "scare") continue;
    const hit = f - e.f;
    if (hit >= 0 && hit < 26) {
      const d = Math.exp(-hit / 6) * Math.sin(hit * 1.7) * i;
      kx += d * 14;
      ky += d * 9;
      kr += d * 0.7;
    }
  }
  return { dx: dx + kx, dy: dy + ky, rot: rot + kr, zoom };
}

/**
 * one rendered frame – a pure function of (timeline, frame), so renderer, QA and still-frame inspection all agree.
 * Layer order is owned by compose.tsx (WorldPass / FrontPass); phone calls by callCompose.tsx. See the pass contract there.
 */
export const EpisodeFrame: React.FC<EpisodeProps & { f: number }> = ({ tl, f, handheld, bubbles, boil, grain, debug, v2 = true, captions = true }) => {
  const scene = tl.scene;
  const session = callSessionOf(tl);
  const { fd0, fd, cam0 } = planFrame(tl, f, v2);
  const sh = applyShot(tl, f, cam0, fd);
  const cam = { ...cam0, cx: sh.cx, cy: sh.cy, z: sh.z };
  const fxs = fxStateAt(tl, f);
  const fw = v2 ? focusWeights(tl, f) : null;
  const hd0 = handheldAt(tl, f, handheld);
  const hd = { ...hd0, rot: hd0.rot + sh.rot };
  const z = cam.z * hd.zoom;

  const worldToScreen = (depth: number) => {
    const zd = 1 + (z - 1) * depth;
    const cxd = W / 2 + (cam.cx - W / 2) * depth;
    const cyd = H / 2 + (cam.cy - H / 2) * depth;
    return `translate(${W / 2 + hd.dx} ${H / 2 + hd.dy}) rotate(${hd.rot}) scale(${zd}) translate(${-cxd} ${-cyd})`;
  };
  const project = (pt: Pt): Pt => {
    const r = (hd.rot * Math.PI) / 180;
    const x = (pt.x - cam.cx) * z;
    const y = (pt.y - cam.cy) * z;
    return { x: W / 2 + hd.dx + x * Math.cos(r) - y * Math.sin(r), y: H / 2 + hd.dy + x * Math.sin(r) + y * Math.cos(r) };
  };

  const boilId = `boil-${Math.floor(f / 3) % 3}`;
  const fade = interpolate(f, [0, 10], [0, 1], { extrapolateRight: "clamp" }) * interpolate(f, [tl.duration - 16, tl.duration - 1], [1, 0], { extrapolateLeft: "clamp" });

  const build = v2 && session ? buildCall(tl, fd0, f, cam) : null;
  const faces = faceRegions(tl, fd, f);
  const layout = bubbles && !build ? layoutBubbles(tl, fd, project, z, 30) : null;
  const svgBase: React.CSSProperties = { position: "absolute", left: 0, top: 0 };

  return (
    <AbsoluteFill style={{ background: "#120d1c", overflow: "hidden", fontFamily: FONT }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <defs>
          {[0, 1, 2].map((s) => (
            <filter key={s} id={`boil-${s}`} x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.018 0.022" numOctaves={2} seed={s * 7 + 3} result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale={3.6} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          ))}
          <filter id="grain-f" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={Math.floor(f / 2) % 9} />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
      </svg>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <GenreDefs blurX={sh.blurX} />
      </svg>

      <AbsoluteFill style={{ opacity: fade }}>
        {build ? (
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={svgBase}>
            <CallDefs />
            <CallScene tl={tl} f={f} build={build} v2={v2} font={FONT} boilId={boil ? boilId : null} />
          </svg>
        ) : (
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={svgBase}>
            <g transform={worldToScreen(1)} filter={sh.blurX > 0.2 ? "url(#whip-f)" : undefined}>
              <WorldPass
                tl={tl}
                scene={scene}
                f={f}
                ctx={fd.ctx}
                actors={fd.actors}
                props={fd.props}
                faces={faces}
                idp="m-"
                fw={fw}
                zoom={z}
                v2={v2}
                boilId={boil ? boilId : null}
                fx={{ fd, st: fxs }}
                after={
                  debug ? (
                    <g>
                      {scene.spots.map((s) => (
                        <g key={s.id}>
                          <circle cx={s.x} cy={s.y} r={10} fill={s.kind === "sit" ? "#e3a83b" : "#2f7f7a"} stroke="#fff" strokeWidth={3} />
                          <text x={s.x + 14} y={s.y + 6} fontSize={22} fill="#fff" stroke="#000" strokeWidth={0.8}>
                            {s.id}
                          </text>
                        </g>
                      ))}
                      {scene.blocked.map((r, i) => (
                        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill="rgba(217,80,63,0.15)" stroke="#d9503f" strokeWidth={3} strokeDasharray="10 8" />
                      ))}
                      {(scene.movers ?? []).map((m) => {
                        const p = m.at(f);
                        return <rect key={m.id} x={p.x - m.w / 2} y={p.y - m.d / 2} width={m.w} height={m.d} fill="rgba(227,168,59,0.25)" stroke="#e3a83b" strokeWidth={3} />;
                      })}
                      {fd.actors
                        .filter((a) => a.visible)
                        .map((a) => (
                          <g key={a.id}>
                            <ellipse cx={a.x} cy={a.y} rx={44 * a.s * a.d.w} ry={16 * a.s} fill="rgba(47,127,122,0.4)" stroke="#2f7f7a" strokeWidth={3} />
                            {(["L", "R"] as const).map((S) => (
                              <circle key={S} cx={a.feet[S].wx} cy={a.feet[S].wy} r={6} fill={a.feet[S].planted ? "#4f8a4a" : "#d9503f"} stroke="#fff" strokeWidth={2} />
                            ))}
                          </g>
                        ))}
                      {faces.map((r) => (
                        <g key={"fz" + r.id} transform={r.transform} fill="none" strokeWidth={3}>
                          <ellipse cx={r.face.cx} cy={r.face.cy} rx={r.face.rx} ry={r.face.ry} stroke="#ff3fa4" />
                          <ellipse cx={r.eyes.cx} cy={r.eyes.cy} rx={r.eyes.rx} ry={r.eyes.ry} stroke="#3fd0ff" />
                          <ellipse cx={r.mouth.cx} cy={r.mouth.cy} rx={r.mouth.rx} ry={r.mouth.ry} stroke="#ffe03f" />
                        </g>
                      ))}
                    </g>
                  ) : null
                }
              />
            </g>
            {/* P9 foreground set pieces: own parallax pass, clipped around protected faces (see FrontPass) */}
            <FrontPass scene={scene} ctx={fd.ctx} faces={faces} idp="m-" frontTransform={worldToScreen(1.45)} worldToScreen={worldToScreen(1)} />
          </svg>
        )}

        {!build && <AbsoluteFill style={{ background: `radial-gradient(ellipse at 45% 45%, ${scene.grade.warm} 0%, rgba(0,0,0,0) 55%, rgba(43,24,52,${scene.grade.dark}) 100%)`, mixBlendMode: "multiply" }} />}
        {!build && (
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
            {/* screen FX (rain curtain, lightning, mood grade, scares) — held out of the face; a flash still lights the frame around it */}
            <FaceMaskDefs id="scr-fm" faces={faces} space={worldToScreen(1)} scale={0.85} />
            <g mask="url(#scr-fm)">
              <FxScreen tl={tl} f={f} st={fxs} fd={fd} />
            </g>
          </svg>
        )}
        {grain && (
          <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 0.08, mixBlendMode: "multiply" }}>
            <rect width={W} height={H} filter="url(#grain-f)" />
          </svg>
        )}

        {(layout || build) && (
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0 }}>
            {(build ? build.bubbles : layout!.placed).map((b) => (
              <BubbleSvg key={b.lineId} b={b} tl={tl} f={f} />
            ))}
          </svg>
        )}

        {captions && fd.narr && (
          <div
            style={{
              position: "absolute",
              left: 120,
              right: 120,
              bottom: 46,
              display: "flex",
              justifyContent: "center",
              opacity: interpolate(f, [fd.narr.f0, fd.narr.f0 + 10, fd.narr.f1 - 10, fd.narr.f1], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
              transform: `translateY(${interpolate(f, [fd.narr.f0, fd.narr.f0 + 12], [18, 0], { extrapolateRight: "clamp" })}px)`,
            }}
          >
            <div style={{ background: "rgba(24,16,30,0.82)", color: "#fff3df", border: "3px solid #e3a83b", borderRadius: 18, padding: "12px 30px", fontSize: 36, fontWeight: 600, lineHeight: 1.45, textAlign: "center", maxWidth: 1500 }}>
              <span style={{ color: "#e3a83b", fontWeight: 700, marginRight: 14, fontSize: 26 }}>वर्णन</span>
              {fd.narr.text}
            </div>
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const EpisodeView: React.FC<EpisodeProps> = (props) => {
  const f = useCurrentFrame();
  return (
    <>
      <EpisodeFrame {...props} f={f} />
    </>
  );
};
