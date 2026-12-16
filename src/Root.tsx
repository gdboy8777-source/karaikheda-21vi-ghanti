import React from "react";
import { Composition } from "remotion";
import { EpisodeView } from "./engine/Episode";
import { compile } from "./engine/timeline";
import { FPS, H, W } from "./engine/consts";

// Skeleton smoke composition: a story that ships with the supplied Indian style engine (Hindi dialogue, Devanagari bubbles).
// NOTE: the compiled timeline contains functions (scene layers), so it must be built inside the bundle — never passed through JSON props.
const smokeTl = compile("v5-ward", 7);
const Smoke: React.FC = () => <EpisodeView tl={smokeTl} handheld={0} bubbles boil={false} grain={false} debug={false} v2 />;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Smoke" component={Smoke} durationInFrames={smokeTl.duration} fps={FPS} width={W} height={H} />
  </>
);
