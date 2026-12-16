import type { IndiaSceneId, SceneDef, SceneId } from "../types";
import { teaStall } from "./teaStall";
import { courtyard } from "./courtyard";
import { ghat } from "./ghat";
import { bazaar } from "./bazaar";
import { flat } from "./flat";
import { rainyHome } from "./rainyHome";
import { street } from "./street";
import { lane } from "./lane";
import { upgradeScene } from "./extras";
import { INDIA_SCENES_A } from "../india/scenesA";
import { INDIA_SCENES_B } from "../india/scenesB";
import { INDIA_SCENES_C } from "../india/scenesC";
import { INDIA_SCENES_D } from "../india/scenesD";

const RAW: Record<SceneId, SceneDef> = {
  "tea-stall": teaStall,
  courtyard,
  ghat,
  bazaar,
  flat,
  "rainy-home": rainyHome,
  street,
  lane,
  ...(Object.fromEntries([...INDIA_SCENES_A, ...INDIA_SCENES_B, ...INDIA_SCENES_C, ...INDIA_SCENES_D].map((sc) => [sc.id, sc])) as Record<IndiaSceneId, SceneDef>),
};
export const SCENES: Record<SceneId, SceneDef> = Object.fromEntries(Object.entries(RAW).map(([k, v]) => [k, upgradeScene(v)])) as Record<SceneId, SceneDef>;

export const SCENE_LIST: SceneDef[] = Object.values(SCENES);

export const INDIA_SCENE_LIST: SceneDef[] = [...INDIA_SCENES_A, ...INDIA_SCENES_B, ...INDIA_SCENES_C, ...INDIA_SCENES_D].map((x) => SCENES[x.id]);
export const BD_SCENE_LIST: SceneDef[] = SCENE_LIST.filter((x) => !INDIA_SCENE_LIST.includes(x));
