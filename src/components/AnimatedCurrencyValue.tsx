import React, { useEffect, useRef, useState } from 'react';
import { formatHudNumber } from '../game/format.ts';

export interface AnimatedCurrencyValueProps {
  value: number;
  durationMs?: number;
  className?: string;
  deltaClassName?: string;
  showDeltaBadge?: boolean;
  prefix?: string;
  suffix?: string;
  testId?: string;
}

export function useAnimatedBalance(targetValue: number, durationMs = 420) {
  const safeTarget = Number.isFinite(targetValue) ? Math.floor(targetValue) : 0;
  const [displayValue, setDisplayValue] = useState<number>(safeTarget);
  const [delta, setDelta] = useState<number>(0);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);

  const prevTargetRef = useRef<number>(safeTarget);
  const currentDisplayRef = useRef<number>(safeTarget);
  const rafRef = useRef<number | null>(null);
  const deltaTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const prevTarget = prevTargetRef.current;
    if (safeTarget === prevTarget) {
      return;
    }

    const diff = safeTarget - prevTarget;
    prevTargetRef.current = safeTarget;
    setDelta(diff);
    setIsAnimating(true);

    if (deltaTimerRef.current !== null) {
      window.clearTimeout(deltaTimerRef.current);
    }
    deltaTimerRef.current = window.setTimeout(() => {
      setIsAnimating(false);
      setDelta(0);
    }, Math.max(durationMs + 450, 900));

    const startValue = currentDisplayRef.current;
    const totalDiff = safeTarget - startValue;
    if (totalDiff === 0 || durationMs <= 0) {
      currentDisplayRef.current = safeTarget;
      setDisplayValue(safeTarget);
      return;
    }

    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, Math.max(0, elapsed / durationMs));
      // Cubic ease-out for crisp counter roll
      const eased = 1 - Math.pow(1 - t, 3);
      const nextVal = t >= 1 ? safeTarget : Math.round(startValue + totalDiff * eased);
      currentDisplayRef.current = nextVal;
      setDisplayValue(nextVal);

      if (t < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        rafRef.current = null;
      }
    };

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = window.requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [safeTarget, durationMs]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
      if (deltaTimerRef.current !== null) {
        window.clearTimeout(deltaTimerRef.current);
      }
    };
  }, []);

  return { displayValue, delta, isAnimating };
}

export const AnimatedCurrencyValue: React.FC<AnimatedCurrencyValueProps> = ({
  value,
  durationMs = 420,
  className = '',
  deltaClassName = '',
  showDeltaBadge = true,
  prefix = '',
  suffix = '',
  testId,
}) => {
  const { displayValue, delta, isAnimating } = useAnimatedBalance(value, durationMs);

  const pulseClass = isAnimating
    ? delta > 0
      ? 'scale-105 brightness-125 transition-transform duration-150'
      : delta < 0
      ? 'scale-95 text-rose-300 transition-transform duration-150'
      : ''
    : 'scale-100 transition-transform duration-150';

  return (
    <span
      data-testid={testId}
      data-raw-value={value}
      className={`inline-flex items-center gap-1 tabular-nums ${pulseClass} ${className}`}
    >
      <span>
        {prefix}
        {formatHudNumber(displayValue)}
        {suffix}
      </span>
      {showDeltaBadge && isAnimating && delta !== 0 && (
        <span
          data-testid={testId ? `${testId}-delta` : undefined}
          className={`inline-flex items-center px-1 py-0.2 text-[8px] font-black tracking-tight border animate-pulse ${
            delta > 0
              ? 'bg-emerald-950/90 border-emerald-400/80 text-emerald-300'
              : 'bg-rose-950/90 border-rose-400/80 text-rose-300'
          } ${deltaClassName}`}
        >
          {delta > 0 ? `+${formatHudNumber(delta)}` : `-${formatHudNumber(Math.abs(delta))}`}
        </span>
      )}
    </span>
  );
};
