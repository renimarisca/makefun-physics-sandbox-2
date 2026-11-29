// shots.js — deterministic ?shot= staging for the 4 submission screenshots.
// Each stage rebuilds its preset in the exact staged state, freezes the sim
// (paused, world.shot = true so no pause banner appears), and main.js then
// paints twice and sets window.__shotReady. seed=1 everywhere.

import { loadPreset } from './presets.js';

function nearestCraftNode(world, x, y) {
  let best = null;
  let bestD = 1e9;
  for (const n of world.nodes) {
    if (!world.craft || !world.craft.nodeIds.has(n.id)) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) { best = n; bestD = d; }
  }
  return best;
}

function freeze(world) {
  world.shot = true;
  world.paused = true;
}

export function stageShot(name, world) {
  if (name === 'blueprint') {
    // [R: RESET] then select [2] CAMBER WING, drag upper mast -> forward node.
    loadPreset(world, 1);
    world.ui.tool = 'wing';
    const mast = nearestCraftNode(world, 412, 172);
    const fwd = nearestCraftNode(world, 604, 203);
    world.ui.drag = {
      tool: 'wing',
      ax: mast ? mast.x : 412, ay: mast ? mast.y : 172,
      bx: fwd ? fwd.x : 604, by: fwd ? fwd.y : 203,
      startNode: mast, endNode: fwd,
    };
    freeze(world);
    return;
  }
  if (name === 'skycrane') {
    loadPreset(world, 2);
    freeze(world);
    return;
  }
  if (name === 'hurricane') {
    loadPreset(world, 3);
    freeze(world);
    return;
  }
  // Default: albatross, Preset 1 at t = 1.6 s.
  loadPreset(world, 1);
  freeze(world);
}
