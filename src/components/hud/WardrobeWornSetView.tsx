import React, { useEffect, useRef, useState } from 'react';
import { getItemDef } from '../../game/catalog.ts';
import { getItemIconUrl, type EquippedWearables } from '../../game/pixelArt.ts';
import {
  drawModularCharacter,
  isWingWearable,
  PLAYER_LOGICAL_H,
  PLAYER_LOGICAL_W,
} from '../../game/playerSpriteHD.ts';
import {
  isFishingRodItem,
  WARDROBE_EQUIP_CATEGORIES,
  type WardrobeCategoryKey,
} from '../../game/rules.ts';
import { subscribeTextureUpdates } from '../../game/textureOverrides.ts';

interface WardrobeWornSetViewProps {
  equipped: EquippedWearables;
  onUnequipSlot: (slot: WardrobeCategoryKey, itemId: number) => void;
  activeAssortmentSlot?: WardrobeCategoryKey | null;
  onSelectEmptySlot?: (slot: WardrobeCategoryKey) => void;
}

const CategoryPlaceholderIcon: React.FC<{ slot: WardrobeCategoryKey }> = ({ slot }) => {
  switch (slot) {
    case 'head':
      return (
        <svg viewBox="0 0 16 16" className="w-4 h-4 opacity-45" aria-hidden="true">
          <path d="M3 10h10v2H3v-2zm1-4l2 2 2-4 2 4 2-2v4H4V6z" fill="#7dd3fc" />
        </svg>
      );
    case 'face':
      return (
        <svg viewBox="0 0 16 16" className="w-4 h-4 opacity-45" aria-hidden="true">
          <rect x="2" y="6" width="5" height="4" rx="1" fill="#7dd3fc" />
          <rect x="9" y="6" width="5" height="4" rx="1" fill="#7dd3fc" />
          <rect x="7" y="7" width="2" height="1.5" fill="#7dd3fc" />
        </svg>
      );
    case 'torso':
      return (
        <svg viewBox="0 0 16 16" className="w-4 h-4 opacity-45" aria-hidden="true">
          <path d="M5 3l3 1.5L11 3l3 2.5-1.5 2.5H11v5H5V8H3.5L2 5.5 5 3z" fill="#7dd3fc" />
        </svg>
      );
    case 'back':
      return (
        <svg viewBox="0 0 16 16" className="w-4 h-4 opacity-45" aria-hidden="true">
          <path d="M7 4C4 4 2 6.5 2 9.5c0 2 1.5 3 3 3l2-2V4zm2 0v6.5l2 2c1.5 0 3-1 3-3C14 6.5 12 4 9 4z" fill="#7dd3fc" />
        </svg>
      );
    case 'hand':
      return (
        <svg viewBox="0 0 16 16" className="w-4 h-4 opacity-45" aria-hidden="true">
          <path d="M11.5 2.5l2 2-5.5 5.5-2-2 5.5-5.5zM4.5 9.5l2 2L4 14H2v-2l2.5-2.5z" fill="#7dd3fc" />
        </svg>
      );
    case 'legs':
      return (
        <svg viewBox="0 0 16 16" className="w-4 h-4 opacity-45" aria-hidden="true">
          <path d="M4 3h8v4l-1 6H8.5L8 8.5 7.5 13H5L4 7V3z" fill="#7dd3fc" />
        </svg>
      );
    case 'feet':
      return (
        <svg viewBox="0 0 16 16" className="w-4 h-4 opacity-45" aria-hidden="true">
          <path d="M3 4h4v5l2 1v2H3V4zm6 0h4v5l2 1v2H9V4z" fill="#7dd3fc" />
        </svg>
      );
    case 'bait':
      return (
        <svg viewBox="0 0 16 16" className="w-4 h-4 opacity-60" aria-hidden="true">
          <path d="M8 2a2 2 0 100 4 2 2 0 000-4zm0 4v5a2.5 2.5 0 005 0V9l-2 1.5" stroke="#34d399" strokeWidth="1.5" fill="none" />
        </svg>
      );
  }
};

export const WardrobeWornSetView: React.FC<WardrobeWornSetViewProps> = ({
  equipped,
  onUnequipSlot,
  activeAssortmentSlot = null,
  onSelectEmptySlot,
}) => {
  const safeEquipped: EquippedWearables = equipped ?? {};
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [textureRev, setTextureRev] = useState(0);

  useEffect(() => {
    return subscribeTextureUpdates(() => setTextureRev((v) => v + 1));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderFrame = (nowMs: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      const drawX = Math.round((canvas.width - PLAYER_LOGICAL_W) * 0.5);
      const drawY = Math.round(canvas.height - PLAYER_LOGICAL_H - 8);
      drawModularCharacter(ctx, drawX, drawY, {
        facing: 1,
        vx: 0,
        vy: 0,
        grounded: true,
        punching: false,
        placing: false,
        shirtColor: '#3f8fd9',
        walkPhase: 0,
        nowMs,
        punchProgress: 0,
        equipped: safeEquipped,
      });
    };

    renderFrame(performance.now());

    if (!isWingWearable(safeEquipped.back)) {
      return;
    }

    let rafId = 0;
    let lastDraw = 0;
    const tick = (t: number) => {
      if (t - lastDraw >= 90) {
        lastDraw = t;
        renderFrame(t);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [equipped, textureRev]);

  const equippedHandId = safeEquipped.hand;
  const rodEquipped = isFishingRodItem(equippedHandId);
  const activeCategories: ReadonlyArray<{ key: WardrobeCategoryKey; label: string }> = rodEquipped
    ? [...WARDROBE_EQUIP_CATEGORIES, { key: 'bait', label: 'Bait' }]
    : WARDROBE_EQUIP_CATEGORIES;

  const equippedCount = activeCategories.reduce(
    (acc, cat) => (safeEquipped[cat.key] ? acc + 1 : acc),
    0
  );

  return (
    <div
      data-testid="wardrobe-worn-set"
      className="hud-subpanel p-2 flex flex-col gap-1.5"
    >
      <div className="flex items-center justify-between gap-2 px-0.5">
        <span className="text-[10px] font-pixel uppercase tracking-wider text-[#7dd3fc]">
          Worn Set
        </span>
        <span
          data-testid="wardrobe-worn-count"
          className="text-[10px] font-mono-num font-bold text-[#6ee7b7]"
        >
          {equippedCount}/{activeCategories.length} Equipped
        </span>
      </div>

      <div className="flex items-stretch gap-2">
        {/* Live Player Worn Set Preview */}
        <div
          data-testid="wardrobe-avatar-preview"
          className="relative w-[88px] shrink-0 rounded-[8px] border border-[#2c537e] bg-gradient-to-b from-[#071428] to-[#040a16] flex items-center justify-center overflow-hidden"
        >
          <canvas
            ref={canvasRef}
            width={104}
            height={112}
            className="w-[84px] h-[92px] pixelated pointer-events-none"
          />
          {equippedHandId ? (
            <div
              title={getItemDef(equippedHandId)?.name ?? 'Equipped Tool'}
              className="absolute bottom-1 right-1 w-6 h-6 rounded-[6px] border border-[#34d399]/75 bg-[#052e16]/85 flex items-center justify-center shadow"
            >
              <img
                src={getItemIconUrl(equippedHandId)}
                alt={getItemDef(equippedHandId)?.name ?? 'Equipped Tool'}
                className="w-4 h-4 pixelated"
                referrerPolicy="no-referrer"
              />
            </div>
          ) : null}
        </div>

        {/* Category Tile Grid: one Tile box per Wearable/Tool category (+ conditional Bait slot when a Fishing Rod is equipped) */}
        <div
          data-testid="wardrobe-worn-tiles"
          className="flex-1 grid grid-cols-4 gap-1"
        >
          {activeCategories.map((cat) => {
            const itemId = safeEquipped[cat.key];
            const def = itemId ? getItemDef(itemId) : undefined;
            const isEquipped = Boolean(itemId && def);
            const isBaitSlot = cat.key === 'bait';
            const isAssortmentSelectable = !isEquipped && isBaitSlot && Boolean(onSelectEmptySlot);
            const isAssortmentActive = isAssortmentSelectable && activeAssortmentSlot === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                data-testid={`worn-tile-${cat.key}`}
                disabled={!isEquipped && !isAssortmentSelectable}
                aria-label={
                  isEquipped && def
                    ? `${cat.label}: ${def.name} (Click to unequip)`
                    : isAssortmentSelectable
                      ? `${cat.label}: Empty (Click to browse acceptable baits)`
                      : `${cat.label}: Empty`
                }
                title={
                  isEquipped && def
                    ? `${cat.label}: ${def.name} — Tap to unequip`
                    : isAssortmentSelectable
                      ? 'Bait Slot — Tap to open acceptable Baits assortment'
                      : `${cat.label}: Empty`
                }
                onClick={() => {
                  if (itemId) {
                    onUnequipSlot(cat.key, itemId);
                  } else if (isAssortmentSelectable) {
                    onSelectEmptySlot?.(cat.key);
                  }
                }}
                className={`relative h-[46px] rounded-[7px] border flex flex-col items-center justify-between p-1 transition-colors ${
                  isEquipped
                    ? 'bg-[#052e16]/80 border-[#34d399]/85 hover:border-[#f5b942] cursor-pointer'
                    : isAssortmentActive
                      ? 'bg-[#083344]/95 border-[#38bdf8] text-[#e0f2fe] ring-1 ring-[#38bdf8]/60 cursor-pointer'
                      : isAssortmentSelectable
                        ? 'bg-[#072629]/85 border-[#2dd4bf]/80 hover:border-[#38bdf8] text-[#5eead4] cursor-pointer'
                        : 'bg-[#060f1f]/75 border-[#284a70]/65 text-[#7fa3c9] cursor-default'
                }`}
              >
                <div className="flex-1 flex items-center justify-center min-h-0">
                  {isEquipped && itemId && def ? (
                    <img
                      src={getItemIconUrl(itemId)}
                      alt={def.name}
                      className="w-6 h-6 pixelated"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <CategoryPlaceholderIcon slot={cat.key} />
                  )}
                </div>
                <span
                  className={`text-[7px] font-bold uppercase tracking-wide leading-none ${
                    isEquipped
                      ? 'text-[#a7f3d0]'
                      : isAssortmentActive
                        ? 'text-[#bae6fd]'
                        : isBaitSlot
                          ? 'text-[#5eead4]'
                          : 'text-[#7fa3c9]'
                  }`}
                >
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

