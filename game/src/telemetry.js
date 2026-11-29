// telemetry.js — the five visible-physics layers' numbers. The drawing lives
// in render.js; this module computes where the reticles sit, what the quill
// arrows say, and how the ghost trajectory reads. CoM is the mass centroid
// of the craft; CoL is the lift centroid (wing midpoints + bladder
// midpoints, plus the blueprint preview wing while one is being dragged,
// which is what visibly pulls CoL up in screenshot 2).

import { nodeById } from './skyPhysics.js';

export function comPos(world) {
  const ns = world.nodes.filter((n) => world.craft && world.craft.nodeIds.has(n.id));
  if (!ns.length) return null;
  let x = 0, y = 0, m = 0;
  for (const n of ns) { x += n.x * n.mass; y += n.y * n.mass; m += n.mass; }
  return { x: x / m, y: y / m };
}

export function colPos(world) {
  if (!world.craft) return null;
  let x = 0, y = 0, w = 0;
  const add = (px, py, weight) => { x += px * weight; y += py * weight; w += weight; };
  for (const p of world.parts) {
    if (p.broken) continue;
    if (p.type === 'wing' && p.kind === 'link') {
      const a = nodeById(world, p.a);
      const b = nodeById(world, p.b);
      if (a && b) add((a.x + b.x) / 2, (a.y + b.y) / 2, 3);
    } else if (p.type === 'bladder') {
      const n = nodeById(world, p.a);
      if (n) add(n.x, n.y, 2);
    }
  }
  // The blueprint preview wing pulls CoL toward itself while dragging.
  const d = world.ui.drag;
  if (d && d.tool === 'wing' && d.endNode) {
    add((d.ax + d.endNode.x) / 2, (d.ay + d.endNode.y) / 2 - 14, 4);
  }
  if (w === 0) return comPos(world);
  return { x: x / w, y: y / w };
}

// Vector quills from the centre of pressure: {x, y, dx, dy, label, color}.
export function quills(world) {
  const out = [];
  const a = world.aero;
  const c = comPos(world);
  if (!c || !world.craft) return out;
  // Wing midpoint = centre of pressure for lift.
  let wingMid = null;
  for (const p of world.parts) {
    if (p.type === 'wing' && p.kind === 'link' && !p.broken) {
      const na = nodeById(world, p.a);
      const nb = nodeById(world, p.b);
      if (na && nb) { wingMid = { x: (na.x + nb.x) / 2, y: (na.y + nb.y) / 2 }; break; }
    }
  }
  const scale = (n) => Math.min(64, 18 + n * 0.09);
  if (wingMid) {
    out.push({
      x: wingMid.x, y: wingMid.y, dx: 0, dy: -scale(a.lift), lxOff: 36,
      label: `↑ LIFT: ${Math.round(a.lift)}N`, color: '#10B981',
    });
  }
  let bladMid = null;
  for (const p of world.parts) {
    if (p.type === 'bladder' && !p.broken) {
      const n = nodeById(world, p.a);
      if (n) { bladMid = { x: n.x, y: n.y }; break; }
    }
  }
  if (bladMid) {
    out.push({
      x: bladMid.x, y: bladMid.y, dx: 0, dy: -scale(a.buoy / 2), lxOff: -36,
      label: `↑ BUOYANCY: ${Math.round(a.buoy)}N`, color: '#2DD4BF',
    });
  }
  let propNode = null;
  for (const p of world.parts) {
    if (p.type === 'prop' && !p.broken) { propNode = nodeById(world, p.a); break; }
  }
  if (propNode) {
    out.push({
      x: propNode.x, y: propNode.y, dx: scale(a.thrust), dy: 0, lxOff: 0,
      label: `→ THRUST: ${Math.round(a.thrust)}N`, color: '#38BDF8',
    });
  }
  out.push({
    x: c.x, y: c.y + 48, dx: -scale(a.drag), dy: 0, lxOff: 0,
    label: `← DRAG: ${Math.round(a.drag)}N`, color: '#FB7185',
  });
  return out;
}

// Dotted trajectory arc through the ghost hulls and the live craft.
export function trajectoryPoints(world) {
  const pts = world.ghosts.map((g) => ({ x: g.x, y: g.y }));
  const c = comPos(world);
  if (c) pts.push({ x: c.x, y: c.y });
  return pts;
}
