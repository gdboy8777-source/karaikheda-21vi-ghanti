# karaikheda-21vi-ghanti — हमारे गाँव में रात को 21वीं घंटी कौन बजाता था?

Code-based 2D Hindi folk-horror film (Remotion · React · SVG) in the supplied *Indian Visual Style* engine.
**GitHub-first:** this repo is the source of truth, **GitHub Actions** does every install, render, audio mix and packaging step.

| Workflow | Purpose |
|---|---|
| `01 · Smoke test` | typecheck + Remotion still + Devanagari check |
| `02 · Align Hindi narration` | faster-whisper large-v3 word timestamps → `data/timing/alignment.json` (audio = master clock) |
| `04 · Style test + thumbnails` | compile audit vs. alignment, 3 thumbnails (1280×720), comparison sheet, style-test stills |
| `03 · Production` | plan → N parallel Remotion chunk renders (exact frame ranges) → join + verify → mix → SRT → QC → artifacts |

Required repository secrets (never committed): `DRIVE_NARRATION_ID`, `DRIVE_MUSIC_ID`, `DRIVE_SCRIPT_ID` (Google-Drive file IDs of the private inputs).
Code map: `src/engine/**` supplied style engine · `src/film/segments.ts` script-item → scene/acting plan · `src/film/scenes.tsx` bada & aangan · `src/film/Film.tsx` timeline · `src/film/Thumbs.tsx` thumbnails · `scripts/` audio/SRT/QC tools · `docs/` bible, beat map, QC.
Local use is limited to editing and `npx tsx scripts/audit_compile.ts`; rendering is remote only.
