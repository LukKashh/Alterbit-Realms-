import { BLOCKGROVE_ART_THEME as THEME } from './artTheme.ts';

const INK = THEME.ink.outline; // '#151b26'
const TEX = 2; // 2x2 logical px per texel matching playerSpriteHD.ts

export type KnightHandVariant = 'rest' | 'swing_fwd' | 'swing_back' | 'strike' | 'raise';
export type KnightFootVariant = 'stand' | 'stride_fwd' | 'stride_back' | 'jump_tuck' | 'land_crouch';

export interface KnightCapeRigInput {
  torso: {
    x: number;
    y: number;
    angleRad: number;
  };
}

export interface KnightAuraRigInput {
  torso: {
    x: number;
    y: number;
  };
}

export function isKnightCapeWearable(itemId?: number): boolean {
  return itemId === 418 || itemId === 423 || itemId === 428;
}

export function isKnightArmorTorso(itemId?: number): boolean {
  return itemId === 415 || itemId === 420 || itemId === 425;
}

export function isKnightArmorLegOrFoot(legsId?: number, feetId?: number): boolean {
  return (
    legsId === 416 ||
    legsId === 421 ||
    legsId === 426 ||
    feetId === 417 ||
    feetId === 422 ||
    feetId === 427
  );
}

export function isWearableAuraItem(itemId?: number): boolean {
  return typeof itemId === 'number' && itemId >= 429 && itemId <= 434;
}

export interface KnightLocalizationSpec {
  itemId: number;
  slot: 'head' | 'torso' | 'back' | 'legs' | 'feet';
  bodyPart: 'head' | 'torso' | 'back' | 'legs' | 'feet';
  parentPart: 'head' | 'torso' | 'feet';
  layer: 'behind_character' | 'on_torso' | 'on_feet' | 'on_head';
  offsetX: number;
  offsetY: number;
  pivotX: number;
  pivotY: number;
  extraTopClearancePx: number;
}

export const KNIGHT_WEARABLE_LOCALIZATION: Record<number, KnightLocalizationSpec> = {
  // --- Copper Knight Set (414..418) ---
  414: {
    itemId: 414,
    slot: 'head',
    bodyPart: 'head',
    parentPart: 'head',
    layer: 'on_head',
    offsetX: 1,
    offsetY: 3,
    pivotX: 18,
    pivotY: 34,
    extraTopClearancePx: 7,
  },
  415: {
    itemId: 415,
    slot: 'torso',
    bodyPart: 'torso',
    parentPart: 'torso',
    layer: 'on_torso',
    offsetX: 0,
    offsetY: 0,
    pivotX: 16,
    pivotY: 36,
    extraTopClearancePx: 0,
  },
  416: {
    itemId: 416,
    slot: 'legs',
    bodyPart: 'legs',
    parentPart: 'torso',
    layer: 'on_torso',
    offsetX: 0,
    offsetY: 0,
    pivotX: 16,
    pivotY: 36,
    extraTopClearancePx: 0,
  },
  417: {
    itemId: 417,
    slot: 'feet',
    bodyPart: 'feet',
    parentPart: 'feet',
    layer: 'on_feet',
    offsetX: 0,
    offsetY: 0,
    pivotX: 7,
    pivotY: 3,
    extraTopClearancePx: 0,
  },
  418: {
    itemId: 418,
    slot: 'back',
    bodyPart: 'back',
    parentPart: 'torso',
    layer: 'behind_character',
    offsetX: -6,
    offsetY: -33,
    pivotX: 20,
    pivotY: 2,
    extraTopClearancePx: 0,
  },
  // --- Iron Knight Set (419..423) ---
  419: {
    itemId: 419,
    slot: 'head',
    bodyPart: 'head',
    parentPart: 'head',
    layer: 'on_head',
    offsetX: 1,
    offsetY: 3,
    pivotX: 18,
    pivotY: 40,
    extraTopClearancePx: 12,
  },
  420: {
    itemId: 420,
    slot: 'torso',
    bodyPart: 'torso',
    parentPart: 'torso',
    layer: 'on_torso',
    offsetX: 0,
    offsetY: 0,
    pivotX: 16,
    pivotY: 36,
    extraTopClearancePx: 0,
  },
  421: {
    itemId: 421,
    slot: 'legs',
    bodyPart: 'legs',
    parentPart: 'torso',
    layer: 'on_torso',
    offsetX: 0,
    offsetY: 0,
    pivotX: 16,
    pivotY: 36,
    extraTopClearancePx: 0,
  },
  422: {
    itemId: 422,
    slot: 'feet',
    bodyPart: 'feet',
    parentPart: 'feet',
    layer: 'on_feet',
    offsetX: 0,
    offsetY: 0,
    pivotX: 7,
    pivotY: 3,
    extraTopClearancePx: 0,
  },
  423: {
    itemId: 423,
    slot: 'back',
    bodyPart: 'back',
    parentPart: 'torso',
    layer: 'behind_character',
    offsetX: -6,
    offsetY: -34,
    pivotX: 22,
    pivotY: 2,
    extraTopClearancePx: 0,
  },
  // --- Platinum Knight Set (424..428) ---
  424: {
    itemId: 424,
    slot: 'head',
    bodyPart: 'head',
    parentPart: 'head',
    layer: 'on_head',
    offsetX: 1,
    offsetY: 3,
    pivotX: 18,
    pivotY: 42,
    extraTopClearancePx: 14,
  },
  425: {
    itemId: 425,
    slot: 'torso',
    bodyPart: 'torso',
    parentPart: 'torso',
    layer: 'on_torso',
    offsetX: 0,
    offsetY: 0,
    pivotX: 16,
    pivotY: 36,
    extraTopClearancePx: 0,
  },
  426: {
    itemId: 426,
    slot: 'legs',
    bodyPart: 'legs',
    parentPart: 'torso',
    layer: 'on_torso',
    offsetX: 0,
    offsetY: 0,
    pivotX: 16,
    pivotY: 36,
    extraTopClearancePx: 0,
  },
  427: {
    itemId: 427,
    slot: 'feet',
    bodyPart: 'feet',
    parentPart: 'feet',
    layer: 'on_feet',
    offsetX: 0,
    offsetY: 0,
    pivotX: 7,
    pivotY: 3,
    extraTopClearancePx: 0,
  },
  428: {
    itemId: 428,
    slot: 'back',
    bodyPart: 'back',
    parentPart: 'torso',
    layer: 'behind_character',
    offsetX: -6,
    offsetY: -34,
    pivotX: 24,
    pivotY: 2,
    extraTopClearancePx: 0,
  },
};

function createTexelBuffer(gridW: number, gridH: number) {
  const cells: (string | null)[] = new Array(gridW * gridH).fill(null);

  const set = (x: number, y: number, col: string | null) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= gridW || iy < 0 || iy >= gridH) return;
    cells[iy * gridW + ix] = col;
  };

  const fill = (x: number, y: number, w: number, h: number, col: string | null) => {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    const w0 = Math.round(w);
    const h0 = Math.round(h);
    for (let dy = 0; dy < h0; dy++) {
      for (let dx = 0; dx < w0; dx++) {
        set(x0 + dx, y0 + dy, col);
      }
    }
  };

  const chamferBox = (
    x: number,
    y: number,
    w: number,
    h: number,
    baseCol: string,
    litCol: string,
    shadeCol: string,
    chamfer = 1
  ) => {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const cornerDist =
          (dx < chamfer && dy < chamfer && dx + dy < chamfer) ||
          (dx >= w - chamfer && dy < chamfer && w - 1 - dx + dy < chamfer) ||
          (dx < chamfer && dy >= h - chamfer && dx + (h - 1 - dy) < chamfer) ||
          (dx >= w - chamfer && dy >= h - chamfer && w - 1 - dx + (h - 1 - dy) < chamfer);
        if (!cornerDist) {
          set(x + dx, y + dy, INK);
        }
      }
    }
    for (let dy = 1; dy < h - 1; dy++) {
      for (let dx = 1; dx < w - 1; dx++) {
        const onOuter =
          (dx === 1 && dy === 1 && chamfer >= 1) ||
          (dx === w - 2 && dy === 1 && chamfer >= 1) ||
          (dx === 1 && dy === h - 2 && chamfer >= 1) ||
          (dx === w - 2 && dy === h - 2 && chamfer >= 1);
        if (onOuter) {
          set(x + dx, y + dy, INK);
          continue;
        }
        let col = baseCol;
        if (dy <= 2 || dx <= 2) col = litCol;
        if (dx >= w - 3 || dy >= h - 2) col = shadeCol;
        set(x + dx, y + dy, col);
      }
    }
  };

  const toCanvas = (): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = gridW * TEX;
    c.height = gridH * TEX;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < gridH; y++) {
      for (let x = 0; x < gridW; x++) {
        const col = cells[y * gridW + x];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(x * TEX, y * TEX, TEX, TEX);
      }
    }
    return c;
  };

  return { set, fill, chamferBox, toCanvas };
}

interface MetalTierPalette {
  spec: string;
  lit: string;
  mid: string;
  shade: string;
  deep: string;
  mailLit: string;
  mailDark: string;
  trim: string;
  trimLit: string;
  accent: string;
  cloth: string;
  clothShade: string;
}

const METAL_TIERS: Record<'copper' | 'iron' | 'platinum', MetalTierPalette> = {
  copper: {
    spec: '#fed7aa',
    lit: '#f59e67',
    mid: '#d97742',
    shade: '#a3481f',
    deep: '#5c220a',
    mailLit: '#c86a35',
    mailDark: '#6b2c12',
    trim: '#78350f',
    trimLit: '#b45309',
    accent: '#ea580c',
    cloth: '#9a3412',
    clothShade: '#431407',
  },
  iron: {
    spec: '#f1f5f9',
    lit: '#cbd5e1',
    mid: '#94a3b8',
    shade: '#475569',
    deep: '#1e293b',
    mailLit: '#64748b',
    mailDark: '#1e293b',
    trim: '#dc2626',
    trimLit: '#f87171',
    accent: '#ef4444',
    cloth: '#b91c1c',
    clothShade: '#450a0a',
  },
  platinum: {
    spec: '#ffffff',
    lit: '#f8fafc',
    mid: '#dbeafe',
    shade: '#64748b',
    deep: '#334155',
    mailLit: '#cbd5e1',
    mailDark: '#475569',
    trim: '#eab308',
    trimLit: '#fef08a',
    accent: '#38bdf8',
    cloth: '#2563eb',
    clothShade: '#1e3a8a',
  },
};

const knightPartCache = new Map<number, HTMLCanvasElement>();
const knightArmCache = new Map<string, HTMLCanvasElement>();
const knightLegFootCache = new Map<string, HTMLCanvasElement>();

function stampChainmailRect(
  b: ReturnType<typeof createTexelBuffer>,
  x0: number,
  y0: number,
  w: number,
  h: number,
  pal: MetalTierPalette
) {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const ring = ((x + y) & 1) === 0;
      b.set(x, y, ring ? pal.mailLit : pal.mailDark);
    }
  }
}

export function buildKnightWearableCanvas(itemId: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cached = knightPartCache.get(itemId);
  if (cached) return cached;

  let canvas: HTMLCanvasElement | null = null;

  switch (itemId) {
    // -----------------------------------------------------------------------
    // HEADS / HELMS (414, 419, 424)
    // -----------------------------------------------------------------------
    case 414: {
      // Copper Knight Greathelm (18x17 texels) — Riveted bucket helm + brass cross + mail neck coif
      const p = METAL_TIERS.copper;
      const b = createTexelBuffer(18, 17);
      // Lower copper chainmail aventail draping gently at neck (y=13..16)
      b.fill(2, 13, 14, 4, INK);
      stampChainmailRect(b, 3, 13, 12, 3, p);
      // Main cylindrical crusader bucket body
      b.chamferBox(1, 1, 16, 13, p.mid, p.lit, p.shade, 1);
      // Flat crown band & top rivets
      b.fill(3, 2, 12, 2, p.spec);
      b.fill(3, 4, 1, 8, p.lit);
      b.fill(14, 4, 1, 8, p.deep);
      // Reinforced vertical & horizontal brass/copper cross-strap
      b.fill(8, 2, 2, 11, p.trimLit);
      b.fill(2, 5, 14, 2, p.trimLit);
      b.set(4, 3, p.spec);
      b.set(13, 3, p.spec);
      b.set(4, 11, p.spec);
      b.set(13, 11, p.spec);
      // Dark T-visor eye slit & breath holes
      b.fill(4, 6, 11, 2, INK);
      b.fill(9, 7, 2, 4, INK);
      b.set(6, 6, '#fb923c'); // faint warm inner visor gleam
      b.set(12, 6, '#fb923c');
      b.set(6, 9, p.deep);
      b.set(13, 9, p.deep);
      b.set(6, 11, p.deep);
      b.set(13, 11, p.deep);
      canvas = b.toCanvas();
      break;
    }

    case 419: {
      // Iron Barbute Visor Helm (18x20 texels) — Fluted steel helm + crimson horsehair plume crest
      const p = METAL_TIERS.iron;
      const b = createTexelBuffer(18, 20);
      // Crimson plume crest sweeping back-upward (-X side: x=2..11, y=0..4)
      b.fill(2, 1, 10, 4, INK);
      b.fill(3, 0, 6, 3, INK);
      b.fill(4, 1, 5, 2, p.trim);
      b.fill(5, 1, 3, 1, p.trimLit);
      b.fill(2, 2, 3, 2, p.clothShade);
      b.fill(8, 3, 4, 2, p.mid); // metal plume socket crest
      // Pointed fluted barbute dome (y=4..17)
      b.chamferBox(1, 4, 16, 13, p.mid, p.lit, p.shade, 2);
      b.fill(4, 5, 8, 2, p.spec);
      // Neck chainmail guard (y=16..19)
      b.fill(2, 16, 14, 4, INK);
      stampChainmailRect(b, 3, 17, 12, 2, p);
      // Angular visor faceplate & menacing eye slit
      b.fill(4, 9, 12, 6, INK);
      b.fill(5, 10, 10, 1, '#0b101b');
      b.set(7, 10, '#f87171');
      b.set(13, 10, '#f87171');
      // Sculpted steel nasal bridge & cheek guards
      b.fill(9, 8, 2, 6, p.lit);
      b.fill(5, 12, 3, 4, p.shade);
      b.fill(12, 12, 3, 4, p.lit);
      b.fill(10, 13, 2, 3, p.mid);
      b.fill(3, 8, 12, 1, p.spec); // crisp brow ridge highlight
      canvas = b.toCanvas();
      break;
    }

    case 424: {
      // Platinum Royal Crownhelm (18x21 texels) — Mirror platinum helm + royal gold crown + white plume + sapphire jewel
      const p = METAL_TIERS.platinum;
      const b = createTexelBuffer(18, 21);
      // Flowing alabaster & azure-tipped knight plume (y=0..5)
      b.fill(1, 1, 11, 5, INK);
      b.fill(4, 0, 6, 3, INK);
      b.fill(4, 1, 6, 3, p.spec);
      b.fill(2, 2, 4, 3, '#e0f2fe');
      b.fill(2, 4, 3, 1, '#38bdf8');
      // Crowned platinum helm shell (y=5..18)
      b.chamferBox(1, 5, 16, 13, p.mid, p.spec, p.shade, 2);
      b.fill(4, 6, 8, 2, p.spec);
      // Royal Gold Crown Circlet & Twin Gilded Ear-Wings
      b.fill(1, 7, 16, 2, p.trim);
      b.fill(2, 7, 10, 1, p.trimLit);
      b.fill(0, 8, 3, 5, INK);
      b.fill(1, 9, 1, 3, p.trimLit);
      // Sapphire forehead crest jewel
      b.fill(8, 6, 3, 3, INK);
      b.set(9, 7, '#38bdf8');
      b.set(9, 6, '#e0f2fe');
      // Sculpted paladin visor slit with glowing azure knight eyes
      b.fill(5, 10, 11, 2, INK);
      b.set(7, 10, '#38bdf8');
      b.set(13, 10, '#38bdf8');
      // Gilded beveled jawline & fluted chin guard
      b.fill(4, 12, 12, 5, p.lit);
      b.fill(9, 11, 2, 5, p.trimLit);
      b.fill(5, 14, 3, 2, p.shade);
      b.fill(12, 13, 3, 3, p.spec);
      b.fill(3, 17, 12, 3, INK);
      stampChainmailRect(b, 4, 17, 10, 2, p);
      b.fill(7, 17, 4, 2, p.trim);
      canvas = b.toCanvas();
      break;
    }

    // -----------------------------------------------------------------------
    // TORSO ARMOR (415, 420, 425) on 16x18 texels matching playerSpriteHD torso
    // -----------------------------------------------------------------------
    case 415:
    case 420:
    case 425: {
      const tierKey = itemId === 415 ? 'copper' : itemId === 420 ? 'iron' : 'platinum';
      const p = METAL_TIERS[tierKey];
      const b = createTexelBuffer(16, 18);
      const span = (y: number, x0: number, x1: number, col: string) => {
        b.set(x0, y, INK);
        b.set(x1, y, INK);
        if (x1 - x0 > 1) b.fill(x0 + 1, y, x1 - x0 - 1, 1, col);
      };

      // Gorget collar ring sealing tucked neck column
      b.fill(4, 0, 8, 3, INK);
      b.fill(5, 1, 6, 2, tierKey === 'copper' ? p.mailLit : p.lit);
      if (tierKey === 'platinum') b.fill(7, 1, 2, 2, p.trimLit);

      // Upper chest torso frame (y=1..6)
      b.fill(2, 1, 12, 1, INK);
      for (let y = 2; y <= 5; y++) span(y, 1, 14, p.mid);
      span(6, 2, 13, p.shade);
      // Narrowed waist (y=7..10)
      for (let y = 7; y <= 10; y++) span(y, 3, 12, p.shade);

      if (tierKey === 'copper') {
        // Woven copper chainmail across chest & waist
        stampChainmailRect(b, 2, 2, 12, 5, p);
        stampChainmailRect(b, 4, 7, 8, 4, p);
        // Strapped leather shoulder cross-harness
        b.fill(2, 2, 2, 8, p.trim);
        b.fill(12, 2, 2, 8, p.trim);
        b.fill(4, 3, 8, 2, p.mid);
        b.fill(5, 3, 5, 1, p.spec);
      } else if (tierKey === 'iron') {
        // Fluted gunmetal steel breastplate over dark mail flanks
        b.fill(2, 2, 6, 4, p.lit);
        b.fill(3, 2, 4, 2, p.spec);
        b.fill(8, 2, 5, 4, p.mid);
        b.fill(7, 3, 2, 6, p.spec); // central chest ridge
        // Crimson heraldic cross stripe
        b.fill(6, 5, 4, 2, p.trim);
        b.fill(7, 4, 2, 6, p.trim);
        stampChainmailRect(b, 4, 7, 2, 3, p);
        stampChainmailRect(b, 10, 7, 2, 3, p);
      } else {
        // Mirror-white platinum breastplate + gold filigree V + sapphire core
        b.fill(2, 2, 12, 5, p.lit);
        b.fill(2, 2, 6, 3, p.spec);
        b.fill(4, 6, 8, 4, p.mid);
        // Golden chest filigree V & sapphire jewel
        b.fill(3, 3, 2, 2, p.trimLit);
        b.fill(11, 3, 2, 2, p.trimLit);
        b.fill(5, 5, 6, 2, p.trim);
        b.fill(7, 7, 2, 3, p.trimLit);
        b.fill(7, 4, 2, 2, '#38bdf8');
        b.set(7, 4, '#e0f2fe');
      }

      // Heavy waist belt & buckle (y=11..13)
      span(11, 2, 13, tierKey === 'copper' ? p.trim : p.deep);
      span(12, 2, 13, tierKey === 'copper' ? p.trimLit : p.shade);
      span(13, 3, 12, tierKey === 'copper' ? p.trim : p.deep);
      b.fill(6, 11, 4, 2, INK);
      b.fill(7, 11, 2, 2, tierKey === 'iron' ? p.lit : p.trimLit);

      // Lower armored skirt/pelvis tasset base (y=14..17)
      span(14, 4, 11, tierKey === 'copper' ? p.mailLit : p.mid);
      span(15, 5, 10, tierKey === 'iron' ? p.cloth : tierKey === 'platinum' ? p.cloth : p.shade);
      span(16, 5, 10, tierKey === 'platinum' ? p.trim : p.deep);
      b.fill(6, 17, 4, 1, INK);
      canvas = b.toCanvas();
      break;
    }

    // -----------------------------------------------------------------------
    // LEGS WAIST GIRDLES (416, 421, 426) on 16x18 texels (rendered under torso armor)
    // -----------------------------------------------------------------------
    case 416:
    case 421:
    case 426: {
      const tierKey = itemId === 416 ? 'copper' : itemId === 421 ? 'iron' : 'platinum';
      const p = METAL_TIERS[tierKey];
      const b = createTexelBuffer(16, 18);
      const span = (y: number, x0: number, x1: number, col: string) => {
        b.set(x0, y, INK);
        b.set(x1, y, INK);
        if (x1 - x0 > 1) b.fill(x0 + 1, y, x1 - x0 - 1, 1, col);
      };
      b.fill(3, 10, 10, 1, INK);
      span(11, 2, 13, p.deep);
      span(12, 2, 13, p.shade);
      span(13, 3, 12, p.mid);
      span(14, 4, 11, tierKey === 'copper' ? p.cloth : p.lit);
      span(15, 5, 10, p.shade);
      span(16, 5, 10, p.deep);
      if (tierKey === 'platinum') {
        b.fill(6, 12, 4, 3, p.cloth);
        b.fill(7, 12, 2, 3, p.trimLit);
      } else if (tierKey === 'iron') {
        b.fill(6, 12, 4, 3, p.cloth);
      }
      b.fill(6, 17, 4, 1, INK);
      canvas = b.toCanvas();
      break;
    }

    // Fallback cape canvas for generic inspection (live character uses drawAnimatedKnightCape)
    case 418:
    case 423:
    case 428: {
      const b = createTexelBuffer(12, 22);
      const tierKey = itemId === 418 ? 'copper' : itemId === 423 ? 'iron' : 'platinum';
      const p = METAL_TIERS[tierKey];
      b.chamferBox(1, 0, 10, 20, p.cloth, p.cloth, p.clothShade, 1);
      b.fill(8, 1, 3, 3, p.trimLit);
      canvas = b.toCanvas();
      break;
    }

    default:
      return null;
  }

  if (canvas) {
    knightPartCache.set(itemId, canvas);
  }
  return canvas;
}

/**
 * Animated medieval Knight Cape rendered behind the back arm & character torso.
 * Sways gracefully with wind, walking speed, and jump/fall air velocity.
 */
export function drawAnimatedKnightCape(
  ctx: CanvasRenderingContext2D,
  rig: KnightCapeRigInput,
  capeItemId: number,
  nowMs: number,
  vx: number,
  vy: number,
  grounded: boolean
): void {
  if (!isKnightCapeWearable(capeItemId)) return;

  const isCopper = capeItemId === 418;
  const isIron = capeItemId === 423;
  const pal = isCopper
    ? METAL_TIERS.copper
    : isIron
      ? METAL_TIERS.iron
      : METAL_TIERS.platinum;

  const speedFactor = Math.min(1, Math.abs(vx) / 210);
  const airborneLift = !grounded ? (vy < 0 ? 4.5 : 8.5) : 0;
  const flutterA = Math.sin(nowMs * (0.0045 + speedFactor * 0.008));
  const flutterB = Math.cos(nowMs * (0.0065 + speedFactor * 0.011));

  // Anchor right behind torso shoulder (-X is backward in facing-normalized rig space)
  ctx.save();
  ctx.translate(rig.torso.x, rig.torso.y);
  if (Math.abs(rig.torso.angleRad) > 0.002) {
    ctx.rotate(rig.torso.angleRad);
  }

  // Cape spans from collar (y = -32) down toward ankles (y = +4..+11)
  const collarY = -32;
  const capeLen = isCopper ? 34 : isIron ? 40 : 42;
  const segCount = 5;
  const segH = capeLen / segCount;

  // Draw cape body strip-by-strip so its silhouette billows cleanly on integer 2px pixel steps
  for (let i = 0; i < segCount; i++) {
    const t0 = i / segCount;
    const sway =
      (speedFactor * 8.5 + airborneLift) * (t0 * t0) +
      (flutterA * 2.2 + flutterB * 1.4 * speedFactor) * t0;
    const widthPx = Math.round((isCopper ? 13 : 15) + t0 * (isPlatinumCape(capeItemId) ? 10 : 8));
    const xLeft = Math.round((-15 - sway - t0 * 6) / 2) * 2;
    const yTop = Math.round((collarY + i * (segH - 1)) / 2) * 2;
    const hPx = Math.round((segH + 2) / 2) * 2;

    // Outer crisp dark ink outline
    ctx.fillStyle = INK;
    ctx.fillRect(xLeft - 2, yTop - 2, widthPx + 4, hPx + 4);

    // Main cape fabric & deep fold shading
    ctx.fillStyle = pal.cloth;
    ctx.fillRect(xLeft, yTop, widthPx, hPx);

    // Highlight fold on leading edge
    ctx.fillStyle = pal.clothShade;
    ctx.fillRect(xLeft, yTop, Math.max(2, Math.round(widthPx * 0.35)), hPx);

    // Tier embellishments along hem & border
    if (isPlatinumCape(capeItemId)) {
      // Platinum Paladin Mantle: snow-white ermine collar trim & gold heraldic outer edge
      if (i === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(xLeft, yTop, widthPx, 4);
      }
      ctx.fillStyle = pal.trimLit;
      ctx.fillRect(xLeft, yTop, 2, hPx);
      if (i === segCount - 1) {
        ctx.fillStyle = pal.trimLit;
        ctx.fillRect(xLeft, yTop + hPx - 4, widthPx, 4);
      }
    } else if (isIron) {
      // Crimson Knight Cloak: crisp silver-gold border trim at bottom & outer trim
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(xLeft, yTop, 2, hPx);
      if (i === segCount - 1) {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(xLeft, yTop + hPx - 2, widthPx, 2);
      }
    } else if (i === segCount - 1) {
      // Tattered Squire Cape: jagged notched tattered teeth extending downward without clearing background pixels
      ctx.fillStyle = INK;
      ctx.fillRect(xLeft, yTop + hPx, 6, 4);
      ctx.fillRect(xLeft + widthPx - 6, yTop + hPx, 6, 4);
      ctx.fillStyle = pal.clothShade;
      ctx.fillRect(xLeft + 2, yTop + hPx - 2, 2, 4);
      ctx.fillRect(xLeft + widthPx - 4, yTop + hPx - 2, 2, 4);
    }
  }

  // Metal shoulder clasp pin attaching cape at back collar (-9, -32)
  ctx.fillStyle = INK;
  ctx.fillRect(-10, -34, 8, 6);
  ctx.fillStyle = isPlatinumCape(capeItemId) ? pal.trimLit : pal.lit;
  ctx.fillRect(-8, -32, 4, 2);

  ctx.restore();
}

function isPlatinumCape(itemId: number): boolean {
  return itemId === 428;
}

/**
 * Builds articulated 8x15 texel Knight Sleeves, Pauldrons & Armored Gauntlets
 * covering the bare arms whenever Copper (415), Iron (420), or Platinum (425) Torso is equipped.
 */
export function getKnightArmCanvas(
  torsoId: number,
  front: boolean,
  variant: KnightHandVariant
): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || !isKnightArmorTorso(torsoId)) return null;
  const key = `${torsoId}:${front ? 'f' : 'b'}:${variant}`;
  const cached = knightArmCache.get(key);
  if (cached) return cached;

  const tierKey = torsoId === 415 ? 'copper' : torsoId === 420 ? 'iron' : 'platinum';
  const pal = METAL_TIERS[tierKey];
  const sleeveLit = front ? pal.lit : pal.mid;
  const sleeveBase = front ? pal.mid : pal.shade;
  const sleeveShade = front ? pal.shade : pal.deep;
  const trimCol = front ? pal.trimLit : pal.trim;
  const gauntBase = front ? pal.shade : pal.deep;
  const gauntLit = front ? pal.lit : pal.mid;

  const b = createTexelBuffer(8, 15);

  const drawPauldron = (px: number, py: number) => {
    b.chamferBox(px, py, 7, 5, sleeveBase, front ? pal.spec : sleeveLit, sleeveShade, 1);
    if (tierKey === 'platinum') {
      b.fill(px + 1, py + 4, 5, 1, trimCol);
      if (front) b.set(px + 2, py + 1, '#ffffff');
    } else if (tierKey === 'iron') {
      b.fill(px + 1, py + 3, 5, 1, trimCol);
    } else {
      // Leather strap rivet on copper pauldron
      b.fill(px + 1, py + 3, 5, 1, pal.trim);
      b.set(px + 2, py + 2, pal.spec);
    }
  };

  if (variant === 'strike') {
    drawPauldron(0, 0);
    if (tierKey === 'copper') {
      stampChainmailRect(b, 1, 5, 5, 4, pal);
    } else {
      b.chamferBox(0, 4, 7, 5, sleeveBase, sleeveLit, sleeveShade, 1);
    }
    b.chamferBox(0, 8, 8, 7, gauntBase, gauntLit, pal.deep, 1);
    b.fill(1, 8, 5, 1, trimCol);
    b.fill(2, 10, 4, 3, gauntLit);
  } else if (variant === 'raise') {
    drawPauldron(0, 0);
    if (tierKey === 'copper') {
      b.fill(0, 4, 7, 6, INK);
      stampChainmailRect(b, 1, 5, 5, 5, pal);
    } else {
      b.chamferBox(0, 4, 7, 6, sleeveBase, sleeveLit, sleeveShade, 1);
    }
    b.chamferBox(0, 9, 7, 6, gauntBase, gauntLit, pal.deep, 1);
    b.fill(1, 9, 5, 1, trimCol);
  } else if (variant === 'swing_fwd') {
    drawPauldron(0, 0);
    b.chamferBox(1, 5, 7, 5, sleeveBase, sleeveLit, sleeveShade, 1);
    if (tierKey === 'copper') stampChainmailRect(b, 2, 6, 5, 3, pal);
    b.chamferBox(1, 9, 7, 6, gauntBase, gauntLit, pal.deep, 1);
    b.fill(2, 9, 5, 1, trimCol);
  } else if (variant === 'swing_back') {
    drawPauldron(1, 0);
    b.chamferBox(0, 5, 7, 5, sleeveBase, sleeveLit, sleeveShade, 1);
    if (tierKey === 'copper') stampChainmailRect(b, 1, 6, 5, 3, pal);
    b.chamferBox(0, 9, 7, 6, gauntBase, gauntLit, pal.deep, 1);
    b.fill(1, 9, 5, 1, trimCol);
  } else {
    // 'rest'
    drawPauldron(0, 0);
    b.chamferBox(0, 4, 7, 6, sleeveBase, sleeveLit, sleeveShade, 1);
    if (tierKey === 'copper') {
      stampChainmailRect(b, 1, 5, 5, 4, pal);
    } else if (front) {
      b.fill(1, 5, 2, 4, pal.spec);
    }
    b.chamferBox(0, 9, 7, 6, gauntBase, gauntLit, pal.deep, 1);
    b.fill(1, 9, 5, 1, trimCol);
    b.fill(1, 11, 4, 2, gauntLit);
  }

  const canvas = b.toCanvas();
  knightArmCache.set(key, canvas);
  return canvas;
}

/**
 * Composes Knight Greaves (416/421/426) and Knight Sabatons (417/422/427)
 * onto the compact 9x9 texel lower-leg/foot sub-layer.
 */
export function composeKnightLegFootCanvas(
  baseImg: HTMLCanvasElement,
  legsId: number | undefined,
  feetId: number | undefined,
  front: boolean,
  variant: KnightFootVariant
): HTMLCanvasElement {
  if (typeof document === 'undefined' || !isKnightArmorLegOrFoot(legsId, feetId)) {
    return baseImg;
  }
  const key = `${legsId ?? 0}:${feetId ?? 0}:${front ? 'f' : 'b'}:${variant}`;
  const cached = knightLegFootCache.get(key);
  if (cached) return cached;

  const pickTier = (id: number | undefined): MetalTierPalette | null => {
    if (id === 416 || id === 417) return METAL_TIERS.copper;
    if (id === 421 || id === 422) return METAL_TIERS.iron;
    if (id === 426 || id === 427) return METAL_TIERS.platinum;
    return null;
  };

  const legPal = pickTier(legsId);
  const footPal = pickTier(feetId);
  const b = createTexelBuffer(9, 9);

  if (legPal) {
    const legH = variant === 'stand' ? 6 : 5;
    const legY = variant === 'land_crouch' ? 1 : 0;
    const legX = variant === 'stride_back' ? 1 : 0;
    const lit = front ? legPal.lit : legPal.mid;
    const base = front ? legPal.mid : legPal.shade;
    b.chamferBox(legX, legY, 7, legH, base, lit, legPal.deep, 1);
    if (legsId === 416) {
      stampChainmailRect(b, legX + 1, legY + 1, 5, 2, legPal);
    }
    // Armored kneecap plate
    b.chamferBox(legX + 1, legY + 1, 5, 3, lit, legPal.spec, legPal.shade, 1);
    if (legsId === 426) b.fill(legX + 2, legY + 2, 3, 1, legPal.trimLit);
  }

  if (footPal) {
    const lit = front ? footPal.lit : footPal.mid;
    const base = front ? footPal.mid : footPal.shade;
    const trim = front ? footPal.trimLit : footPal.trim;
    if (variant === 'jump_tuck') {
      b.chamferBox(0, 2, 8, 3, base, lit, footPal.deep, 1);
      b.chamferBox(1, 3, 8, 5, base, lit, footPal.deep, 1);
      b.fill(2, 6, 6, 1, footPal.deep);
    } else if (variant === 'stride_fwd') {
      b.chamferBox(0, 2, 8, 3, base, lit, footPal.deep, 1);
      b.chamferBox(1, 3, 8, 6, base, lit, footPal.deep, 1);
      b.fill(2, 7, 6, 1, footPal.deep);
    } else if (variant === 'stride_back') {
      b.chamferBox(1, 2, 7, 3, base, lit, footPal.deep, 1);
      b.chamferBox(0, 3, 8, 6, base, lit, footPal.deep, 1);
      b.fill(1, 7, 6, 1, footPal.deep);
    } else {
      b.chamferBox(0, 2, 8, 3, base, lit, footPal.deep, 1);
      b.chamferBox(0, 3, 9, 6, base, lit, footPal.deep, 1);
      b.fill(1, 7, 7, 1, footPal.deep);
    }
    // Sovereign gold winged spur or iron/copper buckle trim
    b.set(front ? 2 : 3, 4, trim);
    if (feetId === 427) {
      b.fill(1, 3, 2, 2, footPal.trimLit);
    }
  }

  const overlay = b.toCanvas();
  const combined = document.createElement('canvas');
  combined.width = baseImg.width;
  combined.height = baseImg.height;
  const cctx = combined.getContext('2d')!;
  cctx.imageSmoothingEnabled = false;
  cctx.drawImage(baseImg, 0, 0);
  cctx.drawImage(overlay, 0, 0);
  knightLegFootCache.set(key, combined);
  return combined;
}

/**
 * Draws animated pixel-art Aura particle rings, halos, and sparks around the player.
 * Rendered in two passes ('behind' character & 'front' of character) inside PLAYER_MODEL_SCALE space
 * anchored relative to feet (y = 0) and torso center.
 */
export function drawEquippedAuraEffect(
  ctx: CanvasRenderingContext2D,
  rig: KnightAuraRigInput,
  auraItemId: number | undefined,
  nowMs: number,
  pass: 'behind' | 'front'
): void {
  if (!isWearableAuraItem(auraItemId)) return;

  const t = Math.max(0, nowMs) * 0.001;
  const centerY = rig.torso.y - 16; // Mid-chest height (~-31)
  const snap = (v: number) => Math.round(v / 2) * 2;

  const px2 = (x: number, y: number, w: number, h: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(snap(x), snap(y), w, h);
  };

  ctx.save();

  switch (auraItemId) {
    case 429: {
      // Ember Spark Aura — Rising forge cinders & warm ground ring
      if (pass === 'behind') {
        const pulse = 0.28 + Math.sin(t * 4.5) * 0.08;
        ctx.globalAlpha = pulse;
        px2(-18, -4, 36, 4, '#ea580c');
        px2(-14, -6, 28, 4, '#f97316');
        for (let i = 0; i < 6; i++) {
          const cycle = ((t * 0.75 + i * 0.167) % 1);
          const x = Math.sin(i * 2.1 + t * 2.6) * 18;
          const y = -4 - cycle * 56;
          ctx.globalAlpha = 0.75 * (1 - cycle);
          px2(x, y, 4, 4, '#ea580c');
        }
      } else {
        for (let i = 0; i < 8; i++) {
          const cycle = ((t * 0.95 + i * 0.125) % 1);
          const x = Math.cos(i * 1.9 + t * 3.1) * (10 + (i % 3) * 5);
          const y = -6 - cycle * 54;
          ctx.globalAlpha = Math.min(1, (1 - cycle) * 1.15);
          px2(x, y, i % 2 === 0 ? 4 : 2, i % 2 === 0 ? 4 : 2, i % 3 === 0 ? '#fef08a' : '#fb923c');
        }
      }
      break;
    }

    case 430: {
      // Verdant Blossom Aura — Drifting emerald leaves & sunlit pollen
      if (pass === 'behind') {
        ctx.globalAlpha = 0.25 + Math.sin(t * 3.0) * 0.07;
        px2(-20, -4, 40, 4, '#16a34a');
        px2(-14, -6, 28, 4, '#4ade80');
      } else {
        for (let i = 0; i < 7; i++) {
          const angle = t * 1.8 + i * ((Math.PI * 2) / 7);
          const inFront = Math.sin(angle) > -0.15;
          if (!inFront) continue;
          const x = Math.cos(angle) * 20;
          const y = centerY + Math.sin(t * 2.4 + i) * 18;
          ctx.globalAlpha = 0.9;
          if (i % 2 === 0) {
            px2(x, y, 4, 2, '#4ade80');
            px2(x + 2, y - 2, 2, 2, '#16a34a');
          } else {
            px2(x, y, 2, 2, i % 3 === 0 ? '#f9a8d4' : '#fde047');
          }
        }
      }
      break;
    }

    case 431: {
      // Frostbite Mist Aura — Glacial mist ribbons & crystalline snowflakes
      if (pass === 'behind') {
        ctx.globalAlpha = 0.34 + Math.sin(t * 3.2) * 0.08;
        px2(-20, -4, 40, 4, '#0284c7');
        px2(-16, -6, 32, 4, '#7dd3fc');
        ctx.globalAlpha = 0.22;
        px2(-18, centerY - 12, 36, 24, '#38bdf8');
      } else {
        for (let i = 0; i < 6; i++) {
          const cycle = ((t * 0.65 + i * 0.166) % 1);
          const x = Math.sin(t * 2.1 + i * 2.2) * 19;
          const y = -62 + cycle * 60;
          ctx.globalAlpha = 0.85 * Math.sin(cycle * Math.PI);
          // 4-point crisp pixel snowflake cross
          px2(x, y, 2, 2, '#ffffff');
          px2(x - 2, y, 2, 2, '#bae6fd');
          px2(x + 2, y, 2, 2, '#bae6fd');
          px2(x, y - 2, 2, 2, '#bae6fd');
          px2(x, y + 2, 2, 2, '#bae6fd');
        }
      }
      break;
    }

    case 432: {
      // Arcane Rune Halo — Rotating geometric rune circle behind + floor sigil + 4 orbiting glyph motes
      if (pass === 'behind') {
        ctx.globalAlpha = 0.44 + Math.sin(t * 4.0) * 0.1;
        px2(-20, -4, 40, 4, '#9333ea');
        px2(-14, -6, 28, 4, '#22d3ee');
        ctx.globalAlpha = 0.56 + Math.sin(t * 4.0) * 0.12;
        for (let i = 0; i < 12; i++) {
          const a = t * 1.1 + (i * Math.PI * 2) / 12;
          const rx = Math.cos(a) * 24;
          const ry = centerY - 2 + Math.sin(a) * 24;
          px2(rx, ry, 4, 4, i % 2 === 0 ? '#c084fc' : '#22d3ee');
        }
      }
      for (let i = 0; i < 4; i++) {
        const a = t * 2.2 + (i * Math.PI) / 2;
        const depth = Math.sin(a);
        const shouldDraw = pass === 'front' ? depth >= 0 : depth < 0;
        if (!shouldDraw) continue;
        const x = Math.cos(a) * 25;
        const y = centerY + depth * 6 + Math.sin(t * 3 + i) * 3;
        ctx.globalAlpha = pass === 'front' ? 0.98 : 0.52;
        px2(x - 2, y - 2, 6, 6, i % 2 === 0 ? '#c084fc' : '#22d3ee');
        px2(x, y, 2, 2, '#ffffff');
      }
      break;
    }

    case 433: {
      // Void Rift Distortion Aura — Crackling dark-violet void shards & magenta flares
      if (pass === 'behind') {
        ctx.globalAlpha = 0.48 + Math.sin(t * 6.0) * 0.12;
        px2(-22, -4, 44, 4, '#312e81');
        px2(-16, -6, 32, 4, '#9333ea');
        for (let i = 0; i < 4; i++) {
          const y = centerY - 18 + i * 10 + Math.sin(t * 7 + i) * 3;
          const jitter = Math.cos(t * 9 + i * 2.4) * 3;
          px2(-24 + jitter, y, 6, 4, '#d946ef');
          px2(18 - jitter, y, 6, 4, '#d946ef');
        }
      } else {
        for (let i = 0; i < 6; i++) {
          const a = t * 3.0 + i * ((Math.PI * 2) / 6);
          if (Math.sin(a) < 0) continue;
          const x = Math.cos(a) * 22;
          const y = centerY + Math.sin(t * 5.2 + i * 1.7) * 17;
          ctx.globalAlpha = 0.95;
          px2(x, y, 4, 2, i % 2 === 0 ? '#f43f5e' : '#e879f9');
          px2(x + 2, y - 2, 2, 4, '#1e1b4b');
        }
      }
      break;
    }

    case 434: {
      // Celestial Starlight Aura — Radiant golden astral ring + hovering crown halo + orbiting starlight flares
      if (pass === 'behind') {
        ctx.globalAlpha = 0.44 + Math.sin(t * 3.8) * 0.1;
        px2(-22, -4, 44, 4, '#eab308');
        px2(-16, -6, 32, 4, '#fef08a');
        // Glowing astral ring behind shoulders
        ctx.globalAlpha = 0.56 + Math.sin(t * 3.8) * 0.12;
        for (let i = 0; i < 12; i++) {
          const a = t * 0.9 + (i * Math.PI * 2) / 12;
          px2(Math.cos(a) * 24, centerY - 2 + Math.sin(a) * 24, 3, 3, i % 2 === 0 ? '#fde047' : '#e0f2fe');
        }
      }
      // Twin blazing 4-point star flares orbiting tilted ellipse
      for (let i = 0; i < 4; i++) {
        const a = t * 2.0 + (i * Math.PI) / 2;
        const depth = Math.sin(a);
        const shouldDraw = pass === 'front' ? depth >= 0 : depth < 0;
        if (!shouldDraw) continue;
        const x = Math.cos(a) * 25;
        const y = centerY - 4 + depth * 8 - Math.cos(a) * 5;
        ctx.globalAlpha = pass === 'front' ? 0.98 : 0.5;
        px2(x, y, 2, 2, '#ffffff');
        px2(x - 2, y, 2, 2, '#fef08a');
        px2(x + 2, y, 2, 2, '#fef08a');
        px2(x, y - 2, 2, 2, '#fde047');
        px2(x, y + 2, 2, 2, '#fde047');
      }
      break;
    }
  }

  ctx.restore();
}

// ============================================================================
// 30x30 CATALOG / INVENTORY / STORE ICONS FOR KNIGHT SETS, CAPES & AURAS (414..434)
// ============================================================================

function px30(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || ix >= 30 || iy < 0 || iy >= 30) return;
  ctx.fillStyle = color;
  ctx.fillRect(ix, iy, 1, 1);
}

function rect30(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  const x0 = Math.max(0, Math.round(x));
  const y0 = Math.max(0, Math.round(y));
  const x1 = Math.min(30, Math.round(x + w));
  const y1 = Math.min(30, Math.round(y + h));
  if (x1 <= x0 || y1 <= y0) return;
  ctx.fillStyle = color;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
}

function bevel30(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  hi: string,
  sh: string,
  out: string
) {
  rect30(ctx, x, y, w, h, out);
  if (w <= 2 || h <= 2) {
    rect30(ctx, x + 1, y + 1, Math.max(1, w - 2), Math.max(1, h - 2), base);
    return;
  }
  rect30(ctx, x + 1, y + 1, w - 2, h - 2, base);
  rect30(ctx, x + 1, y + 1, w - 2, 1, hi);
  rect30(ctx, x + 1, y + 1, 1, h - 2, hi);
  rect30(ctx, x + 1, y + h - 2, w - 2, 1, sh);
  rect30(ctx, x + w - 2, y + 1, 1, h - 2, sh);
}

export function drawKnightAuraCatalogIcon30(
  ctx: CanvasRenderingContext2D,
  itemId: number,
  out: string = INK
): boolean {
  const getTier = (id: number): MetalTierPalette => {
    if (id <= 418) return METAL_TIERS.copper;
    if (id <= 423) return METAL_TIERS.iron;
    return METAL_TIERS.platinum;
  };

  switch (itemId) {
    // --- HELMS (414, 419, 424) ---
    case 414:
    case 419:
    case 424: {
      const p = getTier(itemId);
      // Plume for Iron & Platinum
      if (itemId === 419 || itemId === 424) {
        bevel30(ctx, 7, 1, 13, 5, itemId === 419 ? p.trim : '#ffffff', itemId === 419 ? p.trimLit : '#e0f2fe', itemId === 419 ? p.clothShade : '#38bdf8', out);
      }
      // Helmet body
      bevel30(ctx, 6, 5, 18, 17, p.mid, p.spec, p.shade, out);
      // Aventail chainmail neck guard
      bevel30(ctx, 7, 21, 16, 6, p.mailLit, p.lit, p.mailDark, out);
      for (let cy = 22; cy <= 25; cy++) {
        for (let cx = 8; cx <= 21; cx += 2) {
          px30(ctx, cx + (cy & 1), cy, p.mailDark);
        }
      }
      if (itemId === 414) {
        // Brass cross + T-visor
        rect30(ctx, 14, 6, 2, 14, p.trimLit);
        rect30(ctx, 7, 11, 16, 2, p.trimLit);
        rect30(ctx, 9, 12, 12, 2, out);
        rect30(ctx, 14, 13, 2, 6, out);
      } else {
        // Visor slit & nasal ridge
        rect30(ctx, 9, 11, 12, 3, out);
        rect30(ctx, 14, 9, 2, 8, p.lit);
        px30(ctx, 11, 12, itemId === 424 ? '#38bdf8' : '#f87171');
        px30(ctx, 18, 12, itemId === 424 ? '#38bdf8' : '#f87171');
        if (itemId === 424) {
          rect30(ctx, 6, 7, 18, 3, p.trimLit);
          rect30(ctx, 13, 6, 4, 3, '#38bdf8');
        }
      }
      return true;
    }

    // --- TORSOS / HAUBERK / CUIRASS / BREASTPLATE (415, 420, 425) ---
    case 415:
    case 420:
    case 425: {
      const p = getTier(itemId);
      // Left & right pauldrons + gauntlets
      for (const sx of [2, 22]) {
        bevel30(ctx, sx, 5, 6, 7, p.mid, p.spec, p.shade, out);
        bevel30(ctx, sx, 12, 6, 10, p.shade, p.lit, p.deep, out);
        rect30(ctx, sx + 1, 16, 4, 2, p.trimLit);
      }
      // Main torso cuirass
      bevel30(ctx, 7, 4, 16, 21, p.mid, p.spec, p.shade, out);
      if (itemId === 415) {
        for (let cy = 6; cy <= 19; cy++) {
          for (let cx = 8; cx <= 21; cx += 2) {
            px30(ctx, cx + (cy & 1), cy, p.mailDark);
          }
        }
        rect30(ctx, 9, 5, 2, 13, p.trim);
        rect30(ctx, 19, 5, 2, 13, p.trim);
      } else if (itemId === 420) {
        rect30(ctx, 14, 6, 2, 11, p.spec);
        rect30(ctx, 11, 10, 8, 2, p.trim);
        rect30(ctx, 14, 8, 2, 7, p.trim);
      } else {
        rect30(ctx, 10, 8, 10, 2, p.trimLit);
        rect30(ctx, 13, 9, 4, 6, p.trim);
        rect30(ctx, 14, 7, 2, 3, '#38bdf8');
        px30(ctx, 14, 7, '#e0f2fe');
      }
      // Waist belt & buckle
      bevel30(ctx, 7, 19, 16, 5, p.deep, p.shade, out, out);
      bevel30(ctx, 12, 19, 6, 5, p.trimLit, '#ffffff', p.trim, out);
      return true;
    }

    // --- LEGS / GREAVES / CUISSES (416, 421, 426) ---
    case 416:
    case 421:
    case 426: {
      const p = getTier(itemId);
      bevel30(ctx, 6, 3, 18, 6, p.deep, p.lit, out, out);
      bevel30(ctx, 12, 3, 6, 5, p.trimLit, '#ffffff', p.trim, out);
      bevel30(ctx, 6, 8, 8, 18, p.mid, p.spec, p.shade, out);
      bevel30(ctx, 16, 8, 8, 18, p.mid, p.lit, p.deep, out);
      // Kneepads
      bevel30(ctx, 7, 14, 6, 6, p.lit, p.spec, p.shade, out);
      bevel30(ctx, 17, 14, 6, 6, p.lit, p.spec, p.shade, out);
      if (itemId === 426) {
        rect30(ctx, 13, 8, 4, 8, p.cloth);
        rect30(ctx, 8, 16, 4, 2, p.trimLit);
        rect30(ctx, 18, 16, 4, 2, p.trimLit);
      }
      return true;
    }

    // --- FEET / SABATONS (417, 422, 427) ---
    case 417:
    case 422:
    case 427: {
      const p = getTier(itemId);
      for (const [bx, dir] of [
        [2, -1],
        [15, 1],
      ] as const) {
        bevel30(ctx, bx + 2, 7, 9, 7, p.mid, p.spec, p.shade, out);
        bevel30(ctx, bx + (dir === -1 ? 0 : 1), 13, 12, 10, p.mid, p.lit, p.deep, out);
        rect30(ctx, bx, 22, 13, 4, out);
        rect30(ctx, bx + 1, 23, 11, 2, p.deep);
        rect30(ctx, bx + 3, 14, 5, 2, itemId === 427 ? p.trimLit : p.trim);
      }
      return true;
    }

    // --- KNIGHT CAPES (418, 423, 428) ---
    case 418:
    case 423:
    case 428: {
      const p = getTier(itemId);
      // Sweeping hero cloak silhouette with shoulder clasps
      bevel30(ctx, 6, 4, 18, 6, p.cloth, p.cloth, p.clothShade, out);
      bevel30(ctx, 4, 9, 22, 16, p.cloth, p.cloth, p.clothShade, out);
      rect30(ctx, 10, 10, 3, 13, p.clothShade);
      rect30(ctx, 18, 11, 3, 12, p.clothShade);
      // Twin metallic shoulder clasps
      bevel30(ctx, 5, 4, 5, 5, p.trimLit, p.spec, p.trim, out);
      bevel30(ctx, 20, 4, 5, 5, p.trimLit, p.spec, p.trim, out);
      if (itemId === 418) {
        // Tattered bottom notches
        ctx.clearRect(7, 22, 3, 4);
        ctx.clearRect(14, 21, 3, 5);
        ctx.clearRect(21, 22, 2, 4);
      } else if (itemId === 423) {
        rect30(ctx, 5, 22, 20, 2, '#e2e8f0');
      } else {
        rect30(ctx, 7, 5, 16, 3, '#ffffff');
        rect30(ctx, 5, 21, 20, 3, p.trimLit);
      }
      return true;
    }

    // --- WEARABLE AURAS (429..434) ---
    case 429: {
      // Ember Spark Aura
      bevel30(ctx, 7, 19, 16, 7, '#ea580c', '#fb923c', '#7c2d12', out);
      bevel30(ctx, 10, 14, 10, 9, '#f97316', '#fef08a', '#c2410c', out);
      bevel30(ctx, 12, 8, 6, 8, '#fef08a', '#ffffff', '#f97316', out);
      for (const [sx, sy] of [
        [6, 11],
        [22, 10],
        [9, 5],
        [20, 6],
      ]) {
        rect30(ctx, sx, sy, 3, 3, '#fef08a');
        px30(ctx, sx + 1, sy + 1, '#ffffff');
      }
      return true;
    }
    case 430: {
      // Verdant Blossom Aura
      bevel30(ctx, 6, 17, 18, 8, '#16a34a', '#4ade80', '#14532d', out);
      bevel30(ctx, 10, 7, 10, 10, '#22c55e', '#86efac', '#15803d', out);
      for (const [lx, ly, col] of [
        [6, 9, '#4ade80'],
        [21, 10, '#4ade80'],
        [14, 4, '#f9a8d4'],
        [8, 15, '#fde047'],
        [20, 16, '#f9a8d4'],
      ] as const) {
        rect30(ctx, lx, ly, 3, 3, out);
        rect30(ctx, lx + 1, ly + 1, 2, 2, col);
      }
      return true;
    }
    case 431: {
      // Frostbite Mist Aura
      bevel30(ctx, 5, 19, 20, 7, '#0284c7', '#bae6fd', '#0c4a6e', out);
      // Crisp 30-bit pixel snowflake emblem
      rect30(ctx, 13, 4, 4, 16, out);
      rect30(ctx, 7, 10, 16, 4, out);
      rect30(ctx, 14, 5, 2, 14, '#e0f2fe');
      rect30(ctx, 8, 11, 14, 2, '#e0f2fe');
      rect30(ctx, 12, 9, 6, 6, '#38bdf8');
      rect30(ctx, 14, 11, 2, 2, '#ffffff');
      return true;
    }
    case 432: {
      // Arcane Rune Halo
      bevel30(ctx, 5, 5, 20, 20, '#3b0764', '#a855f7', '#1e1b4b', out);
      rect30(ctx, 8, 8, 14, 14, '#1e1b4b');
      rect30(ctx, 13, 3, 4, 4, '#22d3ee');
      rect30(ctx, 13, 23, 4, 4, '#22d3ee');
      rect30(ctx, 3, 13, 4, 4, '#c084fc');
      rect30(ctx, 23, 13, 4, 4, '#c084fc');
      rect30(ctx, 12, 12, 6, 6, '#22d3ee');
      rect30(ctx, 14, 14, 2, 2, '#ffffff');
      return true;
    }
    case 433: {
      // Void Rift Distortion Aura
      bevel30(ctx, 6, 5, 18, 20, '#312e81', '#d946ef', '#090d16', out);
      rect30(ctx, 10, 8, 10, 14, '#090d16');
      rect30(ctx, 12, 10, 6, 10, '#f43f5e');
      rect30(ctx, 13, 12, 4, 6, '#1e1b4b');
      rect30(ctx, 4, 9, 4, 3, '#e879f9');
      rect30(ctx, 22, 18, 4, 3, '#e879f9');
      return true;
    }
    case 434: {
      // Celestial Starlight Aura
      bevel30(ctx, 6, 19, 18, 7, '#eab308', '#fef08a', '#a16207', out);
      // Blazing 4-point celestial star core
      rect30(ctx, 13, 3, 4, 18, out);
      rect30(ctx, 6, 10, 18, 4, out);
      rect30(ctx, 14, 4, 2, 16, '#fef08a');
      rect30(ctx, 7, 11, 16, 2, '#fef08a');
      rect30(ctx, 11, 8, 8, 8, '#facc15');
      rect30(ctx, 13, 10, 4, 4, '#ffffff');
      px30(ctx, 7, 6, '#e0f2fe');
      px30(ctx, 22, 6, '#e0f2fe');
      return true;
    }
  }

  return false;
}
