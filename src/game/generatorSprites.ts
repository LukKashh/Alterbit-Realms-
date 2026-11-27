import { ITEM_IDS } from './catalog.ts';
import { notifyExternalSpriteReady } from './textureOverrides.ts';

/**
 * Enhanced custom pixel-art textures for all 5 Matteragen Engine Generators (Tiers I–V).
 * Each uploaded asset is mapped strictly by its Roman numeral tier crest and energy color:
 * - Tier I   (551, Botanical)   -> Emerald / Lime "I"
 * - Tier II  (552, Geomineral)  -> Amber / Orange "II"
 * - Tier III (553, Luminescent) -> Electric Cyan "III"
 * - Tier IV  (554, Arcane)      -> Arcane Magenta "IV"
 * - Tier V   (555, Cosmic)      -> Radiant Gold "V"
 */
export const MATTERAGEN_SPRITE_ASSETS: Readonly<Record<number, string>> = {
  [ITEM_IDS.MATTERAGEN_BOTANICAL]:
    '/assets/aistudio/file_0000000023548246b00196405cbfb4d8_a81b9c5d.png',
  [ITEM_IDS.MATTERAGEN_GEOMINERAL]:
    '/assets/aistudio/file_0000000092b48246bf067eea7acaa740_66986d08.png',
  [ITEM_IDS.MATTERAGEN_LUMINESCENT]:
    '/assets/aistudio/file_00000000267482469268df06c680f569_4bd334a0.png',
  [ITEM_IDS.MATTERAGEN_ARCANE]:
    '/assets/aistudio/file_0000000011e882468f4aa619c55b8120_4cbb7d14.png',
  [ITEM_IDS.MATTERAGEN_COSMIC]:
    '/assets/aistudio/file_0000000079cc82468dab7e1874c2475b_8fde7b4a.png',
};

export function isEnhancedGeneratorItem(itemId: number): boolean {
  return Object.prototype.hasOwnProperty.call(MATTERAGEN_SPRITE_ASSETS, itemId);
}

export interface FittedSpriteRect {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

/**
 * Computes an edge-to-edge tile-fitting destination rectangle for a trimmed sprite
 * so it expands cleanly to fill the full world tile height (anchored squarely on the
 * bottom floor edge) while preserving silhouette proportions within the tile bounds.
 */
export function computeTileFitRect(
  srcW: number,
  srcH: number,
  tileSize: number
): FittedSpriteRect {
  if (srcW <= 0 || srcH <= 0 || tileSize <= 0) {
    return { dx: 0, dy: 0, dw: tileSize, dh: tileSize };
  }
  const aspect = srcW / srcH;
  // For nearly-square generator frames (0.82..1.18), expand cleanly edge-to-edge
  // while keeping crisp floor alignment and zero horizontal clipping.
  if (aspect >= 0.82 && aspect <= 1.18) {
    const dw = Math.min(tileSize, Math.max(Math.round(tileSize * 0.94), Math.round(tileSize * aspect)));
    const dh = tileSize;
    const dx = Math.round((tileSize - dw) * 0.5);
    return { dx, dy: 0, dw, dh };
  }
  const scale = Math.min(tileSize / srcW, tileSize / srcH);
  const dw = Math.max(1, Math.round(srcW * scale));
  const dh = Math.max(1, Math.round(srcH * scale));
  const dx = Math.round((tileSize - dw) * 0.5);
  const dy = tileSize - dh;
  return { dx, dy, dw, dh };
}

/**
 * Flood-fills white/near-white matte pixels from seed coordinates to clean transparency
 * without eroding internal bright highlights sealed behind dark pixel outlines.
 */
function clearContiguousWhiteMatte(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  seeds: Array<[number, number]>,
  threshold = 240
): void {
  const visited = new Uint8Array(width * height);
  const queueX = new Int32Array(width * height);
  const queueY = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const isNearWhite = (idx4: number): boolean => {
    const a = data[idx4 + 3];
    if (a < 16) return true;
    return (
      data[idx4] >= threshold &&
      data[idx4 + 1] >= threshold &&
      data[idx4 + 2] >= threshold
    );
  };

  for (const [sx, sy] of seeds) {
    if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
    const p = sy * width + sx;
    if (visited[p]) continue;
    if (!isNearWhite(p * 4)) continue;
    visited[p] = 1;
    queueX[tail] = sx;
    queueY[tail] = sy;
    tail += 1;
  }

  while (head < tail) {
    const x = queueX[head];
    const y = queueY[head];
    head += 1;
    const p = y * width + x;
    data[p * 4 + 3] = 0;

    // 4-neighbor expansion stops strictly at the sprite's crisp dark outlines
    const neighbors: Array<[number, number]> = [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ];
    for (const [nx, ny] of neighbors) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const np = ny * width + nx;
      if (visited[np]) continue;
      if (!isNearWhite(np * 4)) continue;
      visited[np] = 1;
      queueX[tail] = nx;
      queueY[tail] = ny;
      tail += 1;
    }
  }
}

function buildFittedGeneratorCanvas(
  img: HTMLImageElement,
  targetSize: number
): HTMLCanvasElement {
  // Step 1: Work at crisp 192x192 intermediate resolution to clean matte & measure tight bounds
  const workSize = 192;
  const work = document.createElement('canvas');
  work.width = workSize;
  work.height = workSize;
  const wctx = work.getContext('2d')!;
  wctx.imageSmoothingEnabled = true;
  wctx.imageSmoothingQuality = 'high';
  wctx.clearRect(0, 0, workSize, workSize);
  wctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, 0, 0, workSize, workSize);

  const imgData = wctx.getImageData(0, 0, workSize, workSize);
  const { data } = imgData;

  // Flood-fill outer perimeter white matting + the open central crystal chamber window
  const perimeterSeeds: Array<[number, number]> = [];
  for (let x = 0; x < workSize; x++) {
    perimeterSeeds.push([x, 0], [x, workSize - 1]);
  }
  for (let y = 0; y < workSize; y++) {
    perimeterSeeds.push([0, y], [workSize - 1, y]);
  }
  clearContiguousWhiteMatte(data, workSize, workSize, perimeterSeeds, 236);

  // Open central synthesizer chamber sits around (0.50, 0.54) in all 5 generator sprites
  const chamberSeeds: Array<[number, number]> = [
    [Math.round(workSize * 0.5), Math.round(workSize * 0.53)],
    [Math.round(workSize * 0.48), Math.round(workSize * 0.55)],
    [Math.round(workSize * 0.52), Math.round(workSize * 0.55)],
  ];
  clearContiguousWhiteMatte(data, workSize, workSize, chamberSeeds, 242);
  wctx.putImageData(imgData, 0, 0);

  // Step 2: Measure exact tight non-transparent bounding box
  let minX = workSize;
  let minY = workSize;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < workSize; y++) {
    for (let x = 0; x < workSize; x++) {
      if (data[(y * workSize + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const cropX = maxX >= minX ? minX : 0;
  const cropY = maxY >= minY ? minY : 0;
  const cropW = maxX >= minX ? maxX - minX + 1 : workSize;
  const cropH = maxY >= minY ? maxY - minY + 1 : workSize;

  // Step 3: Expand tightly into the exact world tile footprint edge-to-edge
  const out = document.createElement('canvas');
  out.width = targetSize;
  out.height = targetSize;
  const octx = out.getContext('2d')!;
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.clearRect(0, 0, targetSize, targetSize);

  const fit = computeTileFitRect(cropW, cropH, targetSize);
  octx.drawImage(work, cropX, cropY, cropW, cropH, fit.dx, fit.dy, fit.dw, fit.dh);
  return out;
}

const loadedImages = new Map<number, HTMLImageElement>();
const fittedCanvasCache = new Map<string, HTMLCanvasElement>();
const loadingStarted = new Set<number>();

/**
 * Initiates asynchronous loading of all 5 enhanced Matteragen Generator sprites.
 * Safe to call repeatedly; invalidates tile/atlas/icon caches automatically as each loads.
 */
export function preloadEnhancedGeneratorSprites(): void {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return;
  for (const [idStr, src] of Object.entries(MATTERAGEN_SPRITE_ASSETS)) {
    const itemId = Number(idStr);
    if (loadingStarted.has(itemId)) continue;
    loadingStarted.add(itemId);

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (img.naturalWidth <= 0 || img.naturalHeight <= 0) return;
      loadedImages.set(itemId, img);
      // Clear any previous fitted sizes for this ID and notify engine/atlas/HUD
      for (const key of Array.from(fittedCanvasCache.keys())) {
        if (key.startsWith(`${itemId}:`)) {
          fittedCanvasCache.delete(key);
        }
      }
      notifyExternalSpriteReady([itemId]);
    };
    img.src = src;
  }
}

/**
 * Returns the trimmed, edge-to-edge fitted canvas for an enhanced Matteragen Engine
 * at the requested square pixel size (e.g. 60px for world tiles, 120px for crisp HD draw),
 * or null while the PNG asset is still decoding (allowing immediate procedural fallback).
 */
export function getEnhancedGeneratorCanvas(
  itemId: number,
  targetSize: number
): HTMLCanvasElement | null {
  if (!isEnhancedGeneratorItem(itemId)) return null;
  if (typeof document === 'undefined') return null;

  preloadEnhancedGeneratorSprites();

  const img = loadedImages.get(itemId);
  if (!img || !img.complete || img.naturalWidth === 0) {
    return null;
  }

  const size = Math.max(16, Math.round(targetSize));
  const key = `${itemId}:${size}`;
  let fitted = fittedCanvasCache.get(key);
  if (!fitted) {
    fitted = buildFittedGeneratorCanvas(img, size);
    fittedCanvasCache.set(key, fitted);
  }
  return fitted;
}
