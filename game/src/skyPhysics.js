// skyPhysics.js — the wind-tunnel sim. Verlet nodes + distance links, a
// laminar wind field (gale + thermal updraft + turbine cones + turbulence),
// lift/drag/buoyancy/thrust from real-ish aero formulas, and breakage when
// a link's strain passes its break load. All motion is deterministic: fixed
// 1/60 s steps, seeded RNG only, no wall clock inside the sim.

import {
  W, H, PLAY_TOP, PLAY_BOTTOM, STEP, PX_PER_M, GRAVITY_PX,
  GALE_DEFAULT,
} from './config.js';
import { LINK_PARAMS } from './parts.js';

const CONSTRAINT_PASSES = 10;
const MOTION_BOOST = 4;      // game-feel multiplier on craft aero accel
const STRAIN_TO_NEWTON = 5000;

export function createWorld(rng) {
  return {
    rng,
    time: 0,
    gale: GALE_DEFAULT,
    paused: false,
    slowmo: false,
    aoa: 14,                 // wing angle of attack, deg (-20..+25)
    camber: 0.35,
    preset: 1,
    nodes: [],
    parts: [],
    particles: [],
    ribbons: [],
    badges: [],
    ghosts: [],
    ghostTimer: 0,
    prevCentroid: null,
    craft: null,            // { nodeIds:Set, name, startX }
    spire: null,            // { tiltDeg, jointsSnapped }
    score: { pagodas: 0, pagodaTotal: 4, strikes: 0, distanceM: 0, points: 0 },
    banner: null,           // override banner text (preset 3 completion)
    complete: false,
    stalled: false,
    aero: { lift: 0, buoy: 0, thrust: 0, drag: 0, speedMs: 0 },
    ui: {
      tool: 'spar',
      drag: null,           // { tool, ax, ay, bx, by, startNode, endNode }
      hover: null,
      sliderDrag: false,
      message: null,
    },
  };
}

export function nodeById(world, id) {
  return world.nodes.find((n) => n.id === id);
}

// ---- wind field ---------------------------------------------------------

// Returns wind velocity in px/s plus its speed in m/s.
export function windAt(world, x, y) {
  let gx = world.gale * PX_PER_M;
  let gy = 0;
  // Central thermal gorge: amber updraft column at x 420, 28 m/s.
  const du = Math.abs(x - 420);
  if (du < 70 && y > 150 && y < PLAY_BOTTOM) {
    gy -= 28 * PX_PER_M * (1 - du / 70);
  }
  // Scenery turbines (the crag Gale Turbine) and placed emitters blow cones.
  const emitters = [
    ...(world.turbines ?? []),
    ...world.parts.filter((p) => p.type === 'turbine' && !p.broken).map((p) => {
      const n = nodeById(world, p.a);
      return n ? { x: n.x, y: n.y, angle: p.angle ?? 0 } : null;
    }).filter(Boolean),
  ];
  for (const t of emitters) {
    const dx = x - t.x;
    const dy = y - t.y;
    const dist = Math.hypot(dx, dy);
    const ang = t.angle ?? 0;
    if (dist < 280 && dist > 4) {
      const along = (dx * Math.cos(ang) + dy * Math.sin(ang)) / dist;
      if (along > 0.7) {
        const w = 30 * PX_PER_M * (1 - dist / 280) * along;
        gx += Math.cos(ang) * w;
        gy += Math.sin(ang) * w;
      }
    }
  }
  // Deflect around the craft so ribbons bend around wings and spars.
  if (world.craft) {
    const c = craftCentroid(world);
    if (c) {
      const dx = (x - c.x) / 190;
      const dy = (y - c.y) / 105;
      const d2 = dx * dx + dy * dy;
      if (d2 < 1 && d2 > 0.0001) {
        const d = Math.sqrt(d2);
        const push = 85 * (1 - d);
        gx += (dx / d) * push;
        gy += (dy / d) * push;
      }
    }
  }
  // Gentle seeded-feel turbulence (pure sine, no RNG in the loop).
  gx += Math.sin(y * 0.03 + world.time * 1.7) * 18;
  gy += Math.cos(x * 0.02 - world.time * 1.3) * 12;
  return { x: gx, y: gy, ms: Math.hypot(gx, gy) / PX_PER_M };
}

// ---- craft helpers ------------------------------------------------------

export function craftNodes(world) {
  if (!world.craft) return [];
  return world.nodes.filter((n) => world.craft.nodeIds.has(n.id));
}

export function craftCentroid(world) {
  const ns = craftNodes(world);
  if (!ns.length) return null;
  let x = 0, y = 0, m = 0;
  for (const n of ns) { x += n.x * n.mass; y += n.y * n.mass; m += n.mass; }
  return { x: x / m, y: y / m };
}

// Pitch from the keel line (tail -> nose nodes), degrees, nose-up positive.
export function craftPitch(world) {
  if (!world.craft || !world.craft.keel) return 0;
  const tail = nodeById(world, world.craft.keel[0]);
  const nose = nodeById(world, world.craft.keel[1]);
  if (!tail || !nose) return 0;
  return -Math.atan2(nose.y - tail.y, nose.x - tail.x) * 180 / Math.PI;
}

// ---- aero ---------------------------------------------------------------

export function computeAero(world) {
  const c = craftCentroid(world);
  if (!c) return world.aero;
  let vx = 0, vy = 0;
  if (world.prevCentroid) {
    vx = (c.x - world.prevCentroid.x) / STEP;
    vy = (c.y - world.prevCentroid.y) / STEP;
  }
  world.prevCentroid = { x: c.x, y: c.y };
  const speedMs = Math.hypot(vx, vy) / PX_PER_M;
  const aoa = world.aoa;
  // Clamp the speed the aero formulas see: lift grows with v^2, so an
  // uncapped speed is a runaway the first time the craft dives.
  const aeroSpeed = Math.min(speedMs, 40);
  const q = 0.5 * 1.225 * aeroSpeed * aeroSpeed;
  let cl = 1.15 * Math.sin((aoa + 10) * Math.PI / 180);
  const stalled = aoa > 22;
  if (stalled) cl *= 0.45;
  const wingArea = 5.0;
  const lift = Math.max(0, q * cl * wingArea);
  const bladders = world.parts.filter((p) => p.type === 'bladder' && !p.broken).length;
  const buoy = 160 * bladders;
  const props = world.parts.filter((p) => p.type === 'prop' && !p.broken).length;
  const thrust = props > 0 ? 380 : 0;
  const cd = 0.12 + 0.10 * Math.pow(aoa / 25, 2) + (stalled ? 0.35 : 0);
  const drag = q * cd * wingArea;
  world.aero = { lift, buoy, thrust, drag, speedMs };
  world.stalled = stalled;
  return world.aero;
}

// ---- particles / badges -------------------------------------------------

export function spawnSplinters(world, x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = world.rng.range(0, Math.PI * 2);
    const s = world.rng.range(40, 190);
    world.particles.push({
      kind: 'splinter', x, y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60,
      rot: world.rng.range(0, Math.PI * 2), vr: world.rng.range(-9, 9),
      life: world.rng.range(0.7, 1.4), maxLife: 1.4,
      size: world.rng.range(5, 13),
      color: world.rng.pick(['#D9A066', '#A9743F', '#E8B878']),
    });
  }
}

export function spawnShards(world, x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = world.rng.range(0, Math.PI * 2);
    const s = world.rng.range(30, 170);
    world.particles.push({
      kind: 'shard', x, y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40,
      rot: world.rng.range(0, Math.PI * 2), vr: world.rng.range(-12, 12),
      life: world.rng.range(0.9, 1.8), maxLife: 1.8,
      size: world.rng.range(4, 10),
      color: world.rng.pick(['#7DD3FC', '#FBBF24', '#EAF6FF']),
    });
  }
}

export function addBadge(world, text, x, y, color = '#FBBF24') {
  world.badges.push({ text, x, y, ttl: 1.5, max: 1.5, color });
}

// ---- breakage -----------------------------------------------------------

export function breakLink(world, link, forceN) {
  if (link.broken) return;
  link.broken = true;
  const a = nodeById(world, link.a);
  const b = nodeById(world, link.b);
  const mx = a && b ? (a.x + b.x) / 2 : 0;
  const my = a && b ? (a.y + b.y) / 2 : 0;
  // A snapped sling frees its ballast from the craft: it falls on its own.
  if (link.type === 'tether' && world.craft) {
    for (const n of [a, b]) {
      if (n && world.parts.some((p) => p.type === 'ballast' && p.a === n.id)) {
        world.craft.nodeIds.delete(n.id);
      }
    }
  }
  if (link.type === 'spar') {
    spawnSplinters(world, mx, my, 8);
    addBadge(world, `⚡ SPAR SHEAR: ${Math.round(forceN)}N!`, mx, my - 18);
  } else if (link.type === 'tether') {
    addBadge(world, '⚡ TETHER RELEASED!', mx, my - 18, '#38BDF8');
  } else if (link.type === 'wing') {
    spawnSplinters(world, mx, my, 6);
    addBadge(world, `⚡ WING STALL & SHEAR: ${Math.round(forceN)}N!`, mx, my - 18, '#FB7185');
  }
  if (world.spire) world.spire.jointsSnapped += 1;
}

export function shatterPagoda(world, part) {
  if (part.broken) return;
  part.broken = true;
  const n = nodeById(world, part.a);
  const x = n ? n.x : 0;
  const y = n ? n.y : 0;
  spawnShards(world, x, y, 14);
  world.score.pagodas += 1;
  world.score.points += 250;
  if (world.aero.speedMs > 10) {
    world.score.strikes += 1;
    world.score.points += 400;
    addBadge(world, '+400 AERIAL STRIKE!', x, y - 34, '#F59E0B');
  }
  addBadge(world, '+250 PAGODA SHATTER!', x, y - 14, '#FBBF24');
}

// ---- the fixed step -----------------------------------------------------

function stepNodes(world, dt) {
  const aero = world.aero;
  const craftIds = world.craft ? world.craft.nodeIds : new Set();
  const massKg = 62;
  const weightN = massKg * 9.8;
  // Craft net aero accel (m/s^2 -> px/s^2, boosted for game feel). Canvas
  // y points DOWN, so the (physics-up) vertical accel is negated; the
  // horizontal accel already points the right way.
  const clampA = (v) => Math.max(-60, Math.min(60, v));
  const axCraft = clampA(((aero.thrust - aero.drag) / massKg) * PX_PER_M * MOTION_BOOST);
  const ayCraft = -clampA(((aero.lift + aero.buoy - weightN) / massKg) * PX_PER_M * MOTION_BOOST);
  const c = craftCentroid(world);
  for (const n of world.nodes) {
    if (n.pinned) { n.px = n.x; n.py = n.y; continue; }
    const vx = (n.x - n.px) * 0.995;
    const vy = (n.y - n.py) * 0.995;
    let ax = 0;
    let ay = GRAVITY_PX;
    if (craftIds.has(n.id)) {
      ax += axCraft;
      ay = ayCraft; // aero net already includes weight
      // Soft wind-tunnel walls keep the craft in frame.
      if (c) {
        if (c.x > 880) ax -= (c.x - 880) * 1.4;
        if (c.x < 140) ax += (140 - c.x) * 1.4;
        if (c.y < 130) ay += (130 - c.y) * 1.4;
        if (c.y > 450) ay -= (c.y - 450) * 1.4;
      }
    } else {
      // Free parts feel the local wind.
      const w = windAt(world, n.x, n.y);
      const k = n.mass < 10 ? 1.1 : 0.35;
      ax += (w.x - vx / dt) * k;
      ay += (w.y - vy / dt) * k;
    }
    n.px = n.x;
    n.py = n.y;
    n.x += vx + ax * dt * dt;
    n.y += vy + ay * dt * dt;
    n.vx = vx / dt;
    n.vy = vy / dt;
  }
}

function solveLinks(world) {
  for (let pass = 0; pass < CONSTRAINT_PASSES; pass++) {
    for (const l of world.parts) {
      if (l.kind !== 'link' || l.broken) continue;
      const a = nodeById(world, l.a);
      const b = nodeById(world, l.b);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 0.0001;
      const params = LINK_PARAMS[l.type] ?? LINK_PARAMS.spar;
      const minLen = l.rest * (1 - (l.slack || 0));
      const maxLen = l.rest * (1 + (l.slack || 0));
      if (len >= minLen && len <= maxLen) continue;
      // Tethers never push apart; spars/wings hold both ways.
      if (l.type === 'tether' && len < maxLen) continue;
      const target = len > maxLen ? maxLen : minLen;
      const diff = (len - target) / len;
      const wa = a.pinned ? 0 : 1 / a.mass;
      const wb = b.pinned ? 0 : 1 / b.mass;
      const wsum = wa + wb;
      if (wsum === 0) continue;
      const fa = (wa / wsum) * diff * params.stiff;
      const fb = (wb / wsum) * diff * params.stiff;
      a.x += dx * fa;
      a.y += dy * fa;
      b.x -= dx * fb;
      b.y -= dy * fb;
    }
    // Fittings with an anchor (bladder straps, prop hub) hold softly to it.
    for (const f of world.parts) {
      if (f.kind !== 'fitting' || f.broken || f.anchor == null) continue;
      const n = nodeById(world, f.a);
      const an = nodeById(world, f.anchor);
      if (!n || !an) continue;
      const dx = an.x - n.x;
      const dy = an.y - n.y;
      const len = Math.hypot(dx, dy) || 0.0001;
      const rest = f.anchorRest ?? len;
      f.anchorRest = rest;
      const diff = (len - rest) / len * 0.5;
      if (!n.pinned) { n.x += dx * diff; n.y += dy * diff; }
    }
  }
}

function checkBreaks(world) {
  for (const l of world.parts) {
    if (l.kind !== 'link' || l.broken || l.breakN >= 9000) continue;
    const a = nodeById(world, l.a);
    const b = nodeById(world, l.b);
    if (!a || !b) continue;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    // Break force counts only stretch past the link's slack (a silk tether
    // going taut is normal; a spar bending past its rest length is not).
    // Tethers never break from compression; spars and wings do.
    const slack = l.slack || 0;
    const over = Math.max(0, len - l.rest * (1 + slack));
    const under = l.type === 'tether' ? 0 : Math.max(0, l.rest * (1 - slack) - len);
    const strain = (over + under) / l.rest;
    const force = strain * STRAIN_TO_NEWTON;
    l.stress = force;
    if (force > l.breakN) breakLink(world, l, force);
  }
  // Fast nodes smashing a pagoda shatter it.
  for (const p of world.parts) {
    if (p.type !== 'pagoda' || p.broken) continue;
    const n = nodeById(world, p.a);
    if (!n) continue;
    for (const o of world.nodes) {
      if (o.id === n.id) continue;
      const fast = Math.hypot(o.vx, o.vy) > 170;
      const near = Math.hypot(o.x - n.x, o.y - n.y) < 30;
      if (fast && near) { shatterPagoda(world, p); break; }
    }
  }
}

function stepParticles(world, dt) {
  for (const pt of world.particles) {
    pt.vy += GRAVITY_PX * dt * 0.6;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.rot += pt.vr * dt;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0 && p.y < H + 40);
  for (const b of world.badges) b.ttl -= dt;
  world.badges = world.badges.filter((b) => b.ttl > 0);
}

function stepRibbons(world, dt) {
  for (const r of world.ribbons) {
    const w = windAt(world, r.x, r.y);
    r.px = r.x;
    r.py = r.y;
    r.x += w.x * dt;
    r.y += w.y * dt;
    r.ms = w.ms;
    if (r.x > W + 20 || r.y > PLAY_BOTTOM + 20 || r.y < PLAY_TOP - 40 || r.x < -20) {
      r.x = world.rng.range(-10, 60);
      r.y = world.rng.range(PLAY_TOP + 10, PLAY_BOTTOM - 10);
      r.px = r.x;
      r.py = r.y;
    }
  }
}

function stepGhosts(world, dt) {
  world.ghostTimer += dt;
  if (world.ghostTimer < 0.3 || !world.craft) return;
  world.ghostTimer = 0;
  const ns = craftNodes(world);
  if (!ns.length) return;
  const c = craftCentroid(world);
  world.ghosts.push({
    x: c.x, y: c.y,
    pitch: craftPitch(world),
    pts: ns.map((n) => ({ x: n.x - c.x, y: n.y - c.y })),
  });
  if (world.ghosts.length > 5) world.ghosts.shift();
}

export function stepWorld(world, dt) {
  world.time += dt;
  computeAero(world);
  stepNodes(world, dt);
  solveLinks(world);
  checkBreaks(world);
  stepParticles(world, dt);
  stepRibbons(world, dt);
  stepGhosts(world, dt);
  // Flight distance in metres from the craft's start x.
  if (world.craft && world.craft.startX != null) {
    const c = craftCentroid(world);
    if (c) world.score.distanceM = Math.max(0, (c.x - world.craft.startX) / PX_PER_M);
  }
  // Spire keeps sagging once its joints are gone.
  if (world.spire && world.spire.jointsSnapped >= 3) {
    world.spire.tiltDeg = Math.min(34, world.spire.tiltDeg + dt * 1.2);
  }
}

export function scorePoints(world) {
  return world.score.points + Math.floor(world.score.distanceM) * 2;
}

// E: cut every tether slinging a ballast from the craft. The wheels fall
// free; the craft recoils upward from the released load.
export function cutTethers(world) {
  let cut = 0;
  for (const l of world.parts) {
    if (l.kind !== 'link' || l.type !== 'tether' || l.broken) continue;
    const a = nodeById(world, l.a);
    const b = nodeById(world, l.b);
    const slingsBallast = [a, b].some(
      (n) => n && world.parts.some((p) => p.type === 'ballast' && p.a === n.id),
    );
    if (!slingsBallast) continue;
    l.broken = true;
    cut += 1;
    const mid = { x: ((a?.x ?? 0) + (b?.x ?? 0)) / 2, y: ((a?.y ?? 0) + (b?.y ?? 0)) / 2 };
    addBadge(world, '⚡ TETHER RELEASED!', mid.x, mid.y - 18, '#38BDF8');
    for (const n of [a, b]) {
      if (n && world.craft && world.parts.some((p) => p.type === 'ballast' && p.a === n.id)) {
        world.craft.nodeIds.delete(n.id);
      }
    }
  }
  if (cut > 0 && world.craft) {
    for (const n of craftNodes(world)) {
      n.py = n.y + 46 * STEP; // upward recoil
    }
  }
  return cut;
}

export function resultText(world) {
  if (world.banner) return world.banner;
  const s = world.score;
  return `CONSTRUCTION RESULT: ${s.pagodas}/${s.pagodaTotal} PAGODAS SHATTERED • SCORE: ${scorePoints(world).toLocaleString('en-US')}`;
}
