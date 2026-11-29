# WINDWRIGHT: Sky-Craft & Gale Sandbox

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/competitions/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/renimarisca/makefun-physics-sandbox-2/rank.svg)](https://make.fun/competitions/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/renimarisca/makefun-physics-sandbox-2/reward.svg)](https://make.fun/competitions/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

WINDWRIGHT is a bright sky-craft physics sandbox: you bolt balsa spars,
camber wings, helium bladders and clockwork props together on a floating
limestone crag, then ride the gale across the Jetstream Chasm to shatter
porcelain Chime Pagodas on the Eastern Sky-Atoll. Every part is simulated
live at 60 FPS — lift, thrust and drag are drawn as vector quills, the
centre of mass and centre of lift are shown as moving reticles, and when
a spar is overloaded it snaps with a shear callout naming the exact force
that broke it. Three presets — the Albatross Sky-Galley, the Twin-Bladder
Sky-Crane bombing run, and a Hurricane Ornithopter stress test — each show
a different way the same sky can tear your craft apart.

## How to play

Play locally: `node serve.ts`, then open http://localhost:8080

- **Mouse:** click a tool card (or press `1`–`8`) to pick a part, then
  click-drag in the sky to spawn it and drag nodes to link parts together.
  A blueprint ghost with an EST. LIFT tooltip follows your cursor while
  placing; scroll wheel adjusts wing camber. Right-click deletes a part
  or cuts a tether.
- **Keyboard:** `SPACE` play/pause (`SHIFT+SPACE` or hold `SHIFT` = slow-mo
  0.25×); `W`/`S` or `↑`/`↓` tilt the elevator (wing angle of attack
  −20°…+25°); `E` cut tethers; `R` reset the preset; `C` clear your parts.
- **Right controls:** Wind Speed slider `[GALE: 34 m/s]` (0–50 m/s),
  Preset Selector `[PRESET 1/2/3]`, and buttons for play/pause, pitch,
  tether cut, reset and clear.
- **Goal:** shatter all 4 Chime Pagodas. Score = pagoda points + strike
  bonuses + flight distance; the gold result banner always shows the
  current tally.

Hand in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

## Screenshots

All four are real renders of this game's own code in a desktop browser
(Chrome), captured deterministically via `?shot=` staging (`seed=1`).
Never edited, composited, or borrowed. First by name is the cover.

![1 — Albatross Sky-Galley mid-flight, spire collapsing](screenshots/1-albatross-sky-galley.png)
*1 — Albatross Sky-Galley mid-flight at t = 1.6 s: 22 parts in motion,
ghost-hulls on a dotted trajectory, LIFT 800N / THRUST 380N, spire tilted
26° with a `⚡ SPAR SHEAR: 590N!` callout. Cover.*

![2 — Blueprint wing placement](screenshots/2-blueprint-wing.png)
*2 — Placing a Camber Wing: blueprint preview between snap-nodes, EST.
LIFT tooltip, and the `◈ CoL` reticle shifted up relative to `⊕ CoM`.*

![3 — Sky-Crane drop](screenshots/3-sky-crane-drop.png)
*3 — Preset 2, tethers cut at t = 2.1 s: the sky-crane recoils upward as
two Gyro Ballast wheels fall in gold parabolas through the Pagoda Bridge.*

![4 — Hurricane overload](screenshots/4-hurricane-overload.png)
*4 — Preset 3 at GALE 50 m/s: the ornithopter stalls and shears apart in
magenta-coral hurricane streamlines — 4/4 pagodas shattered, score 3,200.*

## Details

- Full build specification: [`docs/spec.md`](docs/spec.md)
- Concept source: Gemini Argon consultation, 29 Nov 2026
  (`~/workspace/makefun-kit/aragon-physics-sandbox-2-20261129.md`)
- Entry for make.fun competition
  **best-physics-sandbox-game-20261129-0300** — account 2 (@reni).
- Original work, MIT licensed. No network requests, no copied art or
  names: every sprite is drawn procedurally on canvas, every sound (if
  any) is synthesised in code.
