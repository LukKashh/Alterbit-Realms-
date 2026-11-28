import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Anchor, X } from 'lucide-react';
import { getItemDef } from '../../game/catalog.ts';
import { getItemIconUrl } from '../../game/pixelArt.ts';
import {
  getMinigameReelIconDataUrl,
  getMinigameTrophyCrestDataUrl,
  getMinigameWaterTrackBgDataUrl,
  getMysteryFishDataUrl,
} from '../../game/fishingArt.ts';
import {
  formatFishWeight,
  getBaitProfile,
  getDepthConfig,
  getFishSpeciesProfile,
  getIndividualFishGemValue,
  isBaitItem,
  type FishSizeTier,
  type FishingMinigameSnapshot,
  type FishingSystemConfig,
} from '../../game/fishing.ts';
import type { InventorySlot } from '../../game/network.ts';

export interface CaughtFishSummary {
  itemId: number;
  name: string;
  weightGrams?: number;
  sizeTier?: FishSizeTier;
  caughtDepth: number;
  gemValue?: number;
  isInstantCatch?: boolean;
}

interface FishingMinigameHudProps {
  snapshot: FishingMinigameSnapshot;
  rodEquipped: boolean;
  inventory: InventorySlot[];
  selectedBaitId: number | null;
  fishingSystem?: FishingSystemConfig;
  onSelectBait: (baitItemId: number) => void;
  onInputLeftChange: (pressed: boolean) => void;
  onInputRightChange: (pressed: boolean) => void;
  onActionPress: () => void;
  onCancelWaiting: () => void;
  onSubscribeFrame?: (listener: (snap: FishingMinigameSnapshot) => void) => () => void;
  caughtFishSummary?: CaughtFishSummary | null;
  onDismissCaughtFish?: () => void;
}

const SIZE_TIER_BADGE_STYLES: Record<
  FishSizeTier,
  { label: string; bg: string; border: string; text: string }
> = {
  tiny: {
    label: 'TINY',
    bg: 'bg-[#0f1f38]',
    border: 'border-[#64748b]',
    text: 'text-[#cbd5e1]',
  },
  small: {
    label: 'SMALL',
    bg: 'bg-[#0c2944]',
    border: 'border-[#38bdf8]',
    text: 'text-[#bae6fd]',
  },
  medium: {
    label: 'MEDIUM',
    bg: 'bg-[#072e22]',
    border: 'border-[#34d399]',
    text: 'text-[#6ee7b7]',
  },
  large: {
    label: 'LARGE',
    bg: 'bg-[#2e1b05]',
    border: 'border-[#f59e0b]',
    text: 'text-[#fde68a]',
  },
  huge: {
    label: 'HUGE TROPHY',
    bg: 'bg-[#3b0a28]',
    border: 'border-[#f472b6]',
    text: 'text-[#fbcfe8]',
  },
};

export const FishingMinigameHud: React.FC<FishingMinigameHudProps> = ({
  snapshot,
  rodEquipped,
  inventory,
  selectedBaitId,
  fishingSystem,
  onSelectBait,
  onInputLeftChange,
  onInputRightChange,
  onActionPress,
  onCancelWaiting,
  onSubscribeFrame,
  caughtFishSummary,
  onDismissCaughtFish,
}) => {
  const {
    phase,
    fishPos,
    fishFacing,
    reticlePos,
    targetZoneWidth,
    overlapping,
    catchProgress,
    fishRunActive,
    strikeRemainingSec,
    strikeTotalSec,
    effectiveDepth,
  } = snapshot;

  const isActive = phase !== 'IDLE_READY';
  const showDualBars = phase === 'REELING' || phase === 'LAND_READY';
  const showBaitQuickBar = rodEquipped || isActive;

  // Direct 60fps DOM refs so Mystery Fish & Sonar Capture Bracket glide at 60fps with zero React jitter
  const targetZoneRef = useRef<HTMLDivElement | null>(null);
  const fishIconRef = useRef<HTMLDivElement | null>(null);
  const fishSpriteRef = useRef<HTMLImageElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const progressPctLabelRef = useRef<HTMLSpanElement | null>(null);
  const reelingBtnPctRef = useRef<HTMLSpanElement | null>(null);

  // Stable refs for keyboard listener so phase transitions (REELING <-> LAND_READY) NEVER reset held keys
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const showDualBarsRef = useRef(showDualBars);
  showDualBarsRef.current = showDualBars;
  const onInputLeftRef = useRef(onInputLeftChange);
  onInputLeftRef.current = onInputLeftChange;
  const onInputRightRef = useRef(onInputRightChange);
  onInputRightRef.current = onInputRightChange;
  const onActionPressRef = useRef(onActionPress);
  onActionPressRef.current = onActionPress;

  // Subscribe to 60fps controller frame updates for sub-pixel smooth tracking bar motion
  useEffect(() => {
    if (!showDualBars || !onSubscribeFrame) return;
    return onSubscribeFrame((snap) => {
      if (snap.phase !== 'REELING' && snap.phase !== 'LAND_READY') return;
      const zwPct = Math.max(8, Math.min(55, snap.targetZoneWidth * 100));
      const zlPct = Math.max(0, Math.min(100 - zwPct, snap.reticlePos * 100 - zwPct / 2));
      const flPct = Math.max(3, Math.min(97, snap.fishPos * 100));
      const progPct = Math.max(0, Math.min(100, snap.catchProgress * 100));
      const roundedPct = Math.round(progPct);

      if (targetZoneRef.current) {
        targetZoneRef.current.style.left = `${zlPct.toFixed(2)}%`;
        targetZoneRef.current.style.width = `${zwPct.toFixed(2)}%`;
      }
      if (fishIconRef.current) {
        fishIconRef.current.style.left = `${flPct.toFixed(2)}%`;
      }
      if (fishSpriteRef.current) {
        fishSpriteRef.current.style.transform = `scaleX(${snap.fishFacing})`;
      }
      if (progressFillRef.current) {
        progressFillRef.current.style.width = `${progPct.toFixed(1)}%`;
      }
      if (progressPctLabelRef.current) {
        progressPctLabelRef.current.textContent = `${roundedPct}%`;
      }
      if (reelingBtnPctRef.current) {
        reelingBtnPctRef.current.textContent = `${roundedPct}%`;
      }
    });
  }, [showDualBars, onSubscribeFrame]);

  // All owned Baits/Lures in Backpack sorted by intended depth & tier
  const ownedBaits = useMemo(() => {
    return inventory
      .filter((s) => isBaitItem(s.itemId) && s.qty > 0)
      .sort((a, b) => a.itemId - b.itemId);
  }, [inventory]);

  const [baitPageOffset, setBaitPageOffset] = useState(0);
  const MAX_VISIBLE_BAIT_SLOTS = 4;

  // Keep selected bait visible in the Bait Selection Bar
  const visibleBaitSlots = useMemo(() => {
    if (ownedBaits.length <= MAX_VISIBLE_BAIT_SLOTS) return ownedBaits;
    const clampedOffset = Math.max(
      0,
      Math.min(ownedBaits.length - MAX_VISIBLE_BAIT_SLOTS, baitPageOffset)
    );
    return ownedBaits.slice(clampedOffset, clampedOffset + MAX_VISIBLE_BAIT_SLOTS);
  }, [ownedBaits, baitPageOffset]);

  const activeBaitSlot = useMemo(() => {
    return (
      ownedBaits.find((s) => s.itemId === selectedBaitId) ??
      ownedBaits[0] ??
      null
    );
  }, [ownedBaits, selectedBaitId]);

  const activeBaitDef = activeBaitSlot ? getItemDef(activeBaitSlot.itemId) : undefined;
  const activeBaitProfile = activeBaitSlot
    ? getBaitProfile(activeBaitSlot.itemId, fishingSystem)
    : null;

  const handleCycleBait = (dir: -1 | 1) => {
    if (ownedBaits.length === 0 || showDualBars) return;
    const curIdx = ownedBaits.findIndex((s) => s.itemId === selectedBaitId);
    const nextIdx =
      curIdx < 0
        ? 0
        : (curIdx + dir + ownedBaits.length) % ownedBaits.length;
    const nextSlot = ownedBaits[nextIdx];
    if (nextSlot) {
      onSelectBait(nextSlot.itemId);
      if (ownedBaits.length > MAX_VISIBLE_BAIT_SLOTS) {
        const targetOffset = Math.max(
          0,
          Math.min(
            ownedBaits.length - MAX_VISIBLE_BAIT_SLOTS,
            nextIdx - Math.floor(MAX_VISIBLE_BAIT_SLOTS / 2)
          )
        );
        setBaitPageOffset(targetOffset);
      }
    }
  };

  // Keyboard bindings for desktop play: A/D or Left/Right steer reticle during REELING/LAND_READY;
  // Space/Enter triggers contextual Hook/Land button in STRIKE_WINDOW / LAND_READY.
  // NOTE: Depends ONLY on [isActive] so REELING <-> LAND_READY transitions never wipe held keys!
  useEffect(() => {
    if (!isActive) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (showDualBarsRef.current) {
        if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
          e.preventDefault();
          onInputLeftRef.current(true);
        } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
          e.preventDefault();
          onInputRightRef.current(true);
        }
      }

      if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
        const curPhase = phaseRef.current;
        if (curPhase === 'STRIKE_WINDOW' || curPhase === 'LAND_READY') {
          e.preventDefault();
          onActionPressRef.current();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        onInputLeftRef.current(false);
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        onInputRightRef.current(false);
      }
    };

    const handleBlur = () => {
      onInputLeftRef.current(false);
      onInputRightRef.current(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      onInputLeftRef.current(false);
      onInputRightRef.current(false);
    };
  }, [isActive]);

  // Allow dismissing the Successful Catch Window with Escape / Space / Enter
  useEffect(() => {
    if (!caughtFishSummary || !onDismissCaughtFish) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        onDismissCaughtFish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [caughtFishSummary, onDismissCaughtFish]);

  if (!showBaitQuickBar && !isActive && !caughtFishSummary) return null;

  const zoneWidthPct = Math.max(8, Math.min(55, targetZoneWidth * 100));
  const zoneLeftPct = Math.max(0, Math.min(100 - zoneWidthPct, reticlePos * 100 - zoneWidthPct / 2));
  const fishLeftPct = Math.max(3, Math.min(97, fishPos * 100));
  const progressPct = Math.max(0, Math.min(100, Math.round(catchProgress * 100)));

  // IMPORTANT: Always use the Default Generated Mystery Fish sprite during active fishing so species stays secret until caught!
  const mysteryFishUrl = getMysteryFishDataUrl();
  const waterTrackBgUrl = getMinigameWaterTrackBgDataUrl(effectiveDepth);
  const reelIconUrl = getMinigameReelIconDataUrl();
  const trophyCrestUrl = getMinigameTrophyCrestDataUrl();

  const caughtSpecies = caughtFishSummary
    ? getFishSpeciesProfile(caughtFishSummary.itemId, fishingSystem)
    : null;
  const caughtDef = caughtFishSummary ? getItemDef(caughtFishSummary.itemId) : undefined;
  const caughtDepthCfg = caughtFishSummary
    ? getDepthConfig(caughtFishSummary.caughtDepth, fishingSystem)
    : null;
  const caughtTierStyle =
    SIZE_TIER_BADGE_STYLES[caughtFishSummary?.sizeTier ?? 'medium'] ??
    SIZE_TIER_BADGE_STYLES.medium;
  const resolvedCatchGemValue = caughtFishSummary
    ? caughtFishSummary.isInstantCatch
      ? (caughtFishSummary.gemValue ?? 0)
      : getIndividualFishGemValue(
          caughtFishSummary.itemId,
          caughtFishSummary.weightGrams,
          caughtFishSummary.gemValue,
          fishingSystem
        )
    : 0;

  return (
    <div
      data-testid="fishing-minigame-hud"
      data-phase={phase}
      className="fixed inset-0 z-30 pointer-events-none select-none"
    >
      {/* TIER 1: CUSTOM PIXEL-ART SONAR REELING CONSOLE (VISIBLE ONLY IN REELING & LAND_READY) */}
      {showDualBars && (
        <div
          data-testid="fishing-dual-bars"
          className="fixed top-14 sm:top-16 left-1/2 -translate-x-1/2 w-[min(94vw,452px)] flex flex-col gap-2 px-3.5 py-3 rounded-[12px] bg-gradient-to-b from-[#0d2240]/96 via-[#08162b]/96 to-[#050e1d]/96 border-2 border-[#38bdf8] shadow-[0_14px_34px_rgba(2,8,20,0.85),inset_0_1px_0_rgba(186,230,253,0.35)]"
        >
          {/* 4 Custom Nautical Brass Corner Rivets */}
          <span className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-[1px] bg-[#fbbf24] shadow-[0_0_3px_rgba(251,191,36,0.8)]" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-[1px] bg-[#fbbf24] shadow-[0_0_3px_rgba(251,191,36,0.8)]" />
          <span className="absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-[1px] bg-[#fbbf24] shadow-[0_0_3px_rgba(251,191,36,0.8)]" />
          <span className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-[1px] bg-[#fbbf24] shadow-[0_0_3px_rgba(251,191,36,0.8)]" />

          {/* Console Telemetry Header: Custom Reel Gear Icon · Depth · Mystery Catch · Status · Tension % */}
          <div className="flex items-center justify-between gap-2 px-1 text-[11px] font-medium tracking-wide text-[#cbd5e1]">
            <div className="flex items-center gap-1.5 min-w-0">
              {reelIconUrl && (
                <img
                  src={reelIconUrl}
                  alt=""
                  aria-hidden="true"
                  className="w-4 h-4 shrink-0"
                  style={{ imageRendering: 'pixelated' }}
                />
              )}
              <span className="px-1.5 py-0.5 rounded-[4px] bg-[#0a2948] border border-[#38bdf8]/60 font-mono tabular-nums text-[10px] font-bold text-[#7dd3fc]">
                DEPTH {effectiveDepth}
              </span>
              <span className="font-pixel text-[9px] uppercase tracking-wider text-[#fde68a] truncate">
                Mystery Catch
              </span>
              <span aria-hidden="true" className="text-[#475569]">·</span>
              <span
                className={
                  phase === 'LAND_READY'
                    ? 'text-[#4ade80] font-bold'
                    : fishRunActive
                      ? 'text-[#fbbf24] font-bold'
                      : overlapping
                        ? 'text-[#6ee7b7] font-semibold'
                        : 'text-[#fca5a5]'
                }
              >
                {phase === 'LAND_READY'
                  ? 'READY TO LAND!'
                  : fishRunActive
                    ? 'FISH SURGE!'
                    : overlapping
                      ? 'LOCKED ON'
                      : 'DRIFTING'}
              </span>
            </div>
            <span
              ref={progressPctLabelRef}
              className="px-1.5 py-0.5 rounded-[4px] bg-[#071529] border border-[#2d537d] font-mono tabular-nums text-[11px] font-bold text-[#ecf6ff]"
            >
              {progressPct}%
            </span>
          </div>

          {/* TOP BAR: Custom Aquatic Sonar Tracking Bar (Mystery Fish + Optical Sonar Capture Bracket) */}
          <div
            data-testid="fishing-tracking-bar"
            className={`relative h-10 w-full rounded-[7px] overflow-hidden border-2 transition-colors ${
              fishRunActive
                ? 'border-[#f59e0b] shadow-[0_0_16px_rgba(245,158,11,0.5),inset_0_0_10px_rgba(245,158,11,0.25)]'
                : overlapping
                  ? 'border-[#34d399] shadow-[0_0_14px_rgba(52,211,153,0.35)]'
                  : 'border-[#2b5482]'
            }`}
            style={{
              backgroundImage: waterTrackBgUrl ? `url(${waterTrackBgUrl})` : undefined,
              backgroundSize: '100% 100%',
              imageRendering: 'pixelated',
            }}
          >
            {/* Sonar depth grid lines */}
            <div className="absolute inset-y-1 left-1/4 w-px bg-[#7dd3fc]/25" />
            <div className="absolute inset-y-1 left-1/2 w-px bg-[#7dd3fc]/40" />
            <div className="absolute inset-y-1 left-3/4 w-px bg-[#7dd3fc]/25" />

            {/* Optical Sonar Capture Bracket (Player-controlled horizontal momentum reticle — 60fps direct DOM updated) */}
            <div
              ref={targetZoneRef}
              data-testid="fishing-target-zone"
              className={`absolute top-0.5 bottom-0.5 rounded-[5px] border-2 transition-colors ${
                overlapping
                  ? 'bg-[#22c55e]/35 border-[#86efac] shadow-[0_0_14px_rgba(74,222,128,0.45),inset_0_0_8px_rgba(74,222,128,0.35)]'
                  : 'bg-[#10b981]/18 border-[#34d399]/80'
              }`}
              style={{
                left: `${zoneLeftPct.toFixed(2)}%`,
                width: `${zoneWidthPct.toFixed(2)}%`,
                willChange: 'left, width',
              }}
            >
              {/* Custom Pixel Corner Clamps & Center Optical Crosshair */}
              <span className="absolute top-0.5 left-0.5 w-2 h-2 border-t-2 border-l-2 border-[#fef08a]" />
              <span className="absolute top-0.5 right-0.5 w-2 h-2 border-t-2 border-r-2 border-[#fef08a]" />
              <span className="absolute bottom-0.5 left-0.5 w-2 h-2 border-b-2 border-l-2 border-[#fef08a]" />
              <span className="absolute bottom-0.5 right-0.5 w-2 h-2 border-b-2 border-r-2 border-[#fef08a]" />
              <span className="absolute inset-y-1.5 left-1/2 -translate-x-1/2 w-0.5 bg-[#86efac]/60" />
            </div>

            {/* Default Generated Mystery Fish Icon (keeps actual fish species secret until caught — 60fps direct DOM updated) */}
            <div
              ref={fishIconRef}
              data-testid="fishing-fish-icon"
              data-mystery-fish="true"
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 flex items-center justify-center pointer-events-none"
              style={{
                left: `${fishLeftPct.toFixed(2)}%`,
                willChange: 'left',
              }}
            >
              <img
                ref={fishSpriteRef}
                src={mysteryFishUrl}
                alt="Unidentified Mystery Fish"
                className="w-8 h-8 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
                style={{
                  imageRendering: 'pixelated',
                  transform: `scaleX(${fishFacing})`,
                }}
              />
            </div>
          </div>

          {/* BOTTOM BAR: Segmented Hydro-Reel Tension & Catch Progress Gauge (0% - 100%) */}
          <div
            data-testid="fishing-progress-bar"
            className="relative h-4 w-full rounded-[5px] bg-[#060f1e] border-2 border-[#254973] overflow-hidden shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]"
          >
            <div
              ref={progressFillRef}
              className={`h-full transition-colors ${
                phase === 'LAND_READY'
                  ? 'bg-gradient-to-r from-[#16a34a] via-[#22c55e] to-[#86efac]'
                  : overlapping
                    ? 'bg-gradient-to-r from-[#059669] via-[#10b981] to-[#34d399]'
                    : 'bg-gradient-to-r from-[#b45309] via-[#f59e0b] to-[#fde047]'
              }`}
              style={{
                width: `${progressPct}%`,
                willChange: 'width',
              }}
            />
            {/* Top specular highlight & 10-segment hydro-gauge dividers */}
            <div className="absolute inset-x-0 top-0 h-1 bg-white/20 pointer-events-none" />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(to right, transparent 0%, transparent calc(10% - 1px), rgba(6, 15, 30, 0.65) calc(10% - 1px), rgba(6, 15, 30, 0.65) 10%)',
              }}
            />
          </div>
        </div>
      )}

      {/* TIER 2A: CUSTOM ARCADE DIRECTIONAL PADDLES (Multi-Touch Left / Right Reticle Controls) */}
      {showDualBars && (
        <div
          data-testid="fishing-direction-controls"
          className="fixed bottom-24 sm:bottom-20 left-4 sm:left-6 flex items-center gap-2.5 pointer-events-auto"
        >
          <button
            type="button"
            data-testid="fishing-left-btn"
            aria-label="Move fishing target left"
            onPointerDown={(e) => {
              e.preventDefault();
              onInputLeftChange(true);
            }}
            onPointerUp={() => onInputLeftChange(false)}
            onPointerCancel={() => onInputLeftChange(false)}
            onPointerLeave={() => onInputLeftChange(false)}
            className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-[11px] bg-gradient-to-b from-[#132b50]/95 to-[#09172e]/95 active:from-[#1d3f73] active:to-[#10264a] border-2 border-[#38bdf8] active:border-[#fde047] text-[#ecf6ff] flex flex-col items-center justify-center shadow-[0_8px_20px_rgba(2,8,20,0.75),inset_0_1px_0_rgba(186,230,253,0.35)] touch-none cursor-pointer"
          >
            <span className="absolute top-1 left-1 w-1 h-1 bg-[#fbbf24]" />
            <span className="absolute top-1 right-1 w-1 h-1 bg-[#fbbf24]" />
            <ChevronLeft size={26} />
            <span className="text-[10px] font-mono font-bold text-[#7dd3fc] leading-none">A</span>
          </button>

          <button
            type="button"
            data-testid="fishing-right-btn"
            aria-label="Move fishing target right"
            onPointerDown={(e) => {
              e.preventDefault();
              onInputRightChange(true);
            }}
            onPointerUp={() => onInputRightChange(false)}
            onPointerCancel={() => onInputRightChange(false)}
            onPointerLeave={() => onInputRightChange(false)}
            className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-[11px] bg-gradient-to-b from-[#132b50]/95 to-[#09172e]/95 active:from-[#1d3f73] active:to-[#10264a] border-2 border-[#38bdf8] active:border-[#fde047] text-[#ecf6ff] flex flex-col items-center justify-center shadow-[0_8px_20px_rgba(2,8,20,0.75),inset_0_1px_0_rgba(186,230,253,0.35)] touch-none cursor-pointer"
          >
            <span className="absolute top-1 left-1 w-1 h-1 bg-[#fbbf24]" />
            <span className="absolute top-1 right-1 w-1 h-1 bg-[#fbbf24]" />
            <ChevronRight size={26} />
            <span className="text-[10px] font-mono font-bold text-[#7dd3fc] leading-none">D</span>
          </button>
        </div>
      )}

      {/* TIER 2B: CUSTOM ANGLER'S TACKLE BOX BAIT SELECTION BAR WHEN EQUIPPED WITH A ROD */}
      {showBaitQuickBar && (
        <div
          data-testid="fishing-bait-quickbar"
          className="fixed bottom-20 sm:bottom-[86px] left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 px-3.5 py-2 rounded-[11px] bg-gradient-to-b from-[#102544]/96 via-[#0a1830]/96 to-[#061020]/96 border-2 border-[#38bdf8]/80 shadow-[0_10px_28px_rgba(2,8,20,0.8),inset_0_1px_0_rgba(186,230,253,0.3)] pointer-events-auto"
        >
          {/* Brass Tackle Box Corner Latches */}
          <span className="absolute top-1 left-1 w-1.5 h-1.5 rounded-[1px] bg-[#f59e0b]" />
          <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-[1px] bg-[#f59e0b]" />

          {/* Active Bait Info Header: Custom Reel Emblem + Name + Depth + Big Fish & Exotic Modifiers */}
          <div className="w-full flex items-center justify-between gap-2.5 px-1 text-[10px] leading-tight border-b border-[#1e3f66] pb-1">
            <span className="flex items-center gap-1 font-bold uppercase tracking-wider text-[#fde68a]">
              {reelIconUrl && (
                <img
                  src={reelIconUrl}
                  alt=""
                  aria-hidden="true"
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ imageRendering: 'pixelated' }}
                />
              )}
              <span>{activeBaitDef ? activeBaitDef.name : 'Tackle Box · Bait'}</span>
            </span>
            {activeBaitProfile ? (
              <span className="px-1.5 py-0.5 rounded-[4px] bg-[#071529] border border-[#254b75] font-mono tabular-nums text-[9px] text-[#6ee7b7]">
                Best D{activeBaitProfile.intendedDepth} · Big +
                {Math.round(activeBaitProfile.bigFishMagnet * 100)}% · Exotic +
                {Math.round(activeBaitProfile.exoticFilter * 100)}%
              </span>
            ) : (
              <span className="text-[9px] text-[#fca5a5]">Equip Bait to Cast</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {ownedBaits.length > 1 && (
              <button
                type="button"
                data-testid="bait-cycle-prev"
                disabled={showDualBars}
                onClick={() => handleCycleBait(-1)}
                title="Previous Bait / Lure"
                className="w-6 h-11 rounded-[6px] bg-[#09172c] hover:bg-[#122a4d] border border-[#2d547e] text-[#93c5fd] flex items-center justify-center cursor-pointer disabled:opacity-40"
              >
                <ChevronLeft size={14} />
              </button>
            )}

            {ownedBaits.length === 0 ? (
              <div className="px-2.5 py-1.5 rounded-[7px] bg-[#1e1024]/85 border border-[#f87171]/60 text-[11px] text-[#fecaca] whitespace-nowrap">
                No Bait/Lure in Backpack — Buy in Gem Store
              </div>
            ) : (
              visibleBaitSlots.map((slot) => {
                const def = getItemDef(slot.itemId);
                const profile = getBaitProfile(slot.itemId, fishingSystem);
                const isSelected = slot.itemId === (activeBaitSlot?.itemId ?? selectedBaitId);
                const lockedMidCatch = showDualBars;
                return (
                  <button
                    key={slot.itemId}
                    type="button"
                    disabled={lockedMidCatch}
                    data-testid={`bait-quick-slot-${slot.itemId}`}
                    title={`${def?.name ?? 'Bait'} (Best at Depth ${profile?.intendedDepth ?? 1}) · Big Fish +${Math.round((profile?.bigFishMagnet ?? 0) * 100)}% · Exotic +${Math.round((profile?.exoticFilter ?? 0) * 100)}% · ${slot.qty} left`}
                    onClick={() => onSelectBait(slot.itemId)}
                    className={`relative w-11 h-11 rounded-[8px] border-2 flex items-center justify-center transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'bg-gradient-to-b from-[#133b5e] to-[#0a233c] border-[#34d399] shadow-[0_0_12px_rgba(52,211,153,0.45),inset_0_0_6px_rgba(52,211,153,0.25)] scale-[1.03]'
                        : 'bg-[#081529] border-[#26466d] hover:border-[#38bdf8]'
                    }`}
                  >
                    <img
                      src={getItemIconUrl(slot.itemId)}
                      alt={def?.name ?? 'Bait'}
                      className="w-7 h-7 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
                      style={{ imageRendering: 'pixelated' }}
                    />
                    <span className="absolute top-0.5 left-1 text-[8px] font-mono tabular-nums font-bold text-[#7dd3fc] drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
                      D{profile?.intendedDepth ?? 1}
                    </span>
                    <span className="absolute bottom-0.5 right-1 text-[9px] font-mono tabular-nums font-bold text-[#fde68a] drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
                      {slot.qty}
                    </span>
                  </button>
                );
              })
            )}

            {ownedBaits.length > 1 && (
              <button
                type="button"
                data-testid="bait-cycle-next"
                disabled={showDualBars}
                onClick={() => handleCycleBait(1)}
                title="Next Bait / Lure"
                className="w-6 h-11 rounded-[6px] bg-[#09172c] hover:bg-[#122a4d] border border-[#2d547e] text-[#93c5fd] flex items-center justify-center cursor-pointer disabled:opacity-40"
              >
                <ChevronRight size={14} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* TIER 2C: BOTTOM-RIGHT CUSTOM ARCADE REEL ACTION MODULE */}
      {isActive && (
        <div className="fixed bottom-24 sm:bottom-20 right-4 sm:right-6 pointer-events-auto">
          {phase === 'WAITING' && (
            <button
              type="button"
              data-testid="fishing-action-btn"
              onClick={onCancelWaiting}
              className="relative min-w-[92px] h-[70px] px-4 rounded-[12px] bg-gradient-to-b from-[#132a4e]/95 to-[#09162b]/95 hover:from-[#193663] hover:to-[#0d203d] border-2 border-[#38bdf8] text-[#e2e8f0] flex flex-col items-center justify-center gap-0.5 shadow-[0_8px_22px_rgba(2,8,20,0.75)] cursor-pointer touch-none"
            >
              <Anchor size={18} className="text-[#7dd3fc]" />
              <span className="text-[11px] font-bold uppercase tracking-wide whitespace-nowrap">
                Reel In
              </span>
              <span className="text-[10px] font-mono tabular-nums text-[#7dd3fc]">
                Depth {effectiveDepth}
              </span>
            </button>
          )}

          {phase === 'STRIKE_WINDOW' && (
            <button
              type="button"
              data-testid="fishing-action-btn"
              onPointerDown={(e) => {
                e.preventDefault();
                onActionPress();
              }}
              className="relative min-w-[104px] h-[76px] px-4 rounded-[12px] bg-gradient-to-b from-[#22c55e] via-[#16a34a] to-[#15803d] hover:brightness-110 active:scale-95 border-2 border-[#fef08a] text-[#ffffff] flex flex-col items-center justify-center gap-0.5 shadow-[0_0_26px_rgba(34,197,94,0.65)] cursor-pointer touch-none transition-transform"
            >
              <span className="text-sm font-extrabold uppercase tracking-wider whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]">
                HOOK!
              </span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-[#fef08a]">
                Mystery Bite
              </span>
              <span className="text-[10px] font-mono tabular-nums text-[#dcfce7]">
                {Math.max(0, strikeRemainingSec).toFixed(1)}s / {strikeTotalSec.toFixed(1)}s
              </span>
            </button>
          )}

          {phase === 'REELING' && (
            <button
              type="button"
              data-testid="fishing-action-btn"
              aria-disabled="true"
              onPointerDown={(e) => {
                // SAFETY GUARDRAIL: Premature tap during REELING (<100%) is safely ignored!
                e.preventDefault();
                onActionPress();
              }}
              className="relative min-w-[100px] h-[74px] px-4 rounded-[12px] bg-gradient-to-b from-[#10223f]/94 to-[#081326]/94 border-2 border-[#2d537d] text-[#94a3b8] flex flex-col items-center justify-center gap-1 shadow-[0_8px_20px_rgba(2,8,20,0.65)] touch-none cursor-default"
            >
              {reelIconUrl && (
                <img
                  src={reelIconUrl}
                  alt=""
                  aria-hidden="true"
                  className="w-4 h-4 opacity-85"
                  style={{ imageRendering: 'pixelated' }}
                />
              )}
              <span className="text-[11px] font-bold uppercase tracking-wide whitespace-nowrap">
                Reeling
              </span>
              <span
                ref={reelingBtnPctRef}
                className="text-[11px] font-mono tabular-nums font-bold text-[#7dd3fc]"
              >
                {progressPct}%
              </span>
            </button>
          )}

          {phase === 'LAND_READY' && (
            <button
              type="button"
              data-testid="fishing-action-btn"
              onPointerDown={(e) => {
                e.preventDefault();
                onActionPress();
              }}
              className="relative min-w-[104px] h-[76px] px-4 rounded-[12px] bg-gradient-to-b from-[#22c55e] via-[#16a34a] to-[#15803d] hover:brightness-110 active:scale-95 border-2 border-[#fef08a] text-[#ffffff] flex flex-col items-center justify-center gap-0.5 shadow-[0_0_28px_rgba(34,197,94,0.75)] cursor-pointer touch-none transition-transform"
            >
              <span className="text-sm font-extrabold uppercase tracking-wider whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]">
                LAND!
              </span>
              <span className="text-[10px] font-mono font-bold text-[#fef08a]">
                Reveal Catch
              </span>
            </button>
          )}
        </div>
      )}

      {/* TIER 3: CUSTOM TROPHY PLAQUE SUCCESSFUL CATCH WINDOW MODAL (Reveals Species, Sprite, Weight & Individual Catch Value) */}
      {caughtFishSummary && (
        <div
          data-testid="fishing-catch-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Successful Catch"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#030914]/78 backdrop-blur-[2px] p-4 pointer-events-auto"
          onClick={() => onDismissCaughtFish?.()}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[372px] rounded-[14px] border-2 border-[#f59e0b] bg-gradient-to-b from-[#11284a] via-[#0a1931] to-[#060f1e] p-4 text-[#ecf6ff] shadow-[0_20px_54px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(253,230,138,0.4)] flex flex-col gap-3"
          >
            {/* 4 Ornate Golden Plaque Corner Rivets */}
            <span className="absolute top-2 left-2 w-1.5 h-1.5 rounded-[1px] bg-[#fde047]" />
            <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-[1px] bg-[#fde047]" />
            <span className="absolute bottom-2 left-2 w-1.5 h-1.5 rounded-[1px] bg-[#fde047]" />
            <span className="absolute bottom-2 right-2 w-1.5 h-1.5 rounded-[1px] bg-[#fde047]" />

            {/* Trophy Header with Custom Pixel-Art Angler's Guild Crest */}
            <div className="flex items-center justify-between gap-2 border-b border-[#274d78] pb-2.5 px-1">
              <div className="flex items-center gap-2">
                {trophyCrestUrl && (
                  <img
                    src={trophyCrestUrl}
                    alt=""
                    aria-hidden="true"
                    className="w-6 h-6 shrink-0"
                    style={{ imageRendering: 'pixelated' }}
                  />
                )}
                <div className="flex flex-col">
                  <span className="font-pixel text-[11px] uppercase tracking-wider text-[#fde047]">
                    {caughtFishSummary.isInstantCatch ? 'Instant Salvage!' : 'Successful Catch!'}
                  </span>
                  <span className="text-[10px] text-[#7dd3fc]">
                    {caughtFishSummary.isInstantCatch
                      ? 'Sunken treasure pulled from the depths'
                      : 'Species identity & catch value revealed'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close Catch Window"
                onClick={() => onDismissCaughtFish?.()}
                className="w-6 h-6 rounded-[6px] bg-[#10243f] hover:bg-[#19355c] border border-[#355d8a] text-[#bae6fd] flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Revealed Fish Showcase Pedestal */}
            <div className="flex items-center gap-3.5 rounded-[10px] border-2 border-[#38bdf8]/65 bg-gradient-to-b from-[#091c36] to-[#051020] p-3 shadow-[inset_0_0_18px_rgba(56,189,248,0.18)]">
              <div
                className="relative w-16 h-16 rounded-[10px] border-2 border-[#fde047]/80 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(250,204,21,0.25)] overflow-hidden"
                style={{
                  backgroundImage: waterTrackBgUrl ? `url(${waterTrackBgUrl})` : undefined,
                  backgroundSize: 'cover',
                  imageRendering: 'pixelated',
                }}
              >
                <img
                  src={getItemIconUrl(caughtFishSummary.itemId)}
                  alt={caughtFishSummary.name}
                  className="w-12 h-12 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                  style={{ imageRendering: 'pixelated' }}
                />
                <span className="absolute top-0.5 left-0.5 px-1 py-0.2 rounded-[4px] bg-[#071529]/90 border border-[#38bdf8] text-[8px] font-mono font-bold text-[#7dd3fc]">
                  D{caughtFishSummary.caughtDepth}
                </span>
              </div>

              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {caughtFishSummary.sizeTier && (
                    <span
                      data-testid="fishing-catch-size-tier"
                      className={`px-1.5 py-0.5 rounded-[5px] border text-[9px] font-bold tracking-wider uppercase ${caughtTierStyle.bg} ${caughtTierStyle.border} ${caughtTierStyle.text}`}
                    >
                      {caughtTierStyle.label}
                    </span>
                  )}
                  <span className="px-1.5 py-0.5 rounded-[5px] border border-[#335c87] bg-[#0d223d] text-[9px] font-bold uppercase tracking-wider text-[#93c5fd]">
                    {(caughtSpecies?.rarity ?? caughtDef?.rarity ?? 'common').toUpperCase()}
                  </span>
                </div>
                <h3
                  data-testid="fishing-catch-name"
                  className="text-base font-extrabold text-[#ffffff] leading-tight truncate"
                >
                  {caughtFishSummary.name}
                </h3>
                <p className="text-[11px] text-[#94b8db] leading-snug line-clamp-2">
                  {caughtSpecies?.description ??
                    caughtDef?.description ??
                    'Freshly landed from the waters of Alteria.'}
                </p>
              </div>
            </div>

            {/* Caught Fish Telemetry Grid */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              {typeof caughtFishSummary.weightGrams === 'number' &&
                caughtFishSummary.weightGrams > 0 && (
                  <div className="rounded-[8px] border border-[#23456b] bg-[#081529] px-2.5 py-2 flex flex-col">
                    <span className="text-[10px] uppercase tracking-wider text-[#7da2c8]">
                      Caught Weight
                    </span>
                    <span
                      data-testid="fishing-catch-weight"
                      className="font-mono tabular-nums text-sm font-bold text-[#fde68a]"
                    >
                      {formatFishWeight(caughtFishSummary.weightGrams)}
                    </span>
                    {caughtSpecies && (
                      <span className="text-[9px] font-mono text-[#6488ad]">
                        Range: {formatFishWeight(caughtSpecies.minWeightGrams)} –{' '}
                        {formatFishWeight(caughtSpecies.maxWeightGrams)}
                      </span>
                    )}
                  </div>
                )}

              <div className="rounded-[8px] border border-[#23456b] bg-[#081529] px-2.5 py-2 flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-[#7da2c8]">
                  Depth Zone
                </span>
                <span
                  data-testid="fishing-catch-depth"
                  className="font-mono tabular-nums text-sm font-bold text-[#7dd3fc]"
                >
                  Depth {caughtFishSummary.caughtDepth}
                </span>
                <span className="text-[9px] text-[#6488ad] truncate">
                  {caughtDepthCfg?.label.replace(/^Depth \d+\s*·\s*/, '') ?? 'Ocean Column'}
                </span>
              </div>

              <div className="rounded-[8px] border border-[#23456b] bg-[#081529] px-2.5 py-2 flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-[#7da2c8]">
                  Individual Catch Value
                </span>
                <span
                  data-testid="fishing-catch-value"
                  className="font-mono tabular-nums text-sm font-bold text-[#6ee7b7]"
                >
                  {resolvedCatchGemValue} Gems
                </span>
                <span className="text-[9px] text-[#6488ad]">1 Dedicated Slot (Unstackable)</span>
              </div>

              <div className="rounded-[8px] border border-[#23456b] bg-[#081529] px-2.5 py-2 flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-[#7da2c8]">
                  Size Class
                </span>
                <span className="font-mono text-sm font-bold text-[#ecf6ff] capitalize">
                  {caughtFishSummary.sizeTier ??
                    (caughtFishSummary.isInstantCatch ? 'Salvage' : 'Medium')}
                </span>
                <span className="text-[9px] text-[#6488ad]">Unique Specimen ID</span>
              </div>
            </div>

            {/* Action Button */}
            <button
              type="button"
              data-testid="fishing-catch-modal-close"
              onClick={() => onDismissCaughtFish?.()}
              className="w-full py-2.5 rounded-[10px] border-2 border-[#fde047] bg-gradient-to-b from-[#22c55e] via-[#16a34a] to-[#15803d] hover:brightness-110 active:scale-[0.99] text-white font-pixel text-xs uppercase tracking-wider shadow-[0_6px_18px_rgba(22,163,74,0.5)] cursor-pointer"
            >
              Collect Catch
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
