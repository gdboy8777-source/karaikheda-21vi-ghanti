// Genre system data model (V3). Everything here is plain data produced by the timeline compiler and
// consumed – per frame – by perform.ts / CharacterView.tsx / Episode.tsx (the production path).

export type FxKind = "weather" | "lightning" | "fog" | "smoke" | "fire" | "dust" | "mood" | "scare" | "shot" | "impact";
export type WeatherMode = "clear" | "drizzle" | "rain" | "storm" | "windrain";
export type MoodMode = "calm" | "dread" | "grief" | "crime" | "noir" | "fever";
export type ScareMode = "flash" | "slam" | "zoom" | "shadow";
export type ShotMode = "dutch" | "crash-zoom" | "creep" | "whip" | "reveal" | "shake" | "low" | "high" | "heartbeat" | "hero" | "insert";

export interface FxRec {
  kind: FxKind;
  mode: string;
  f0: number;
  f1: number; // persistent kinds (weather/fog/smoke/fire/mood) are extended to the next record of the same kind / the end
  level: number;
  who?: string; // actor the effect refers to (shot focus, scare source, impact victim)
  extra?: number; // kind specific (thunder delay, impact direction…)
}

export type CondKind =
  | "bruise" | "cut" | "bandage" | "blood" | "slap" | "black-eye" | "tears" | "soot" | "hollow-eyes" | "glow-eyes"
  | "pale" | "sweat" | "scratches" | "burn" | "strap-welt" | "dirt" | "sling";
export type CondSite = "face" | "cheek" | "forehead" | "eye" | "arm" | "torso" | "hand" | "neck";

export type ApparateMode = "appear" | "vanish" | "flicker" | "invisible" | "visible" | "flash-appear";
export type PostureMode = "upright" | "lie" | "sleep" | "wake" | "collapse" | "crawl-wall" | "crawl-ceiling" | "levitate" | "possessed" | "kneel" | "huddle";

export interface AfxRec {
  who: string;
  f0: number;
  f1: number;
  type: "apparate" | "posture" | "condition";
  mode: string;
  kind?: CondKind;
  site?: CondSite;
  level?: number;
  off?: boolean;
  dir?: 1 | -1;
}

export type StrikeKind = "slap" | "punch" | "shove" | "strap" | "kick" | "grab";
