// input.js — mouse and keyboard. Click-drag spawns links between snap
// nodes (blueprint ghost + EST. LIFT tooltip while dragging), click spawns
// fittings, right-click deletes a part or cuts a tether, wheel tunes wing
// camber while placing, keys drive play/pause, slow-mo, pitch, tether cut,
// reset and clear. All HUD clicks go through hud.js hit-testing.

import { PLAY_TOP, PLAY_BOTTOM, TOOLBAR_Y, GALE_MIN, GALE_MAX, toolByKey } from './config.js';
import { makeNode, makeLink, makeFitting } from './parts.js';
import { nodeById, cutTethers } from './skyPhysics.js';
import { loadPreset } from './presets.js';
import { hitHUD, hudLayout } from './hud.js';

const SNAP_DIST = 28;

function nearestNode(world, x, y, maxDist = SNAP_DIST) {
  let best = null;
  let bestD = maxDist;
  for (const n of world.nodes) {
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) { best = n; bestD = d; }
  }
  return best;
}

function ensureNode(world, x, y, node, mass = 4) {
  if (node) return node;
  const n = makeNode(x, y, mass);
  world.nodes.push(n);
  return n;
}

function finishDrag(world) {
  const d = world.ui.drag;
  if (!d) return;
  world.ui.drag = null;
  if (!d.startNode && !d.endNode) return;
  const a = ensureNode(world, d.ax, d.ay, d.startNode, 4);
  const b = ensureNode(world, d.bx, d.by, d.endNode, 4);
  if (a.id === b.id) return;
  if (Math.hypot(b.x - a.x, b.y - a.y) < 12) return;
  const opts = { group: 'player' };
  if (d.tool === 'tether') opts.slack = 0.18;
  if (d.tool === 'wing') opts.camber = world.camber;
  const l = makeLink(d.tool, a, b, opts);
  world.parts.push(l);
}

function spawnFitting(world, toolId, x, y) {
  const snap = nearestNode(world, x, y, 40);
  if (toolId === 'turbine') {
    const n = ensureNode(world, x, y, snap, 12);
    const f = makeFitting('turbine', n, { group: 'player', angle: 0 });
    world.parts.push(f);
    return;
  }
  if (toolId === 'pagoda') {
    const n = ensureNode(world, x, y, snap, 4);
    const f = makeFitting('pagoda', n, { group: 'player' });
    world.parts.push(f);
    // Hang it from the nearest node above, if one is close.
    const above = nearestNode(world, x, y - 46, 60);
    if (above && above.id !== n.id) {
      world.parts.push(makeLink('tether', above, n, { group: 'player', slack: 0.05 }));
    }
    return;
  }
  // bladder / prop / ballast hang on a node.
  const n = ensureNode(world, x, y, snap, toolId === 'ballast' ? 45 : 4);
  const f = makeFitting(toolId, n, { group: 'player' });
  world.parts.push(f);
  if (toolId === 'ballast') {
    // Sling the wheel from the nearest node above.
    const above = nearestNode(world, n.x, n.y - 70, 90);
    if (above && above.id !== n.id) {
      world.parts.push(makeLink('tether', above, n, { group: 'player', slack: 0.18 }));
    }
  }
}

function deleteAt(world, x, y) {
  let best = null;
  let bestD = 22;
  for (const p of world.parts) {
    if (p.broken) continue;
    let px, py;
    if (p.kind === 'link') {
      const a = nodeById(world, p.a);
      const b = nodeById(world, p.b);
      if (!a || !b) continue;
      px = (a.x + b.x) / 2; py = (a.y + b.y) / 2;
    } else {
      const n = nodeById(world, p.a);
      if (!n) continue;
      px = n.x; py = n.y;
    }
    const d = Math.hypot(px - x, py - y);
    if (d < bestD) { best = p; bestD = d; }
  }
  if (!best) return;
  best.broken = true;
  if (best.type === 'tether') {
    const a = nodeById(world, best.a);
    const b = nodeById(world, best.b);
    const mx = a && b ? (a.x + b.x) / 2 : x;
    const my = a && b ? (a.y + b.y) / 2 : y;
    world.badges.push({ text: '⚡ TETHER CUT!', x: mx, y: my - 16, ttl: 1.5, max: 1.5, color: '#38BDF8' });
  }
}

export function clearPlayerParts(world) {
  const keep = world.parts.filter((p) => p.group !== 'player' || p.broken);
  const removed = world.parts.filter((p) => p.group === 'player' && !p.broken);
  world.parts = keep;
  // Drop nodes that nothing references any more (except pinned anchors).
  const used = new Set();
  for (const p of world.parts) {
    if (p.a != null) used.add(p.a);
    if (p.b != null) used.add(p.b);
    if (p.anchor != null) used.add(p.anchor);
  }
  if (world.craft) for (const id of world.craft.nodeIds) used.add(id);
  world.nodes = world.nodes.filter((n) => n.pinned || used.has(n.id));
  return removed.length;
}

export function createInput(canvas, world) {
  const toLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 1024,
      y: ((e.clientY - r.top) / r.height) * 576,
    };
  };

  canvas.addEventListener('mousedown', (e) => {
    const { x, y } = toLocal(e);
    if (e.button === 2) { deleteAt(world, x, y); return; }
    const hit = hitHUD(x, y);
    if (hit) {
      if (hit.kind === 'tool') world.ui.tool = hit.id;
      else if (hit.kind === 'preset') loadPreset(world, hit.n);
      else if (hit.kind === 'slider') {
        world.ui.sliderDrag = true;
        setGale(world, hit.slider, x);
      } else if (hit.kind === 'chip') {
        if (hit.action === 'pause') world.paused = !world.paused;
        else if (hit.action === 'cut') cutTethers(world);
        else if (hit.action === 'pitch') world.aoa = Math.min(25, world.aoa + 5);
        else if (hit.action === 'reset') loadPreset(world, world.preset);
        else if (hit.action === 'clear') clearPlayerParts(world);
      }
      return;
    }
    if (y < PLAY_TOP || y > PLAY_BOTTOM) return;
    const tool = world.ui.tool;
    if (tool === 'spar' || tool === 'wing' || tool === 'tether') {
      const start = nearestNode(world, x, y);
      world.ui.drag = {
        tool, ax: x, ay: y, bx: x, by: y,
        startNode: start, endNode: null,
      };
    } else {
      spawnFitting(world, tool, x, y);
    }
  });

  canvas.addEventListener('mousemove', (e) => {
    const { x, y } = toLocal(e);
    world.ui.hover = { x, y };
    if (world.ui.sliderDrag) {
      setGale(world, hudLayout().slider, x);
      return;
    }
    const d = world.ui.drag;
    if (d) {
      d.bx = x;
      d.by = y;
      d.endNode = nearestNode(world, x, y);
    }
  });

  window.addEventListener('mouseup', () => {
    world.ui.sliderDrag = false;
    if (world.ui.drag) finishDrag(world);
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (world.ui.drag && world.ui.drag.tool === 'wing') {
      world.camber = Math.min(0.8, Math.max(0.1, world.camber + (e.deltaY < 0 ? 0.05 : -0.05)));
    }
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      if (e.shiftKey) world.slowmo = !world.slowmo;
      else world.paused = !world.paused;
    } else if (e.key === 'Shift') {
      world.slowmo = true;
    } else if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') {
      world.aoa = Math.min(25, world.aoa + 1);
    } else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') {
      world.aoa = Math.max(-20, world.aoa - 1);
    } else if (e.key === 'e' || e.key === 'E') {
      cutTethers(world);
    } else if (e.key === 'r' || e.key === 'R') {
      loadPreset(world, world.preset);
    } else if (e.key === 'c' || e.key === 'C') {
      clearPlayerParts(world);
    } else if (/^[1-8]$/.test(e.key)) {
      const t = toolByKey(e.key);
      if (t) world.ui.tool = t.id;
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'Shift') world.slowmo = false;
  });
}

function setGale(world, slider, x) {
  const frac = Math.min(1, Math.max(0, (x - slider.x) / slider.w));
  world.gale = Math.round(GALE_MIN + frac * (GALE_MAX - GALE_MIN));
}
