import React, { useEffect, useState } from 'react';
import {
  SCENERY_THEME_SPECS,
  type SceneryThemeSpec,
  type WorldSceneryTheme,
} from '../../game/catalog.ts';
import type { InventorySlot } from '../../game/network.ts';
import { getItemIconUrl } from '../../game/pixelArt.ts';

interface ScenicModulatorModalProps {
  currentTheme: WorldSceneryTheme;
  inventory: InventorySlot[];
  preselectedOrbItemId?: number | null;
  onApplyOrb: (orbItemId: number) => void;
}

const ThemeBackdropPreviewSvg: React.FC<{ theme: WorldSceneryTheme }> = ({ theme }) => {
  if (theme === 'deep_space_station') {
    return (
      <svg viewBox="0 0 160 56" className="w-full h-14 rounded-[7px] border border-[#38bdf8]/40 bg-[#04091a]">
        <defs>
          <linearGradient id="sm-space-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#020617" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>
        <rect width="160" height="56" fill="url(#sm-space-bg)" />
        {/* Spiral galaxy */}
        <ellipse cx="108" cy="24" rx="28" ry="10" transform="rotate(-18 108 24)" fill="#818cf8" opacity="0.28" />
        <ellipse cx="108" cy="24" rx="16" ry="5" transform="rotate(-18 108 24)" fill="#67e8f9" opacity="0.45" />
        <circle cx="108" cy="24" r="3" fill="#fef9c3" />
        {/* Stars */}
        <rect x="20" y="10" width="2" height="2" fill="#e0f2fe" />
        <rect x="46" y="18" width="2" height="2" fill="#f0abfc" />
        <rect x="74" y="12" width="2" height="2" fill="#ffffff" />
        <rect x="136" y="36" width="2" height="2" fill="#67e8f9" />
        {/* Observatory dome struts */}
        <path d="M 0 56 Q 80 -12 160 56" fill="none" stroke="#475569" strokeWidth="2.5" />
        <path d="M 38 0 Q 34 28 24 56" fill="none" stroke="#334155" strokeWidth="2.2" />
        <path d="M 122 0 Q 126 28 136 56" fill="none" stroke="#334155" strokeWidth="2.2" />
        <rect x="0" y="48" width="160" height="8" fill="#0f172a" />
        <rect x="0" y="48" width="160" height="1.5" fill="#38bdf8" opacity="0.55" />
      </svg>
    );
  }

  if (theme === 'apocalyptic_asteroid_rain') {
    return (
      <svg viewBox="0 0 160 56" className="w-full h-14 rounded-[7px] border border-[#f97316]/45 bg-[#1f0606]">
        <defs>
          <linearGradient id="sm-apoc-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#140406" />
            <stop offset="60%" stopColor="#7f1d1d" />
            <stop offset="100%" stopColor="#ea580c" />
          </linearGradient>
        </defs>
        <rect width="160" height="56" fill="url(#sm-apoc-bg)" />
        {/* Meteors streaking */}
        <line x1="18" y1="4" x2="40" y2="30" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="40" cy="30" r="2.5" fill="#fef08a" />
        <line x1="66" y1="2" x2="94" y2="36" stroke="#fb923c" strokeWidth="3" strokeLinecap="round" />
        <circle cx="94" cy="36" r="3" fill="#ffffff" />
        <line x1="118" y1="6" x2="140" y2="32" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
        <circle cx="140" cy="32" r="2.2" fill="#fde047" />
        {/* Volcanic ridge silhouette */}
        <polygon points="0,56 0,44 26,38 56,48 92,36 126,46 160,39 160,56" fill="#1c0606" />
        <rect x="44" y="47" width="2" height="2" fill="#fde047" />
        <rect x="114" y="42" width="2" height="2" fill="#fb923c" />
      </svg>
    );
  }

  if (theme === 'event_horizon') {
    return (
      <svg viewBox="0 0 160 56" className="w-full h-14 rounded-[7px] border border-[#c084fc]/50 bg-[#03010a]">
        <rect width="160" height="56" fill="#04010c" />
        {/* Lensed outer halo */}
        <ellipse cx="82" cy="27" rx="18" ry="18" fill="none" stroke="#a855f7" strokeWidth="3.5" opacity="0.45" />
        <ellipse cx="82" cy="27" rx="14.5" ry="14.5" fill="none" stroke="#fb923c" strokeWidth="2.5" opacity="0.85" />
        {/* Tilted rear accretion */}
        <ellipse cx="82" cy="27" rx="46" ry="7" transform="rotate(-11 82 27)" fill="none" stroke="#fb923c" strokeWidth="4.5" opacity="0.85" />
        {/* Black singularity */}
        <circle cx="82" cy="27" r="12" fill="#000000" stroke="#fef3c7" strokeWidth="1.2" />
        {/* Front crossing accretion band */}
        <path d="M 36 33 Q 82 40 128 21" fill="none" stroke="#fef08a" strokeWidth="2.6" strokeLinecap="round" />
        <rect x="18" y="14" width="2" height="2" fill="#e2e8f0" />
        <rect x="142" y="40" width="2" height="2" fill="#d8b4fe" />
      </svg>
    );
  }

  // Baseline default biome sky
  return (
    <svg viewBox="0 0 160 56" className="w-full h-14 rounded-[7px] border border-[#38bdf8]/35 bg-[#38bdf8]">
      <defs>
        <linearGradient id="sm-base-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2b7ab8" />
          <stop offset="100%" stopColor="#7ec8f2" />
        </linearGradient>
      </defs>
      <rect width="160" height="56" fill="url(#sm-base-bg)" />
      <rect x="122" y="10" width="14" height="14" fill="#fff9d2" />
      <rect x="24" y="16" width="28" height="7" fill="#ffffff" opacity="0.85" />
      <polygon points="0,56 36,30 72,56" fill="#3a709c" opacity="0.4" />
      <polygon points="54,56 96,26 138,56" fill="#2a5880" opacity="0.48" />
      <polygon points="104,56 138,34 160,56" fill="#2a5880" opacity="0.42" />
    </svg>
  );
};

export const ScenicModulatorModal: React.FC<ScenicModulatorModalProps> = ({
  currentTheme,
  inventory,
  preselectedOrbItemId,
  onApplyOrb,
}) => {
  const initialSpec =
    (preselectedOrbItemId &&
      SCENERY_THEME_SPECS.find((s) => s.orbItemId === preselectedOrbItemId)) ||
    SCENERY_THEME_SPECS.find((s) => s.theme === currentTheme) ||
    SCENERY_THEME_SPECS[0];

  const [selectedTheme, setSelectedTheme] = useState<WorldSceneryTheme>(initialSpec.theme);

  useEffect(() => {
    if (preselectedOrbItemId) {
      const matched = SCENERY_THEME_SPECS.find((s) => s.orbItemId === preselectedOrbItemId);
      if (matched) setSelectedTheme(matched.theme);
    }
  }, [preselectedOrbItemId]);

  const getOrbCount = (orbItemId: number): number =>
    inventory.reduce((sum, slot) => (slot.itemId === orbItemId ? sum + slot.qty : sum), 0);

  const selectedSpec: SceneryThemeSpec =
    SCENERY_THEME_SPECS.find((s) => s.theme === selectedTheme) ?? SCENERY_THEME_SPECS[0];
  const selectedOrbQty = getOrbCount(selectedSpec.orbItemId);
  const isAlreadyActive = currentTheme === selectedSpec.theme;
  const canApply = !isAlreadyActive && selectedOrbQty >= 1;

  return (
    <div
      data-testid="scenic-modulator-panel"
      className="border-t border-[#2c537e]/60 pt-2 flex flex-col gap-2"
    >
      <div className="flex items-center justify-between gap-2 rounded-[8px] border border-[#2c537e]/70 bg-[#071326]/90 px-2.5 py-1.5">
        <div className="flex flex-col min-w-0">
          <span className="text-[10px] uppercase tracking-wide text-[#7dd3fc] font-bold">
            Active World Scenery
          </span>
          <span className="text-xs font-extrabold text-[#ecf6ff] truncate">
            {SCENERY_THEME_SPECS.find((s) => s.theme === currentTheme)?.name ?? 'Baseline'}
          </span>
        </div>
        <span className="px-2 py-0.5 rounded-[5px] border border-[#38bdf8]/45 bg-[#0a2342] text-[10px] font-pixel text-[#7dd3fc] shrink-0">
          1 / World
        </span>
      </div>

      {/* Live Preview Banner of Selected Theme */}
      <div className="flex flex-col gap-1.5 rounded-[9px] border border-[#346094]/80 bg-[#091933]/90 p-2">
        <ThemeBackdropPreviewSvg theme={selectedSpec.theme} />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-[#ffffff] leading-tight">
            {selectedSpec.name}
          </span>
          <span
            className={`px-1.5 py-0.5 rounded-[4px] font-mono-num text-[10px] font-bold border shrink-0 ${
              selectedOrbQty > 0
                ? 'border-[#34d399]/60 bg-[#064e3b]/60 text-[#6ee7b7]'
                : 'border-[#64748b]/50 bg-[#0f172a] text-[#94a3b8]'
            }`}
          >
            {selectedOrbQty}× Orb
          </span>
        </div>
        <p className="text-[11px] text-[#b8d3ee] leading-snug">
          {selectedSpec.description}
        </p>
      </div>

      {/* 4 Selectable Shifter Orb Themes */}
      <div className="grid grid-cols-2 gap-1.5">
        {SCENERY_THEME_SPECS.map((spec) => {
          const qty = getOrbCount(spec.orbItemId);
          const isSelected = selectedTheme === spec.theme;
          const isActive = currentTheme === spec.theme;
          return (
            <button
              key={spec.theme}
              type="button"
              data-testid={`scenic-theme-option-${spec.theme}`}
              onClick={() => setSelectedTheme(spec.theme)}
              className={`relative flex items-center gap-2 rounded-[8px] border p-2 text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[#38bdf8] bg-[#102d56] shadow-[0_0_12px_rgba(56,189,248,0.22)]'
                  : 'border-[#25446b] bg-[#081529] hover:border-[#3b6ca8]'
              }`}
            >
              <img
                src={getItemIconUrl(spec.orbItemId)}
                alt={spec.shortLabel}
                className="w-7 h-7 shrink-0 pixelated"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold text-[#ecf6ff] truncate">
                  {spec.shortLabel}
                </div>
                <div className="flex items-center gap-1 text-[10px] font-mono-num">
                  <span className={qty > 0 ? 'text-[#6ee7b7] font-bold' : 'text-[#64748b]'}>
                    {qty}×
                  </span>
                  {isActive && (
                    <span className="text-[#fde047] font-bold uppercase text-[9px]">
                      Active
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Shift Action Button (Consumes 1 Shifter Orb) */}
      <button
        type="button"
        data-testid="scenic-modulator-apply-btn"
        disabled={!canApply}
        onClick={() => onApplyOrb(selectedSpec.orbItemId)}
        className={`w-full min-h-[44px] py-2 px-3 rounded-[9px] border-2 font-pixel text-xs uppercase tracking-wide transition-all ${
          canApply
            ? 'border-[#7dd3fc] bg-gradient-to-b from-[#0ea5e9] via-[#0284c7] to-[#0369a1] text-white hover:brightness-110 active:scale-[0.98] cursor-pointer shadow-[0_6px_16px_rgba(2,132,199,0.45)]'
            : 'border-[#25446b] bg-[#0a182d] text-[#64748b] cursor-not-allowed'
        }`}
      >
        {isAlreadyActive
          ? 'Already Active in This World'
          : selectedOrbQty < 1
            ? `Need 1× ${selectedSpec.shortLabel} Shifter Orb`
            : `Consume 1× Orb & Shift Scenery`}
      </button>

      <span className="text-[10px] text-[#84a6c8] leading-tight text-center">
        Requires a Shifter Orb from the Gem Store. Scenery updates instantly for everyone in this world.
      </span>
    </div>
  );
};
