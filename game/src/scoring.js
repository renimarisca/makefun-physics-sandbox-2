// scoring.js — the Construction Result. Pagoda points + aerial-strike
// bonuses + flight distance, kept in the world.score the physics updates.
// The banner text is the single source the HUD draws.

import { scorePoints, resultText } from './skyPhysics.js';

export { scorePoints, resultText };

export function resultBanner(world) {
  return resultText(world);
}

// Short status line for the sub-header's first pill.
export function vehicleStatus(world) {
  const a = world.aero;
  const name = world.craft ? world.craft.name : 'NO CRAFT';
  return `✓ VEHICLE MID-FLIGHT: ${name} (LIFT ${Math.round(a.lift + a.buoy)}N / THRUST ${Math.round(a.thrust)}N)`;
}

export function structureStatus(world) {
  if (world.preset === 2) {
    return '✓ TARGET: PAGODA BRIDGE (16 PARTS • 2 BALLAST INBOUND)';
  }
  if (!world.spire) return '✓ STRUCTURE: —';
  const s = world.spire;
  return `✓ STRUCTURE MID-COLLAPSE: EASTERN CHIME SPIRE (${Math.round(s.tiltDeg)}° TILT • ${s.jointsSnapped} JOINTS SNAPPED)`;
}
