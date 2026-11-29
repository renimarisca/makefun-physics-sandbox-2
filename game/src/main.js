// main.js — WINDWRIGHT boot and the one loop. Input is read every frame,
// the world advances in fixed 1/60 s steps (several in a slow frame, none
// in a fast one), and the renderer paints what is there. SHIFT holds
// slow-mo at 0.25x by stepping one fixed step in four. ?shot=albatross|
// blueprint|skycrane|hurricane (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, stepWorld } from './skyPhysics.js';
import { loadPreset } from './presets.js';
import { createInput } from './input.js';
import { drawWorld } from './render.js';
import { drawHUD } from './hud.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const world = createWorld(createRandom(seed));
loadPreset(world, 1);
// Read-only debug hook for play-testing (world state, never written by it).
window.__windwright = world;

function draw() {
  drawWorld(ctx, world);
  drawHUD(ctx, world);
}

function runShot(name) {
  stageShot(name, world);
  // Paint twice, synchronously: headless compositors do not reliably drive
  // requestAnimationFrame, and the staged frame must be exact, not timed.
  draw();
  draw();
  window.__shotReady = true;
}

function runGame() {
  createInput(canvas, world);
  let accumulator = 0;
  let last = performance.now();
  let stepCount = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (!world.paused) {
      while (accumulator >= STEP) {
        // Slow-mo: one fixed step in four, so sim time runs at 0.25x.
        if (!world.slowmo || stepCount % 4 === 0) stepWorld(world, STEP);
        stepCount += 1;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    draw();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !world.paused) world.paused = true;
  });

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
