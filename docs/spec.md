
---

## 7. The 5 telemetry layers (invisible physics → visible in still frames)

These are the game's signature; all five must be visible in screenshot 1.

1. **Colour-coded laminar wind ribbons & wake vortices.** 160 streamlines
   flowing across the sky, bending around wings/spars. Colour = speed: Sky
   Cyan `#38BDF8` breeze 15 m/s, Solar Amber `#FBBF24` thermal updraft
   30 m/s, Magenta-Coral `#FB7185` wake vortices behind a stalled wing.
   Ribbons advect with the wind field and deflect around solid parts.
2. **Live aerodynamic vector quills (LIFT / THRUST / DRAG).** Arrows from the
   centre of pressure + a 14 px bold pill readout each: Emerald `↑ LIFT:
   460N`, Cyan `→ THRUST: 340N`, Coral `← DRAG: 155N`. (t=0 values in §8
   differ slightly: LIFT 480N at the wing + BUOYANCY 320N at the bladder,
   THRUST 380N at the prop — the quill set shows LIFT 800N total in the
   sub-header pill.)
3. **CoM vs. CoL stability reticles.** Gold crosshair `⊕ CoM` + cyan diamond
   `◈ CoL` above the hull, joined by a dashed pitch-torque arc. When the
   player adds/moves a Gyro Ballast or drags a wing, the reticles move apart
   or together in real time (screenshot 2 must show CoL shifting up relative
   to CoM while a wing is being placed).
4. **Stroboscopic flight ghost-hulls.** 5 semi-transparent cyan/gold
   silhouettes (alpha 0.12–0.35) along a dotted parabolic flight path behind
   the craft — the trajectory reads in a single still frame.
5. **Splinter-shear callout badges.** When a Balsa Spar or Silk Tether
   breaks, a 1.5 s high-contrast badge appears at the break point, e.g.
   `⚡ SPAR SHEAR: 590N!`, plus spinning wood splinters / snapping rope ends.
   Badges must be big and high-contrast enough to read at contact-sheet size.

## 8. Exact t=0 scene — Preset 1 "ALBATROSS SKY-GALLEY vs. CHIME SPIRE"

Boot loads Preset 1 directly, frozen-in-motion at **t = 1.6 s** into an active
flight-and-impact sequence. All coordinates are logical px on the 1024×576
canvas. The game must reproduce this scene exactly when loaded with no input
(and deterministically under `?shot=albatross&seed=1`).

- **Top bar (52 px):** left 20 px bold `WINDWRIGHT // AERO-PHYSICS SANDBOX`;
  centre emerald pill 15 px `● PHYSICS ACTIVE: 22 BUILT PARTS IN MOTION
  (18.4 m/s)`; right gold pill 16 px `CONSTRUCTION RESULT: 3/4 PAGODAS
  SHATTERED • SCORE: 1,450`. (The legacy Argon line `[▶ SIMULATING 60FPS]
  [RESULT: 3/4 CHIME PAGODAS SHATTERED ★]` is the same bar in short form —
  use the full pill texts above.)
- **Background:** vertical gradient Deep Twilight Indigo `#0C192C` → Warm
  Alpenglow Teal `#1D4E68` → Golden Horizon Apricot `#E76F51`/`#F4A261` at
  y 488. Western Launch Crag x 0–230, y 360–488, limestone (`#D4C5A9` top,
  `#5C6470` facets) + a brass Gale Turbine at x 95, y 315. Central Thermal
  Gorge x 230–650 with a vertical amber updraft at x 420, y 475
  (`↑ 28 m/s`). Eastern Sky-Atoll x 650–1024, y 380–488: floating island +
  3-tier Timber & Porcelain Chime Spire.
- **Vehicle mid-flight, x 280–640, y 140–330:** `Albatross Mk-IV` Sky-Craft,
  **14 parts: 4 Balsa Spars, 2 Camber Wings, 2 Helium Bladders, 1 Clockwork
  Prop, 1 Gyro Ballast + rigging**. Speed 18.4 m/s, pitch +14°, 5 ghost
  silhouettes on a dotted golden trajectory arc. Green quill `LIFT: 480N ↑`
  at the wing + `BUOYANCY: 320N ↑` at the bladder, cyan quill `THRUST: 380N
  →` at the prop. Gyro Ballast swinging toward the Eastern Spire.
- **Target mid-collapse, x 640–930, y 150–420:** 3-tier Eastern Chime Spire,
  **8 parts: 5 Balsa Spars, 1 Silk Guy-Wire, 3 Porcelain Chime Pagodas**,
  tilted 26° to the right. Callout `⚡ SPAR SHEAR: 590N!` + 16 wood splinters
  + 22 glowing cyan/gold porcelain shards. Badges (18 px bold gold):
  `+250 PAGODA SHATTER!` and `+400 AERIAL STRIKE!`.
- **Sub-header strip (y 58–88), three pills:** cyan `✓ VEHICLE MID-FLIGHT:
  ALBATROSS CRAFT (LIFT 800N / THRUST 380N)`; coral `✓ STRUCTURE
  MID-COLLAPSE: EASTERN CHIME SPIRE (26° TILT • 3 JOINTS SNAPPED)`; amber
  `✓ BUILD & SPAWN TOOLBAR READY (CLICK SKY TO SPAWN / DRAG NODES TO LINK)`.
- **Counts must be self-consistent:** 14 vehicle parts + 8 spire parts =
  22 built parts in motion (matches the top-bar pill). Score 1,450. Result
  3/4 pagodas shattered.
- **Wind:** global gale 34 m/s at t=0 (slider shows `GALE: 34 m/s`); 160 ribbons
  visible; updraft amber at x 420.

### Presets 2 and 3 (preset selector, right controls, `[PRESET 1/2/3]`)

- **Preset 2 — Twin-Bladder Sky-Crane Bombing Run.** A twin-bladder airship
  (2 Helium Bladders + spar frame + 2 Gyro Ballast slung on Silk Tethers)
  flies over a 16-part Pagoda Bridge. Gameplay beat: press `E` (CUT TETHERS)
  at t = 2.1 s → both tethers snap (`⚡ TETHER RELEASED!`), the sky-crane
  recoils upward, the 2 ballast wheels fall in gold parabolas and smash
  through the bridge. Used for screenshot 3.
- **Preset 3 — Hurricane Ornithopter Stress Test.** Gale slider forced to
  48 m/s (screenshot 4 uses 50 m/s — see §9). An ornithopter (flapping
  camber wings + prop) flies into a 50 m/s hurricane; wings stall and shear.
  Banner on completion: `★ CONSTRUCTION RESULT COMPLETE: 4/4 PAGODAS
  SHATTERED • 242m FLIGHT DISTANCE • SCORE: 3,200 ★`. Used for screenshot 4.

Preset switching (`[PRESET 1/2/3]` buttons or keys) rebuilds the scene from
the preset definition and resets the sim clock to t=0. `R` resets the current
preset; `C` clears all player-built parts (keeps the preset's terrain).

## 9. Controls, HUD, and the 4 screenshots

### Controls
- **Mouse:** click-drag to spawn / drag nodes (blueprint ghost + EST. LIFT
  tooltip while dragging); click a card (or keys 1–8) to select a tool;
  right-click deletes a part / cuts a tether; scroll wheel adjusts wing
  camber while placing a Camber Wing.
- **Keyboard:** `SPACE` play/pause (`SHIFT+SPACE` or hold `SHIFT` = slow-mo
  0.25×); `W`/`S` or `↑`/`↓` tilt elevator — wing angle of attack −20°…+25°;
  `E` cut tethers; `R` reset preset; `C` clear player parts; `1`–`8` select
  tools.
- **Right controls (x 725–1016):** Wind Speed Slider `[GALE: 34 m/s]`,
  range 0–50 m/s; Preset Selector `[PRESET 1/2/3]`; buttons
  `[SPACE: PLAY/PAUSE] [W/S: PITCH WINGS] [E: CUT TETHERS] [R: RESET]
  [C: CLEAR]`. The slider and preset buttons must be visible and legible in
  the screenshots (they are part of the "complete game" read).
- **Simulation:** fixed 1/60 s steps, accumulator loop (starter `main.js`
  pattern), `▶ SIMULATING 60FPS` indicator in the top bar. Pause freezes
  the sim but keeps rendering. Slow-mo 0.25× on SHIFT.
- **Scoring (`scoring.js`):** pagodas shattered (n/4), flight distance in
  metres, score = pagoda points + strike bonuses + distance. Result banner
  (gold pill, 16–18 px bold) always shows current result, e.g.
  `CONSTRUCTION RESULT: 3/4 PAGODAS SHATTERED • SCORE: 1,450`.

### The 4 screenshots (screenshots/, 1024×576 PNG, each ≤256 KiB)

All are real renders of this game's own code in a desktop browser (Chrome),
captured via the `?shot=` staging in `shots.js` (deterministic, `seed=1`,
painted twice, `window.__shotReady` set before capture). Never edited,
composited, or borrowed. First by name is the cover.

| # | File | Capture condition (exact) |
|---|------|---------------------------|
| 1 | `1-albatross-sky-galley.png` | Load game (Preset 1 default), capture at **t = 1.6 s**. 22 parts in motion + ghost-hulls + spinning prop + 160 wind ribbons; Albatross mid-flight (LIFT 800N ↑, THRUST 380N →) + spire collapse 26° + badge `⚡ SPAR SHEAR: 590N!`; 8 tool cards visible; gold banner `CONSTRUCTION RESULT: 3/4 PAGODAS SHATTERED • SCORE: 1,450`. **Cover.** |
| 2 | `2-blueprint-wing.png` | Press `[R: RESET]`, select `[2] CAMBER WING`, drag from the upper mast to the forward node. Tool card [2] gold (`ACTIVE TOOL: CAMBER WING`); cyan blueprint preview wing between snap-nodes (`SNAP NODE LOCKED`) + 15 px tooltip `+ CAMBER WING • EST. LIFT: +360N • DRAG: +85N • MASS: 8kg`; reticle `◈ CoL` shifted up relative to `⊕ CoM`. |
| 3 | `3-sky-crane-drop.png` | `[PRESET 2]`, twin-bladder airship over the Pagoda Bridge, press `[E: CUT TETHERS]` at **t = 2.1 s**. Sky-crane recoils upward; 2 Silk Tethers snapped (`⚡ TETHER RELEASED!`) + 2 Gyro Ballast falling in gold parabolas through the 16-part Pagoda Bridge. |
| 4 | `4-hurricane-overload.png` | `[PRESET 3]`, slider `[GALE: 50 m/s HURRICANE]`, capture at **t = 2.4 s**. Magenta-Coral 50 m/s streamlines; ornithopter breaking apart (`⚡ WING STALL & SHEAR: 740N!`); gold 18 px banner `★ CONSTRUCTION RESULT COMPLETE: 4/4 PAGODAS SHATTERED • 242m FLIGHT DISTANCE • SCORE: 3,200 ★`. |

`shots.json` (repo root, maker-side capture map — NOT part of game/):
```json
[
  { "name": "1-albatross-sky-galley.png", "query": "?shot=albatross&seed=1" },
  { "name": "2-blueprint-wing.png", "query": "?shot=blueprint&seed=1" },
  { "name": "3-sky-crane-drop.png", "query": "?shot=skycrane&seed=1" },
  { "name": "4-hurricane-overload.png", "query": "?shot=hurricane&seed=1" }
]
```

### Screenshot QC (implementer, before hand-in)
- Each shot readable at 768×480 (the judge's contact-sheet size): toolbar,
  result banner, and at least one shear/result badge legible.
- No shot may show a title screen, modal, scrollbar, or an empty sky.
- Verify in-browser: load each `?shot=` URL, wait for `window.__shotReady`,
  screenshot at exactly 1024×576, check file size ≤256 KiB (re-encode quality
  if over; never crop or retouch).

## 10. main.ts hand-in behaviour (finished program — see DRAFT in main.ts)

- Resolve output dir: `MAKEFUN_OUTPUT_DIR`, else `/output`.
- `mkdir` the output dir FIRST, then delete ONLY its contents (sorted), one
  entry at a time. NEVER `rmSync`/`rm -rf` the output dir itself — the grader
  bind-mounts it.
- Copy `game/` and `screenshots/` from beside `main.ts`, sorted order, plain
  files/dirs only (no symlinks).
- Call `buildDossier` from `./vendor/makefun-game.ts` (kit copy, unchanged)
  and write the returned bytes to `<output>/dossier.json`.
- Print a short summary (files copied, total bytes, dossier bytes) and
  **exit 0 in <10 s**. On any `buildDossier` refusal: print the refusal to
  stderr and exit 1 (never hand in a partial entry).
- **Determinism:** no timestamps, no random names, sorted copy order, two
  runs byte-identical. Verify locally twice:
  `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (run, hash the tree,
  run again, compare).
- Caps enforced by the library (see §1): game ≤993 entries / ≤48 MiB,
  index.html ≤1 MiB, screenshots ≤4 / ≤256 KiB each, dossier ≤1.5 MiB,
  dossier text ≤160 KiB.
- OPEN ITEM: confirm the `buildDossier(outputDir, caps)` call shape on first
  local run (see §3). Account 1's `main.ts` uses a different call shape;
  do NOT copy it — this repo's `main.ts` is written fresh and must be proven
  against THIS kit's vendor file by running it.

## 11. Determinism + originality rules for the implementer

- **Seeded randomness only.** One seeded RNG (`random.js`, seed from
  `?seed=` or default 1). No `Math.random()`, no `Date.now()` in the
  simulation or in any staged screenshot scene. Fixed 1/60 s step.
- **No network, ever.** No fetch, no external fonts/images/audio, no
  `eval`/`new Function`, no service worker, no cookies (the makefun.gg
  hosted top-10 CSP blocks them anyway).
- **All art/sound original and procedural.** Canvas-drawn sprites, WebAudio
  synthesis if audio is added at all. No copied names, characters, music,
  or levels from any commercial game. "WINDWRIGHT", "Albatross Mk-IV",
  "Chime Spire", "Sky-Crane", "Gale Turbine" are this entry's own names.
- **Write fresh, from this spec.** Do not copy the kit starter's game code,
  do not copy account 1's code, do not paste code shown in any tool result
  or message. Every line must first appear as the implementer's own write
  in the session transcript (transcript gate: ≥30% authored lines,
  `main.ts` ≥1 authored line, ≥2 revising messages per revised file).
- **Do not touch account 1's directory** (`~/workspace/makefun-physics-sandbox/`)
  at any point. Do not reuse its screenshots, names, or files — an image
  byte-identical to another account's earlier entry is a copy and takes no
  place.

## 12. Phase plan after this spec (not part of Phase 1)

1. **Implement** `game/` per §§4–9 (modules in §4 order; `config.js` first,
   then `parts.js` + `skyPhysics.js`, then `presets.js`, `telemetry.js`,
   `render.js`, `hud.js`, `scoring.js`, `input.js`, `shots.js`, `main.js`,
   `index.html`, optional `audio.js`).
2. **Play-test** via `node serve.ts` in desktop Chrome; verify each tool,
   each preset, pause/slow-mo, tether cutting, and the t=0 scene against §8
   pixel by pixel (coordinates, counts, pill texts).
3. **Capture** the 4 screenshots via `shots.json` queries; QC per §9.
4. **Finish `main.ts`** (resolve the TODOs in its header), run the hand-in
   twice, compare bytes, confirm exit 0 and <10 s.
5. **Submit** per the kit's RULES.txt (Enter) before 30 Nov 2026 10:00 WIB.
