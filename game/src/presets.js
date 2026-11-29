// presets.js — the three preset scenes. Each builder clears the world and
// rebuilds it in its staged, mid-action state (Preset 1 at t=1.6 s, Preset 2
// at t=2.1 s just after the tether cut, Preset 3 at t=2.4 s in the
// hurricane). Positions are explicit world coordinates; velocities are
// staged through prev positions so the first live step continues the motion.
//
// Counts are kept self-consistent: Preset 1 has 14 vehicle parts + 8 spire
// parts = 22 built parts (the spec's "5 Balsa Spars" for the spire would
// make 23, so the spire carries 4 spars; the 4th pagoda of the 3/4 result
// lies already shattered at the atoll base as debris, not a built part).

import { W, PLAY_TOP, PLAY_BOTTOM, RIBBON_COUNT, PX_PER_M } from './config.js';
import { makeNode, makeLink, makeFitting, resetIds } from './parts.js';
import {
  createWorld, spawnSplinters, spawnShards, addBadge,
} from './skyPhysics.js';

function rot(x, y, deg) {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: x * c - y * s, y: x * s + y * c };
}

// Place local points (x forward, y down from centre) into the world,
// rotated by angleDeg. Returns a name -> node map.
function placeNodes(world, centre, angleDeg, defs) {
  const out = {};
  for (const [name, lx, ly, mass] of defs) {
    const p = rot(lx, ly, angleDeg);
    const n = makeNode(centre.x + p.x, centre.y + p.y, mass ?? 8);
    world.nodes.push(n);
    out[name] = n;
  }
  return out;
}

// Give a node a staged velocity (px/s) via its previous position.
function stageVelocity(node, vx, vy, dt = 1 / 60) {
  node.px = node.x - vx * dt;
  node.py = node.y - vy * dt;
  node.vx = vx;
  node.vy = vy;
}

function seedRibbons(world) {
  world.ribbons = [];
  for (let i = 0; i < RIBBON_COUNT; i++) {
    const x = world.rng.range(0, W);
    const y = world.rng.range(PLAY_TOP + 8, PLAY_BOTTOM - 8);
    world.ribbons.push({ x, y, px: x, py: y, ms: 15 });
  }
}

function seedGhosts(world) {
  const c = { x: 0, y: 0 };
  const ns = [...world.craft.nodeIds].map((id) => world.nodes.find((n) => n.id === id));
  for (const n of ns) { c.x += n.x; c.y += n.y; }
  c.x /= ns.length; c.y /= ns.length;
  const offs = ns.map((n) => ({ x: n.x - c.x, y: n.y - c.y }));
  world.ghosts = [];
  for (let k = 5; k >= 1; k--) {
    world.ghosts.push({
      x: c.x - k * 52, y: c.y + k * 9 - k * k * 1.1,
      pitch: -14, pts: offs,
    });
  }
}

// ---------------------------------------------------------------- Preset 1

export function buildPreset1(world) {
  world.preset = 1;
  world.time = 1.6;
  world.gale = 34;
  world.aoa = 14;
  world.turbines = [{ x: 95, y: 315, angle: 0 }];

  // --- Albatross Mk-IV, centre (460, 240), pitch -14 deg (nose up) ---
  const cn = placeNodes(world, { x: 460, y: 240 }, -14, [
    ['tail', -170, 8, 8], ['keel', -20, 14, 8], ['nose', 150, -6, 8],
    ['mastTop', -30, -78, 6], ['wingUp', 60, -62, 4], ['wingLo', 80, 30, 4],
    ['blad1', -70, -95, 3], ['blad2', 60, -88, 3],
    ['prop', 168, -6, 6], ['ballast', -10, 95, 45], ['boom', -120, 45, 4],
  ]);
  const craftIds = new Set(Object.values(cn).map((n) => n.id));
  world.craft = {
    nodeIds: craftIds, name: 'ALBATROSS CRAFT', keel: [cn.tail.id, cn.nose.id],
    startX: 0,
  };
  const link = (type, a, b, opts = {}) => {
    const l = makeLink(type, a, b, { ...opts, group: 'vehicle' });
    world.parts.push(l);
    return l;
  };
  link('spar', cn.tail, cn.nose);            // keel
  link('spar', cn.keel, cn.mastTop);         // mast
  link('spar', cn.keel, cn.boom);            // boom
  link('spar', cn.mastTop, cn.nose);         // diagonal
  link('wing', cn.mastTop, cn.wingUp);       // upper camber wing
  link('wing', cn.keel, cn.wingLo);          // lower camber wing
  link('tether', cn.mastTop, cn.nose);       // rigging
  link('tether', cn.mastTop, cn.tail);       // rigging
  link('tether', cn.keel, cn.ballast);       // ballast sling
  link('tether', cn.mastTop, cn.ballast);    // ballast sling
  const fit = (type, node, opts = {}) => {
    const f = makeFitting(type, node, { ...opts, group: 'vehicle' });
    world.parts.push(f);
    return f;
  };
  const b1 = fit('bladder', cn.blad1); b1.anchor = cn.mastTop.id;
  const b2 = fit('bladder', cn.blad2); b2.anchor = cn.keel.id;
  const pr = fit('prop', cn.prop); pr.anchor = cn.nose.id;
  fit('ballast', cn.ballast);
  // 14 vehicle parts: 4 spars + 2 wings + 2 bladders + 1 prop + 1 ballast + 4 tethers.

  // Stage the flight: 18.4 m/s forward, slight climb, ballast swinging east.
  for (const n of Object.values(cn)) stageVelocity(n, 101, -12);
  stageVelocity(cn.ballast, 118, 26);

  // --- Eastern Chime Spire, base (715, 420), leaning 26 deg right ---
  const base = { x: 715, y: 420 };
  const sp = {};
  const spDef = [
    ['baseL', -25, 0, 10, true], ['baseR', 25, 0, 10, true],
    ['midL', -18, 90, 6, false], ['midR', 18, 90, 6, false],
    ['topL', -12, 180, 5, false], ['topR', 12, 180, 5, false],
    ['apex', 0, 230, 4, false],
  ];
  for (const [name, lx, lyUp, mass, pinned] of spDef) {
    const p = rot(lx, -lyUp, 26);
    const n = makeNode(base.x + p.x, base.y + p.y, mass, pinned);
    world.nodes.push(n);
    sp[name] = n;
  }
  const slink = (type, a, b, broken = false) => {
    const l = makeLink(type, a, b, { group: 'spire' });
    l.broken = broken;
    world.parts.push(l);
    return l;
  };
  slink('spar', sp.baseL, sp.topL);                 // left upright, intact
  slink('spar', sp.baseR, sp.topR, true);           // right upright, snapped
  slink('spar', sp.midL, sp.topR, true);            // cross brace, snapped
  slink('spar', sp.midR, sp.topL, true);            // cross brace, snapped
  const guyAnchor = makeNode(905, 405, 4, true);
  world.nodes.push(guyAnchor);
  slink('tether', sp.apex, guyAnchor); // guy-wire to atoll
  const sfit = (type, node, broken = false) => {
    const f = makeFitting(type, node, { group: 'spire' });
    f.broken = broken;
    world.parts.push(f);
    return f;
  };
  sfit('pagoda', sp.midR, true);    // tier 1, shattered
  sfit('pagoda', sp.topR, true);    // tier 2, shattering
  sfit('pagoda', sp.apex, false);   // tier 3, the one survivor
  // 8 spire parts: 4 spars + 1 guy-wire + 3 pagodas. 14 + 8 = 22.
  for (const n of [sp.midL, sp.midR, sp.topL, sp.topR, sp.apex]) stageVelocity(n, 26, 8);

  world.spire = {
    tiltDeg: 26, jointsSnapped: 3,
    tiers: [
      { x: (sp.midL.x + sp.midR.x) / 2, y: (sp.midL.y + sp.midR.y) / 2 },
      { x: (sp.topL.x + sp.topR.x) / 2, y: (sp.topL.y + sp.topR.y) / 2 },
      { x: sp.apex.x, y: sp.apex.y },
    ],
  };
  world.score = { pagodas: 3, pagodaTotal: 4, strikes: 1, distanceM: 150, points: 1150 };
  world.craft.startX = 460 - 150 * PX_PER_M;
  world.aero = { lift: 480, buoy: 320, thrust: 380, drag: 155, speedMs: 18.4 };

  // Mid-collapse debris: 16 splinters + 22 shards around the break points.
  spawnSplinters(world, 795, 255, 16);
  spawnShards(world, 770, 330, 10);
  spawnShards(world, 800, 258, 7);
  spawnShards(world, 880, 425, 5); // the fallen 4th pagoda at the atoll base
  addBadge(world, '⚡ SPAR SHEAR: 590N!', 795, 232);
  addBadge(world, '+250 PAGODA SHATTER!', 748, 302);
  addBadge(world, '+400 AERIAL STRIKE!', 700, 140);

  seedRibbons(world);
  seedGhosts(world);
}

// ---------------------------------------------------------------- Preset 2

export function buildPreset2(world) {
  world.preset = 2;
  world.time = 2.1;
  world.gale = 34;
  world.aoa = 8;
  world.turbines = [{ x: 95, y: 315, angle: 0 }];

  // Twin-bladder sky-crane, centre (430, 200), recoiling upward after the cut.
  const cn = placeNodes(world, { x: 430, y: 200 }, -6, [
    ['tail', -130, 6, 8], ['keel', 0, 12, 8], ['nose', 130, -4, 8],
    ['mastTop', 0, -70, 6], ['blad1', -60, -88, 3], ['blad2', 60, -88, 3],
    ['prop', 148, -4, 6], ['bal1', -60, 130, 45], ['bal2', 60, 145, 45],
  ]);
  const craftIds = new Set(Object.values(cn).map((n) => n.id));
  world.craft = {
    nodeIds: craftIds, name: 'TWIN-BLADDER SKY-CRANE', keel: [cn.tail.id, cn.nose.id],
    startX: 430,
  };
  const link = (type, a, b, opts = {}) => {
    const l = makeLink(type, a, b, { ...opts, group: 'vehicle' });
    world.parts.push(l);
    return l;
  };
  link('spar', cn.tail, cn.nose);
  link('spar', cn.keel, cn.mastTop);
  link('spar', cn.mastTop, cn.nose);
  link('spar', cn.mastTop, cn.tail);
  const cut1 = link('tether', cn.keel, cn.bal1); cut1.broken = true;
  const cut2 = link('tether', cn.keel, cn.bal2); cut2.broken = true;
  const fit = (type, node, opts = {}) => {
    const f = makeFitting(type, node, { ...opts, group: 'vehicle' });
    world.parts.push(f);
    return f;
  };
  const b1 = fit('bladder', cn.blad1); b1.anchor = cn.mastTop.id;
  const b2 = fit('bladder', cn.blad2); b2.anchor = cn.keel.id;
  const pr = fit('prop', cn.prop); pr.anchor = cn.nose.id;
  fit('ballast', cn.bal1);
  fit('ballast', cn.bal2);
  // Ballasts are no longer craft nodes: they fall free on gold parabolas.
  world.craft.nodeIds.delete(cn.bal1.id);
  world.craft.nodeIds.delete(cn.bal2.id);
  for (const n of [cn.tail, cn.keel, cn.nose, cn.mastTop, cn.blad1, cn.blad2, cn.prop]) {
    stageVelocity(n, 66, -46); // recoil upward after the drop
  }
  stageVelocity(cn.bal1, 78, 185);
  stageVelocity(cn.bal2, 70, 205);
  world.parabolas = [
    { x0: 372, y0: 238, x1: cn.bal1.x, y1: cn.bal1.y },
    { x0: 492, y0: 248, x1: cn.bal2.x, y1: cn.bal2.y },
  ];

  // Pagoda Bridge, deck y 430, x 250..900 — 16 parts.
  const deckX = [250, 370, 490, 610, 730, 850];
  const deck = deckX.map((x) => {
    const pinned = x === 250 || x === 850;
    const n = makeNode(x, 430, 6, pinned);
    world.nodes.push(n);
    return n;
  });
  const postBase = deckX.map((x) => {
    const n = makeNode(x, 472, 6, true);
    world.nodes.push(n);
    return n;
  });
  const blink = (type, a, b, broken = false) => {
    const l = makeLink(type, a, b, { group: 'bridge' });
    l.broken = broken;
    world.parts.push(l);
    return l;
  };
  for (let i = 0; i < deck.length - 1; i++) blink('spar', deck[i], deck[i + 1], i === 1 || i === 3);
  for (let i = 0; i < deck.length; i++) blink('spar', deck[i], postBase[i]);
  blink('spar', deck[1], postBase[2]);
  blink('spar', deck[3], postBase[4]);
  // 13 spars (5 deck + 6 posts + 2 braces) + 3 pagodas = 16 bridge parts.
  const bfit = (node) => {
    const f = makeFitting('pagoda', node, { group: 'bridge' });
    world.parts.push(f);
    return f;
  };
  bfit(deck[1]); bfit(deck[3]); bfit(deck[4]);
  // 16 bridge parts total: 13 spars + 3 pagodas.
  world.score = { pagodas: 0, pagodaTotal: 4, strikes: 0, distanceM: 0, points: 0 };
  world.aero = { lift: 0, buoy: 320, thrust: 380, drag: 120, speedMs: 12 };
  addBadge(world, '⚡ TETHER RELEASED!', 430, 282, '#38BDF8');
  seedRibbons(world);
  seedGhosts(world);
}

// ---------------------------------------------------------------- Preset 3

export function buildPreset3(world) {
  world.preset = 3;
  world.time = 2.4;
  world.gale = 50;
  world.aoa = 24; // stalled
  world.turbines = [{ x: 95, y: 315, angle: 0 }];

  // Hurricane ornithopter, centre (450, 260): left wing sheared off, right stalled.
  const cn = placeNodes(world, { x: 450, y: 260 }, -10, [
    ['tail', -120, 6, 8], ['keel', 0, 10, 8], ['nose', 130, -4, 8],
    ['mastTop', 0, -65, 6], ['wingR', 70, -30, 4], ['prop', 148, -4, 6],
  ]);
  const wingLoose = makeNode(348, 306, 4);
  world.nodes.push(wingLoose);
  const craftIds = new Set(Object.values(cn).map((n) => n.id));
  world.craft = {
    nodeIds: craftIds, name: 'HURRICANE ORNITHOPTER', keel: [cn.tail.id, cn.nose.id],
    startX: 450 - 242 * PX_PER_M,
  };
  const link = (type, a, b, opts = {}) => {
    const l = makeLink(type, a, b, { ...opts, group: 'vehicle' });
    world.parts.push(l);
    return l;
  };
  link('spar', cn.tail, cn.nose);
  link('spar', cn.keel, cn.mastTop);
  link('spar', cn.mastTop, cn.nose);
  const wL = link('wing', cn.mastTop, wingLoose); wL.broken = true; // sheared off
  link('wing', cn.keel, cn.wingR); // stalled, drooping
  const pr = makeFitting('prop', cn.prop, { group: 'vehicle' });
  pr.anchor = cn.nose.id;
  world.parts.push(pr);
  for (const n of Object.values(cn)) stageVelocity(n, 51, 24);
  stageVelocity(wingLoose, -40, 150);
  world.looseWing = { node: wingLoose, anchor: { x: 400, y: 218 } };

  // The spire, fully collapsed: rubble on the atoll, every joint gone.
  const base = { x: 715, y: 420 };
  const sp = {};
  const spDef = [
    ['baseL', -25, 0, true], ['baseR', 25, 0, true],
    ['midL', 60, 40, false], ['midR', 110, 55, false],
    ['topL', 150, 30, false], ['topR', 185, 60, false], ['apex', 220, 35, false],
  ];
  for (const [name, lx, lyUp, pinned] of spDef) {
    const n = makeNode(base.x + lx * 0.9, base.y - lyUp * 0.4 + 18, 6, pinned);
    world.nodes.push(n);
    sp[name] = n;
  }
  const slink = (a, b) => {
    const l = makeLink('spar', a, b, { group: 'spire' });
    l.broken = true;
    world.parts.push(l);
    return l;
  };
  slink(sp.baseL, sp.topL); slink(sp.baseR, sp.topR);
  slink(sp.midL, sp.topR); slink(sp.midR, sp.topL);
  for (const name of ['midL', 'midR', 'topL', 'topR', 'apex']) {
    const f = makeFitting('pagoda', sp[name], { group: 'spire' });
    f.broken = true;
    world.parts.push(f);
  }
  world.spire = { tiltDeg: 34, jointsSnapped: 6 };
  world.score = { pagodas: 4, pagodaTotal: 4, strikes: 2, distanceM: 242, points: 2716 };
  world.banner = '★ CONSTRUCTION RESULT COMPLETE: 4/4 PAGODAS SHATTERED • 242m FLIGHT DISTANCE • SCORE: 3,200 ★';
  world.complete = true;
  world.aero = { lift: 120, buoy: 0, thrust: 380, drag: 410, speedMs: 9.2 };
  world.stalled = true;
  spawnSplinters(world, 400, 230, 10);
  spawnShards(world, 780, 380, 12);
  spawnShards(world, 860, 400, 10);
  addBadge(world, '⚡ WING STALL & SHEAR: 740N!', 420, 150, '#FB7185');
  seedRibbons(world);
  seedGhosts(world);
}

// ---------------------------------------------------------------- loader

export function loadPreset(world, n) {
  resetIds();
  world.nodes = [];
  world.parts = [];
  world.particles = [];
  world.ribbons = [];
  world.badges = [];
  world.ghosts = [];
  world.parabolas = [];
  world.looseWing = null;
  world.craft = null;
  world.spire = null;
  world.banner = null;
  world.complete = false;
  world.stalled = false;
  world.ghostTimer = 0;
  world.prevCentroid = null;
  world.ui.drag = null;
  world.ui.message = null;
  if (n === 2) buildPreset2(world);
  else if (n === 3) buildPreset3(world);
  else buildPreset1(world);
}
