import React from 'react';
import { X } from 'lucide-react';
import { soundEngine } from '../game/audio.ts';

export interface WindowCloseButtonProps {
  onClick: () => void;
  ariaLabel?: string;
  title?: string;
  testId?: string;
  className?: string;
  size?: 'sm' | 'md';
}

/**
 * Mandatory Universal Traditional Red Cross Close Box.
 * Identical framed crimson square with bold white cross anchored strictly
 * in the top-right header corner of every closable UI window in Alteria.
 */
export const WindowCloseButton: React.FC<WindowCloseButtonProps> = ({
  onClick,
  ariaLabel = 'Close',
  title = 'Close (Esc)',
  testId,
  className = '',
  size = 'md',
}) => {
  const sizeClasses =
    size === 'sm' ? 'w-7 h-7 min-w-[28px] min-h-[28px]' : 'w-8 h-8 min-w-[32px] min-h-[32px]';

  return (
    <button
      type="button"
      data-testid={testId ?? 'window-close-btn'}
      aria-label={ariaLabel}
      title={title}
      onClick={(e) => {
        e.stopPropagation();
        soundEngine.uiClick();
        onClick();
      }}
      className={`alteria-window-close-btn ${sizeClasses} ${className}`.trim()}
    >
      <X className={size === 'sm' ? 'w-4 h-4' : 'w-[18px] h-[18px]'} strokeWidth={2.75} aria-hidden="true" />
    </button>
  );
};
