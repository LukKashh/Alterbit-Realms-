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
  isKnightCapeWearable,
  isWearableAuraItem,
} from '../../game/wearableKnightAuraArt.ts';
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

/**
 * Bespoke 16x16 pixel-art Cosmic Aether equipment crest emblems for empty Wardrobe Worn Set sockets.
 * Each emblem uses crisp pixel-art shading (dark outline, recessed cobalt bevel, cyan/gold highlights)
 * so unequipped wardrobe sockets look like handcrafted MMO armor/tool slots rather than placeholders.
 */
const WardrobeSlotCrestArt: React.FC<{ slot: WardrobeCategoryKey }> = ({ slot }) => {
  switch (slot) {
    case 'head':
      // Aether Crown & Crest Helm
      return (
        <svg viewBox="0 0 16 16" className="w-5 h-5 pixelated" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="10" width="12" height="3" fill="#060d1b" />
          <rect x="2" y="5" width="3" height="6" fill="#060d1b" />
          <rect x="6" y="3" width="4" height="8" fill="#060d1b" />
          <rect x="11" y="5" width="3" height="6" fill="#060d1b" />
          <rect x="3" y="6" width="2" height="4" fill="#1e4068" />
          <rect x="7" y="4" width="2" height="6" fill="#2c5c94" />
          <rect x="11" y="6" width="2" height="4" fill="#163252" />
          <rect x="3" y="10" width="10" height="2" fill="#285588" />
          <rect x="3" y="10" width="10" height="1" fill="#5da6e8" />
          <rect x="7" y="4" width="1" height="2" fill="#7dd3fc" />
          <rect x="7" y="8" width="2" height="2" fill="#38bdf8" />
          <rect x="7" y="8" width="1" height="1" fill="#e0f2fe" />
        </svg>
      );
    case 'face':
      // Cyber Aether Tech Visor
      return (
        <svg viewBox="0 0 16 16" className="w-5 h-5 pixelated" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="1" y="5" width="14" height="6" fill="#060d1b" />
          <rect x="3" y="11" width="4" height="1" fill="#060d1b" />
          <rect x="9" y="11" width="4" height="1" fill="#060d1b" />
          <rect x="2" y="6" width="12" height="1" fill="#5da6e8" />
          <rect x="2" y="7" width="5" height="3" fill="#1a4470" />
          <rect x="9" y="7" width="5" height="3" fill="#1a4470" />
          <rect x="7" y="7" width="2" height="2" fill="#285588" />
          <rect x="3" y="7" width="3" height="2" fill="#38bdf8" />
          <rect x="10" y="7" width="3" height="2" fill="#38bdf8" />
          <rect x="3" y="7" width="1" height="1" fill="#e0f2fe" />
          <rect x="10" y="7" width="1" height="1" fill="#e0f2fe" />
        </svg>
      );
    case 'torso':
      // Astral Cuirass Breastplate with Aether Core
      return (
        <svg viewBox="0 0 16 16" className="w-5 h-5 pixelated" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="2" width="4" height="4" fill="#060d1b" />
          <rect x="10" y="2" width="4" height="4" fill="#060d1b" />
          <rect x="3" y="3" width="10" height="11" fill="#060d1b" />
          <rect x="3" y="3" width="2" height="3" fill="#3b72ad" />
          <rect x="11" y="3" width="2" height="3" fill="#1e4068" />
          <rect x="4" y="5" width="8" height="8" fill="#244c7a" />
          <rect x="4" y="5" width="8" height="1" fill="#5da6e8" />
          <rect x="5" y="11" width="6" height="2" fill="#163252" />
          <rect x="7" y="7" width="2" height="3" fill="#38bdf8" />
          <rect x="7" y="7" width="1" height="1" fill="#e0f2fe" />
        </svg>
      );
    case 'back':
      // Twin Starlight Pinion Wings Crest
      return (
        <svg viewBox="0 0 16 16" className="w-5 h-5 pixelated" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="1" y="3" width="6" height="9" fill="#060d1b" />
          <rect x="9" y="3" width="6" height="9" fill="#060d1b" />
          <rect x="6" y="5" width="4" height="7" fill="#060d1b" />
          <rect x="2" y="4" width="4" height="3" fill="#3b72ad" />
          <rect x="3" y="7" width="3" height="4" fill="#244c7a" />
          <rect x="10" y="4" width="4" height="3" fill="#2c5c94" />
          <rect x="10" y="7" width="3" height="4" fill="#1a3a5e" />
          <rect x="2" y="4" width="3" height="1" fill="#7dd3fc" />
          <rect x="11" y="4" width="3" height="1" fill="#5da6e8" />
          <rect x="7" y="6" width="2" height="4" fill="#38bdf8" />
          <rect x="7" y="6" width="1" height="1" fill="#e0f2fe" />
        </svg>
      );
    case 'hand':
      // Aether Pickaxe & Tool Crest
      return (
        <svg viewBox="0 0 16 16" className="w-5 h-5 pixelated" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="6" y="2" width="7" height="3" fill="#060d1b" />
          <rect x="11" y="4" width="3" height="6" fill="#060d1b" />
          <rect x="2" y="6" width="10" height="8" fill="#060d1b" />
          <rect x="7" y="3" width="5" height="2" fill="#38bdf8" />
          <rect x="7" y="3" width="3" height="1" fill="#e0f2fe" />
          <rect x="11" y="5" width="2" height="4" fill="#285588" />
          <rect x="9" y="5" width="2" height="2" fill="#7dd3fc" />
          <rect x="7" y="7" width="2" height="2" fill="#3b72ad" />
          <rect x="5" y="9" width="2" height="2" fill="#285588" />
          <rect x="3" y="11" width="2" height="2" fill="#5da6e8" />
        </svg>
      );
    case 'legs':
      // Engraved Aether Greaves
      return (
        <svg viewBox="0 0 16 16" className="w-5 h-5 pixelated" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="3" y="2" width="10" height="5" fill="#060d1b" />
          <rect x="3" y="7" width="4" height="7" fill="#060d1b" />
          <rect x="9" y="7" width="4" height="7" fill="#060d1b" />
          <rect x="4" y="3" width="8" height="3" fill="#2c5c94" />
          <rect x="4" y="3" width="8" height="1" fill="#5da6e8" />
          <rect x="7" y="4" width="2" height="1" fill="#38bdf8" />
          <rect x="4" y="6" width="2" height="7" fill="#244c7a" />
          <rect x="10" y="6" width="2" height="7" fill="#1a3a5e" />
          <rect x="4" y="8" width="2" height="1" fill="#7dd3fc" />
          <rect x="10" y="8" width="2" height="1" fill="#5da6e8" />
        </svg>
      );
    case 'feet':
      // Winged Aether Sabatons
      return (
        <svg viewBox="0 0 16 16" className="w-5 h-5 pixelated" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="1" y="3" width="6" height="10" fill="#060d1b" />
          <rect x="8" y="3" width="7" height="10" fill="#060d1b" />
          <rect x="2" y="4" width="3" height="5" fill="#2c5c94" />
          <rect x="2" y="9" width="4" height="3" fill="#3b72ad" />
          <rect x="2" y="11" width="4" height="1" fill="#7dd3fc" />
          <rect x="9" y="4" width="3" height="5" fill="#1e4068" />
          <rect x="9" y="9" width="5" height="3" fill="#285588" />
          <rect x="9" y="11" width="5" height="1" fill="#5da6e8" />
          <rect x="2" y="5" width="1" height="2" fill="#e0f2fe" />
        </svg>
      );
    case 'aura':
      // Cosmic Starlight Halo Crest
      return (
        <svg viewBox="0 0 16 16" className="w-5 h-5 pixelated" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="4" y="4" width="8" height="8" fill="#060d1b" />
          <rect x="6" y="1" width="4" height="14" fill="#060d1b" />
          <rect x="1" y="6" width="14" height="4" fill="#060d1b" />
          <rect x="7" y="2" width="2" height="12" fill="#38bdf8" />
          <rect x="2" y="7" width="12" height="2" fill="#38bdf8" />
          <rect x="5" y="5" width="6" height="6" fill="#facc15" />
          <rect x="7" y="7" width="2" height="2" fill="#ffffff" />
          <rect x="3" y="3" width="2" height="2" fill="#fef08a" />
          <rect x="11" y="3" width="2" height="2" fill="#7dd3fc" />
          <rect x="3" y="11" width="2" height="2" fill="#7dd3fc" />
          <rect x="11" y="11" width="2" height="2" fill="#fef08a" />
        </svg>
      );
    case 'bait':
      // Luminous Barbed Angler Lure Crest
      return (
        <svg viewBox="0 0 16 16" className="w-5 h-5 pixelated" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="5" y="1" width="5" height="5" fill="#060d1b" />
          <rect x="6" y="6" width="3" height="7" fill="#060d1b" />
          <rect x="8" y="9" width="5" height="5" fill="#060d1b" />
          <rect x="6" y="2" width="3" height="3" fill="#10b981" />
          <rect x="6" y="2" width="1" height="1" fill="#a7f3d0" />
          <rect x="7" y="6" width="1" height="6" fill="#34d399" />
          <rect x="8" y="12" width="3" height="1" fill="#34d399" />
          <rect x="11" y="9" width="1" height="3" fill="#6ee7b7" />
          <rect x="10" y="10" width="1" height="1" fill="#ecfdf5" />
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

    if (
      !isWingWearable(safeEquipped.back) &&
      !isKnightCapeWearable(safeEquipped.back) &&
      !isWearableAuraItem(safeEquipped.aura)
    ) {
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
        {/* Live Player Worn Set Preview with Aether Pedestal Backdrop */}
        <div
          data-testid="wardrobe-avatar-preview"
          className="relative w-[88px] shrink-0 rounded-[8px] border-2 border-[#2c537e] bg-gradient-to-b from-[#0a1c36] via-[#071428] to-[#040a16] flex items-center justify-center overflow-hidden shadow-[inset_0_2px_10px_rgba(56,189,248,0.16)]"
        >
          {/* Pixel-art Aether Chamber Backdrop & Glowing Dais Pedestal */}
          <svg
            viewBox="0 0 44 48"
            className="pointer-events-none absolute inset-0 w-full h-full pixelated opacity-70"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            {/* Corner frame rivets */}
            <rect x="2" y="2" width="3" height="1" fill="#38bdf8" />
            <rect x="2" y="2" width="1" height="3" fill="#38bdf8" />
            <rect x="39" y="2" width="3" height="1" fill="#38bdf8" />
            <rect x="41" y="2" width="1" height="3" fill="#38bdf8" />
            {/* Starlight chamber flecks */}
            <rect x="8" y="9" width="1" height="1" fill="#7dd3fc" />
            <rect x="35" y="12" width="1" height="1" fill="#fde68a" />
            <rect x="11" y="22" width="1" height="1" fill="#38bdf8" />
            <rect x="33" y="24" width="1" height="1" fill="#7dd3fc" />
            {/* Recessed Aether Dais Platform at feet */}
            <rect x="7" y="42" width="30" height="2" fill="#0ea5e9" />
            <rect x="11" y="41" width="22" height="1" fill="#bae6fd" />
            <rect x="5" y="44" width="34" height="3" fill="#163252" />
            <rect x="8" y="45" width="28" height="1" fill="#2c537e" />
          </svg>
          <canvas
            ref={canvasRef}
            width={104}
            height={112}
            className="relative z-[1] w-[84px] h-[92px] pixelated pointer-events-none"
          />
          {equippedHandId ? (
            <div
              title={getItemDef(equippedHandId)?.name ?? 'Equipped Tool'}
              className="absolute bottom-1 right-1 z-[2] w-6 h-6 rounded-[6px] border border-[#34d399]/75 bg-[#052e16]/90 flex items-center justify-center shadow"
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
                className={`alteria-wardrobe-socket relative h-[46px] rounded-[7px] border flex flex-col items-center justify-between p-1 transition-colors ${
                  isEquipped
                    ? 'bg-[#052e16]/85 border-[#34d399]/85 hover:border-[#f5b942] shadow-[inset_0_1px_0_rgba(110,231,183,0.28)] cursor-pointer'
                    : isAssortmentActive
                      ? 'bg-[#083344]/95 border-[#38bdf8] text-[#e0f2fe] ring-1 ring-[#38bdf8]/60 cursor-pointer'
                      : isAssortmentSelectable
                        ? 'bg-[#072629]/85 border-[#2dd4bf]/80 hover:border-[#38bdf8] text-[#5eead4] cursor-pointer'
                        : 'bg-[#071326]/90 border-[#2c537e]/85 text-[#8cb4dc] shadow-[inset_0_1px_0_rgba(125,211,252,0.12)] cursor-default'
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
                    <WardrobeSlotCrestArt slot={cat.key} />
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
                          : 'text-[#8cb4dc]'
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

