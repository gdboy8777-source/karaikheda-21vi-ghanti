// ═════════════════════════════════════════════════════════════════════════════════════════
//  IndiaVisualProfileV2 — versioned visual profile switch.
//  "india-v2" = the evolved Indian look (hand sub-rig, footwear, fabric/fold layer, face sculpting, atmosphere, cinema).
//  "legacy"   = the previous Indian-edition renderer, kept as a fallback so any regression can be isolated by A/B.
//  Nothing here touches rig / IK / physics: V2 only DRAWS around the existing anchors (wrist end, ankle, shoulder, head centre).
// ═════════════════════════════════════════════════════════════════════════════════════════
export type VisualProfile = "india-v2" | "legacy";
export const PROFILE: { current: VisualProfile } = { current: "india-v2" };
export const setVisualProfile = (p: VisualProfile) => {
  PROFILE.current = p;
};
export const v2On = () => PROFILE.current === "india-v2";
