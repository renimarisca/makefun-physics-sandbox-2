// parts.js — nodes, links and part records. A part is either a structural
// link between two nodes (spar / wing / tether) or a fitting hung on one
// node (bladder / prop / ballast / turbine / pagoda). Every part counts
// toward the top-bar "BUILT PARTS IN MOTION" total; links also constrain
// the verlet sim. Break loads come from the Argon concept: spar 550 N,
// tether 400 N, wing 700 N, pagoda 120 N.

let nextId = 1;

export function resetIds() { nextId = 1; }

// A verlet node: x/y now, px/py previous step (velocity is the difference).
export function makeNode(x, y, mass = 1, pinned = false) {
  return { id: nextId++, x, y, px: x, py: y, mass, pinned, vx: 0, vy: 0 };
}

// A structural part between two nodes. slack>0 means the link only pulls
// when stretched past rest*(1+slack) — silk tethers go slack, spars don't.
export function makeLink(type, a, b, opts = {}) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const rest = Math.hypot(dx, dy);
  const base = LINK_PARAMS[type] ?? LINK_PARAMS.spar;
  return {
    id: nextId++,
    kind: 'link',
    type,
    a: a.id,
    b: b.id,
    rest,
    slack: opts.slack ?? base.slack,
    breakN: opts.breakN ?? base.breakN,
    camber: opts.camber ?? 0.35,
    group: opts.group ?? 'player',
    broken: false,
    stress: 0,
  };
}

// A fitting hung on a single node (envelope, rotor, wheel, emitter, bell).
export function makeFitting(type, node, opts = {}) {
  return {
    id: nextId++,
    kind: 'fitting',
    type,
    a: node.id,
    b: null,
    group: opts.group ?? 'player',
    broken: false,
    angle: opts.angle ?? 0,
    spin: opts.spin ?? 0,
    ...opts.extra,
  };
}

export const LINK_PARAMS = {
  spar:    { breakN: 550, slack: 0,    stiff: 1.0 },
  wing:    { breakN: 700, slack: 0,    stiff: 1.0 },
  tether:  { breakN: 400, slack: 0.18, stiff: 0.85 },
};

export const FITTING_PARAMS = {
  bladder: { breakN: 9999, buoyN: 160 },
  prop:    { breakN: 9999, thrustN: 380 },
  ballast: { breakN: 9999, massKg: 45 },
  turbine: { breakN: 9999, windMs: 30 },
  pagoda:  { breakN: 120,  points: 250 },
};

// How many built parts a world holds. Broken parts still count: they were
// built, and their debris is still in motion (the top bar reads 22 for
// Preset 1: 14 vehicle + 8 spire, even with 3 joints snapped).
export function countParts(world) {
  return world.parts.length;
}
