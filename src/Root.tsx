import React from "react";
import { Composition } from "remotion";
import { Film, TOTAL } from "./film/Film";
import { FPS, H, W } from "./engine/consts";
import { EpisodeView } from "./engine/Episode";
import { compile } from "./engine/timeline";
import { Thumb1, Thumb2, Thumb3 } from "./film/Thumbs";

// NOTE: compiled timelines contain functions (scene layers), so they are built inside the bundle – never passed as JSON props.
const smokeTl = compile("v5-ward", 7);
const Smoke: React.FC = () => <EpisodeView tl={smokeTl} handheld={0} bubbles boil={false} grain={false} debug={false} v2 />;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Film" component={Film} durationInFrames={TOTAL} fps={FPS} width={W} height={H} />
    <Composition id="Thumb1" component={Thumb1} durationInFrames={1} fps={FPS} width={1280} height={720} />
    <Composition id="Thumb2" component={Thumb2} durationInFrames={1} fps={FPS} width={1280} height={720} />
    <Composition id="Thumb3" component={Thumb3} durationInFrames={1} fps={FPS} width={1280} height={720} />
    <Composition id="Smoke" component={Smoke} durationInFrames={smokeTl.duration} fps={FPS} width={W} height={H} />
  </>
);
