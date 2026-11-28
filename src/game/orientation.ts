import { useEffect, useState } from 'react';
import { DEFAULT_VIEW_SCALE, MAX_PLAYER_ZOOM, MIN_PLAYER_ZOOM } from './constants.ts';

export type DeviceOrientation = 'portrait' | 'landscape';

/**
 * Resolves viewport orientation purely from viewport dimensions.
 * Height strictly greater than width is portrait; equal or wider is landscape.
 */
export function resolveViewportOrientation(width: number, height: number): DeviceOrientation {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return 'landscape';
  }
  return height > width ? 'portrait' : 'landscape';
}

export type ZoomViewIndex = 1 | 2 | 3 | 4 | 5;

export interface ZoomViewPreset {
  index: ZoomViewIndex;
  label: string;
  /** Exact scale multiplier relative to View 2 (System Standard Default = 1.00) */
  multiplier: number;
  deltaLabel: string;
}

/**
 * 5-View Instant Frame-Cut Zoom System anchored to View 2 (System Standard Default = 1.00x):
 * - View 1: +22% zoomed in from View 2 (1.22x)
 * - View 2: System Standard Average Default (1.00x)
 * - View 3: 10% zoomed out from View 2 (0.90x)
 * - View 4: 20% zoomed out from View 2 (0.80x — relative to View 2, not View 3)
 * - View 5: 27.5% zoomed out from View 2 (0.725x — relative to View 2, not View 4)
 */
export const ZOOM_VIEW_PRESETS: readonly ZoomViewPreset[] = [
  { index: 1, label: '1', multiplier: 1.22, deltaLabel: '+22%' },
  { index: 2, label: '2', multiplier: 1.0, deltaLabel: 'Default' },
  { index: 3, label: '3', multiplier: 0.9, deltaLabel: '-10%' },
  { index: 4, label: '4', multiplier: 0.8, deltaLabel: '-20%' },
  { index: 5, label: '5', multiplier: 0.725, deltaLabel: '-27.5%' },
] as const;

export const DEFAULT_ZOOM_VIEW: ZoomViewIndex = 2;
export const MIN_ZOOM_MULTIPLIER = 0.725;
export const MAX_ZOOM_MULTIPLIER = 1.35;
export const DEFAULT_ZOOM_MULTIPLIER = 1.0;

export const CANONICAL_FOV_WIDTH = 1280;
export const CANONICAL_FOV_HEIGHT = 720;

export function clampZoomMultiplier(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_ZOOM_MULTIPLIER;
  return Math.round(Math.max(MIN_ZOOM_MULTIPLIER, Math.min(MAX_ZOOM_MULTIPLIER, n)) * 1000) / 1000;
}

export function clampZoomViewIndex(value: unknown): ZoomViewIndex {
  const n = Math.round(Number(value));
  if (n <= 1) return 1;
  if (n === 2) return 2;
  if (n === 3) return 3;
  if (n === 4) return 4;
  if (n >= 5) return 5;
  return DEFAULT_ZOOM_VIEW;
}

export function getZoomViewPreset(viewIndex: unknown): ZoomViewPreset {
  const clamped = clampZoomViewIndex(viewIndex);
  return ZOOM_VIEW_PRESETS[clamped - 1];
}

/**
 * Computes an area-normalized scale factor relative to canonical 1280x720 so every
 * client screen size renders the same universal world field of vision, proportionally resized.
 */
export function computeViewportFitFactor(cssWidth: number, cssHeight: number): number {
  if (
    !Number.isFinite(cssWidth) ||
    !Number.isFinite(cssHeight) ||
    cssWidth <= 0 ||
    cssHeight <= 0
  ) {
    return 1;
  }
  const canonicalArea = CANONICAL_FOV_WIDTH * CANONICAL_FOV_HEIGHT;
  const rawFit = Math.sqrt((cssWidth * cssHeight) / canonicalArea);
  return Math.max(0.45, Math.min(2.6, rawFit));
}

/**
 * Resolves the exact pixel render scale for a given continuous zoom multiplier and viewport size.
 */
export function resolveContinuousUniversalViewScale(
  zoomMultiplier: number,
  cssWidth: number,
  cssHeight: number,
  baseViewScale: number = DEFAULT_VIEW_SCALE
): number {
  const clampedMult = clampZoomMultiplier(zoomMultiplier);
  const safeBase =
    typeof baseViewScale === 'number' && Number.isFinite(baseViewScale) && baseViewScale > 0
      ? baseViewScale
      : DEFAULT_VIEW_SCALE;
  const fit = computeViewportFitFactor(cssWidth, cssHeight);
  const resolved = safeBase * fit * clampedMult;
  return Math.round(resolved * 1000) / 1000;
}

/**
 * Resolves the exact pixel render scale for a given discrete 5-view zoom index and viewport size.
 * Guarantees universal screen-independent FOV across desktop, laptop, tablet, and mobile sizes.
 */
export function resolveUniversalViewScale(
  viewIndex: unknown,
  cssWidth: number,
  cssHeight: number,
  baseViewScale: number = DEFAULT_VIEW_SCALE
): number {
  const preset = getZoomViewPreset(viewIndex);
  return resolveContinuousUniversalViewScale(preset.multiplier, cssWidth, cssHeight, baseViewScale);
}

/**
 * Legacy continuous scale helper retained for backwards-compatible tests and config clamping.
 */
export function resolveUnifiedViewScale(
  playerZoomScale: number | null | undefined,
  configViewScale: number = DEFAULT_VIEW_SCALE
): number {
  const raw =
    typeof playerZoomScale === 'number' && Number.isFinite(playerZoomScale) && playerZoomScale > 0
      ? playerZoomScale
      : configViewScale || DEFAULT_VIEW_SCALE;
  const clamped = Math.max(MIN_PLAYER_ZOOM, Math.min(MAX_PLAYER_ZOOM, raw));
  return Math.round(clamped * 100) / 100;
}

export function readCurrentOrientation(): DeviceOrientation {
  if (typeof window === 'undefined') return 'landscape';
  const vv = window.visualViewport;
  const w = vv?.width && vv.width > 0 ? vv.width : window.innerWidth;
  const h = vv?.height && vv.height > 0 ? vv.height : window.innerHeight;
  if (w > 0 && h > 0) {
    return resolveViewportOrientation(w, h);
  }
  if (typeof window.matchMedia === 'function') {
    return window.matchMedia('(orientation: portrait)').matches ? 'portrait' : 'landscape';
  }
  return 'landscape';
}

/**
 * Constant background orientation tracker listening to device orientation,
 * matchMedia, resize, visualViewport, and a lightweight periodic fallback check.
 */
export function useViewportOrientation(): DeviceOrientation {
  const [orientation, setOrientation] = useState<DeviceOrientation>(() => readCurrentOrientation());

  useEffect(() => {
    const sync = () => {
      const next = readCurrentOrientation();
      setOrientation((prev) => (prev === next ? prev : next));
    };

    sync();

    const mql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(orientation: portrait)')
        : null;
    const screenOri = window.screen?.orientation;
    const vv = window.visualViewport;

    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    document.addEventListener('visibilitychange', sync);
    vv?.addEventListener('resize', sync);

    if (mql) {
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', sync);
      } else if (typeof mql.addListener === 'function') {
        mql.addListener(sync);
      }
    }
    if (screenOri && typeof screenOri.addEventListener === 'function') {
      screenOri.addEventListener('change', sync);
    }

    const bgIntervalId = window.setInterval(sync, 250);

    return () => {
      window.clearInterval(bgIntervalId);
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      document.removeEventListener('visibilitychange', sync);
      vv?.removeEventListener('resize', sync);
      if (mql) {
        if (typeof mql.removeEventListener === 'function') {
          mql.removeEventListener('change', sync);
        } else if (typeof mql.removeListener === 'function') {
          mql.removeListener(sync);
        }
      }
      if (screenOri && typeof screenOri.removeEventListener === 'function') {
        screenOri.removeEventListener('change', sync);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.dataset.orientation = orientation;
    }
  }, [orientation]);

  return orientation;
}
