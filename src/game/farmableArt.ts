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
 * Renders a 48×48 high-detail Fuel Cell Containment Block for IDs 1200..1224.
 * Designed so all 5 volumes (20%..100%) are immediately distinguishable at both world-tile
 * and inventory-icon resolutions, while keeping the tier palette unified with its Matteragen Engine.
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

  // 1. Armored metallic container frame (full 48x48 block footprint)
  rect(ctx, 0, 0, 48, 48, pal.chassisDark);
  rect(ctx, 2, 2, 44, 44, pal.chassisMid);
  bevel(ctx, 0, 0, 48, 48, pal.chassisLight, '#05070c', 2);

  // Corner heavy industrial anchor bolts
  const corners: Array<[number, number]> = [
    [3, 3],
    [41, 3],
    [3, 41],
    [41, 41],
  ];
  for (const [cx, cy] of corners) {
    rect(ctx, cx, cy, 4, 4, '#090d14');
    rect(ctx, cx + 1, cy + 1, 2, 2, pal.chassisRim);
  }

  // Top & Bottom pressurized bulkhead caps
  rect(ctx, 8, 1, 32, 8, pal.chassisLight);
  rect(ctx, 10, 2, 28, 6, pal.chassisMid);
  rect(ctx, 8, 39, 32, 8, pal.chassisLight);
  rect(ctx, 10, 40, 28, 6, pal.chassisMid);
  rect(ctx, 10, 8, 28, 1, '#070a10');
  rect(ctx, 10, 39, 28, 1, pal.chassisRim);

  // Side armored support struts with graduation notch marks
  rect(ctx, 2, 9, 7, 30, pal.chassisMid);
  rect(ctx, 39, 9, 7, 30, pal.chassisMid);
  rect(ctx, 8, 9, 1, 30, pal.chassisLight);
  rect(ctx, 39, 9, 1, 30, '#070a10');

  // 2. Recessed reinforced borosilicate sight-glass chamber (x=10..37, y=10..38 -> 28×28)
  const glassX = 10;
  const glassY = 10;
  const glassW = 28;
  const glassH = 28;
  rect(ctx, glassX, glassY, glassW, glassH, '#070c14');
  rect(ctx, glassX + 1, glassY + 1, glassW - 2, glassH - 2, '#0d1522');

  // Subtle dark graduation grid lines behind chamber (5 equal bands of 5px each + 3px buffer)
  for (let seg = 1; seg <= 4; seg++) {
    const gy = glassY + glassH - Math.round((seg / 5) * glassH);
    rect(ctx, glassX + 1, gy, glassW - 2, 1, '#1a2638');
    // Outer side gauge ticks (lit if filled at or above this segment)
    const isLit = volume >= seg;
    rect(ctx, 4, gy - 1, 3, 2, isLit ? pal.liquidBright : '#1e293b');
    rect(ctx, 41, gy - 1, 3, 2, isLit ? pal.liquidBright : '#1e293b');
  }
  // Top 100% gauge tick
  rect(ctx, 4, glassY + 1, 3, 2, volume === 5 ? pal.liquidFoam : '#1e293b');
  rect(ctx, 41, glassY + 1, 3, 2, volume === 5 ? pal.liquidFoam : '#1e293b');

  // 3. Fuel plasma / concentrate fill level (exact 20%, 40%, 60%, 80%, 100% of sight glass)
  const fillFraction = volume / 5;
  const fillH = Math.max(5, Math.round((glassH - 2) * fillFraction));
  const fillTop = glassY + glassH - 1 - fillH;

  // Ambient chamber glow above the liquid surface
  ctx.fillStyle = pal.glowRgba;
  ctx.fillRect(glassX + 1, Math.max(glassY + 1, fillTop - 4), glassW - 2, Math.min(fillH + 4, glassH - 2));

  // Layered liquid body (deep bottom -> mid body -> luminous core -> bright meniscus)
  rect(ctx, glassX + 1, fillTop, glassW - 2, fillH, pal.liquidMid);
  const deepH = Math.max(2, Math.floor(fillH * 0.35));
  rect(ctx, glassX + 1, glassY + glassH - 1 - deepH, glassW - 2, deepH, pal.liquidDeep);
  // Bright inner core column for cylindrical refraction feel
  rect(ctx, glassX + 6, fillTop + 1, glassW - 14, Math.max(1, fillH - 2), pal.liquidBright);

  // Meniscus crest line
  rect(ctx, glassX + 1, fillTop, glassW - 2, 2, pal.liquidFoam);

  // Rising pressurized micro-bubbles inside the liquid
  const bubbleCoords: Array<[number, number, number]> = [
    [15, glassY + glassH - 4, 2],
    [28, glassY + glassH - 6, 2],
    [21, glassY + glassH - 10, 2],
    [32, glassY + glassH - 14, 2],
    [16, glassY + glassH - 18, 2],
    [25, glassY + glassH - 22, 2],
  ];
  for (const [bx, by, bs] of bubbleCoords) {
    if (by >= fillTop + 2 && by + bs <= glassY + glassH - 2) {
      rect(ctx, bx, by, bs, bs, pal.liquidFoam);
    }
  }

  // Overcharged (Volume 5 / 100%) energized core arc & top vent glow
  if (volume === 5) {
    rect(ctx, glassX + 11, glassY + 4, 6, glassH - 8, pal.liquidFoam);
    rect(ctx, 18, 41, 12, 3, pal.liquidBright);
    rect(ctx, 20, 42, 8, 1, '#ffffff');
  } else {
    // Bottom status bar showing charge pips (1..5 lit segments)
    for (let i = 0; i < 5; i++) {
      const px = 12 + i * 5;
      rect(ctx, px, 41, 4, 3, i < volume ? pal.liquidBright : '#0f172a');
      if (i < volume) {
        rect(ctx, px + 1, 41, 2, 1, pal.liquidFoam);
      }
    }
  }

  // 4. Vertical curved glass specular reflection streak (left & right edges)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.fillRect(glassX + 3, glassY + 2, 2, glassH - 4);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(glassX + 6, glassY + 3, 1, glassH - 6);
  ctx.fillRect(glassX + glassW - 4, glassY + 2, 1, glassH - 4);

  // Inner chamber bevel border
  bevel(ctx, glassX, glassY, glassW, glassH, '#04070d', pal.chassisLight, 1);

  // 5. Tier Roman numeral crest on top bulkhead
  drawRomanTierCrest(ctx, tier, pal.crestColor, '#05070c');

  // Keep reference to `def` to satisfy strict unused-parameter lint if needed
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
