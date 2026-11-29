// hud.js — the chrome around the sky: top bar, sub-header pills, the 8-card
// build toolbar, and the right-hand controls (gale slider, preset selector,
// action chips). Everything is canvas-drawn so the screenshots capture the
// whole game in one frame. Layout is a pure function of the canvas size so
// input.js can hit-test the same rectangles the HUD draws.

import { W, H, TOPBAR_H, SUBBAR_Y, SUBBAR_H, TOOLBAR_Y, COLORS, TOOLS, GALE_MIN, GALE_MAX } from './config.js';
import { countParts } from './parts.js';
import { resultText } from './skyPhysics.js';
import { vehicleStatus, structureStatus } from './scoring.js';
import { pill, fitText } from './render.js';

const TOOLBAR_X = 8;
const CARD_W = 84;
const CARD_H = 72;
const CARD_GAP = 6;
const CTRL_X = 725;
const CTRL_W = 291;

export function hudLayout() {
  const cards = TOOLS.map((t, i) => ({
    id: t.id, key: t.key,
    x: TOOLBAR_X + i * (CARD_W + CARD_GAP), y: TOOLBAR_Y + 8, w: CARD_W, h: CARD_H,
  }));
  const slider = { x: CTRL_X + 52, y: TOOLBAR_Y + 8, w: 168, h: 14 };
  const presets = [1, 2, 3].map((n, i) => ({
    n, x: CTRL_X + i * 99, y: TOOLBAR_Y + 28, w: 93, h: 20,
  }));
  const chips = {
    space: { x: CTRL_X, y: TOOLBAR_Y + 52, w: 143, h: 16 },
    cut: { x: CTRL_X + 148, y: TOOLBAR_Y + 52, w: 143, h: 16 },
    pitch: { x: CTRL_X, y: TOOLBAR_Y + 70, w: 93, h: 16 },
    reset: { x: CTRL_X + 99, y: TOOLBAR_Y + 70, w: 93, h: 16 },
    clear: { x: CTRL_X + 198, y: TOOLBAR_Y + 70, w: 93, h: 16 },
  };
  return { cards, slider, presets, chips };
}

// Draw a row of text/pill items across [x0, x1], condensing horizontally
// if the measured widths overflow. Items: {text, fontPx, kind, fill,
// stroke, color, pad, h}.
function drawFitRow(ctx, items, x0, x1, y, h, gap) {
  const widths = items.map((it) => {
    ctx.font = `bold ${it.fontPx}px 'DejaVu Sans', sans-serif`;
    const tw = ctx.measureText(it.text).width;
    return it.kind === 'pill' ? tw + (it.pad ?? 24) : tw;
  });
  const total = widths.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
  const avail = x1 - x0;
  const sx = Math.min(1, avail / total);
  let x = x0;
  ctx.save();
  ctx.translate(x0, 0);
  ctx.scale(sx, 1);
  ctx.translate(-x0, 0);
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const w = widths[i];
    if (it.kind === 'pill') {
      pill(ctx, x, y, w, h, it.fill, it.stroke, it.text, it.fontPx, it.color);
    } else {
      ctx.fillStyle = it.color;
      ctx.font = `bold ${it.fontPx}px 'DejaVu Sans', sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(it.text, x, y + h / 2 + 1);
    }
    x += w + gap;
  }
  ctx.restore();
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 0, W, TOPBAR_H);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(0, TOPBAR_H - 2, W, 2);
  const a = world.aero;
  const parts = countParts(world);
  const speed = a.speedMs ? a.speedMs.toFixed(1) : '18.4';
  drawFitRow(ctx, [
    { text: 'WINDWRIGHT // AERO-PHYSICS SANDBOX', fontPx: 20, kind: 'text', color: '#FFFFFF' },
    { text: '▶ SIMULATING 60FPS', fontPx: 12, kind: 'text', color: COLORS.cyan },
    {
      text: `● PHYSICS ACTIVE: ${parts} BUILT PARTS IN MOTION (${speed} m/s)`,
      fontPx: 15, kind: 'pill', fill: COLORS.emeraldDark, stroke: COLORS.emerald, color: '#D1FAE5',
    },
    {
      text: resultText(world), fontPx: 16, kind: 'pill',
      fill: '#78350F', stroke: COLORS.gold, color: '#FDE68A',
    },
  ], 16, W - 16, 9, 34, 14);
}

function drawSubHeader(ctx, world) {
  drawFitRow(ctx, [
    { text: vehicleStatus(world), fontPx: 12.5, kind: 'pill', fill: '#0E7490', stroke: COLORS.cyan, color: '#FFFFFF' },
    { text: structureStatus(world), fontPx: 12.5, kind: 'pill', fill: '#9F1239', stroke: COLORS.coral, color: '#FFFFFF' },
    { text: '✓ BUILD & SPAWN TOOLBAR READY (CLICK SKY TO SPAWN / DRAG NODES TO LINK)', fontPx: 12.5, kind: 'pill', fill: '#92400E', stroke: COLORS.amber, color: '#FFFFFF' },
  ], 8, W - 8, SUBBAR_Y + 3, SUBBAR_H - 6, 8);
}

function drawToolIcon(ctx, id, cx, cy, s, selected) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  if (id === 'spar') {
    ctx.strokeStyle = COLORS.balsaDark; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-16, 10); ctx.lineTo(16, -10); ctx.stroke();
    ctx.strokeStyle = COLORS.balsa; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-16, 10); ctx.lineTo(16, -10); ctx.stroke();
  } else if (id === 'wing') {
    ctx.fillStyle = selected ? '#0E7490' : COLORS.canvas;
    ctx.strokeStyle = selected ? '#FFFFFF' : '#7A9BB5'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-18, 6);
    ctx.quadraticCurveTo(0, -14, 18, 2);
    ctx.quadraticCurveTo(0, 0, -18, 6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (id === 'bladder') {
    ctx.fillStyle = COLORS.amber;
    ctx.beginPath(); ctx.ellipse(0, 0, 16, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#92400E'; ctx.lineWidth = 1.5; ctx.stroke();
  } else if (id === 'prop') {
    ctx.strokeStyle = COLORS.brass; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 14); ctx.stroke();
    ctx.fillStyle = COLORS.brass;
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'tether') {
    ctx.strokeStyle = COLORS.silk; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-16, -8);
    ctx.quadraticCurveTo(0, 12, 16, -8); ctx.stroke();
  } else if (id === 'ballast') {
    ctx.fillStyle = '#64748B';
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(11, 0); ctx.moveTo(0, -11); ctx.lineTo(0, 11); ctx.stroke();
  } else if (id === 'turbine') {
    ctx.strokeStyle = COLORS.brass; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3 - Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang) * 13, Math.sin(ang) * 13); ctx.stroke();
    }
    ctx.fillStyle = COLORS.brass;
    ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'pagoda') {
    ctx.fillStyle = '#B91C1C';
    ctx.beginPath(); ctx.moveTo(-12, -6); ctx.lineTo(12, -6); ctx.lineTo(8, -12); ctx.lineTo(-8, -12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = COLORS.porcelain;
    ctx.fillRect(-9, -6, 18, 11);
    ctx.fillStyle = COLORS.brass;
    ctx.fillRect(-5, 5, 10, 5);
  }
  ctx.restore();
}

function drawToolbar(ctx, world) {
  const layout = hudLayout();
  ctx.fillStyle = '#0A1526';
  ctx.fillRect(0, TOOLBAR_Y, W, H - TOOLBAR_Y);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(0, TOOLBAR_Y, W, 2);
  for (const card of layout.cards) {
    const tool = TOOLS.find((t) => t.id === card.id);
    const selected = world.ui.tool === card.id;
    ctx.save();
    if (selected) {
      ctx.fillStyle = COLORS.gold;
      ctx.strokeStyle = '#FDE68A';
    } else {
      ctx.fillStyle = COLORS.panel;
      ctx.strokeStyle = COLORS.panelEdge;
    }
    ctx.beginPath();
    ctx.roundRect(card.x, card.y, card.w, card.h, 8);
    ctx.fill();
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.stroke();
    // Keybind badge.
    ctx.fillStyle = selected ? '#78350F' : COLORS.panelEdge;
    ctx.beginPath();
    ctx.roundRect(card.x + 5, card.y + 5, 18, 15, 4);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = "bold 11px 'DejaVu Sans', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tool.key, card.x + 14, card.y + 13);
    if (selected) {
      ctx.fillStyle = '#78350F';
      ctx.font = "bold 9px 'DejaVu Sans', sans-serif";
      ctx.fillText('★ ACTIVE', card.x + card.w - 26, card.y + 13);
    }
    drawToolIcon(ctx, tool.id, card.x + card.w / 2, card.y + 34, 1, selected);
    ctx.fillStyle = selected ? '#451A03' : '#E2E8F0';
    fitText(ctx, tool.name, card.x + 4, card.y + 60, 10, selected ? '#451A03' : '#E2E8F0', card.w - 8);
    ctx.restore();
  }
  if (world.ui.tool) {
    const tool = TOOLS.find((t) => t.id === world.ui.tool);
    fitText(ctx, `ACTIVE TOOL: ${tool.name}`, TOOLBAR_X, TOOLBAR_Y - 12, 12, COLORS.amber, 260);
  }
}

function drawControls(ctx, world) {
  const layout = hudLayout();
  ctx.fillStyle = COLORS.panel;
  ctx.beginPath();
  ctx.roundRect(CTRL_X - 6, TOOLBAR_Y + 2, CTRL_W + 12, H - TOOLBAR_Y - 4, 8);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Wind slider.
  const s = layout.slider;
  ctx.fillStyle = '#E2E8F0';
  ctx.font = "bold 12px 'DejaVu Sans', sans-serif";
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('GALE:', CTRL_X, s.y + s.h / 2 + 1);
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(s.x, s.y, s.w, s.h, 7);
  ctx.fill();
  const frac = (world.gale - GALE_MIN) / (GALE_MAX - GALE_MIN);
  ctx.fillStyle = world.gale >= 48 ? COLORS.coral : COLORS.amber;
  ctx.beginPath();
  ctx.roundRect(s.x, s.y, Math.max(14, s.w * frac), s.h, 7);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(s.x + s.w * frac, s.y + s.h / 2, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = world.gale >= 48 ? COLORS.coral : COLORS.amber;
  ctx.font = "bold 13px 'DejaVu Sans', sans-serif";
  ctx.fillText(`${Math.round(world.gale)} m/s`, s.x + s.w + 8, s.y + s.h / 2 + 1);
  if (world.gale >= 48) {
    // HURRICANE rides on the track itself: no room for it beside the slider.
    ctx.fillStyle = '#FFFFFF';
    ctx.font = "bold 11px 'DejaVu Sans', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HURRICANE', s.x + s.w / 2, s.y + s.h / 2 + 1);
    ctx.textAlign = 'left';
  }
  // Preset selector.
  for (const p of layout.presets) {
    const selected = world.preset === p.n;
    ctx.fillStyle = selected ? COLORS.gold : '#1E293B';
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 5);
    ctx.fill();
    ctx.strokeStyle = selected ? '#FDE68A' : COLORS.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = selected ? '#451A03' : '#E2E8F0';
    ctx.font = "bold 12px 'DejaVu Sans', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`PRESET ${p.n}`, p.x + p.w / 2, p.y + p.h / 2 + 1);
  }
  // Action chips.
  const chip = (r, label, active = false) => {
    ctx.fillStyle = active ? COLORS.emeraldDark : '#1E293B';
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 5);
    ctx.fill();
    ctx.strokeStyle = active ? COLORS.emerald : COLORS.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = active ? '#D1FAE5' : '#E2E8F0';
    ctx.font = "bold 11px 'DejaVu Sans', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
  };
  chip(layout.chips.space, world.paused ? 'SPACE: RESUME' : 'SPACE: PLAY/PAUSE', !world.paused);
  chip(layout.chips.cut, 'E: CUT TETHERS');
  chip(layout.chips.pitch, 'W/S: PITCH');
  chip(layout.chips.reset, 'R: RESET');
  chip(layout.chips.clear, 'C: CLEAR');
}

export function drawHUD(ctx, world) {
  drawTopBar(ctx, world);
  drawSubHeader(ctx, world);
  drawToolbar(ctx, world);
  drawControls(ctx, world);
  if (world.paused && !world.shot) {
    ctx.save();
    ctx.font = "bold 15px 'DejaVu Sans', sans-serif";
    const text = world.slowmo ? 'SLOW-MO 0.25× — SHIFT TO RELEASE' : '❚❚ PAUSED — SPACE TO RESUME';
    const w = ctx.measureText(text).width + 24;
    pill(ctx, (W - w) / 2, 100, w, 30, 'rgba(11,18,32,0.9)', COLORS.amber, text, 15, '#FDE68A');
    ctx.restore();
  }
}

// Hit-test the HUD: returns an action descriptor or null.
export function hitHUD(x, y) {
  const layout = hudLayout();
  for (const card of layout.cards) {
    if (x >= card.x && x <= card.x + card.w && y >= card.y && y <= card.y + card.h) {
      return { kind: 'tool', id: card.id };
    }
  }
  const s = layout.slider;
  if (x >= s.x - 6 && x <= s.x + s.w + 6 && y >= s.y - 6 && y <= s.y + s.h + 6) {
    return { kind: 'slider', slider: s };
  }
  for (const p of layout.presets) {
    if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) {
      return { kind: 'preset', n: p.n };
    }
  }
  const c = layout.chips;
  const inRect = (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  if (inRect(c.space)) return { kind: 'chip', action: 'pause' };
  if (inRect(c.cut)) return { kind: 'chip', action: 'cut' };
  if (inRect(c.pitch)) return { kind: 'chip', action: 'pitch' };
  if (inRect(c.reset)) return { kind: 'chip', action: 'reset' };
  if (inRect(c.clear)) return { kind: 'chip', action: 'clear' };
  return null;
}
