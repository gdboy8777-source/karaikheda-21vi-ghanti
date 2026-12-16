// Render many stills with ONE bundle: node scripts/render_stills.mjs <outDir> <comp:frame> [<comp:frame> ...]
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path"; import fs from "node:fs";
const [out, ...jobs] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), webpackOverride: (c) => c });
const cache = {};
for (const j of jobs) {
  const [id, fr, name] = j.split(":");
  const comp = (cache[id] ??= await selectComposition({ serveUrl, id }));
  const file = path.join(out, `${name ?? id}_${String(fr).padStart(6, "0")}.png`);
  await renderStill({ composition: comp, serveUrl, frame: Number(fr), output: file, imageFormat: "png", chromiumOptions: { gl: "angle" } });
  console.log("still", file);
}
