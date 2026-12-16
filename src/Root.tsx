import React from "react";
import { Composition } from "remotion";
import { EpisodeView } from "./engine/Episode";
import { compile } from "./engine/timeline";
import { FPS, H, W } from "./engine/consts";

// Skeleton smoke composition: a story that ships with the supplied Indian style engine (Hindi dialogue, Devanagari bubbles).
const smokeTl = compile("v5-ward", 7);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Smoke"
      component={EpisodeView}
      durationInFrames={smokeTl.duration}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{ tl: smokeTl, handheld: 0, bubbles: true, boil: false, grain: false, debug: false, v2: true }}
    />
  </>
);
