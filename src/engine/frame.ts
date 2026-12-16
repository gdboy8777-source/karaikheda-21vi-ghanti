import type { Timeline } from "./timeline";
import { frameOf, type FrameData } from "./perform";
import { cameraAt } from "./camera";
import { cameraV2, type Cam2 } from "./india/v2/cinema2";
import { faceGuard } from "./india/v2/framing";
import { callSessionOf, sharedWeight } from "./call";
import { isSharedAt, sharedCamOf } from "./callCompose";

/**
 * FRAME PLAN — the camera / actor-visibility decisions shared by EpisodeFrame (Remotion + Studio) and the headless exporter
 * (scripts/lib/prod.tsx, QA stills, showcase clips). There is exactly one implementation, so the showcase cannot drift from the episode.
 */
export interface FramePlan {
  fd0: FrameData; // every actor (call panels pick their participants from here)
  fd: FrameData; // the main-story world: participants living in another location are hidden
  cam0: Cam2;
}
export function planFrame(tl: Timeline, f: number, v2: boolean, camOverride?: Cam2): FramePlan {
  const fd0 = frameOf(tl, f);
  const session = callSessionOf(tl);
  const remote = new Set<string>();
  if (session) {
    if (session.spec.a.scene !== tl.scene.id) session.ids.a.forEach((i) => remote.add(i));
    if (session.spec.b.scene !== tl.scene.id) session.ids.b.forEach((i) => remote.add(i));
  }
  const fd: FrameData = remote.size ? { ...fd0, actors: fd0.actors.map((a) => (remote.has(a.id) ? { ...a, visible: false } : a)) } : fd0;
  let cam0: Cam2 = camOverride ?? (v2 ? cameraV2(tl, f) : cameraAt(tl, f));
  if (v2 && !camOverride) cam0 = faceGuard(tl, fd, f, cam0); // face-aware framing: required faces stay inside the safe window
  if (v2 && session && isSharedAt(tl, f)) {
    // shared-location call (two-shot / reaction two-shot / OTS): the call camera takes priority over speaker-only pushes
    const sc = sharedCamOf(tl, fd, f);
    if (sc) {
      const w = sharedWeight(session, f);
      cam0 = { cx: cam0.cx + (sc.cx - cam0.cx) * w, cy: cam0.cy + (sc.cy - cam0.cy) * w, z: cam0.z + (sc.z - cam0.z) * w };
    }
  }
  return { fd0, fd, cam0 };
}
