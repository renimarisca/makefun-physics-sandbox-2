// config.js — WINDWRIGHT: Sky-Craft & Gale Sandbox (account 2, @reni).
// One job: every number the rest of the game agrees on. Canvas geometry,
// physics constants, the 8 toolbar tools, colours. No logic, no imports.

export const W = 1024;
export const H = 576;

// Vertical bands on the 1024x576 canvas.
export const TOPBAR_H = 52;      // top bar, y 0..52
export const SUBBAR_Y = 58;      // sub-header strip, y 58..88
export const SUBBAR_H = 30;
export const PLAY_TOP = 88;      // sky play area, y 88..488
export const PLAY_BOTTOM = 488;
export const TOOLBAR_Y = 488;    // bottom band, y 488..576

export const STEP = 1 / 60;      // fixed physics step
export const PX_PER_M = 5.5;     // world scale: 1 metre = 5.5 px
export const GRAVITY_PX = 210;   // px/s^2, tuned for lively (not literal) falls

export const GALE_MIN = 0;
export const GALE_MAX = 50;
export const GALE_DEFAULT = 34;

export const RIBBON_COUNT = 160;
export const GHOST_COUNT = 5;

// Palette — bright twilight / alpenglow, nothing like a dark foundry.
export const COLORS = {
  skyTop: '#0C192C',
  skyMid: '#1D4E68',
  horizon: '#E76F51',
  horizon2: '#F4A261',
  limestoneTop: '#D4C5A9',
  limestoneFacet: '#5C6470',
  limestoneDark: '#3E4A56',
  brass: '#C9A227',
  brassDark: '#8A6D1B',
  balsa: '#D9A066',
  balsaDark: '#A9743F',
  canvas: '#F5EFE0',
  silk: '#E8DCC8',
  porcelain: '#EAF6FF',
  porcelainGlow: '#7DD3FC',
  emerald: '#10B981',
  emeraldDark: '#065F46',
  cyan: '#38BDF8',
  cyanDark: '#0E7490',
  amber: '#FBBF24',
  amberDark: '#92400E',
  coral: '#FB7185',
  coralDark: '#9F1239',
  gold: '#F59E0B',
  ink: '#0B1220',
  panel: '#101E33',
  panelEdge: '#2A3F5F',
  white: '#FFFFFF',
};

// The 8 build tools. lift/drag/thrust/buoy are the tooltip numbers the
// toolbar and the blueprint preview show; mass is in kg.
export const TOOLS = [
  { key: '1', id: 'spar',    name: 'BALSA SPAR',    short: 'SPAR',    mass: 2,  lift: 0,    drag: 12,  color: '#D9A066', hint: 'drag node-to-node' },
  { key: '2', id: 'wing',    name: 'CAMBER WING',   short: 'WING',    mass: 8,  lift: 360,  drag: 85,  color: '#38BDF8', hint: 'drag between 2 nodes, scroll = camber' },
  { key: '3', id: 'bladder', name: 'HELIUM BAG',    short: 'BAG',     mass: 3,  lift: 160,  drag: 20,  color: '#FBBF24', hint: 'click a node to fit a bladder' },
  { key: '4', id: 'prop',    name: 'CLOCK PROP',    short: 'PROP',    mass: 6,  lift: 0,    drag: 30,  color: '#C9A227', hint: 'click a node to fit a rotor' },
  { key: '5', id: 'tether',  name: 'SILK TETHER',   short: 'TETHER',  mass: 1,  lift: 0,    drag: 4,   color: '#E8DCC8', hint: 'drag node-to-node for rope' },
  { key: '6', id: 'ballast', name: 'GYRO WHEEL',    short: 'WHEEL',   mass: 45, lift: 0,    drag: 25,  color: '#94A3B8', hint: 'click to hang a ballast wheel' },
  { key: '7', id: 'turbine', name: 'GALE TURBINE',  short: 'TURBINE', mass: 12, lift: 0,    drag: 0,   color: '#F59E0B', hint: 'click the sky to place a wind emitter' },
  { key: '8', id: 'pagoda',  name: 'CHIME PAGODA',  short: 'PAGODA',  mass: 4,  lift: 0,    drag: 10,  color: '#EAF6FF', hint: 'click to stack a porcelain target' },
];

export function toolById(id) {
  return TOOLS.find((t) => t.id === id) ?? TOOLS[0];
}

export function toolByKey(key) {
  return TOOLS.find((t) => t.key === key);
}
