import React, { useState } from 'react';
import { Shirt, Trash2 } from 'lucide-react';
import {
  getItemDef,
  isShifterOrbItem,
  ITEM_IDS,
} from '../../game/catalog.ts';
import type { GameConfig } from '../../game/config.ts';
import {
  clampMaxInventorySlots,
  getNextInventoryUpgradeCost,
  INVENTORY_UPGRADE_STEP,
  MAX_INVENTORY_SLOTS,
  MAX_UPGRADED_INVENTORY_SLOTS,
  MAX_WARDROBE_SLOTS,
} from '../../game/constants.ts';
import {
  clampRodHandlingQuality,
  formatFishWeight,
  getBaitProfile,
  getFishSizeBadgeSpec,
  getFishSpeciesProfile,
  getFishVisualScale,
  getIndividualFishGemValue,
  getRodProfile,
  handlingQualityLevelToTier,
  isBaitItem,
  isFishItem,
  ROD_HANDLING_TIER_LABELS,
} from '../../game/fishing.ts';
import { formatHudNumber } from '../../game/format.ts';
import type { InventorySlot, UserRole } from '../../game/network.ts';
import { getItemIconUrl, type EquippedWearables } from '../../game/pixelArt.ts';
import {
  countStandardBackpackSlots,
  countWardrobeSlots,
  getWardrobeSlotForItem,
  isFishingRodItem,
  isStandardBackpackItem,
  isWardrobeItem,
  isWearableHandTool,
} from '../../game/rules.ts';
import type { AdminActionPayload } from '../AdminPanel.tsx';
import { RedGemIcon } from '../RedGemIcon.tsx';
import { WindowCloseButton } from '../WindowCloseButton.tsx';
import { WardrobeWornSetView } from './WardrobeWornSetView.tsx';

export interface InventoryDrawerModalProps {
  isPortrait: boolean;
  touchEnabled: boolean;
  role: UserRole;
  gems: number;
  gameConfig: GameConfig;
  inventory: InventorySlot[];
  equipped: EquippedWearables;
  hotbarItemIds: number[];
  selectedItemId: number;
  assignSlot: number;
  maxInventorySlots?: number;
  onSelectItem: (itemId: number) => void;
  onAssignHotbar: (slotIndex: number, itemId: number) => void;
  onEquipWearable: (itemId: number) => void;
  onUseConsumable: (itemId: number) => void;
  onDropInventoryItem?: (opts: {
    itemId: number;
    qty?: number;
    rodInstanceId?: string;
    fishInstanceId?: string;
  }) => void;
  onUpgradeInventorySlots?: () => void;
  onAdminAction: (opts: AdminActionPayload) => void;
  onClose: () => void;
}

export const InventoryDrawerModal: React.FC<InventoryDrawerModalProps> = ({
  isPortrait,
  touchEnabled,
  role,
  gems,
  gameConfig,
  inventory,
  equipped,
  hotbarItemIds,
  selectedItemId,
  assignSlot,
  maxInventorySlots = MAX_INVENTORY_SLOTS,
  onSelectItem,
  onAssignHotbar,
  onEquipWearable,
  onUseConsumable,
  onDropInventoryItem,
  onUpgradeInventorySlots,
  onAdminAction,
  onClose,
}) => {
  const [invView, setInvView] = useState<'backpack' | 'wardrobe'>('backpack');
  const [wardrobeAssortmentSlot, setWardrobeAssortmentSlot] = useState<'bait' | null>(null);
  const [confirmClearInv, setConfirmClearInv] = useState<boolean>(false);
  const [selectedInvSlotKey, setSelectedInvSlotKey] = useState<{
    itemId: number;
    rodInstanceId?: string;
    fishInstanceId?: string;
  } | null>(null);

  const bagSlotsUsed = countStandardBackpackSlots(inventory);
  const wardrobeSlotsUsed = countWardrobeSlots(inventory);
  const effectiveMaxInventorySlots = clampMaxInventorySlots(maxInventorySlots);
  const nextUpgradeCost = getNextInventoryUpgradeCost(effectiveMaxInventorySlots);
  const rodEquippedInHand = isFishingRodItem(equipped.hand);
  const activeAssortment =
    invView === 'wardrobe' && rodEquippedInHand ? wardrobeAssortmentSlot : null;
  const activeLayerSlots = inventory.filter(
    (s) =>
      s.qty > 0 &&
      s.itemId !== ITEM_IDS.FIST &&
      s.itemId !== ITEM_IDS.WRENCH &&
      (invView === 'wardrobe'
        ? activeAssortment === 'bait'
          ? isBaitItem(s.itemId)
          : isWardrobeItem(s.itemId)
        : isStandardBackpackItem(s.itemId))
  );
  const activeSelectedSlot: InventorySlot | null = (() => {
    if (selectedInvSlotKey) {
      const exact = activeLayerSlots.find(
        (s) =>
          (selectedInvSlotKey.fishInstanceId &&
            s.fishInstanceId === selectedInvSlotKey.fishInstanceId) ||
          (selectedInvSlotKey.rodInstanceId &&
            s.rodInstanceId === selectedInvSlotKey.rodInstanceId) ||
          (!selectedInvSlotKey.fishInstanceId &&
            !selectedInvSlotKey.rodInstanceId &&
            s.itemId === selectedInvSlotKey.itemId)
      );
      if (exact) return exact;
    }
    if (
      invView === 'backpack' &&
      selectedItemId !== ITEM_IDS.FIST &&
      selectedItemId !== ITEM_IDS.WRENCH
    ) {
      const byId = activeLayerSlots.find((s) => s.itemId === selectedItemId);
      if (byId) return byId;
    }
    return null;
  })();

  const activeSelectedDef = activeSelectedSlot ? getItemDef(activeSelectedSlot.itemId) : undefined;
  const activeIsFish = activeSelectedSlot ? isFishItem(activeSelectedSlot.itemId) : false;
  const activeIsBait = activeSelectedSlot ? isBaitItem(activeSelectedSlot.itemId) : false;
  const activeIsRod = activeSelectedSlot ? isFishingRodItem(activeSelectedSlot.itemId) : false;
  const activeFishSpecies =
    activeSelectedSlot && activeIsFish
      ? getFishSpeciesProfile(activeSelectedSlot.itemId, gameConfig.fishing?.system)
      : null;
  const activeFishWeightStr =
    activeSelectedSlot && activeIsFish
      ? formatFishWeight(activeSelectedSlot.fishWeightGrams ?? activeFishSpecies?.minWeightGrams ?? 500)
      : null;
  const activeFishGemVal =
    activeSelectedSlot && activeIsFish
      ? getIndividualFishGemValue(
          activeSelectedSlot.itemId,
          activeSelectedSlot.fishWeightGrams,
          activeSelectedSlot.fishGemValue,
          gameConfig.fishing?.system
        )
      : null;
  const activeBaitProfile =
    activeSelectedSlot && activeIsBait
      ? getBaitProfile(activeSelectedSlot.itemId, gameConfig.fishing?.system)
      : null;
  const activeRodProfile =
    activeSelectedSlot && activeIsRod
      ? getRodProfile(activeSelectedSlot.itemId, gameConfig.fishing?.system)
      : null;
  const activeRodHandlingLv =
    activeSelectedSlot && activeIsRod
      ? clampRodHandlingQuality(activeSelectedSlot.rodHandlingQuality ?? 1)
      : 1;
  const activeRodHandlingLabel =
    ROD_HANDLING_TIER_LABELS[handlingQualityLevelToTier(activeRodHandlingLv)];
  const activeWardrobeCat = activeSelectedSlot
    ? getWardrobeSlotForItem(activeSelectedSlot.itemId)
    : null;
  const activeIsEquippedInWardrobe = Boolean(
    activeSelectedSlot &&
      activeWardrobeCat &&
      equipped[activeWardrobeCat] === activeSelectedSlot.itemId
  );

  return (
    <div
      data-testid="backpack-drawer"
      className={`pointer-events-auto fixed left-1/2 -translate-x-1/2 ${
        isPortrait
          ? touchEnabled
            ? 'bottom-[138px] max-h-[calc(100dvh-13rem)]'
            : 'bottom-[82px] max-h-[calc(100dvh-9rem)]'
          : 'bottom-[84px] max-h-[calc(100dvh-8.5rem)]'
      } z-20 w-[min(28.5rem,calc(100vw-1rem))] pixel-wood-box p-3 flex flex-col gap-2 text-[#ecf6ff]`}
    >
      {/* Top Header Bar: Controls on left, red ❌ strictly pinned to the uppermost right corner */}
      <div className="pixel-wood-header -mx-3 -mt-3 px-2.5 py-2 flex items-start justify-between gap-2 flex-nowrap">
        <div className="flex items-center gap-1.5 flex-wrap min-w-0 flex-1">
          {/* Toggle Button between Backpack & Player Wardrobe Panel */}
          <button
            type="button"
            data-testid="inventory-wardrobe-toggle"
            aria-pressed={invView === 'wardrobe'}
            onClick={() => {
              setConfirmClearInv(false);
              setWardrobeAssortmentSlot(null);
              setSelectedInvSlotKey(null);
              setInvView((cur) => (cur === 'wardrobe' ? 'backpack' : 'wardrobe'));
            }}
            title={invView === 'wardrobe' ? 'Return to Backpack Inventory' : 'Switch to Player Wardrobe'}
            className={`px-2 py-0.5 rounded-[7px] text-[10px] font-bold cursor-pointer border inline-flex items-center gap-1 transition-colors ${
              invView === 'wardrobe'
                ? 'bg-[#3b2506]/95 border-[#f5b942] text-[#fde68a] shadow-[0_0_8px_rgba(245,185,66,0.3)]'
                : 'bg-[#09203a]/90 border-[#38bdf8]/65 text-[#bae6fd] hover:text-[#ffffff] hover:border-[#38bdf8]'
            }`}
          >
            <Shirt className="w-3 h-3 shrink-0" />
            <span>Wardrobe</span>
          </button>

          {role === 'admin' && (
            <button
              type="button"
              data-testid="backpack-admin-clear-btn"
              aria-label="Clear Inventory"
              onClick={() => setConfirmClearInv((prev) => !prev)}
              title={
                invView === 'wardrobe'
                  ? 'Admin: Clear all items in Wardrobe'
                  : 'Admin: Clear all items in Backpack'
              }
              className="w-[22px] h-[22px] rounded-[6px] border-[1.5px] flex items-center justify-center shrink-0 cursor-pointer transition-[filter,transform] bg-gradient-to-b from-[#dc2626] to-[#991b1b] border-[#fca5a5]/85 text-[#ffe4e6] shadow-[inset_0_1px_0_rgba(254,226,226,0.4),0_2px_6px_rgba(127,29,29,0.5)] hover:brightness-110 active:scale-95"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}

          {/* Personal Inventory Capacity Counter & Upgrade Button */}
          <span
            data-testid={invView === 'wardrobe' ? 'wardrobe-slot-counter' : 'backpack-slot-counter'}
            className={`text-[10px] font-mono-num font-bold ${
              (invView === 'wardrobe'
                ? wardrobeSlotsUsed >= MAX_WARDROBE_SLOTS
                : bagSlotsUsed >= effectiveMaxInventorySlots)
                ? 'text-[#fca5a5]'
                : 'text-[#6ee7b7]'
            }`}
          >
            {invView === 'wardrobe'
              ? `${wardrobeSlotsUsed}/${MAX_WARDROBE_SLOTS}`
              : `${bagSlotsUsed}/${effectiveMaxInventorySlots}`}
          </span>

          {invView === 'backpack' && nextUpgradeCost !== null && (
            <button
              type="button"
              data-testid="inventory-upgrade-slots-btn"
              disabled={gems < nextUpgradeCost}
              onClick={() => onUpgradeInventorySlots?.()}
              title={`Expand personal Backpack capacity by +${INVENTORY_UPGRADE_STEP} slots (${effectiveMaxInventorySlots} → ${Math.min(MAX_UPGRADED_INVENTORY_SLOTS, effectiveMaxInventorySlots + INVENTORY_UPGRADE_STEP)}) for ${formatHudNumber(nextUpgradeCost)} Gems`}
              className="px-1.5 py-0.5 rounded-[6px] border text-[10px] font-bold cursor-pointer transition-colors inline-flex items-center gap-1 bg-[#1e1238] hover:bg-[#2d1b54] border-[#c084fc]/80 text-[#f3e8ff] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <span>+{INVENTORY_UPGRADE_STEP} Slots</span>
              <span className="inline-flex items-center gap-0.5 font-mono-num text-[#fde68a]">
                <span>{formatHudNumber(nextUpgradeCost)}</span>
                <RedGemIcon className="w-2.5 h-2.5 shrink-0" />
              </span>
            </button>
          )}
        </div>

        <div className="shrink-0 -mt-0.5 -mr-0.5">
          <WindowCloseButton
            size="sm"
            testId="backpack-close-btn"
            ariaLabel="Close Backpack"
            onClick={() => {
              setConfirmClearInv(false);
              setWardrobeAssortmentSlot(null);
              onClose();
            }}
          />
        </div>
      </div>

      {confirmClearInv && role === 'admin' && (
        <div
          data-testid="backpack-admin-clear-confirm"
          className="rounded-[8px] border border-[#f87171]/70 bg-[#450a0a]/85 px-2.5 py-2 flex items-center justify-between gap-2 text-[11px]"
        >
          <span className="font-bold text-[#fecaca]">
            Clear all items in {invView === 'wardrobe' ? 'Wardrobe' : 'Backpack'}?
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="backpack-admin-clear-confirm-yes"
              onClick={() => {
                onAdminAction({
                  action: 'clear_inventory',
                  inventoryLayer: invView,
                });
                setConfirmClearInv(false);
              }}
              className="pixel-btn pixel-btn-ruby !py-0.5 !px-2 !text-[10px]"
            >
              Confirm
            </button>
            <button
              type="button"
              data-testid="backpack-admin-clear-confirm-no"
              onClick={() => setConfirmClearInv(false)}
              className="pixel-btn !py-0.5 !px-2 !text-[10px]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Fixed-Dimension Item Inspection Box (strictly locked height; houses all slot actions & omits verbose description text) */}
      <div
        data-testid="inventory-selected-item-info"
        className="w-full h-[88px] min-h-[88px] max-h-[88px] shrink-0 overflow-hidden rounded-[9px] border border-[#38bdf8]/65 bg-gradient-to-b from-[#0b1f3a]/95 to-[#071426]/95 px-2.5 py-2 flex items-center justify-between gap-2 shadow-[inset_0_1px_0_rgba(186,230,253,0.2)]"
      >
        {activeSelectedSlot && activeSelectedDef ? (() => {
          const hasDurability =
            typeof activeSelectedSlot.maxDurability === 'number' &&
            activeSelectedSlot.maxDurability > 0;
          const hasPrimaryTelemetry = Boolean(
            activeIsFish || activeBaitProfile || activeRodProfile || hasDurability
          );
          const showUseBtn =
            activeSelectedDef.category === 'consumable' &&
            !isBaitItem(activeSelectedDef.id) &&
            !isShifterOrbItem(activeSelectedDef.id);
          const showEquipBtn = Boolean(
            (invView === 'wardrobe' && activeWardrobeCat) ||
              (invView === 'backpack' && isBaitItem(activeSelectedSlot.itemId) && rodEquippedInHand)
          );

          return (
            <>
              <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
                <div className="w-11 h-11 rounded-[8px] border border-[#2d537e] bg-[#060f1e] flex items-center justify-center shrink-0 overflow-hidden">
                  <img
                    src={getItemIconUrl(activeSelectedSlot.itemId)}
                    alt={activeSelectedDef.name}
                    className="w-8 h-8 pixelated object-contain"
                    style={
                      activeIsFish
                        ? { transform: `scale(${getFishVisualScale(activeSelectedSlot.fishSizeTier)})` }
                        : undefined
                    }
                    referrerPolicy="no-referrer"
                  />
                </div>

                <div className="flex flex-col justify-center gap-0.5 min-w-0 flex-1 overflow-hidden">
                  {/* Line 1: Item Name + Essential Quantity/Rarity Tag (strictly single-line) */}
                  <div className="flex items-center gap-1.5 min-w-0 flex-nowrap overflow-hidden">
                    <span className="text-xs font-bold text-[#ecf6ff] truncate">
                      {activeSelectedDef.name}
                    </span>
                    {!activeIsFish && (activeSelectedDef.stackLimit ?? 1) > 1 && (
                      <span className="text-[10px] font-mono-num font-bold text-[#7dd3fc] shrink-0">
                        ×{formatHudNumber(activeSelectedSlot.qty)}
                      </span>
                    )}
                  </div>

                  {/* Line 2: Category / Tier / Rarity metadata */}
                  <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-[#96b7d8] min-w-0 flex-nowrap overflow-hidden">
                    {activeSelectedDef.rarity && (
                      <span className="text-[#fde68a] shrink-0">{activeSelectedDef.rarity}</span>
                    )}
                    {activeSelectedDef.farmableTier && (
                      <span className="font-mono-num text-[#5eead4] shrink-0">
                        · Tier {activeSelectedDef.farmableTier}
                      </span>
                    )}
                    {activeWardrobeCat && (
                      <span className="text-[#ddd6fe] shrink-0">· {activeWardrobeCat}</span>
                    )}
                    {hasDurability && !activeIsFish && !activeBaitProfile && !activeRodProfile && (
                      <span className="font-mono-num text-[#fde68a] shrink-0">
                        · {activeSelectedSlot.durability ?? activeSelectedSlot.maxDurability}/
                        {activeSelectedSlot.maxDurability} Dur
                      </span>
                    )}
                  </div>

                  {/* Line 3: Compact single-line item telemetry (description text removed so box never overflows) */}
                  {activeIsFish && (() => {
                    const activeFishBadge = getFishSizeBadgeSpec(activeSelectedSlot.fishSizeTier);
                    return (
                      <div className="text-[10px] font-mono-num font-bold text-[#6ee7b7] flex items-center gap-1 min-w-0 flex-nowrap overflow-hidden">
                        <span
                          data-testid="selected-fish-size-badge"
                          className={`px-1 py-0.2 rounded-[2px] border text-[9px] font-bold leading-tight shrink-0 ${activeFishBadge.badgeClass}`}
                        >
                          {activeFishBadge.code}
                        </span>
                        <span className="truncate">
                          {activeFishWeightStr} · D{activeSelectedSlot.caughtDepth ?? activeFishSpecies?.depth ?? 1}
                          {activeFishGemVal !== null ? ` · ${activeFishGemVal}g` : ''}
                        </span>
                      </div>
                    );
                  })()}

                  {activeBaitProfile && (
                    <div className="text-[10px] font-mono-num font-bold text-[#6ee7b7] truncate">
                      Depth {activeBaitProfile.intendedDepth} · Big +
                      {Math.round(activeBaitProfile.bigFishMagnet * 100)}% · Exotic +
                      {Math.round(activeBaitProfile.exoticFilter * 100)}%
                    </div>
                  )}

                  {activeRodProfile && (
                    <div className="text-[10px] font-mono-num font-bold text-[#7dd3fc] truncate">
                      {activeRodHandlingLabel} (Lv {activeRodHandlingLv}/5) · Max D{activeRodProfile.maxDepth}
                      {hasDurability
                        ? ` · ${activeSelectedSlot.durability ?? activeSelectedSlot.maxDurability}/${activeSelectedSlot.maxDurability}`
                        : ''}
                    </div>
                  )}

                  {!hasPrimaryTelemetry && activeSelectedDef.category && (
                    <div className="text-[10px] text-[#7ea6cc] capitalize truncate">
                      {activeSelectedDef.category}
                      {activeSelectedDef.collision === 'platform'
                        ? ' · Platform'
                        : activeSelectedDef.collision === 'solid'
                          ? ' · Solid Block'
                          : ''}
                    </div>
                  )}
                </div>
              </div>

              {/* Slot Actions Rail: Contextual Use/Equip + Drop Item + Admin Delete Slot exclusively inside Inspection Box */}
              <div className="flex flex-col items-end justify-center gap-1 shrink-0">
                {(showUseBtn || showEquipBtn) && (
                  <div className="flex items-center gap-1">
                    {showUseBtn && (
                      <button
                        type="button"
                        data-testid="use-consumable-btn"
                        onClick={() => {
                          onUseConsumable(activeSelectedDef.id);
                          onClose();
                        }}
                        className="pixel-btn pixel-btn-emerald !py-0.5 !px-2 !text-[10px] whitespace-nowrap"
                      >
                        Use
                      </button>
                    )}
                    {showEquipBtn && (
                      <button
                        type="button"
                        data-testid="wardrobe-info-equip-btn"
                        onClick={() => {
                          onEquipWearable(activeSelectedSlot.itemId);
                          if (activeWardrobeCat === 'bait' && !activeIsEquippedInWardrobe) {
                            setWardrobeAssortmentSlot(null);
                          }
                        }}
                        className={`pixel-btn !py-0.5 !px-2 !text-[10px] whitespace-nowrap ${
                          activeIsEquippedInWardrobe ? 'pixel-btn-gold' : 'pixel-btn-primary'
                        }`}
                      >
                        {activeIsEquippedInWardrobe ? 'Unequip' : 'Equip'}
                      </button>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-testid="inventory-drop-item-btn"
                    onClick={() => {
                      onDropInventoryItem?.({
                        itemId: activeSelectedSlot.itemId,
                        qty: activeSelectedSlot.qty,
                        rodInstanceId: activeSelectedSlot.rodInstanceId,
                        fishInstanceId: activeSelectedSlot.fishInstanceId,
                      });
                    }}
                    title={`Drop ${activeSelectedSlot.qty}× ${activeSelectedDef.name} into the world`}
                    className="px-2 py-0.5 rounded-[6px] border text-[10px] font-bold cursor-pointer transition-colors bg-[#113255] hover:bg-[#194675] border-[#38bdf8]/80 text-[#e0f2fe] whitespace-nowrap"
                  >
                    Drop
                  </button>

                  {role === 'admin' && (
                    <button
                      type="button"
                      data-testid="inventory-admin-delete-slot-btn"
                      onClick={() => {
                        onAdminAction({
                          action: 'delete_inventory_slot',
                          itemId: activeSelectedSlot.itemId,
                          rodInstanceId: activeSelectedSlot.rodInstanceId,
                          fishInstanceId: activeSelectedSlot.fishInstanceId,
                        });
                      }}
                      title={`Admin: Delete selected ${activeSelectedDef.name} slot`}
                      className="px-2 py-0.5 rounded-[6px] border text-[10px] font-bold cursor-pointer transition-colors bg-[#5c1111] hover:bg-[#7f1d1d] border-[#f87171]/80 text-[#ffe4e6] whitespace-nowrap"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </>
          );
        })() : (
          <div className="w-full flex items-center justify-center gap-2 text-[11px] text-[#7ea6cc] font-medium select-none">
            <svg
              viewBox="0 0 16 16"
              className="w-4 h-4 pixelated shrink-0 opacity-85"
              shapeRendering="crispEdges"
              aria-hidden="true"
            >
              <rect x="4" y="2" width="6" height="2" fill="#2c5c94" />
              <rect x="2" y="4" width="2" height="6" fill="#2c5c94" />
              <rect x="10" y="4" width="2" height="6" fill="#2c5c94" />
              <rect x="4" y="10" width="6" height="2" fill="#2c5c94" />
              <rect x="4" y="4" width="6" height="6" fill="#0d223d" />
              <rect x="6" y="6" width="2" height="2" fill="#38bdf8" />
              <rect x="6" y="6" width="1" height="1" fill="#e0f2fe" />
              <rect x="10" y="10" width="2" height="2" fill="#5da6e8" />
              <rect x="12" y="12" width="2" height="2" fill="#38bdf8" />
            </svg>
            <span>Select a slot to inspect item details and actions.</span>
          </div>
        )}
      </div>

      {invView === 'backpack' ? (
        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          <div
            data-testid="backpack-grid"
            className="grid grid-cols-5 gap-1.5 content-start"
          >
            {(() => {
              const backpackSlots = inventory.filter(
                (slot) => slot.qty > 0 && isStandardBackpackItem(slot.itemId) && Boolean(getItemDef(slot.itemId))
              );

              return Array.from({ length: effectiveMaxInventorySlots }, (_, slotIdx) => {
                const slot = backpackSlots[slotIdx] ?? null;
                if (!slot) {
                  return (
                    <div
                      key={`empty-slot-${slotIdx}`}
                      data-testid={`backpack-empty-slot-${slotIdx}`}
                      aria-hidden="true"
                      className="alteria-empty-slot h-[58px] sm:h-[64px] w-full"
                    />
                  );
                }
                const def = getItemDef(slot.itemId);
                if (!def) return null;
                const isExactSelectedSlot = Boolean(
                  activeSelectedSlot &&
                    ((slot.fishInstanceId &&
                      activeSelectedSlot.fishInstanceId === slot.fishInstanceId) ||
                      (!slot.fishInstanceId &&
                        activeSelectedSlot.itemId === slot.itemId))
                );
                const isSelected =
                  slot.fishInstanceId || slot.rodInstanceId
                    ? isExactSelectedSlot
                    : isExactSelectedSlot || selectedItemId === slot.itemId;
                const isFish = isFishItem(slot.itemId);
                const isBait = isBaitItem(slot.itemId);
                const isStackable = !isFish && (def.stackLimit ?? 1) > 1;
                const isEquippedBait = isBait && rodEquippedInHand && equipped.bait === slot.itemId;
                const fishSpecies = isFish
                  ? getFishSpeciesProfile(slot.itemId, gameConfig.fishing?.system)
                  : null;
                const fishWeightStr = isFish
                  ? formatFishWeight(slot.fishWeightGrams ?? fishSpecies?.minWeightGrams ?? 500)
                  : null;
                const fishSizeBadge = isFish ? getFishSizeBadgeSpec(slot.fishSizeTier) : null;
                const fishScale = isFish ? getFishVisualScale(slot.fishSizeTier) : 1;
                return (
                  <button
                    key={slot.fishInstanceId ?? slot.rodInstanceId ?? `${slot.itemId}-${slotIdx}`}
                    type="button"
                    data-testid={
                      slot.fishInstanceId
                        ? `backpack-fish-${slot.fishInstanceId}`
                        : `backpack-slot-${slot.itemId}`
                    }
                    aria-label={def.name}
                    onClick={() => {
                      setSelectedInvSlotKey({
                        itemId: slot.itemId,
                        rodInstanceId: slot.rodInstanceId,
                        fishInstanceId: slot.fishInstanceId,
                      });
                      if (!isWearableHandTool(slot.itemId)) {
                        onSelectItem(slot.itemId);
                        const targetIdx =
                          assignSlot >= 1 && assignSlot < hotbarItemIds.length ? assignSlot : 1;
                        onAssignHotbar(targetIdx, slot.itemId);
                      }
                    }}
                    className={`relative h-[58px] sm:h-[64px] w-full min-w-0 rounded-[8px] border flex items-center justify-center p-1.5 cursor-pointer transition-colors overflow-hidden ${
                      isEquippedBait
                        ? 'bg-[#0b2e2e] border-[#34d399]'
                        : isSelected
                          ? 'bg-[#0c3559] border-[#38bdf8] shadow-[0_0_10px_rgba(56,189,248,0.28)]'
                          : 'bg-[#091529]/90 border-[#284a70] hover:border-[#38bdf8]'
                    }`}
                  >
                    <img
                      src={getItemIconUrl(slot.itemId)}
                      alt={def.name}
                      className="w-8 h-8 sm:w-9 sm:h-9 object-contain pixelated shrink-0"
                      style={isFish ? { transform: `scale(${fishScale})` } : undefined}
                      referrerPolicy="no-referrer"
                    />
                    {isFish && fishWeightStr && fishSizeBadge && (
                      <span
                        data-testid={`fish-slot-weight-${slot.fishInstanceId ?? slot.itemId}`}
                        className="absolute bottom-0.5 inset-x-0.5 flex items-center justify-center gap-0.5 px-0.5 rounded-[2px] bg-[#040c18]/88 text-[8px] font-mono-num font-bold leading-tight"
                      >
                        <span
                          data-testid={`fish-slot-size-${slot.fishInstanceId ?? slot.itemId}`}
                          className={`px-0.5 rounded-[2px] border text-[7px] font-bold leading-none ${fishSizeBadge.badgeClass}`}
                        >
                          {fishSizeBadge.code}
                        </span>
                        <span className="text-[#6ee7b7] truncate">{fishWeightStr}</span>
                      </span>
                    )}
                    {isStackable && (
                      <span
                        data-testid={`backpack-slot-qty-${slot.itemId}`}
                        className="absolute bottom-0.5 right-1 px-1 rounded-[3px] bg-[#040c18]/88 text-[9px] font-mono-num font-bold text-[#ecf6ff] leading-tight"
                      >
                        {formatHudNumber(slot.qty)}
                      </span>
                    )}
                  </button>
                );
              });
            })()}
          </div>
        </div>
      ) : (
        <div data-testid="wardrobe-panel" className="flex-1 min-h-0 flex flex-col gap-2 overflow-y-auto pr-1">
          {/* Player Worn Set View: Live Preview + Tap-to-Unequip Worn Slots + Clickable Empty Bait Assortment Slot */}
          <WardrobeWornSetView
            equipped={equipped}
            activeAssortmentSlot={activeAssortment}
            onSelectEmptySlot={(slotKey) => {
              if (slotKey === 'bait') {
                setWardrobeAssortmentSlot((cur) => (cur === 'bait' ? null : 'bait'));
                setSelectedInvSlotKey(null);
              }
            }}
            onUnequipSlot={(slotKey, itemId) => {
              onEquipWearable(itemId);
              if (slotKey === 'hand') {
                setWardrobeAssortmentSlot(null);
              }
            }}
          />

          <div className="hud-subpanel flex items-center justify-between gap-2 text-[10px] text-[#cbdcf0] px-2 py-1">
            <span>
              {activeAssortment === 'bait'
                ? 'Acceptable Baits Assortment · Select a Bait & click Equip'
                : 'Wardrobe · Select item & click Equip · Tap worn slot to unequip'}
            </span>
            {activeAssortment === 'bait' && (
              <button
                type="button"
                data-testid="wardrobe-assortment-back-btn"
                onClick={() => {
                  setWardrobeAssortmentSlot(null);
                  setSelectedInvSlotKey(null);
                }}
                className="px-1.5 py-0.5 rounded-[5px] border border-[#38bdf8]/70 bg-[#0b2748] hover:bg-[#133b68] text-[9px] font-bold text-[#bae6fd] cursor-pointer shrink-0"
              >
                Back
              </button>
            )}
          </div>

          {/* Labelled Wardrobe Grid (or Acceptable Bait Assortment Grid when empty Bait slot is clicked) */}
          <div
            data-testid={activeAssortment === 'bait' ? 'wardrobe-bait-assortment-grid' : 'wardrobe-grid'}
            className="grid grid-cols-4 sm:grid-cols-5 gap-1.5 content-start"
          >
            {(() => {
              const filteredWardrobe = inventory.filter((slot) => {
                if (slot.qty <= 0) return false;
                if (!getItemDef(slot.itemId)) return false;
                if (activeAssortment === 'bait') {
                  return isBaitItem(slot.itemId);
                }
                return isWardrobeItem(slot.itemId);
              });

              if (activeAssortment === 'bait' && filteredWardrobe.length === 0) {
                return (
                  <div className="col-span-4 sm:col-span-5 py-4 text-center text-[11px] text-[#96b7d8]">
                    No Baits or Lures in inventory. Buy Bait in the Gem Store or Farm!
                  </div>
                );
              }

              // Count duplicates so two or more items of the same kind receive distinct #1, #2 labels
              const itemTotals = new Map<number, number>();
              for (const s of filteredWardrobe) {
                itemTotals.set(s.itemId, (itemTotals.get(s.itemId) ?? 0) + 1);
              }
              const itemSeen = new Map<number, number>();

              const totalWardrobeGridSlots =
                activeAssortment === 'bait'
                  ? Math.max(10, filteredWardrobe.length)
                  : Math.max(MAX_WARDROBE_SLOTS, filteredWardrobe.length);

              return Array.from({ length: totalWardrobeGridSlots }, (_, slotIdx) => {
                const slot = filteredWardrobe[slotIdx] ?? null;
                if (!slot) {
                  return (
                    <div
                      key={`wardrobe-empty-slot-${slotIdx}`}
                      data-testid={`wardrobe-empty-slot-${slotIdx}`}
                      aria-hidden="true"
                      className="alteria-empty-slot h-[78px] sm:h-[82px] w-full"
                    />
                  );
                }
                const def = getItemDef(slot.itemId);
                if (!def) return null;
                const dupTotal = itemTotals.get(slot.itemId) ?? 1;
                const dupIndex = (itemSeen.get(slot.itemId) ?? 0) + 1;
                itemSeen.set(slot.itemId, dupIndex);

                const slotCategory = getWardrobeSlotForItem(slot.itemId);
                const isEquippedWearable = Boolean(
                  slotCategory && equipped[slotCategory] === slot.itemId
                );
                const isSelectedWardrobeSlot = Boolean(
                  activeSelectedSlot &&
                    ((slot.rodInstanceId &&
                      activeSelectedSlot.rodInstanceId === slot.rodInstanceId) ||
                      (!slot.rodInstanceId &&
                        activeSelectedSlot.itemId === slot.itemId))
                );
                const isStackable = (def.stackLimit ?? 1) > 1;
                const isRod = isFishingRodItem(slot.itemId);
                const rodHandlingLv = isRod
                  ? clampRodHandlingQuality(slot.rodHandlingQuality ?? 1)
                  : null;
                const itemDisplayLabel = dupTotal > 1 ? `${def.name} #${dupIndex}` : def.name;
                return (
                  <button
                    key={slot.rodInstanceId ?? `${slot.itemId}-${slotIdx}`}
                    type="button"
                    data-testid={`wardrobe-slot-${slot.itemId}${dupTotal > 1 ? `-${dupIndex}` : ''}`}
                    aria-label={itemDisplayLabel}
                    title={
                      isRod && rodHandlingLv
                        ? `${itemDisplayLabel} (Handling Lv ${rodHandlingLv}/5)`
                        : itemDisplayLabel
                    }
                    onClick={() => {
                      // Select-only in Wardrobe & Assortment: user explicitly clicks Equip in the top info panel
                      setSelectedInvSlotKey({
                        itemId: slot.itemId,
                        rodInstanceId: slot.rodInstanceId,
                        fishInstanceId: slot.fishInstanceId,
                      });
                    }}
                    className={`relative h-[78px] sm:h-[82px] w-full min-w-0 rounded-[8px] border flex flex-col items-center justify-between px-1 py-1.5 cursor-pointer transition-colors overflow-hidden ${
                      isSelectedWardrobeSlot
                        ? 'bg-[#0c3559] border-[#38bdf8] shadow-[0_0_10px_rgba(56,189,248,0.28)]'
                        : isEquippedWearable
                          ? 'bg-[#052e16]/85 border-[#34d399]'
                          : 'bg-[#091529]/90 border-[#284a70] hover:border-[#38bdf8]'
                    }`}
                  >
                    {dupTotal > 1 && (
                      <span
                        data-testid={`wardrobe-dup-badge-${slot.itemId}-${dupIndex}`}
                        className="absolute top-0.5 left-0.5 px-1 rounded-[3px] bg-[#040c18]/90 border border-[#38bdf8]/65 text-[8px] font-mono-num font-bold text-[#7dd3fc] leading-tight"
                      >
                        #{dupIndex}
                      </span>
                    )}
                    {isRod && rodHandlingLv && (
                      <span className="absolute top-0.5 right-0.5 px-1 rounded-[3px] bg-[#040c18]/90 border border-[#f5b942]/65 text-[8px] font-mono-num font-bold text-[#fde68a] leading-tight">
                        Lv{rodHandlingLv}
                      </span>
                    )}
                    {!isRod && isStackable && (
                      <span className="absolute top-0.5 right-0.5 px-1 rounded-[3px] bg-[#040c18]/90 text-[8px] font-mono-num font-bold text-[#ecf6ff] leading-tight">
                        ×{formatHudNumber(slot.qty)}
                      </span>
                    )}
                    <div className="flex-1 flex items-center justify-center min-h-0">
                      <img
                        src={getItemIconUrl(slot.itemId)}
                        alt={itemDisplayLabel}
                        className="w-8 h-8 sm:w-9 sm:h-9 object-contain pixelated shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <span
                      data-testid={`wardrobe-item-label-${slot.itemId}${dupTotal > 1 ? `-${dupIndex}` : ''}`}
                      className="w-full text-center text-[8.5px] font-bold text-[#dceeff] leading-[1.1] line-clamp-2 break-words"
                    >
                      {itemDisplayLabel}
                    </span>
                  </button>
                );
              });
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
