import { CATALOG, type ItemDefinition } from './catalog.ts';

/**
 * 32-bit Downscaled Pixel-Art Engine for the 25 Generator-Themed Fuel Cell Farmablocks (IDs 1200..1224).
 *
 * 5 Matteragen Generator Tiers × 5 Consistent Volume Occupancy States:
 *   Tier 1 (1200..1204): Botanical — Emerald / Lime Bio-Fuel Cells
 *   Tier 2 (1205..1209): Geomineral — Amber / Molten Copper Geo-Fuel Cells
 *   Tier 3 (1210..1214): Luminescent — Electric Cyan / Sapphire Lumi-Fuel Cells
 *   Tier 4 (1215..1219): Arcane — Magenta / Amethyst Arc-Fuel Cells
 *   Tier 5 (1220..1224): Cosmic — Radiant Solar Gold / Starlight Cosmic-Fuel Cells
 *
 * Each cell shares the exact same armored Fuel Cell / Containment Container chassis silhouette
 * with 5 unmistakable liquid/plasma volume levels (20%, 40%, 60%, 80%, 100%) and a tier crest (I–V).
 */

interface FuelCellTierPalette {
  chassisDark: string;
  chassisMid: string;
  chassisLight: string;
  chassisRim: string;
  liquidDeep: string;
  liquidMid: string;
  liquidBright: string;
  liquidFoam: string;
  glowRgba: string;
  crestColor: string;
}

const TIER_PALETTES: Record<1 | 2 | 3 | 4 | 5, FuelCellTierPalette> = {
  // Tier 1: Botanical Matteragen (Emerald / Lime)
  1: {
    chassisDark: '#062c22',
    chassisMid: '#0d4a39',
    chassisLight: '#1f7a5c',
    chassisRim: '#6ee7b7',
    liquidDeep: '#047857',
    liquidMid: '#10b981',
    liquidBright: '#4ade80',
    liquidFoam: '#dcfce7',
    glowRgba: 'rgba(52, 211, 153, 0.35)',
    crestColor: '#a7f3d0',
  },
  // Tier 2: Geomineral Matteragen (Amber / Orange)
  2: {
    chassisDark: '#361907',
    chassisMid: '#6b320d',
    chassisLight: '#a65418',
    chassisRim: '#fdba74',
    liquidDeep: '#b45309',
    liquidMid: '#f59e0b',
    liquidBright: '#fbbf24',
    liquidFoam: '#fef3c7',
    glowRgba: 'rgba(251, 191, 36, 0.36)',
    crestColor: '#fde68a',
  },
  // Tier 3: Luminescent Matteragen (Electric Cyan / Sapphire)
  3: {
    chassisDark: '#062238',
    chassisMid: '#0c436b',
    chassisLight: '#1872a8',
    chassisRim: '#7dd3fc',
    liquidDeep: '#0369a1',
    liquidMid: '#0ea5e9',
    liquidBright: '#38bdf8',
    liquidFoam: '#e0f2fe',
    glowRgba: 'rgba(56, 189, 248, 0.4)',
    crestColor: '#bae6fd',
  },
  // Tier 4: Arcane Matteragen (Magenta / Violet)
  4: {
    chassisDark: '#26083d',
    chassisMid: '#4c1478',
    chassisLight: '#7b2cbf',
    chassisRim: '#e9d5ff',
    liquidDeep: '#7e22ce',
    liquidMid: '#a855f7',
    liquidBright: '#e879f9',
    liquidFoam: '#fae8ff',
    glowRgba: 'rgba(216, 180, 254, 0.42)',
    crestColor: '#f3e8ff',
  },
  // Tier 5: Cosmic Matteragen (Radiant Gold / Solar White)
  5: {
    chassisDark: '#2c1803',
    chassisMid: '#693c06',
    chassisLight: '#b5700b',
    chassisRim: '#fef08a',
    liquidDeep: '#d97706',
    liquidMid: '#facc15',
    liquidBright: '#fef08a',
    liquidFoam: '#ffffff',
    glowRgba: 'rgba(254, 240, 138, 0.48)',
    crestColor: '#ffffff',
  },
};

function rect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function bevel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  light: string,
  dark: string,
  depth = 2
): void {
  for (let i = 0; i < depth; i++) {
    rect(ctx, x + i, y + i, w - i * 2, 1, light);
    rect(ctx, x + i, y + i, 1, h - i * 2, light);
    rect(ctx, x + i, y + h - 1 - i, w - i * 2, 1, dark);
    rect(ctx, x + w - 1 - i, y + i, 1, h - i * 2, dark);
  }
}

function drawRomanTierCrest(
  ctx: CanvasRenderingContext2D,
  tier: 1 | 2 | 3 | 4 | 5,
  color: string,
  shadow: string
): void {
  // Draw crisp 3x5 pixel Roman numerals (I, II, III, IV, V) centered on the top cap (y = 2..6)
  const drawGlyph = (ox: number, oy: number, col: string) => {
    const p = (x: number, y: number, w = 1, h = 1) => rect(ctx, ox + x, oy + y, w, h, col);
    if (tier === 1) {
      // I
      p(22, 0, 4, 1);
      p(23, 1, 2, 3);
      p(22, 4, 4, 1);
    } else if (tier === 2) {
      // II
      p(20, 0, 8, 1);
      p(21, 1, 2, 3);
      p(25, 1, 2, 3);
      p(20, 4, 8, 1);
    } else if (tier === 3) {
      // III
      p(18, 0, 12, 1);
      p(19, 1, 2, 3);
      p(23, 1, 2, 3);
      p(27, 1, 2, 3);
      p(18, 4, 12, 1);
    } else if (tier === 4) {
      // IV
      p(18, 0, 3, 1);
      p(19, 1, 1, 3);
      p(18, 4, 3, 1);
      // V
      p(23, 0, 2, 2);
      p(28, 0, 2, 2);
      p(24, 2, 2, 2);
      p(27, 2, 2, 2);
      p(25, 3, 3, 2);
    } else {
      // V
      p(20, 0, 2, 2);
      p(26, 0, 2, 2);
      p(21, 2, 2, 2);
      p(25, 2, 2, 2);
      p(23, 3, 2, 2);
    }
  };
  drawGlyph(0, 3, shadow);
  drawGlyph(0, 2, color);
}

/**
 * Renders a 48×48 high-detail Framed Stasis Field Block for IDs 1200..1224.
 * Replaces liquid level bars with a crisp armored stasis frame suspending a color-themed
 * dust particle clump in its center across 5 distinct volumetric clump stages (V1..V5).
 */
function drawFuelCellRaw48(
  ctx: CanvasRenderingContext2D,
  itemId: number,
  def?: ItemDefinition
): boolean {
  if (itemId < 1200 || itemId > 1224) return false;
  const offset = itemId - 1200;
  const tier = ((Math.floor(offset / 5) + 1) as 1 | 2 | 3 | 4 | 5);
  const volume = (((offset % 5) + 1) as 1 | 2 | 3 | 4 | 5);
  const pal = TIER_PALETTES[tier];

  // 1. Armored metallic stasis containment frame (48×48 block silhouette)
  rect(ctx, 0, 0, 48, 48, pal.chassisDark);
  rect(ctx, 2, 2, 44, 44, pal.chassisMid);
  bevel(ctx, 0, 0, 48, 48, pal.chassisLight, '#04070d', 2);

  // Corner stasis projector clamps & glowing emitter nodes
  const clampCorners: Array<[number, number, number, number]> = [
    [2, 2, 7, 7],
    [39, 2, 7, 7],
    [2, 39, 7, 7],
    [39, 39, 7, 7],
  ];
  for (const [cx, cy, cw, ch] of clampCorners) {
    rect(ctx, cx, cy, cw, ch, pal.chassisLight);
    rect(ctx, cx + 1, cy + 1, cw - 2, ch - 2, '#080e1a');
    rect(ctx, cx + 2, cy + 2, 3, 3, volume >= 4 ? pal.liquidFoam : pal.liquidBright);
  }

  // Top Roman numeral header rail & bottom volume status rail
  rect(ctx, 10, 1, 28, 7, pal.chassisLight);
  rect(ctx, 11, 2, 26, 5, pal.chassisDark);
  rect(ctx, 10, 40, 28, 7, pal.chassisLight);
  rect(ctx, 11, 41, 26, 5, '#070b14');

  // Left & right containment struts with inward stasis emitter teeth
  rect(ctx, 2, 10, 5, 28, pal.chassisMid);
  rect(ctx, 41, 10, 5, 28, pal.chassisMid);
  rect(ctx, 7, 10, 1, 28, pal.chassisRim);
  rect(ctx, 40, 10, 1, 28, '#04070d');
  // Midpoint field projector needles pointing inward toward the suspended dust clump
  rect(ctx, 5, 22, 4, 4, pal.liquidBright);
  rect(ctx, 39, 22, 4, 4, pal.liquidBright);
  rect(ctx, 8, 23, 2, 2, pal.liquidFoam);
  rect(ctx, 38, 23, 2, 2, pal.liquidFoam);

  // 2. Deep vacuum stasis chamber cavity (x=8..39, y=8..39 -> 32×32)
  const fX = 8;
  const fY = 8;
  const fW = 32;
  const fH = 32;
  rect(ctx, fX, fY, fW, fH, '#040812');
  rect(ctx, fX + 1, fY + 1, fW - 2, fH - 2, '#070e1c');

  // Faint diagonal/cross stasis grid beam inside chamber
  ctx.fillStyle = pal.glowRgba;
  const ringOpacityRadius = 4 + volume * 2.2;
  const center = 24;
  ctx.fillRect(
    Math.round(center - ringOpacityRadius),
    Math.round(center - ringOpacityRadius),
    Math.round(ringOpacityRadius * 2),
    Math.round(ringOpacityRadius * 2)
  );
  // Subtle stasis crosshair tether hairlines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(center - 1, fY + 2, 2, fH - 4);
  ctx.fillRect(fX + 2, center - 1, fW - 4, 2);

  // Corner laser containment arcs
  rect(ctx, fX + 2, fY + 2, 2, 2, pal.liquidMid);
  rect(ctx, fX + fW - 4, fY + 2, 2, 2, pal.liquidMid);
  rect(ctx, fX + 2, fY + fH - 4, 2, 2, pal.liquidMid);
  rect(ctx, fX + fW - 4, fY + fH - 4, 2, 2, pal.liquidMid);

  // 3. Center Suspended Tier-Colored Dust Particle Clump (5 unmistakably distinct volume types)
  const mote = (ox: number, oy: number, size: number, col: string) => {
    rect(ctx, center + ox, center + oy, size, size, col);
  };

  if (volume === 1) {
    // V1: Sparse floating stasis motes — minimal airy dust cluster at center
    mote(-1, -1, 3, pal.liquidMid);
    mote(0, 0, 2, pal.liquidBright);
    mote(-6, -4, 2, pal.liquidMid);
    mote(4, -5, 2, pal.liquidBright);
    mote(-5, 5, 2, pal.liquidDeep);
    mote(5, 4, 2, pal.liquidMid);
    mote(0, -1, 1, pal.liquidFoam);
  } else if (volume === 2) {
    // V2: Drifting Twin Clump — medium dual dust knots with orbit flecks
    mote(-4, -3, 4, pal.liquidDeep);
    mote(-3, -2, 3, pal.liquidBright);
    mote(1, 0, 4, pal.liquidMid);
    mote(2, 1, 2, pal.liquidFoam);
    mote(-7, 2, 2, pal.liquidMid);
    mote(6, -5, 2, pal.liquidBright);
    mote(0, -7, 2, pal.liquidMid);
    mote(-1, 6, 2, pal.liquidDeep);
    mote(7, 5, 1, pal.liquidFoam);
  } else if (volume === 3) {
    // V3: Coalescing Core Cluster — solid textured dust nebula cloud
    mote(-6, -4, 12, pal.liquidDeep);
    mote(-5, -5, 10, pal.liquidMid);
    mote(-4, -3, 7, pal.liquidBright);
    mote(-2, -1, 3, pal.liquidFoam);
    mote(3, -3, 2, pal.liquidFoam);
    // Floating satellite dust grains
    mote(-9, -2, 2, pal.liquidBright);
    mote(7, -6, 2, pal.liquidMid);
    mote(8, 2, 2, pal.liquidBright);
    mote(-7, 6, 2, pal.liquidMid);
    mote(1, 7, 2, pal.liquidBright);
    mote(-2, -9, 2, pal.liquidFoam);
  } else if (volume === 4) {
    // V4: Dense Vortex Cloud — swirling layered dust vortex + orbiting ring fragments
    mote(-8, -7, 16, pal.liquidDeep);
    mote(-7, -6, 14, pal.liquidMid);
    mote(-5, -4, 10, pal.liquidBright);
    mote(-3, -2, 5, pal.liquidFoam);
    // Spiral arms & drifting specks
    mote(-11, -5, 3, pal.liquidBright);
    mote(8, -9, 3, pal.liquidBright);
    mote(9, 4, 3, pal.liquidMid);
    mote(-10, 6, 3, pal.liquidMid);
    mote(0, -11, 2, pal.liquidFoam);
    mote(-1, 10, 2, pal.liquidFoam);
    mote(-12, 0, 2, pal.liquidFoam);
    mote(11, -1, 2, pal.liquidFoam);
  } else {
    // V5: Singularity Super-Clump — radiant mega-dense dust sphere + luminous shock-ring halo
    mote(-10, -10, 20, pal.liquidDeep);
    mote(-9, -8, 18, pal.liquidMid);
    mote(-7, -6, 14, pal.liquidBright);
    mote(-4, -4, 8, pal.liquidFoam);
    mote(-2, -2, 4, '#ffffff');
    // Symmetrical stasis containment halo sparks
    mote(-13, -6, 2, pal.liquidFoam);
    mote(11, -6, 2, pal.liquidFoam);
    mote(-13, 5, 2, pal.liquidFoam);
    mote(11, 5, 2, pal.liquidFoam);
    mote(-6, -13, 3, pal.liquidBright);
    mote(4, -13, 3, pal.liquidBright);
    mote(-6, 11, 3, pal.liquidBright);
    mote(4, 11, 3, pal.liquidBright);
    mote(-1, -14, 2, '#ffffff');
    mote(-1, 12, 2, '#ffffff');
  }

  // 4. Translucent glass containment window sheen + frame bevel
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(fX + 2, fY + 2, 1, fH - 4);
  ctx.fillRect(fX + 4, fY + 3, 1, 6);
  bevel(ctx, fX, fY, fW, fH, '#03060c', pal.chassisLight, 1);

  // 5. Bottom volume indicator pips (1..5 stasis nodes lit)
  for (let i = 0; i < 5; i++) {
    const px = 13 + i * 5;
    rect(ctx, px, 42, 4, 3, i < volume ? pal.liquidBright : '#111827');
    if (i < volume) {
      rect(ctx, px + 1, 42, 2, 1, volume === 5 ? '#ffffff' : pal.liquidFoam);
    }
  }

  // 6. Tier Roman numeral crest on top stasis rail
  drawRomanTierCrest(ctx, tier, pal.crestColor, '#04070d');

  void def;
  return true;
}

// ============================================================================
// 32-BIT DOWNSCALED PIXEL-ART RESOLUTION PIPELINE & CACHE
// ============================================================================

const farmable32TextureCache = new Map<number, HTMLCanvasElement>();

export function getFarmableTexture32(
  itemId: number,
  def?: ItemDefinition
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cached = farmable32TextureCache.get(itemId);
  if (cached) return cached;

  if (itemId < 1200 || itemId > 1224) return null;

  const c48 = document.createElement('canvas');
  c48.width = 48;
  c48.height = 48;
  const ctx48 = c48.getContext('2d');
  if (!ctx48) return null;
  ctx48.imageSmoothingEnabled = false;

  const itemDef = def ?? (CATALOG[itemId] as ItemDefinition | undefined);
  if (!drawFuelCellRaw48(ctx48, itemId, itemDef)) return null;

  const c32 = document.createElement('canvas');
  c32.width = 32;
  c32.height = 32;
  const ctx32 = c32.getContext('2d');
  if (!ctx32) return null;

  ctx32.imageSmoothingEnabled = true;
  ctx32.imageSmoothingQuality = 'high';
  ctx32.drawImage(c48, 0, 0, 48, 48, 0, 0, 32, 32);

  farmable32TextureCache.set(itemId, c32);
  return c32;
}

export function drawFarmableBlock32(
  ctx: CanvasRenderingContext2D,
  itemId: number,
  def: ItemDefinition,
  targetWidth?: number,
  targetHeight?: number
): boolean {
  if (itemId < 1200 || itemId > 1224) return false;
  const w = targetWidth ?? (ctx.canvas ? ctx.canvas.width : 48);
  const h = targetHeight ?? (ctx.canvas ? ctx.canvas.height : 48);
  if (typeof document !== 'undefined') {
    const tex32 = getFarmableTexture32(itemId, def);
    if (tex32) {
      const prevSmoothing = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tex32, 0, 0, 32, 32, 0, 0, w, h);
      ctx.imageSmoothingEnabled = prevSmoothing;
      return true;
    }
  }
  return drawFuelCellRaw48(ctx, itemId, def);
}

export function drawFarmableSeed32(
  _ctx: CanvasRenderingContext2D,
  _seedId: number,
  _def: ItemDefinition,
  _targetWidth?: number,
  _targetHeight?: number
): boolean {
  // Legacy construction seeds (950..989) have been retired in favor of Generator Fuel Cells (1200..1224).
  return false;
}

// Backward-compatible exports for existing callers
export const drawFarmableBlock48 = drawFarmableBlock32;
export const drawFarmableSeed48 = drawFarmableSeed32;
