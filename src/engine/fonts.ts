import { loadFont } from "@remotion/google-fonts/Hind";

// Devanagari-capable font (Hindi), loaded through Remotion so renders wait for it.
export const { fontFamily: FONT } = loadFont("normal", {
  weights: ["500", "600", "700"],
  subsets: ["devanagari", "latin"],
});
