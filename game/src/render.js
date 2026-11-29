// render.js — every pixel of the sky. Background gradient, limestone crags,
// the thermal gorge, the eastern atoll, the craft and the spire (drawn from
// the live verlet nodes, so the picture IS the physics), wind ribbons,
// ghost hulls, particles, badges, quill arrows and CoM/CoL reticles. Also
// the shared canvas helpers (rounded pills, fit-to-width text) the HUD uses.

import { W, PLAY_TOP, PLAY_BOTTOM, COLORS } from './config.js';
import { nodeById, craftCentroid, craftPitch, windAt } from './skyPhysics.js';
import { comPos, colPos, quills, trajectoryPoints } from './telemetry.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A filled pill with centred text; shrinks the text horizontally to fit.
export function pill(ctx, x, y, w, h, fill, stroke, text, fontPx, color, weight = 'bold') {
  ctx.save();
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  ctx.fillStyle = color;
  ctx.font = `${weight} ${fontPx}px 'DejaVu Sans', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(text).width;
  const maxW = w - 16;
  if (tw > maxW) {
    ctx.translate(x + w / 2, y + h / 2);
    ctx.scale(maxW / tw, 1);
    ctx.fillText(text, 0, 1);
  } else {
    ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  }
  ctx.restore();
}

// Left-aligned text that condenses horizontally to fit maxW.
export function fitText(ctx, text, x, y, fontPx, color, maxW, weight = 'bold') {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `${weight} ${fontPx}px 'DejaVu Sans', sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(text).width;
  if (tw > maxW) {
    ctx.translate(x, y);
    ctx.scale(maxW / tw, 1);
    ctx.fillText(text, 0, 0);
  } else {
    ctx.fillText(text, x, y);
  }
  ctx.restore();
  return Math.min(1, maxW / tw);
}

const CLOUDS = [
  { x: 120, y: 130, s: 1.0 }, { x: 330, y: 105, s: 0.7 }, { x: 560, y: 120, s: 0.9 },
  { x: 760, y: 108, s: 0.7 }, { x: 920, y: 150, s: 0.8 }, { x: 210, y: 210, s: 0.55 },
];

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, PLAY_TOP, 0, PLAY_BOTTOM);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.45, COLORS.skyMid);
  g.addColorStop(1, COLORS.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, PLAY_TOP, W, PLAY_BOTTOM - PLAY_TOP);
  // Low sun glow on the horizon.
  const sg = ctx.createRadialGradient(880, 470, 10, 880, 470, 260);
  sg.addColorStop(0, 'rgba(244,162,97,0.55)');
  sg.addColorStop(1, 'rgba(244,162,97,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(600, 240, 424, 248);
  // Clouds.
  ctx.fillStyle = 'rgba(234,246,255,0.16)';
  for (const c of CLOUDS) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 46 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + 26 * c.s, c.y + 4, 30 * c.s, 9 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Thermal updraft column, x 420.
  ctx.fillStyle = 'rgba(251,191,36,0.10)';
  ctx.fillRect(388, 190, 64, PLAY_BOTTOM - 190);
  ctx.strokeStyle = 'rgba(251,191,36,0.35)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.strokeRect(388, 190, 64, PLAY_BOTTOM - 190);
  ctx.setLineDash([]);
  ctx.fillStyle = '#FBBF24';
  ctx.font = "bold 13px 'DejaVu Sans', sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const rise = (world.time * 46) % 26;
  for (let i = 0; i < 5; i++) {
    ctx.globalAlpha = 0.9 - i * 0.15;
    ctx.fillText('↑', 420, 462 - i * 26 - rise);
  }
  ctx.globalAlpha = 1;
  ctx.fillText('↑ 28 m/s', 420, 478);
}

function drawTerrain(ctx) {
  // Western Launch Crag.
  ctx.beginPath();
  ctx.moveTo(0, PLAY_BOTTOM);
  ctx.lineTo(0, 402);
  ctx.lineTo(58, 372);
  ctx.lineTo(138, 360);
  ctx.lineTo(196, 372);
  ctx.lineTo(230, 388);
  ctx.lineTo(230, PLAY_BOTTOM);
  ctx.closePath();
  const cg = ctx.createLinearGradient(0, 360, 0, PLAY_BOTTOM);
  cg.addColorStop(0, COLORS.limestoneTop);
  cg.addColorStop(0.35, COLORS.limestoneFacet);
  cg.addColorStop(1, COLORS.limestoneDark);
  ctx.fillStyle = cg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(11,18,32,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(58, 372); ctx.lineTo(70, 430); ctx.lineTo(60, PLAY_BOTTOM);
  ctx.moveTo(138, 360); ctx.lineTo(150, 420); ctx.lineTo(145, PLAY_BOTTOM);
  ctx.moveTo(0, 420); ctx.lineTo(230, 408);
  ctx.stroke();
  // Central gorge walls.
  ctx.fillStyle = COLORS.limestoneDark;
  ctx.beginPath();
  ctx.moveTo(230, PLAY_BOTTOM); ctx.lineTo(230, 430); ctx.lineTo(258, 452); ctx.lineTo(258, PLAY_BOTTOM);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(650, PLAY_BOTTOM); ctx.lineTo(650, 436); ctx.lineTo(622, 452); ctx.lineTo(622, PLAY_BOTTOM);
  ctx.closePath(); ctx.fill();
  // Eastern Sky-Atoll: floating island.
  ctx.beginPath();
  ctx.moveTo(650, PLAY_BOTTOM);
  ctx.lineTo(668, 428);
  ctx.lineTo(712, 402);
  ctx.lineTo(820, 392);
  ctx.lineTo(930, 398);
  ctx.lineTo(992, 420);
  ctx.lineTo(1024, 442);
  ctx.lineTo(1024, PLAY_BOTTOM);
  ctx.closePath();
  const ag = ctx.createLinearGradient(0, 392, 0, PLAY_BOTTOM);
  ag.addColorStop(0, '#8A7B5C');
  ag.addColorStop(0.4, COLORS.limestoneFacet);
  ag.addColorStop(1, '#2E3947');
  ctx.fillStyle = ag;
  ctx.fill();
  ctx.fillStyle = '#7A9B6D';
  ctx.fillRect(712, 396, 280, 8);
  ctx.strokeStyle = 'rgba(11,18,32,0.3)';
  ctx.beginPath();
  ctx.moveTo(760, 404); ctx.lineTo(770, 450);
  ctx.moveTo(880, 400); ctx.lineTo(890, 452);
  ctx.stroke();
}

function drawTurbine(ctx, x, y, angle, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = COLORS.brassDark;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-14, 52); ctx.lineTo(0, 0); ctx.lineTo(14, 52); ctx.stroke();
  ctx.fillStyle = COLORS.brass;
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLORS.brass;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = angle + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30);
    ctx.stroke();
  }
  ctx.restore();
}

function ribbonColor(ms, stalled) {
  if (stalled || ms >= 40) return COLORS.coral;
  if (ms >= 20) return COLORS.amber;
  return COLORS.cyan;
}

function drawRibbons(ctx, world) {
  // Direction and colour come from the live wind field at each ribbon, so
  // the ribbons read correctly even in a frozen staged frame (no stepping).
  ctx.save();
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const r of world.ribbons) {
    // No ribbons over the rock: they belong to the open sky and the gorge.
    if (r.y > 395 && (r.x < 245 || r.x > 635)) continue;
    const w = windAt(world, r.x, r.y);
    r.ms = w.ms;
    const len = 20 + w.ms * 0.9;
    const wl = Math.hypot(w.x, w.y) || 1;
    const dx = (w.x / wl) * len;
    const dy = (w.y / wl) * len;
    ctx.strokeStyle = ribbonColor(w.ms, world.stalled && Math.abs(r.y - 240) < 90);
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.moveTo(r.x - dx, r.y - dy);
    ctx.lineTo(r.x, r.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGhosts(ctx, world) {
  const pts = trajectoryPoints(world);
  // Dotted golden trajectory arc.
  if (pts.length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(251,191,36,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 7]);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const mx = (pts[i - 1].x + pts[i].x) / 2;
      const my = (pts[i - 1].y + pts[i].y) / 2 - 6;
      ctx.quadraticCurveTo(pts[i - 1].x, pts[i - 1].y, mx, my);
    }
    ctx.stroke();
    ctx.restore();
  }
  // 5 ghost hulls, oldest faintest.
  world.ghosts.forEach((g, i) => {
    const alpha = 0.12 + (i / Math.max(1, world.ghosts.length - 1)) * 0.23;
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate((g.pitch * Math.PI) / 180);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = i % 2 === 0 ? COLORS.cyan : COLORS.amber;
    ctx.beginPath();
    ctx.ellipse(0, 0, 88, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-30, -34, 26, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(45, -30, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Keel line so the silhouette reads as a hull, not a blob.
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-84, 4); ctx.lineTo(84, -4); ctx.stroke();
    ctx.restore();
  });
}

function drawLink(ctx, world, l) {
  const a = nodeById(world, l.a);
  const b = nodeById(world, l.b);
  if (!a || !b) return;
  if (l.broken) {
    // A snapped link still shows: splintered stubs from both ends.
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = l.type === 'tether' ? COLORS.silk : COLORS.balsaDark;
    ctx.lineWidth = l.type === 'tether' ? 2 : 6;
    ctx.lineCap = 'round';
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(a.x + dx * 0.34, a.y + dy * 0.34);
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - dx * 0.34, b.y - dy * 0.34);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (l.type === 'spar') {
    ctx.strokeStyle = COLORS.balsaDark;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = COLORS.balsa;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  } else if (l.type === 'wing') {
    drawWingShape(ctx, a.x, a.y, b.x, b.y, l.camber ?? 0.35, false);
  } else if (l.type === 'tether') {
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    ctx.strokeStyle = COLORS.silk;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    if (len < l.rest * 0.98) {
      const sag = (l.rest - len) * 0.6 + 6;
      ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + sag, b.x, b.y);
    } else {
      ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();
  }
}

function drawWingShape(ctx, ax, ay, bx, by, camber, ghost) {
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const lift = camber * len * 0.42;
  ctx.save();
  if (ghost) ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(mx + nx * lift, my + ny * lift, bx, by);
  ctx.quadraticCurveTo(mx + nx * lift * 0.4, my + ny * lift * 0.4 + 9, ax, ay);
  ctx.closePath();
  ctx.fillStyle = ghost ? 'rgba(56,189,248,0.55)' : '#FBF3DC';
  ctx.fill();
  ctx.strokeStyle = ghost ? COLORS.cyan : '#5B7A94';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Ribs.
  ctx.strokeStyle = 'rgba(122,155,181,0.7)';
  ctx.lineWidth = 1;
  for (let t = 0.25; t < 1; t += 0.25) {
    const rx = ax + dx * t;
    const ry = ay + dy * t;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + nx * lift * 0.55, ry + ny * lift * 0.55);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFitting(ctx, world, f) {
  const n = nodeById(world, f.a);
  if (!n) return;
  if (f.broken) {
    // A shattered pagoda leaves a cracked remnant shell behind.
    if (f.type === 'pagoda') {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.translate(n.x, n.y);
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath();
      ctx.moveTo(-20, 2); ctx.lineTo(20, 2); ctx.lineTo(13, -8); ctx.lineTo(-13, -8);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = COLORS.porcelain;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(2, 2); ctx.lineTo(-4, 8); ctx.stroke();
      ctx.restore();
    }
    return;
  }
  if (f.type === 'bladder') {
    // Strap to the anchor, then the gold silk envelope.
    if (f.anchor != null) {
      const an = nodeById(world, f.anchor);
      if (an) {
        ctx.strokeStyle = COLORS.silk;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(an.x, an.y); ctx.lineTo(n.x, n.y + 16); ctx.stroke();
      }
    }
    const g = ctx.createLinearGradient(n.x - 34, n.y - 22, n.x + 34, n.y + 22);
    g.addColorStop(0, '#FDE68A');
    g.addColorStop(0.5, '#FBBF24');
    g.addColorStop(1, '#D97706');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(n.x, n.y, 36, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(n.x - 12, n.y - 9, 10, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.type === 'prop') {
    const ang = world.time * 14 + (f.spin ?? 0);
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(ang);
    ctx.strokeStyle = COLORS.balsaDark;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, 24); ctx.stroke();
    ctx.strokeStyle = COLORS.balsa;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, 24); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = COLORS.brass;
    ctx.beginPath(); ctx.arc(n.x, n.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLORS.brassDark;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else if (f.type === 'ballast') {
    const ang = world.time * 1.5;
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(ang);
    ctx.fillStyle = '#64748B';
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = COLORS.brass;
    ctx.beginPath(); ctx.arc(n.x, n.y, 5, 0, Math.PI * 2); ctx.fill();
  } else if (f.type === 'turbine') {
    drawTurbine(ctx, n.x, n.y, world.time * 3 + 1, 0.9);
  } else if (f.type === 'pagoda') {
    drawPagoda(ctx, n.x, n.y);
  }
}

function drawPagoda(ctx, x, y) {
  // Porcelain bell-block hanging below its node: tiered roof + body + bell.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.4, 1.4);
  ctx.fillStyle = '#B91C1C';
  ctx.beginPath();
  ctx.moveTo(-20, 2); ctx.lineTo(20, 2); ctx.lineTo(13, -8); ctx.lineTo(-13, -8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = COLORS.porcelain;
  ctx.fillRect(-14, 2, 28, 16);
  ctx.strokeStyle = COLORS.brass;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-14, 2, 28, 16);
  ctx.fillStyle = COLORS.brass;
  ctx.beginPath(); ctx.moveTo(-9, 18); ctx.lineTo(9, 18); ctx.lineTo(6, 26); ctx.lineTo(-6, 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath(); ctx.arc(0, 29, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = a;
    if (p.kind === 'splinter') {
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -2, p.size, 4);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.7, 0);
      ctx.lineTo(0, p.size);
      ctx.lineTo(-p.size * 0.7, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawBadges(ctx, world) {
  for (const b of world.badges) {
    const pulse = 1 + 0.05 * Math.sin((b.max - b.ttl) * 20);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(pulse, pulse);
    ctx.font = "bold 16px 'DejaVu Sans', sans-serif";
    const w = ctx.measureText(b.text).width + 22;
    roundRect(ctx, -w / 2, -15, w, 30, 15);
    ctx.fillStyle = 'rgba(11,18,32,0.92)';
    ctx.fill();
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = b.color === '#38BDF8' ? '#FFFFFF' : '#FDE68A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.text, 0, 1);
    ctx.restore();
  }
}

function drawQuills(ctx, world) {
  for (const q of quills(world)) {
    const tx = q.x + q.dx;
    const ty = q.y + q.dy;
    ctx.save();
    ctx.strokeStyle = q.color;
    ctx.fillStyle = q.color;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(tx, ty); ctx.stroke();
    const ang = Math.atan2(q.dy, q.dx);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - Math.cos(ang - 0.45) * 11, ty - Math.sin(ang - 0.45) * 11);
    ctx.lineTo(tx - Math.cos(ang + 0.45) * 11, ty - Math.sin(ang + 0.45) * 11);
    ctx.closePath(); ctx.fill();
    // Pill readout at the arrow tip.
    ctx.font = "bold 13px 'DejaVu Sans', sans-serif";
    const w = ctx.measureText(q.label).width + 16;
    const lx = Math.min(Math.max(tx - w / 2 + (q.lxOff ?? 0), 4), W - w - 4);
    // Keep the readout inside the play area, never over the sub-header.
    const ly = Math.min(Math.max(ty - 30, PLAY_TOP + 8), PLAY_BOTTOM - 30);
    roundRect(ctx, lx, ly, w, 22, 11);
    ctx.fillStyle = 'rgba(11,18,32,0.88)';
    ctx.fill();
    ctx.strokeStyle = q.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(q.label, lx + w / 2, ly + 12);
    ctx.restore();
  }
}

function drawReticles(ctx, world) {
  const com = comPos(world);
  const col = colPos(world);
  if (!com || !col) return;
  // Dashed pitch-torque arc between them.
  ctx.save();
  ctx.strokeStyle = 'rgba(251,191,36,0.8)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(com.x, com.y - 14);
  ctx.quadraticCurveTo((com.x + col.x) / 2, Math.min(com.y, col.y) - 34, col.x, col.y - 12);
  ctx.stroke();
  ctx.setLineDash([]);
  // CoM: gold crosshair.
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(com.x, com.y - 14, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(com.x - 14, com.y - 14); ctx.lineTo(com.x + 14, com.y - 14);
  ctx.moveTo(com.x, com.y - 28); ctx.lineTo(com.x, com.y);
  ctx.stroke();
  ctx.font = "bold 13px 'DejaVu Sans', sans-serif";
  ctx.fillStyle = '#F59E0B';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('⊕ CoM', com.x + 16, com.y - 14);
  // CoL: cyan diamond.
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.moveTo(col.x, col.y - 24);
  ctx.lineTo(col.x + 9, col.y - 12);
  ctx.lineTo(col.x, col.y);
  ctx.lineTo(col.x - 9, col.y - 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#38BDF8';
  ctx.fillText('◈ CoL', col.x + 14, col.y - 12);
  ctx.restore();
}

function drawDragPreview(ctx, world) {
  const d = world.ui.drag;
  if (!d) return;
  const tool = d.tool;
  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = COLORS.cyan;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(d.ax, d.ay); ctx.lineTo(d.bx, d.by); ctx.stroke();
  ctx.setLineDash([]);
  if (tool === 'wing') {
    drawWingShape(ctx, d.ax, d.ay, d.bx, d.by, world.camber, true);
  } else if (tool === 'spar') {
    ctx.strokeStyle = 'rgba(217,160,102,0.85)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(d.ax, d.ay); ctx.lineTo(d.bx, d.by); ctx.stroke();
  } else if (tool === 'tether') {
    ctx.strokeStyle = 'rgba(232,220,200,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(d.ax, d.ay); ctx.lineTo(d.bx, d.by); ctx.stroke();
  }
  // EST tooltip near the cursor (drawn first so the snap label sits on top).
  const defs = {
    wing: '+ CAMBER WING • EST. LIFT: +360N • DRAG: +85N • MASS: 8kg',
    spar: '+ BALSA SPAR • EST. LIFT: +0N • DRAG: +12N • MASS: 2kg',
    tether: '+ SILK TETHER • EST. LIFT: +0N • DRAG: +4N • MASS: 1kg',
  };
  const tip = defs[tool];
  if (tip) {
    ctx.font = "bold 15px 'DejaVu Sans', sans-serif";
    const w = ctx.measureText(tip).width + 20;
    const tx = Math.min(Math.max(d.bx + 12, 8), W - w - 8);
    const ty = Math.min(Math.max(d.by - 44, PLAY_TOP + 6), PLAY_BOTTOM - 30);
    roundRect(ctx, tx, ty, w, 26, 13);
    ctx.fillStyle = 'rgba(11,18,32,0.92)';
    ctx.fill();
    ctx.strokeStyle = COLORS.cyan;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tip, tx + w / 2, ty + 14);
  }
  // Snap node marker at the drag end, with its own pill so it reads over
  // the tooltip.
  if (d.endNode) {
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(d.endNode.x, d.endNode.y, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.font = "bold 12px 'DejaVu Sans', sans-serif";
    const label = 'SNAP NODE LOCKED';
    const w = ctx.measureText(label).width + 18;
    const lx = Math.min(Math.max(d.endNode.x - w / 2, 4), W - w - 4);
    const ly = d.endNode.y + 18;
    roundRect(ctx, lx, ly, w, 22, 11);
    ctx.fillStyle = 'rgba(11,18,32,0.92)';
    ctx.fill();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#FDE68A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, lx + w / 2, ly + 12);
  }
  ctx.restore();
}

function drawParabolas(ctx, world) {
  if (!world.parabolas) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(251,191,36,0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 6]);
  for (const p of world.parabolas) {
    ctx.beginPath();
    ctx.moveTo(p.x0, p.y0);
    ctx.quadraticCurveTo((p.x0 + p.x1) / 2 + 24, (p.y0 + p.y1) / 2 - 30, p.x1, p.y1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFuselage(ctx, world) {
  // The sky-galley hull: a tapered canvas body along the keel line, so the
  // craft reads as a vehicle and not a bare stick frame.
  if (!world.craft || !world.craft.keel) return;
  const tail = nodeById(world, world.craft.keel[0]);
  const nose = nodeById(world, world.craft.keel[1]);
  if (!tail || !nose) return;
  const mx = (tail.x + nose.x) / 2;
  const my = (tail.y + nose.y) / 2;
  const len = Math.hypot(nose.x - tail.x, nose.y - tail.y);
  const ang = Math.atan2(nose.y - tail.y, nose.x - tail.x);
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(ang);
  const g = ctx.createLinearGradient(0, -14, 0, 14);
  g.addColorStop(0, '#FBF3DC');
  g.addColorStop(1, '#D9C9A3');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, (len * 0.52) / 2 + 14, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.brassDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Gondola cabin under the keel.
  ctx.fillStyle = '#8A6D1B';
  ctx.beginPath();
  ctx.roundRect(-18, 10, 44, 13, 4);
  ctx.fill();
  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(-10, 13, 9, 7);
  ctx.fillRect(4, 13, 9, 7);
  ctx.restore();
}

function drawSpireTiers(ctx, world) {
  // The spire's three timber tier platforms, leaning with the frame, so the
  // target reads as a 3-tier spire even with its braces snapped.
  if (world.preset !== 1 || !world.spire || !world.spire.tiers) return;
  ctx.save();
  for (const t of world.spire.tiers) {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate((world.spire.tiltDeg * Math.PI) / 180);
    ctx.fillStyle = COLORS.balsaDark;
    ctx.fillRect(-37, -4, 74, 8);
    ctx.fillStyle = COLORS.balsa;
    ctx.fillRect(-37, -4, 74, 4);
    ctx.restore();
  }
  ctx.restore();
}

export function drawWorld(ctx, world) {
  drawSky(ctx, world);
  drawTerrain(ctx);
  // The crag's brass Gale Turbine.
  drawTurbine(ctx, 95, 315, world.time * 3, 1);
  drawRibbons(ctx, world);
  drawGhosts(ctx, world);
  drawParabolas(ctx, world);
  drawSpireTiers(ctx, world);
  drawFuselage(ctx, world);
  // Structures and craft, in world order: links under fittings.
  for (const p of world.parts) if (p.kind === 'link') drawLink(ctx, world, p);
  // Node dots so drag targets read as snap points.
  ctx.fillStyle = 'rgba(201,162,39,0.9)';
  for (const n of world.nodes) {
    if (n.pinned) continue;
    ctx.beginPath(); ctx.arc(n.x, n.y, 3, 0, Math.PI * 2); ctx.fill();
  }
  for (const p of world.parts) if (p.kind === 'fitting') drawFitting(ctx, world, p);
  // The sheared-off wing tumbling away (Preset 3).
  if (world.looseWing) {
    const n = world.looseWing.node;
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(world.time * 4);
    drawWingShape(ctx, -34, 0, 34, -6, 0.4, false);
    ctx.restore();
  }
  drawParticles(ctx, world);
  drawQuills(ctx, world);
  drawReticles(ctx, world);
  drawBadges(ctx, world);
  drawDragPreview(ctx, world);
}
