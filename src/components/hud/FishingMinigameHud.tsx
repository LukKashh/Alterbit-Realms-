import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getItemIconUrl } from '../../game/pixelArt.ts';
import {
  getMinigameProgressTrackBgDataUrl,
  getMinigameReelIconDataUrl,
  getMinigameWaterTrackBgDataUrl,
  getMysteryFishDataUrl,
} from '../../game/fishingArt.ts';
import {
  formatFishWeightPrecise,
  getFishSizeBadgeSpec,
  getFishSizeLabel,
  getFishVisualScale,
  type FishSizeTier,
  type FishingMinigameSnapshot,
  type FishingSystemConfig,
} from '../../game/fishing.ts';
import type { InventorySlot } from '../../game/network.ts';
import {
  ConsoleCornerPlate,
  FishSizeEmblemSvg,
  ModalCloseXSvg,
  PhaseBobberCancelSvg,
  PhaseHookStrikeSvg,
  PhaseLandNetSvg,
  SonarCaptureBracketArt,
  StatusTelemetryEmblem,
} from './FishingMinigameArt.tsx';

export interface CaughtFishSummary {
  itemId: number;
  name: string;
  weightGrams?: number;
  sizeTier?: FishSizeTier;
  caughtDepth: number;
  gemValue?: number;
  isInstantCatch?: boolean;
  morphOrigin?: { x: number; y: number } | null;
}

interface FishingMinigameHudProps {
  snapshot: FishingMinigameSnapshot;
  rodEquipped: boolean;
  inventory: InventorySlot[];
  selectedBaitId: number | null;
  fishingSystem?: FishingSystemConfig;
  isPortrait?: boolean;
  touchEnabled?: boolean;
  onSelectBait: (baitItemId: number) => void;
  onInputLeftChange: (pressed: boolean) => void;
  onInputRightChange: (pressed: boolean) => void;
  onSteerAxisChange?: (axis: number | null) => void;
  onActionPress: () => void;
  onCancelWaiting: () => void;
  onSubscribeFrame?: (listener: (snap: FishingMinigameSnapshot) => void) => () => void;
  caughtFishSummary?: CaughtFishSummary | null;
  onDismissCaughtFish?: () => void;
}

interface SteerJoystickProps {
  keyboardDir: -1 | 0 | 1;
  fishRunActive: boolean;
  onSteerAxis: (axis: number | null) => void;
}

const FishingSteerJoystick: React.FC<SteerJoystickProps> = ({
  keyboardDir,
  fishRunActive,
  onSteerAxis,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const onSteerAxisRef = useRef(onSteerAxis);
  onSteerAxisRef.current = onSteerAxis;

  const [dragging, setDragging] = useState(false);
  const [axisPct, setAxisPct] = useState(0); // -1..1 for directional chevron glow

  const setThumbOffsetPx = (offsetPx: number) => {
    if (thumbRef.current) {
      thumbRef.current.style.transform = `translate3d(${offsetPx.toFixed(1)}px, 0, 0)`;
    }
  };

  const getMaxOffset = () => {
    const trackEl = trackRef.current;
    const thumbEl = thumbRef.current;
    const trackW = trackEl?.clientWidth || 192;
    const thumbW = thumbEl?.clientWidth || 56;
    return Math.max(28, (trackW - thumbW - 12) * 0.5);
  };

  const updateFromClientX = (clientX: number) => {
    const trackEl = trackRef.current;
    if (!trackEl) return;
    const rect = trackEl.getBoundingClientRect();
    const maxOffset = getMaxOffset();
    const centerX = rect.left + rect.width * 0.5;
    const rawOffset = clientX - centerX;
    const clampedOffset = Math.max(-maxOffset, Math.min(maxOffset, rawOffset));
    const rawAxis = clampedOffset / maxOffset;

    // Gentle 7% center deadzone so centered resting touch stays still, ramping smoothly to ±1 at track edges
    const deadzone = 0.07;
    const absAxis = Math.abs(rawAxis);
    const effectiveAxis =
      absAxis <= deadzone ? 0 : ((absAxis - deadzone) / (1 - deadzone)) * Math.sign(rawAxis);

    setThumbOffsetPx(clampedOffset);
    setAxisPct(rawAxis);
    onSteerAxisRef.current(effectiveAxis);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setDragging(false);
    setAxisPct(0);
    setThumbOffsetPx(0);
    onSteerAxisRef.current(null);
  };

  // Reflect keyboard A/D or Left/Right steering onto the inner box when not pointer-dragging
  useEffect(() => {
    if (dragging) return;
    const maxOffset = getMaxOffset();
    setThumbOffsetPx(keyboardDir * maxOffset * 0.88);
    setAxisPct(keyboardDir);
  }, [keyboardDir, dragging]);

  // Ensure stick resets cleanly if unmounted mid-drag
  useEffect(() => {
    return () => {
      onSteerAxisRef.current(null);
    };
  }, []);

  const pullingLeft = axisPct < -0.14;
  const pullingRight = axisPct > 0.14;

  return (
    <div
      ref={trackRef}
      data-testid="fishing-steer-joystick"
      role="slider"
      aria-label="Fish tracking sideways joystick"
      aria-valuemin={-1}
      aria-valuemax={1}
      aria-valuenow={Number(axisPct.toFixed(2))}
      onPointerDown={(e) => {
        e.preventDefault();
        if (pointerIdRef.current !== null) return;
        pointerIdRef.current = e.pointerId;
        setDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore synthetic pointer capture failure
        }
        updateFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        updateFromClientX(e.clientX);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        resetStick();
      }}
      onPointerCancel={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        resetStick();
      }}
      className={`relative w-[184px] sm:w-[216px] h-[58px] sm:h-[64px] rounded-[14px] border-2 bg-gradient-to-b from-[#102647]/96 via-[#091830]/96 to-[#050e1e]/96 flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing shadow-[0_10px_26px_rgba(2,8,20,0.85),inset_0_2px_8px_rgba(2,6,18,0.8)] transition-colors ${
        dragging
          ? fishRunActive
            ? 'border-[#fbbf24] shadow-[0_10px_26px_rgba(2,8,20,0.85),0_0_16px_rgba(251,191,36,0.35)]'
            : 'border-[#fde047] shadow-[0_10px_26px_rgba(2,8,20,0.85),0_0_16px_rgba(56,189,248,0.35)]'
          : 'border-[#38bdf8]/85'
      }`}
    >
      <ConsoleCornerPlate corner="tl" tone="gold" className="absolute top-0.5 left-0.5 scale-75" />
      <ConsoleCornerPlate corner="tr" tone="gold" className="absolute top-0.5 right-0.5 scale-75" />
      <ConsoleCornerPlate corner="bl" tone="gold" className="absolute bottom-0.5 left-0.5 scale-75" />
      <ConsoleCornerPlate corner="br" tone="gold" className="absolute bottom-0.5 right-0.5 scale-75" />

      {/* Horizontal recessed joystick rail */}
      <div className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 h-2 rounded-full bg-[#040b18] border border-[#1e4068]/90 shadow-[inset_0_1px_3px_rgba(0,0,0,0.9)]" />
      {/* Center detent notch */}
      <div className="pointer-events-none absolute top-2 bottom-2 left-1/2 -translate-x-1/2 w-[2px] rounded-full bg-[#38bdf8]/35" />

      {/* Side directional guides */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-2.5 text-xs font-bold leading-none transition-colors ${
          pullingLeft ? 'text-[#fde047] scale-110' : 'text-[#7dd3fc]/60'
        }`}
      >
        ◀
      </span>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-2.5 text-xs font-bold leading-none transition-colors ${
          pullingRight ? 'text-[#fde047] scale-110' : 'text-[#7dd3fc]/60'
        }`}
      >
        ▶
      </span>

      {/* Sideways draggable inner box (fixed to center by default) */}
      <div
        ref={thumbRef}
        data-testid="fishing-steer-thumb"
        className={`pointer-events-none relative z-10 w-[54px] h-[44px] sm:w-[60px] sm:h-[48px] rounded-[10px] border-2 flex items-center justify-center gap-1 shadow-[0_4px_12px_rgba(2,8,20,0.85),inset_0_1px_0_rgba(224,242,254,0.4)] will-change-transform ${
          dragging ? 'transition-none' : 'transition-transform duration-150 ease-out'
        } ${
          dragging || keyboardDir !== 0
            ? 'bg-gradient-to-b from-[#0ea5e9] to-[#0369a1] border-[#fef08a]'
            : 'bg-gradient-to-b from-[#1a4378] to-[#0d2445] border-[#7dd3fc]'
        }`}
        style={{
          transform: 'translate3d(0px, 0, 0)',
        }}
      >
        <span className="w-[2px] h-4 rounded-full bg-[#e0f2fe]/55" />
        <span className="w-2.5 h-2.5 rotate-45 rounded-[2px] bg-[#fde047] border border-[#082f49]" />
        <span className="w-[2px] h-4 rounded-full bg-[#e0f2fe]/55" />
      </div>
    </div>
  );
};

export const FishingMinigameHud: React.FC<FishingMinigameHudProps> = ({
  snapshot,
  isPortrait = false,
  onInputLeftChange,
  onInputRightChange,
  onSteerAxisChange,
  onActionPress,
  onCancelWaiting,
  onSubscribeFrame,
  caughtFishSummary,
  onDismissCaughtFish,
}) => {
  const {
    phase,
    overlapping,
    catchProgress,
    fishRunActive,
    strikeRemainingSec,
    strikeTotalSec,
    effectiveDepth,
  } = snapshot;

  const isActive = phase !== 'IDLE_READY';
  const showDualBars = phase === 'REELING' || phase === 'LAND_READY';

  // Direct 60fps DOM refs so Mystery Fish & Sonar Capture Bracket glide at 60fps with zero React jitter
  const targetZoneRef = useRef<HTMLDivElement | null>(null);
  const fishIconRef = useRef<HTMLDivElement | null>(null);
  const fishSpriteRef = useRef<HTMLImageElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const progressPctLabelRef = useRef<HTMLSpanElement | null>(null);
  const reelingBtnPctRef = useRef<HTMLSpanElement | null>(null);
  const latestSnapshotRef = useRef(snapshot);
  latestSnapshotRef.current = snapshot;

  const [keyboardDir, setKeyboardDir] = useState<-1 | 0 | 1>(0);
  const keyStateRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });

  const applyDualBarPositions = (snap: FishingMinigameSnapshot) => {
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
  };

  // Seed initial bar positions cleanly on dual-bar mount without letting subsequent React re-renders overwrite live 60fps styles
  useLayoutEffect(() => {
    if (!showDualBars) return;
    applyDualBarPositions(latestSnapshotRef.current);
  }, [showDualBars]);

  // Stable refs for keyboard listener so phase transitions (REELING <-> LAND_READY) NEVER reset held keys
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const showDualBarsRef = useRef(showDualBars);
  showDualBarsRef.current = showDualBars;
  const onInputLeftRef = useRef(onInputLeftChange);
  onInputLeftRef.current = onInputLeftChange;
  const onInputRightRef = useRef(onInputRightChange);
  onInputRightRef.current = onInputRightChange;
  const onSteerAxisRef = useRef(onSteerAxisChange);
  onSteerAxisRef.current = onSteerAxisChange;
  const onActionPressRef = useRef(onActionPress);
  onActionPressRef.current = onActionPress;

  // Subscribe to 60fps controller frame updates for sub-pixel smooth tracking bar motion
  useEffect(() => {
    if (!showDualBars || !onSubscribeFrame) return;
    return onSubscribeFrame((snap) => {
      if (snap.phase !== 'REELING' && snap.phase !== 'LAND_READY') return;
      applyDualBarPositions(snap);
    });
  }, [showDualBars, onSubscribeFrame]);

  // Keyboard bindings for desktop play: A/D or Left/Right steer reticle during REELING/LAND_READY;
  // Space/Enter triggers contextual Hook/Land button in STRIKE_WINDOW / LAND_READY.
  // NOTE: Depends ONLY on [isActive] so REELING <-> LAND_READY transitions never wipe held keys!
  useEffect(() => {
    if (!isActive) return;

    const syncKeyboardDir = () => {
      const next: -1 | 0 | 1 =
        keyStateRef.current.left === keyStateRef.current.right
          ? 0
          : keyStateRef.current.right
            ? 1
            : -1;
      setKeyboardDir(next);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (showDualBarsRef.current) {
        if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
          e.preventDefault();
          keyStateRef.current.left = true;
          onInputLeftRef.current(true);
          syncKeyboardDir();
        } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
          e.preventDefault();
          keyStateRef.current.right = true;
          onInputRightRef.current(true);
          syncKeyboardDir();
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
        keyStateRef.current.left = false;
        onInputLeftRef.current(false);
        syncKeyboardDir();
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        keyStateRef.current.right = false;
        onInputRightRef.current(false);
        syncKeyboardDir();
      }
    };

    const handleBlur = () => {
      keyStateRef.current.left = false;
      keyStateRef.current.right = false;
      onInputLeftRef.current(false);
      onInputRightRef.current(false);
      onSteerAxisRef.current?.(null);
      setKeyboardDir(0);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      keyStateRef.current.left = false;
      keyStateRef.current.right = false;
      onInputLeftRef.current(false);
      onInputRightRef.current(false);
      onSteerAxisRef.current?.(null);
      setKeyboardDir(0);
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

  if (!isActive && !caughtFishSummary) return null;

  const progressPct = Math.max(0, Math.min(100, Math.round(catchProgress * 100)));
  const strikeRatio =
    strikeTotalSec > 0 ? Math.max(0, Math.min(1, strikeRemainingSec / strikeTotalSec)) : 0;

  // IMPORTANT: Always use the Default Generated Mystery Fish sprite during active fishing so species stays secret until caught!
  const mysteryFishUrl = getMysteryFishDataUrl();
  const waterTrackBgUrl = getMinigameWaterTrackBgDataUrl(effectiveDepth);
  const progressTrackBgUrl = getMinigameProgressTrackBgDataUrl();
  const reelIconUrl = getMinigameReelIconDataUrl();

  const consoleTone: 'emerald' | 'amber' | 'cyan' =
    phase === 'LAND_READY'
      ? 'emerald'
      : fishRunActive
        ? 'amber'
        : overlapping
          ? 'emerald'
          : 'cyan';

  const statusMode: 'land' | 'surge' | 'locked' | 'drifting' =
    phase === 'LAND_READY'
      ? 'land'
      : fishRunActive
        ? 'surge'
        : overlapping
          ? 'locked'
          : 'drifting';

  const statusLabel =
    phase === 'LAND_READY'
      ? 'READY TO LAND'
      : fishRunActive
        ? 'FISH SURGE'
        : overlapping
          ? 'LOCKED ON'
          : 'DRIFTING';

  // Position top sonar console safely below Top-Left Profile+Chat stack in portrait & top HUD row in landscape
  const consoleTopClass = isPortrait ? 'top-[98px]' : 'top-12 sm:top-14';

  // Basic player nav UI (movement, toolbar, joystick, jump) is hidden while fishing is active,
  // allowing fishing controls to occupy the clean bottom corners directly.
  const controlsBottomClass = isPortrait ? 'bottom-4' : 'bottom-3 sm:bottom-5';

  const isCaughtLiveFish = Boolean(
    caughtFishSummary &&
      !caughtFishSummary.isInstantCatch &&
      typeof caughtFishSummary.weightGrams === 'number' &&
      caughtFishSummary.weightGrams > 0
  );
  const caughtFishSpriteScale = isCaughtLiveFish
    ? getFishVisualScale(caughtFishSummary?.sizeTier)
    : 0.85;
  const caughtSizeBadge = getFishSizeBadgeSpec(caughtFishSummary?.sizeTier);
  const caughtSizeLabel = getFishSizeLabel(caughtFishSummary?.sizeTier);
  const caughtPreciseWeight = isCaughtLiveFish
    ? formatFishWeightPrecise(caughtFishSummary?.weightGrams)
    : null;

  let morphDxPx = 0;
  let morphDyPx = 36;
  if (caughtFishSummary?.morphOrigin && typeof window !== 'undefined') {
    const rawDx = caughtFishSummary.morphOrigin.x - window.innerWidth * 0.5;
    const rawDy = caughtFishSummary.morphOrigin.y - window.innerHeight * 0.5;
    const maxDx = Math.max(120, window.innerWidth * 0.42);
    const maxDy = Math.max(120, window.innerHeight * 0.42);
    morphDxPx = Math.round(Math.max(-maxDx, Math.min(maxDx, rawDx)));
    morphDyPx = Math.round(Math.max(-maxDy, Math.min(maxDy, rawDy)));
  }

  const handleJoystickSteer = (axis: number | null) => {
    if (onSteerAxisChange) {
      onSteerAxisChange(axis);
      return;
    }
    if (axis === null || Math.abs(axis) < 0.05) {
      onInputLeftChange(false);
      onInputRightChange(false);
    } else if (axis < 0) {
      onInputLeftChange(true);
      onInputRightChange(false);
    } else {
      onInputLeftChange(false);
      onInputRightChange(true);
    }
  };

  return (
    <div
      data-testid="fishing-minigame-hud"
      data-phase={phase}
      className="fixed inset-0 z-30 pointer-events-none select-none"
    >
      {/* TIER 1: CUSTOM HORIZONTAL DUAL-BAR SONAR REELING CONSOLE (VISIBLE ONLY IN REELING & LAND_READY) */}
      {showDualBars && (
        <div
          data-testid="fishing-dual-bars"
          className={`fixed ${consoleTopClass} left-1/2 -translate-x-1/2 w-[min(95vw,492px)] flex flex-col gap-2 px-3.5 sm:px-4 py-3 rounded-[14px] bg-gradient-to-b from-[#0d2240]/96 via-[#08162b]/96 to-[#050d1c]/96 border-2 ${
            phase === 'LAND_READY'
              ? 'border-[#34d399] shadow-[0_14px_34px_rgba(2,8,20,0.88),0_0_22px_rgba(52,211,153,0.28)]'
              : fishRunActive
                ? 'border-[#f59e0b] shadow-[0_14px_34px_rgba(2,8,20,0.88),0_0_20px_rgba(245,158,11,0.3)]'
                : 'border-[#38bdf8] shadow-[0_14px_34px_rgba(2,8,20,0.88),inset_0_1px_0_rgba(186,230,253,0.3)]'
          }`}
        >
          {/* 4 Custom Pixel-Bevel Brass & Aether Corner Brackets */}
          <ConsoleCornerPlate corner="tl" tone={consoleTone} className="absolute top-1 left-1" />
          <ConsoleCornerPlate corner="tr" tone={consoleTone} className="absolute top-1 right-1" />
          <ConsoleCornerPlate corner="bl" tone={consoleTone} className="absolute bottom-1 left-1" />
          <ConsoleCornerPlate corner="br" tone={consoleTone} className="absolute bottom-1 right-1" />

          {/* Console Telemetry Header: Reel Emblem · Depth · Mystery Catch · Status · Tabular % */}
          <div className="flex items-center justify-between gap-2 px-1 text-[11px] sm:text-xs font-medium tracking-wide text-[#cbd5e1]">
            <div className="flex items-center gap-1.5 min-w-0">
              {reelIconUrl && (
                <img
                  src={reelIconUrl}
                  alt=""
                  aria-hidden="true"
                  className="w-[18px] h-[18px] shrink-0 pixelated"
                />
              )}
              <span className="font-mono-num text-[11px] font-bold text-[#7dd3fc] whitespace-nowrap">
                Depth {effectiveDepth}
              </span>
              <span aria-hidden="true" className="text-[#475569]">·</span>
              <span className="font-pixel text-[10px] sm:text-[11px] tracking-wide text-[#fde68a] truncate">
                Mystery Catch
              </span>
              <span aria-hidden="true" className="text-[#475569]">·</span>
              <span
                className={`inline-flex items-center gap-1 whitespace-nowrap font-bold ${
                  phase === 'LAND_READY'
                    ? 'text-[#4ade80]'
                    : fishRunActive
                      ? 'text-[#fbbf24]'
                      : overlapping
                        ? 'text-[#6ee7b7]'
                        : 'text-[#fca5a5]'
                }`}
              >
                <StatusTelemetryEmblem mode={statusMode} />
                <span>{statusLabel}</span>
              </span>
            </div>
            <span
              ref={progressPctLabelRef}
              className="font-mono-num text-xs sm:text-sm font-extrabold text-[#ecf6ff] shrink-0"
            >
              {progressPct}%
            </span>
          </div>

          {/* TOP BAR: Custom 240x48 Aquatic Sonar Tracking Bar (Mystery Fish + Optical Sonar Capture Bracket) */}
          <div
            data-testid="fishing-tracking-bar"
            className={`relative h-12 sm:h-14 w-full rounded-[8px] overflow-hidden border-2 transition-colors ${
              fishRunActive
                ? 'border-[#f59e0b] shadow-[0_0_16px_rgba(245,158,11,0.5),inset_0_0_10px_rgba(245,158,11,0.22)]'
                : overlapping
                  ? 'border-[#34d399] shadow-[0_0_14px_rgba(52,211,153,0.35)]'
                  : 'border-[#2c5888]'
            }`}
            style={{
              backgroundImage: waterTrackBgUrl ? `url(${waterTrackBgUrl})` : undefined,
              backgroundSize: '100% 100%',
              imageRendering: 'pixelated',
            }}
          >
            {/* Subtle horizontal mid-water sonar beam line */}
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-[#7dd3fc]/20 pointer-events-none" />

            {/* Optical Sonar Capture Bracket (Player-controlled horizontal momentum reticle — 60fps direct DOM updated) */}
            <div
              ref={targetZoneRef}
              data-testid="fishing-target-zone"
              className={`absolute top-0.5 bottom-0.5 rounded-[5px] transition-colors ${
                overlapping
                  ? 'bg-[#22c55e]/32 shadow-[0_0_16px_rgba(74,222,128,0.45),inset_0_0_10px_rgba(74,222,128,0.32)]'
                  : fishRunActive
                    ? 'bg-[#f59e0b]/18'
                    : 'bg-[#0ea5e9]/16'
              }`}
              style={{
                willChange: 'left, width',
              }}
            >
              <SonarCaptureBracketArt overlapping={overlapping} surgeActive={fishRunActive} />
            </div>

            {/* Default Generated Mystery Fish Icon (keeps actual fish species secret until caught — 60fps direct DOM updated) */}
            <div
              ref={fishIconRef}
              data-testid="fishing-fish-icon"
              data-mystery-fish="true"
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center pointer-events-none"
              style={{
                willChange: 'left',
              }}
            >
              <img
                ref={fishSpriteRef}
                src={mysteryFishUrl}
                alt="Unidentified Mystery Fish"
                className="w-9 h-9 sm:w-10 sm:h-10 object-contain drop-shadow-[0_2px_5px_rgba(0,0,0,0.95)]"
                style={{
                  imageRendering: 'pixelated',
                }}
              />
            </div>
          </div>

          {/* Calibrated Dual-Bar Ruler Rail tying Sonar Track to Hydro-Reel Gauge */}
          <div className="flex items-center justify-between px-0.5 text-[9px] font-mono-num text-[#7dd3fc]/75 leading-none">
            <span>0%</span>
            <span>25%</span>
            <span className="text-[#fde68a]/85">50%</span>
            <span>75%</span>
            <span className={phase === 'LAND_READY' ? 'text-[#4ade80] font-bold' : ''}>100%</span>
          </div>

          {/* BOTTOM BAR: Custom 240x24 Pressure-Tube Hydro-Reel Catch Progress Gauge (0% - 100%) */}
          <div
            data-testid="fishing-progress-bar"
            className={`relative h-5 sm:h-6 w-full rounded-[6px] border-2 overflow-hidden shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] ${
              phase === 'LAND_READY'
                ? 'border-[#4ade80] shadow-[0_0_14px_rgba(74,222,128,0.4)]'
                : 'border-[#254973]'
            }`}
            style={{
              backgroundImage: progressTrackBgUrl ? `url(${progressTrackBgUrl})` : undefined,
              backgroundSize: '100% 100%',
              imageRendering: 'pixelated',
              backgroundColor: '#050d1b',
            }}
          >
            <div
              ref={progressFillRef}
              className={`relative h-full transition-colors ${
                phase === 'LAND_READY'
                  ? 'bg-gradient-to-r from-[#15803d]/90 via-[#22c55e]/95 to-[#86efac]'
                  : overlapping
                    ? 'bg-gradient-to-r from-[#047857]/90 via-[#10b981]/95 to-[#34d399]'
                    : 'bg-gradient-to-r from-[#b45309]/90 via-[#f59e0b]/95 to-[#fde047]'
              }`}
              style={{
                willChange: 'width',
              }}
            >
              {/* Luminous Pressure Meniscus Leading Edge */}
              <span className="absolute right-0 inset-y-0 w-1 bg-[#ffffff]/85 shadow-[0_0_8px_rgba(255,255,255,0.85)]" />
            </div>
            {/* Top pressure-tube specular glass highlight */}
            <div className="absolute inset-x-0 top-0 h-1 bg-white/15 pointer-events-none" />
          </div>
        </div>
      )}

      {/* TIER 2A: SIDEWAYS DRAGGABLE HORIZONTAL JOYSTICK BAR (CENTER-RESTING INNER BOX) */}
      {showDualBars && (
        <div
          data-testid="fishing-direction-controls"
          className={`fixed ${controlsBottomClass} left-3 sm:left-6 flex items-center pointer-events-auto`}
        >
          <FishingSteerJoystick
            keyboardDir={keyboardDir}
            fishRunActive={fishRunActive}
            onSteerAxis={handleJoystickSteer}
          />
        </div>
      )}

      {/* TIER 2C: BOTTOM-RIGHT TOUCH-SCALED PHASE ACTION MEDALLION */}
      {isActive && (
        <div className={`fixed ${controlsBottomClass} right-3 sm:right-6 pointer-events-auto`}>
          {phase === 'WAITING' && (
            <button
              type="button"
              data-testid="fishing-action-btn"
              onClick={onCancelWaiting}
              className="relative min-w-[106px] h-[66px] sm:min-w-[118px] sm:h-[72px] px-4 rounded-[14px] bg-gradient-to-b from-[#142e54]/96 to-[#08152b]/96 hover:from-[#1b3c6e] hover:to-[#0c1f3e] active:scale-95 border-2 border-[#38bdf8] text-[#ecf6ff] flex flex-col items-center justify-center gap-0.5 shadow-[0_10px_24px_rgba(2,8,20,0.8),inset_0_1px_0_rgba(186,230,253,0.35)] cursor-pointer touch-none transition-transform"
            >
              <ConsoleCornerPlate corner="tl" tone="cyan" className="absolute top-0.5 left-0.5 scale-75" />
              <ConsoleCornerPlate corner="tr" tone="cyan" className="absolute top-0.5 right-0.5 scale-75" />
              <PhaseBobberCancelSvg />
              <span className="text-xs font-pixel uppercase tracking-wide whitespace-nowrap">
                Reel In
              </span>
              <span className="text-[10px] font-mono-num text-[#7dd3fc] whitespace-nowrap">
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
              className="relative min-w-[116px] h-[72px] sm:min-w-[128px] sm:h-[78px] px-4 rounded-[14px] bg-gradient-to-b from-[#22c55e] via-[#16a34a] to-[#15803d] hover:brightness-110 active:scale-95 border-2 border-[#fef08a] text-[#ffffff] flex flex-col items-center justify-center gap-0.5 shadow-[0_0_28px_rgba(34,197,94,0.7),inset_0_1px_0_rgba(254,240,138,0.5)] cursor-pointer touch-none transition-transform overflow-hidden"
            >
              <ConsoleCornerPlate corner="tl" tone="gold" className="absolute top-0.5 left-0.5 scale-75" />
              <ConsoleCornerPlate corner="tr" tone="gold" className="absolute top-0.5 right-0.5 scale-75" />
              <PhaseHookStrikeSvg />
              <span className="text-sm font-pixel font-extrabold uppercase tracking-wider whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
                HOOK!
              </span>
              <span className="text-[10px] font-mono-num font-bold text-[#fef08a] whitespace-nowrap">
                {Math.max(0, strikeRemainingSec).toFixed(1)}s / {strikeTotalSec.toFixed(1)}s
              </span>
              <div className="absolute inset-x-1.5 bottom-1 h-1 rounded-full bg-[#052e16]/80 overflow-hidden">
                <div
                  className="h-full bg-[#fef08a]"
                  style={{ width: `${Math.round(strikeRatio * 100)}%` }}
                />
              </div>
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
              className="relative min-w-[102px] h-[58px] sm:min-w-[114px] sm:h-[64px] px-3.5 rounded-[14px] bg-gradient-to-b from-[#102342]/95 to-[#071224]/95 border-2 border-[#2d537d] text-[#94a3b8] flex flex-col items-center justify-center gap-0.5 shadow-[0_8px_20px_rgba(2,8,20,0.7)] touch-none cursor-default"
            >
              <ConsoleCornerPlate corner="tl" tone="cyan" className="absolute top-0.5 left-0.5 scale-75 opacity-60" />
              <ConsoleCornerPlate corner="tr" tone="cyan" className="absolute top-0.5 right-0.5 scale-75 opacity-60" />
              {reelIconUrl && (
                <img
                  src={reelIconUrl}
                  alt=""
                  aria-hidden="true"
                  className="w-5 h-5 pixelated"
                />
              )}
              <span className="text-[10px] font-pixel uppercase tracking-wide whitespace-nowrap">
                Reeling
              </span>
              <span
                ref={reelingBtnPctRef}
                className="text-xs font-mono-num font-bold text-[#7dd3fc] whitespace-nowrap"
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
              className="relative min-w-[112px] h-[58px] sm:min-w-[124px] sm:h-[64px] px-4 rounded-[14px] bg-gradient-to-b from-[#22c55e] via-[#16a34a] to-[#15803d] hover:brightness-110 active:scale-95 border-2 border-[#fef08a] text-[#ffffff] flex flex-col items-center justify-center gap-0.5 shadow-[0_0_28px_rgba(34,197,94,0.78),inset_0_1px_0_rgba(254,240,138,0.55)] cursor-pointer touch-none transition-transform"
            >
              <ConsoleCornerPlate corner="tl" tone="gold" className="absolute top-0.5 left-0.5 scale-75" />
              <ConsoleCornerPlate corner="tr" tone="gold" className="absolute top-0.5 right-0.5 scale-75" />
              <PhaseLandNetSvg />
              <span className="text-xs sm:text-sm font-pixel font-extrabold uppercase tracking-wider whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
                LAND!
              </span>
            </button>
          )}
        </div>
      )}

      {/* TIER 3: COMPACT CATCH CARD (Name on Top · Picture Frame · Representative Size Icon + X.xxx Weight Pill Below) */}
      {caughtFishSummary && (
        <div
          data-testid="fishing-catch-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Successful Catch"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#030914]/76 backdrop-blur-[2px] p-4 pointer-events-auto hud-backdrop-enter"
          onClick={() => onDismissCaughtFish?.()}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="fish-catch-card-morph relative w-full max-w-[244px] rounded-[15px] border-2 border-[#f59e0b] bg-gradient-to-b from-[#11284a] via-[#0a1931] to-[#060f1e] px-3.5 pt-3 pb-3.5 text-[#ecf6ff] shadow-[0_20px_52px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(253,230,138,0.42)] flex flex-col items-center gap-2.5"
            style={
              {
                '--morph-dx': `${morphDxPx}px`,
                '--morph-dy': `${morphDyPx}px`,
              } as React.CSSProperties
            }
          >
            <ConsoleCornerPlate corner="tl" tone="gold" className="absolute top-1 left-1 scale-90" />
            <ConsoleCornerPlate corner="tr" tone="gold" className="absolute top-1 right-1 scale-90" />
            <ConsoleCornerPlate corner="bl" tone="gold" className="absolute bottom-1 left-1 scale-90" />
            <ConsoleCornerPlate corner="br" tone="gold" className="absolute bottom-1 right-1 scale-90" />

            <button
              type="button"
              aria-label="Close Catch Window"
              onClick={() => onDismissCaughtFish?.()}
              className="alteria-window-close-btn absolute top-2 right-2 w-7 h-7"
            >
              <ModalCloseXSvg />
            </button>

            {/* 1. Fish Name on Top */}
            <h3
              data-testid="fishing-catch-name"
              className="w-full px-6 text-center text-[15px] font-extrabold text-[#ffffff] leading-tight tracking-tight truncate"
              title={caughtFishSummary.name}
            >
              {caughtFishSummary.name}
            </h3>

            {/* 2. Size-Scaled Fish Texture Showcase */}
            <div
              className="fish-catch-sprite-pop relative w-[92px] h-[92px] rounded-[12px] border-2 border-[#fde047]/85 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(250,204,21,0.22),inset_0_2px_8px_rgba(0,0,0,0.65)] overflow-hidden"
              style={{
                backgroundImage: waterTrackBgUrl ? `url(${waterTrackBgUrl})` : undefined,
                backgroundSize: 'cover',
                imageRendering: 'pixelated',
              }}
            >
              <img
                data-testid="fishing-catch-sprite"
                src={getItemIconUrl(caughtFishSummary.itemId)}
                alt={caughtFishSummary.name}
                className="w-[76px] h-[76px] object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.92)]"
                style={{
                  imageRendering: 'pixelated',
                  transform: `scale(${caughtFishSpriteScale})`,
                }}
              />
            </div>

            {/* 3. Size Representative Icon + Weight Pill (X.xxxkg) Centered Below Picture */}
            {isCaughtLiveFish && caughtPreciseWeight ? (
              <div className="flex items-center justify-center gap-2 w-full">
                <div
                  data-testid="fishing-catch-size-icon"
                  title={`Size: ${caughtSizeLabel} (${caughtSizeBadge.code})`}
                  aria-label={`Size: ${caughtSizeLabel} (${caughtSizeBadge.code})`}
                  className="w-8 h-8 rounded-[9px] border-2 flex items-center justify-center shrink-0 shadow-[0_3px_10px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.18)]"
                  style={{
                    backgroundColor: caughtSizeBadge.bgColor,
                    borderColor: caughtSizeBadge.borderColor,
                  }}
                >
                  <FishSizeEmblemSvg sizeTier={caughtFishSummary.sizeTier} />
                </div>

                <div
                  data-testid="fishing-catch-weight"
                  className="inline-flex items-center justify-center px-3.5 py-1 rounded-full border border-[#38bdf8]/80 bg-gradient-to-b from-[#0b203d] to-[#050f20] shadow-[inset_0_1px_0_rgba(186,230,253,0.25),0_3px_10px_rgba(0,0,0,0.45)]"
                >
                  <span className="font-mono-num tabular-nums text-[13px] font-extrabold text-[#ecf6ff] tracking-tight leading-tight">
                    {caughtPreciseWeight}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center w-full">
                <div
                  data-testid="fishing-catch-weight"
                  className="inline-flex items-center justify-center px-3.5 py-1 rounded-full border border-[#f59e0b]/75 bg-gradient-to-b from-[#2b1b05] to-[#140d03] shadow-[inset_0_1px_0_rgba(253,230,138,0.22),0_3px_10px_rgba(0,0,0,0.45)]"
                >
                  <span className="font-mono-num tabular-nums text-[12px] font-bold text-[#fde68a] leading-tight">
                    {typeof caughtFishSummary.gemValue === 'number' && caughtFishSummary.gemValue > 0
                      ? `+${caughtFishSummary.gemValue} Gems`
                      : 'Caught'}
                  </span>
                </div>
              </div>
            )}

            {/* 4. Compact Touch-Scaled Collect Button */}
            <button
              type="button"
              data-testid="fishing-catch-modal-close"
              onClick={() => onDismissCaughtFish?.()}
              className="w-full min-h-[44px] py-2 rounded-[10px] border-2 border-[#fde047] bg-gradient-to-b from-[#22c55e] via-[#16a34a] to-[#15803d] hover:brightness-110 active:scale-[0.98] text-white font-pixel text-xs uppercase tracking-wider shadow-[0_5px_16px_rgba(22,163,74,0.45)] cursor-pointer transition-transform"
            >
              Collect
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
