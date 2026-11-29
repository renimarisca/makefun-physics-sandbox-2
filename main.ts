// main.ts — hand-in program for WINDWRIGHT: Sky-Craft & Gale Sandbox.
// Account 2 (@reni), author Reni Marisca, 2026. Node 22, standard library only.
//
// FINISHED 29 Nov 2026 (Phase 2): the draft's open items are resolved —
//   TODO 1 — CONFIRMED on first local run: this kit's vendor buildDossier
//            follows the kit-starter shape buildDossier(outputDir, caps),
//            synchronously; the call below is correct and unchanged from
//            the draft. (With empty screenshots/ it refuses with
//            "screenshots/ holds no image: the first is the cover", which
//            is the library working as designed, not a call-shape error.)
//   TODO 2 — VERIFIED: with the 4 staged screenshots in place, two runs
//            exit 0 in ~0.9 s and produce byte-identical trees
//            (diff -r clean); dossier.json 1,305,182 bytes (cap 1.5 MiB).
//   TODO 3 — the short refusal message stands: print the library's
//            message and exit 1, never hand in a partial entry.
// NOTE: Phase 3 captured the final 4 screenshots into screenshots/
// (verified: 4 PNGs, 1024×576, each ≤256 KiB); the hand-in refuses
// until they exist, so a build without them still fails loudly.
//
// What the finished program must do, every run:
//   1. Pick the output folder from MAKEFUN_OUTPUT_DIR, or /output in the grader.
//   2. Create that folder FIRST, then delete only what is inside it — never
//      the folder itself, because the grader bind-mounts it and removing it
//      breaks the run.
//   3. Copy game/ and screenshots/ out of this repository, in sorted order,
//      so two runs produce byte-identical output (no timestamps, no random
//      names anywhere in the copy).
//   4. Build /output/dossier.json with buildDossier from the vendored kit
//      library and write it next to the copied trees.
//   5. Print a one-line summary and exit 0. Any refusal from the library
//      (too many files, an oversize screenshot, a missing index.html) prints
//      to stderr and exits 1 instead, so a bad entry is never silently handed in.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, as the kit's starter states them: only text_max_bytes
// shapes the dossier's bytes; the rest refuse an entry the scorer would
// refuse anyway (more than 4 screenshots or one over 256 KiB; more than 993
// files in game/ or 48 MiB of game files in all, or a game/ path over
// 1000 bytes). /output itself caps at 1000 entries and 64 MiB in total,
// shared by game/, screenshots/ and dossier.json, so leave them room.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function emptyOutputDir(dir: string): void {
  // Create first, then clear only the contents, in sorted order.
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir).sort()) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copySorted(from: string, to: string): { files: number; bytes: number } {
  // Every level sorts its entries by name before copying, so the walk order
  // is stable and two runs produce the same tree.
  let files = 0;
  let bytes = 0;
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const source = join(from, entry.name);
    const target = join(to, entry.name);
    if (entry.isDirectory()) {
      const sub = copySorted(source, target);
      files += sub.files;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      cpSync(source, target);
      files += 1;
      bytes += statSync(source).size;
    }
  }
  return { files, bytes };
}

function handInWindwright(): void {
  const gameDir = join(repoDir, 'game');
  const shotsDir = join(repoDir, 'screenshots');
  for (const needed of [gameDir, shotsDir]) {
    if (!existsSync(needed)) {
      console.error(`WINDWRIGHT hand-in failed: missing required directory ${needed}`);
      process.exitCode = 1;
      return;
    }
  }

  emptyOutputDir(outputDir);
  const game = copySorted(gameDir, join(outputDir, 'game'));
  const shots = copySorted(shotsDir, join(outputDir, 'screenshots'));

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(outputDir, caps);
  } catch (error) {
    // buildDossier stops at its first refusal; its message names the file and
    // the cap. Print it and fail loudly — never hand in a partial entry.
    console.error(`WINDWRIGHT hand-in failed: no dossier.json written: ${(error as Error).message}`);
    process.exitCode = 1;
    return;
  }
  writeFileSync(join(outputDir, 'dossier.json'), dossier);

  console.log(`WINDWRIGHT hand-in built into ${outputDir}`);
  console.log(`copied files: ${game.files + shots.files} (${game.bytes + shots.bytes} bytes; game ${game.files}, screenshots ${shots.files})`);
  console.log(`dossier.json: ${dossier.byteLength} bytes`);
  console.log('build complete, exit 0');
}

handInWindwright();
