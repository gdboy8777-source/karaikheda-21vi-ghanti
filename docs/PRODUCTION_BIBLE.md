# Production bible — «हमारे गाँव में रात को 21वीं घंटी कौन बजाता था?»

## Sources and hierarchy (as supplied)
| Source | Role | Details |
|---|---|---|
| Hindi narration WAV | **master clock** | 24 000 Hz, mono, 16-bit, 1078.02 s (→ 32 341 frames @ 30 fps). Never stretched, shifted or padded; the mux adds only a 1.2 s *picture* tail after the last word. |
| Hindi script (`data/script_hi.txt`) | story/dialogue reference | 244 items (`data/script_items.json`). Speaker labels are metadata, not spoken. |
| Indian Visual Style ZIP | **absolute style authority** | `src/engine/**` is the ZIP engine (characters, rig, outlines `INK`, palette, bubbles, Hindi lip-sync, Indian scene kit). Patches are additive only — see *Engine patches*. |
| Storyboard doc (optional) | visual-content reference only | See `docs/STORYBOARD_NOTES.md`. |
| Music | bed, ≈29 dB under narration, side-chain ducked | fetched on the runner from a private Drive link; not committed. |

## Region / period / tone (production assumptions — script supports these)
* Village **Karaikheda, Bundelkhand, Madhya Pradesh** (named in the narration). Contemporary rural India; Nathua's story ≈ 22 years earlier (flashback look: warm sepia multiply + vignette).
* Mud-plastered house, tiled roof, thatched cattle shed (छप्पर), hand-pump, charpai, chulha, hurricane lantern (लालटेन), buffalo yard (बाड़ा) with 20 + 1 wooden stakes. Dairy co-operative (दूध मंडली) ledger. Monsoon-evening rain, moonless amavasya night. Folk-horror, restrained, family-centred; no gore, no caste/religion caricature.

## Cast (stable role IDs; one look everywhere via `CAST_PATCHES`)
| ID | Who | Archetype base → design notes |
|---|---|---|
| `mohan` | narrator, ~22 | `up_kisan` → clean-shaven, oil-parted black hair, blue shirt, grey trousers, gamchha, sandals; mid build |
| `mohanC` | Mohan as a child | `gaon_ladka` |
| `amma` | Mohan's mother | `gaon_grihini` (village housewife, saree) |
| `ammaC` | Amma as a small girl | `gaon_ladki` |
| `baba` | Mohan's father (flashback) | `up_kisan` → moustache, wrinkles, khaki dhoti-kurta |
| `kaka` | Jagta Kaka | `kisan_dubla_buzurg` (lean elder farmer) |
| `jagat` | Jagat Singh, dairy-society accountant | `lala_ji` → stocky, handlebar moustache, maroon kurta |
| `nathua` | Amma's elder brother | `up_kisan` → white dhoti-kurta, bare feet, slim, mud-brown hair |
| `nmaa` | Nathua's mother | `kisan_dadi_khet` |
Heights/scales come from the engine (`CharSpec.scale`, depth scale per scene floor) — relative heights are therefore identical between shots.

## Locations
* `aangan` (day / dusk / night) — the ZIP's `up-courtyard`, made time-of-day aware (`upBackN`), with extra seat `charpai-b`, footprints, door bell, mud under the door and mud writing (all driven by narration frames).
* `bada` (day / dusk / rain-evening / night) — new scene in ZIP style: two staggered rows of 10 buffaloes on 10+10 stakes (the ZIP `Cow:buffalo`), isolated 21st stake with rope (up / fallen / swaying) and brass bell, thatched shed, bamboo posts, lantern, haystacks. Floor/scale uses the ZIP depth-scale system.

## Props
Lantern (new hand-held prop, same INK/line language), plate, ladle, bag, notebook + pen, stick (lathi). Brass bell is a scene prop and a large insert illustration.

## Style rules taken from the ZIP (unchanged)
Clean stable outlines (`INK`), no line boil (`boil={false}`), engine palette and shading, ZIP speech-bubble design for character dialogue only, Hind (Devanagari) font loaded via `@remotion/google-fonts`. Narration is **not** burned in: subtitles ship as a separate `.srt`. Voices without a body (unknown voice / inner thought / father's voice) use a distinct caption style; the diary page and the bell are full-frame insert shots.

## Camera
Engine v2 cinema (motivated camera, depth of field, face-safe compositing — faces are protected from overlays). Handheld is applied per segment only for panic / threat / chase beats (`handheld` in `segments.ts`); share of film runtime is reported in `docs/QC_REPORT.md`.

## Engine patches (all additive)
`PropKind: lantern`; `captions` switch on `EpisodeView`; `CAST_PATCHES`; `upBackN` (time-of-day back-drop); film mode in `compile` (`t` starts at 2 when audio cues drive timing). No change to outlines, palette, rig or animation code.

## Technical
* 1920×1080, 30 fps, H.264 (CRF 16 chunks → joined CRF 16), AAC 256 k / 48 kHz. Chunk ranges are exact inclusive frame intervals computed from `alignment.json`; the join is verified (`frames == total`).
* Remote pipeline: `01` smoke · `02` Whisper alignment (large-v3, snapped to silence boundaries) · `04` style-test + thumbnails · `03` production (plan → matrix render → assemble → mix → SRT → QC).
