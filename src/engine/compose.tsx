import React from "react";
import type { Pt, SceneCtx, SceneDef } from "./types";
import type { Timeline } from "./timeline";
import type { ActorFrame, FrameData } from "./perform";
import { CharacterView, PropArt } from "./CharacterView";
import { depthScale } from "./skeleton";
import { HazeV2, LightBack, LightFore } from "./india/v2/atmosphere";
import { blurLevel } from "./india/v2/cinema2";
import { WorldFx } from "./genre/fxLayer";
import type { FaceRegion } from "./face";

// ═════════════════════════════════════════════════════════════════════════════════════════
//  PRODUCTION COMPOSITOR — the ONE place that decides layer order. Used by EpisodeFrame (Remotion / Studio), by every call
//  panel, by the QA suites and by the still/clip exporter, so a defect fixed here is fixed everywhere.
//
//  RENDER-PASS CONTRACT (world space, back → front)
//    P1  Background plate ................ scene.Back (distant architecture, sky)            [softened by DoF when zoomed in]
//    P2  Background atmosphere ........... HazeV2 + LightBack (sun shafts + ground light pools)  — BEHIND the cast
//    P3  World geometry + P4/P5 actors ... scene.layers / props / CharacterView, depth (y) sorted. Actor rear hair → body → head → arms →
//    P6  Held props + hands .............. all drawn INSIDE CharacterView (contact-aware, see HandV2 / GripProfiles)
//    P7  Actor interaction FX ............ tears, wetness, impact marks (inside CharacterView)
//    P8  World foreground FX ............. WorldFx (rain/dust/smoke/fire) + LightFore (grade washes, motes) + scene.Overlay
//                                          → every one of them is wrapped in the FACE-SAFE MASK (soft cut-out over eyes/nose/mouth)
//    P9  Foreground set pieces ........... scene.Front (rails, pillars, leaves) — separate parallax pass; face-safe unless the scene
//                                          declares `frontOcclusion: "intentional"`
//    P10 Global grade / grain ............ in EpisodeFrame (vignette is multiply, edge-weighted, so it never washes the face)
//    P11 Dialogue / UI ................... speech bubbles (placed outside face boxes), narration, call UI
//
//  Intentional occlusion (a hand, a phone, a story-authored cover-face gesture) is part of the CHARACTER drawing, so it is not
//  affected by the mask; only world/screen effects and foreground set dressing are held out of the face.
// ═════════════════════════════════════════════════════════════════════════════════════════

/**
 * mask that is white everywhere except soft elliptical cut-outs over protected faces.
 *  `space`   : SVG transform that maps WORLD coords into the coordinate system of the element that uses the mask (identity when the
 *              element lives in the world group; the camera transform when it lives in screen space)
 *  `scale`   : multiplier on the protection strength (screen FX use <1 so a lightning flash still reads)
 *  `zone`    : "face" = eye→chin feature zone (default for effects); "head" = whole silhouette (for foreground occluders)
 */
export const FaceMaskDefs: React.FC<{ id: string; faces: FaceRegion[]; space?: string; scale?: number; zone?: "face" | "head" }> = ({ id, faces, space, scale = 1, zone = "face" }) => (
  <defs>
    <radialGradient id={`${id}-g`} cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#000" stopOpacity={1} />
      <stop offset="0.72" stopColor="#000" stopOpacity={1} />
      <stop offset="1" stopColor="#000" stopOpacity={0} />
    </radialGradient>
    <mask id={id} maskUnits="userSpaceOnUse" x={-4000} y={-4000} width={10000} height={10000}>
      <rect x={-4000} y={-4000} width={10000} height={10000} fill="#fff" />
      <g transform={space}>
        {faces.map((r) => {
          const e = zone === "head" ? r.head : r.face;
          const k = zone === "head" ? 1.18 : 1.4; // feather beyond the protected ellipse
          return (
            <g key={r.id} transform={r.transform}>
              <ellipse cx={e.cx} cy={e.cy} rx={e.rx * k} ry={e.ry * k} fill={`url(#${id}-g)`} opacity={Math.min(1, r.strength * scale)} />
            </g>
          );
        })}
      </g>
    </mask>
  </defs>
);

const DOF_SD = [0, 0.8, 1.6, 2.4, 3.2];
/** per-viewport depth-of-field filters (generous region so hair / hats / dupatta / hands are never clipped by the filter box) */
export const DofDefs: React.FC<{ idp: string }> = ({ idp }) => (
  <defs>
    {[1, 2, 3, 4].map((l) => (
      <filter key={l} id={`${idp}dof-${l}`} x="-30%" y="-25%" width="160%" height="150%">
        <feGaussianBlur stdDeviation={DOF_SD[l]} />
      </filter>
    ))}
  </defs>
);

/** focus never defeats a readable performance: the speaking / listening faces are capped at the lightest blur level */
export function actorBlur(fw: Record<string, number> | null, id: string, zoom: number, faces: FaceRegion[]): number {
  if (!fw) return 0;
  const lv = blurLevel(fw[id] ?? 1, zoom);
  const r = faces.find((x) => x.id === id);
  if (r && (r.importance === "speaking" || r.importance === "listening")) return Math.min(lv, 1);
  return lv;
}

export interface WorldPassProps {
  tl: Timeline;
  scene: SceneDef;
  f: number;
  ctx: SceneCtx;
  actors: ActorFrame[];
  props?: FrameData["props"];
  faces: FaceRegion[];
  /** SVG-id prefix, unique per viewport/panel (two WorldPasses in one frame never share a filter or mask) */
  idp: string;
  fw: Record<string, number> | null;
  zoom: number;
  v2: boolean;
  /** id of a global "boil" filter for the hand-drawn wobble (optional) */
  boilId?: string | null;
  /** genre FX (rain, fog, smoke, fire…) only exist in the story world → single viewport. */
  fx?: { fd: FrameData; st: Parameters<typeof WorldFx>[0]["st"] } | null;
  /** QA: draw the world WITHOUT the face-masked effect passes (P8) so a pixel diff against the full frame isolates what the effects do to a face */
  skipFx?: boolean;
  /** extra nodes drawn last in world space (debug) */
  after?: React.ReactNode;
}

export const WorldPass: React.FC<WorldPassProps> = ({ tl, scene, f, ctx, actors, props, faces, idp, fw, zoom, v2, boilId, fx, skipFx, after }) => {
  const surfaceItems = (props ?? []).map((p) => {
    const inRect = scene.blocked.find((r) => p.at.x >= r.x && p.at.x <= r.x + r.w && p.at.y >= r.y - 30 && p.at.y <= r.y + r.h);
    const sy = inRect ? inRect.y + inRect.h + 0.5 : p.at.y + 0.5;
    const sc = depthScale(scene, p.at.y);
    const pos: Pt = p.from && p.fall < 1 ? { x: p.from.x + (p.at.x - p.from.x) * p.fall, y: p.from.y + (p.at.y - p.from.y) * p.fall * p.fall } : p.at;
    return {
      key: "prop-" + p.pid,
      y: sy,
      node: (
        <g transform={`translate(${pos.x},${pos.y}) scale(${sc})`}>
          <PropArt kind={p.kind} f={f} floorDy={20} />
        </g>
      ),
    };
  });
  const items = [
    ...scene.layers(ctx).map((l) => ({ key: l.key, y: l.y, node: l.node })),
    ...surfaceItems,
    ...actors
      .filter((a) => a.visible)
      .map((a) => {
        const lv = actorBlur(fw, a.id, zoom, faces);
        return {
          key: "actor-" + a.id,
          y: a.y + a.elev, // climbers keep their floor depth line (elevation only lifts the drawing)
          node: (
            <g filter={boilId ? `url(#${boilId})` : undefined}>
              {lv > 0 ? (
                <g filter={`url(#${idp}dof-${lv})`}>
                  <CharacterView a={a} f={f} />
                </g>
              ) : (
                <CharacterView a={a} f={f} />
              )}
            </g>
          ),
        };
      }),
  ].sort((p, q) => p.y - q.y);

  const Back = scene.Back;
  const Overlay = scene.Overlay;
  const mk = `url(#${idp}fm)`;
  return (
    <g>
      <DofDefs idp={idp} />
      <FaceMaskDefs id={`${idp}fm`} faces={faces} />
      {/* P1 */}
      <g filter={fw && zoom > 1.12 ? `url(#${idp}dof-1)` : undefined}>
        <Back ctx={ctx} />
      </g>
      {/* P2 — background atmosphere, behind the cast */}
      {v2 && <HazeV2 scene={scene} />}
      {v2 && <LightBack scene={scene} f={f} />}
      {/* P3–P7 — world geometry, actors, held props, contact FX (depth sorted) */}
      {items.map((it) => (
        <g key={it.key}>{it.node}</g>
      ))}
      {/* P8 — world foreground FX, all face-safe */}
      {fx && !skipFx && (
        <g mask={mk}>
          <WorldFx tl={tl} fd={fx.fd} f={f} st={fx.st} />
        </g>
      )}
      {v2 && !skipFx && (
        <g mask={mk}>
          <LightFore scene={scene} f={f} />
        </g>
      )}
      {Overlay && !skipFx && (
        <g mask={mk}>
          <Overlay ctx={ctx} />
        </g>
      )}
      {after}
    </g>
  );
};

/**
 * P9 — foreground set pieces. `space` maps world → this element's coordinate system; the Front group itself is drawn with its own
 * transform (parallax) INSIDE the mask wrapper, and the mask carries the camera transform so the cut-out is evaluated after projection.
 */
export const FrontPass: React.FC<{ skip?: boolean; scene: SceneDef; ctx: SceneCtx; faces: FaceRegion[]; idp: string; frontTransform: string; worldToScreen: string }> = ({ skip, scene, ctx, faces, idp, frontTransform, worldToScreen }) => {
  const Front = scene.Front;
  if (!Front || skip) return null;
  const intentional = scene.frontOcclusion === "intentional";
  return (
    <g pointerEvents="none">
      {!intentional && <FaceMaskDefs id={`${idp}fm-front`} faces={faces} space={worldToScreen} zone="head" scale={1} />}
      <g mask={intentional ? undefined : `url(#${idp}fm-front)`}>
        <g transform={frontTransform}>
          <Front ctx={ctx} />
        </g>
      </g>
    </g>
  );
};
