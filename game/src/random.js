// random.js — the game's one seeded RNG. Everything random in the sim or in
// a staged screenshot scene comes from here; Math.random and Date.now are
// never used for gameplay. mulberry32, seed from ?seed= (default 1).

export function createRandom(seed) {
  let a = (seed >>> 0) || 1;
  function next() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(lo, hi) { return lo + (hi - lo) * next(); },
    int(lo, hi) { return Math.floor(lo + (hi - lo + 1) * next()); },
    pick(arr) { return arr[Math.floor(next() * arr.length)]; },
    sign() { return next() < 0.5 ? -1 : 1; },
  };
}
