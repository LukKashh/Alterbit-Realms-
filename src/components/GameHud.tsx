import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  Backpack,
  Compass,
  Eye,
  Menu,
  MessageSquare,
  Paintbrush,
  Shield,
  Shirt,
  Sparkles,
  Timer,
  Trash2,
  Wallet,
  ZoomIn,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  CROP_SPECS,
  GEM_STORE_LISTINGS,
  getItemDef,
  getMatteragenBranch,
  getEffectiveMatteragenIntervalMs,
  isCropItem,
  isShifterOrbItem,
  ITEM_IDS,
  MATTERAGEN_UPGRADE_COSTS,
  type PlayerStatKey,
  type StoreSection,
} from '../game/catalog.ts';
import {
  clampMaxInventorySlots,
  getNextInventoryUpgradeCost,
  INVENTORY_UPGRADE_STEP,
  MAX_INVENTORY_SLOTS,
  MAX_UPGRADED_INVENTORY_SLOTS,
  MAX_WARDROBE_SLOTS,
} from '../game/constants.ts';
import {
  clampZoomMultiplier,
  DEFAULT_ZOOM_MULTIPLIER,
  MAX_ZOOM_MULTIPLIER,
  MIN_ZOOM_MULTIPLIER,
  useViewportOrientation,
  type DeviceOrientation,
} from '../game/orientation.ts';
import { getItemIconUrl, type EquippedWearables } from '../game/pixelArt.ts';
import { preloadEnhancedGeneratorSprites } from '../game/generatorSprites.ts';
import { subscribeTextureUpdates } from '../game/textureOverrides.ts';
import {
  countStandardBackpackSlots,
  countWardrobeSlots,
  FISH_ARCHIVE_UPGRADE_MIN_LEVEL,
  FISH_ARCHIVE_UPGRADE_PIXOBYTES_COST,
  getWardrobeSlotForItem,
  isFishingRodItem,
  isStandardBackpackItem,
  isWardrobeItem,
  isWearableHandTool,
  masteryXpForNextLevel,
  VAULTBOX_UPGRADE_DIGIBITS_COST,
  VAULTBOX_UPGRADE_MIN_LEVEL,
  worldXpForNextLevel,
  xpForNextLevel,
} from '../game/rules.ts';
import { isOpeningFrameTickLocked, openingFrameTick } from '../game/openingFrameTick.ts';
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
  type FishingMinigameSnapshot,
} from '../game/fishing.ts';
import {
  FishingMinigameHud,
  type CaughtFishSummary,
} from './hud/FishingMinigameHud.tsx';
import type {
  ActiveBuff,
  ChatMessage,
  ExchangeSnapshot,
  FriendEntry,
  FriendRequestEntry,
  InventorySlot,
  PublicPlayerProfile,
  UserRole,
  WorldSummary,
} from '../game/network.ts';
import type { GameConfig } from '../game/config.ts';
import type { SmartContextAction, TileInspectInfo } from '../game/engine.ts';
import { NEXUS_DOOR_DESTINATIONS } from '../game/worldGen.ts';
import { formatHudNumber } from '../game/format.ts';
import type { AdminActionPayload } from './AdminPanel.tsx';
import type { WorldEntitiesSnapshot } from './AdminEntityPanel.tsx';
import { DigiBitsIcon } from './DigiBitsIcon.tsx';
import { PixobyteIcon } from './PixobyteIcon.tsx';
import { RedGemIcon } from './RedGemIcon.tsx';
import { AnimatedCurrencyValue } from './AnimatedCurrencyValue.tsx';
import { WindowCloseButton } from './WindowCloseButton.tsx';
import { ChatDrawer } from './hud/ChatDrawer.tsx';
import { DisplayBlockModal } from './hud/DisplayBlockModal.tsx';
import { FishArchiveModal } from './hud/FishArchiveModal.tsx';
import { GuestbookModal } from './hud/GuestbookModal.tsx';
import { PauseMenuModal } from './hud/PauseMenuModal.tsx';
import { ScenicModulatorModal } from './hud/ScenicModulatorModal.tsx';
import { WardrobeWornSetView } from './hud/WardrobeWornSetView.tsx';
import type { SystemLogEntry } from '../App.tsx';

const AdminPanel = lazy(() =>
  import('./AdminPanel.tsx').then((m) => ({ default: m.AdminPanel }))
);
const BytomergeTerminalModal = lazy(() =>
  import('./BytomergeTerminalModal.tsx').then((m) => ({ default: m.BytomergeTerminalModal }))
);
const ExchangeModal = lazy(() =>
  import('./ExchangeModal.tsx').then((m) => ({ default: m.ExchangeModal }))
);
const AtmPanel = lazy(() =>
  import('./MachinePanels.tsx').then((m) => ({ default: m.AtmPanel }))
);
const BfgPanel = lazy(() =>
  import('./MachinePanels.tsx').then((m) => ({ default: m.BfgPanel }))
);
const FurnacePanel = lazy(() =>
  import('./MachinePanels.tsx').then((m) => ({ default: m.FurnacePanel }))
);
const VaultboxPanel = lazy(() =>
  import('./MachinePanels.tsx').then((m) => ({ default: m.VaultboxPanel }))
);

const HudLazyFallback: React.FC<{ label?: string }> = ({ label = 'Loading...' }) => (
  <div className="pixel-box px-4 py-2.5 text-xs font-pixel text-[#96b7d8] text-center">
    {label}
  </div>
);

interface GameHudProps {
  mode: 'playing' | 'paused';
  playerId: string;
  playerName: string;
  role: UserRole;
  gameConfig: GameConfig;
  onUpdateGameConfig: (cfg: GameConfig) => void;
  onAdminAction: (opts: AdminActionPayload) => void;
  adminWorldEdit?: boolean;
  adminBrushItemId?: number | null;
  onToggleAdminWorldEdit?: (enabled: boolean, brushItemId?: number | null) => void;
  worldName: string;
  ownedWorldName?: string | null;
  worldOwner: string | null;
  worldOwnerId?: string | null;
  worldXp?: number;
  worldLevel?: number;
  worldCoreTokens?: number;
  worldHasFurnaceExpansion?: boolean;
  worldHasVaultboxExpansion?: boolean;
  worldHasFishArchiveExpansion?: boolean;
  vaultboxPlacementActive?: boolean;
  fishArchivePlacementActive?: boolean;
  playerCount: number;
  coords: { tx: number; ty: number };
  gems: number;
  alterbits?: number;
  pixobytes?: number;
  xp: number;
  level: number;
  cropMasteryXp?: number;
  cropMasteryLevel?: number;
  farmablockMasteryXp?: number;
  farmablockMasteryLevel?: number;
  publicProfile?: PublicPlayerProfile | null;
  onDismissPublicProfile?: () => void;
  inventory: InventorySlot[];
  equipped: EquippedWearables;
  stats: Record<PlayerStatKey, number>;
  claimedAchievements: string[];
  friends: FriendEntry[];
  incomingRequests: FriendRequestEntry[];
  favoriteWorlds: string[];
  recentWorlds: string[];
  hotbarItemIds: number[];
  selectedItemId: number;
  onSelectItem: (itemId: number) => void;
  onTapPrimarySlot?: () => void;
  onAssignHotbar: (slotIndex: number, itemId: number) => void;
  muted: boolean;
  onToggleMute: () => void;
  touchEnabled: boolean;
  onToggleTouch: () => void;
  onTouchMove: (dir: 'left' | 'right' | 'down', active: boolean) => void;
  onTouchJump: (active: boolean) => void;
  onTouchPunch: (active: boolean) => void;
  onTouchPunchStick: (active: boolean, dx: number, dy: number) => void;
  onPause: () => void;
  onResume: () => void;
  onRespawn?: () => void;
  onReturnToHub: () => void;
  onLeaveWorld: () => void;
  worlds: WorldSummary[];
  onRefreshWorlds: () => void;
  onJoinWorld: (name: string) => void;
  onCreateWorld: (name: string, terraBlast: boolean) => void;
  onToggleFavoriteWorld?: (worldName: string) => void;
  chatMessages: ChatMessage[];
  onSendChat: (text: string) => void;
  onChatTyping?: (isTyping: boolean) => void;
  systemLogs?: SystemLogEntry[];
  onClearSystemLogs?: () => void;
  onSpliceSeeds?: (seedA: number, seedB: number) => void;
  onBuyGemStore: (listingId: string) => void;
  onEquipWearable: (itemId: number) => void;
  onClaimAchievement: (achievementId: string) => void;
  onFriendAction: (
    action: 'send_request' | 'accept' | 'decline' | 'remove',
    targetNameOrId: string
  ) => void;
  onConfigureLock: (
    tx: number,
    ty: number,
    opts: {
      addEditorName?: string;
      removeEditorId?: string;
      permissionTargetId?: string;
      permissions?: Partial<import('../game/shareLocks.ts').ShareLockPermissions>;
    }
  ) => void;
  onConfigureVending: (
    tx: number,
    ty: number,
    opts: {
      action: 'stock' | 'withdraw';
      stockItemId?: number;
      stockQty?: number;
      priceItemId?: number;
      priceQty?: number;
    }
  ) => void;
  onBuyVending: (tx: number, ty: number, units: number) => void;
  onConfigureSign: (tx: number, ty: number, text: string) => void;
  inspectInfo: TileInspectInfo | null;
  onDismissInspect: () => void;
  toastMessage: string | null;
  connected: boolean;
  onReconnectNow?: () => void;
  worldKind?: 'standard' | 'mine_shaft';
  mineExpiresAt?: number | null;
  activeBuffs: ActiveBuff[];
  unclaimedWl: number;
  exchange: ExchangeSnapshot;
  fishingSnapshot: FishingMinigameSnapshot;
  selectedBaitId: number | null;
  onSelectBait: (baitItemId: number) => void;
  onFishingInputLeft: (pressed: boolean) => void;
  onFishingInputRight: (pressed: boolean) => void;
  onFishingSteerAxis?: (axis: number | null) => void;
  onFishingActionPress: () => void;
  onFishingCancelWaiting: () => void;
  onSubscribeFishingFrame?: (listener: (snap: FishingMinigameSnapshot) => void) => () => void;
  caughtFishSummary?: CaughtFishSummary | null;
  onDismissCaughtFish?: () => void;
  onExitMineShaft: () => void;
  onUseConsumable: (itemId: number) => void;
  onConfigureFurnace: (
    tx: number,
    ty: number,
    opts: { action: 'craft' | 'collect' | 'repair'; recipeId?: string; toolItemId?: number }
  ) => void;
  onConfigureBfg: (tx: number, ty: number, opts: { action: 'toggle' | 'withdraw' }) => void;
  onExchangeAction: (opts: {
    action: 'list' | 'post' | 'buy' | 'cancel' | 'claim_wl';
    itemId?: number;
    bundleSize?: number;
    bundles?: number;
    priceWl?: number;
    listingId?: string;
  }) => void;
  onUpgradeMatteragen?: (tx: number, ty: number) => void;
  onClaimMatteragen?: (tx: number, ty: number) => void;
  onUnlockWorldCoreFurnace?: () => void;
  onStartWorldCoreVaultboxPlacement?: () => void;
  onCancelWorldCoreVaultboxPlacement?: () => void;
  onStartWorldCoreFishArchivePlacement?: () => void;
  onCancelWorldCoreFishArchivePlacement?: () => void;
  onEnterMyWorld?: () => void;
  onConfigureDisplayBlock?: (
    tx: number,
    ty: number,
    opts: {
      action: 'store' | 'withdraw';
      itemId?: number;
      invIndex?: number;
      rodInstanceId?: string;
      fishInstanceId?: string;
    }
  ) => void;
  onConfigureGuestbook?: (
    tx: number,
    ty: number,
    opts: {
      action: 'post' | 'edit_title' | 'delete_entry' | 'wipe';
      message?: string;
      title?: string;
      entryId?: string;
    }
  ) => void;
  onConfigureFishArchive?: (
    tx: number,
    ty: number,
    opts: {
      action: 'deposit' | 'deposit_all' | 'withdraw';
      itemId?: number;
      invIndex?: number;
      fishInstanceId?: string;
    }
  ) => void;
  onTrashInventoryItem?: (opts: {
    itemId: number;
    qty?: number;
    rodInstanceId?: string;
    fishInstanceId?: string;
  }) => void;
  onDropInventoryItem?: (opts: {
    itemId: number;
    qty?: number;
    rodInstanceId?: string;
    fishInstanceId?: string;
  }) => void;
  maxInventorySlots?: number;
  onUpgradeInventorySlots?: () => void;
  onConfigureVaultbox?: (
    tx: number,
    ty: number,
    opts: {
      action: 'deposit' | 'withdraw';
      itemId?: number;
      qty?: number;
      slotIndex?: number;
      invIndex?: number;
      rodInstanceId?: string;
      fishInstanceId?: string;
    }
  ) => void;
  hasClaimedStarterLootbox?: boolean;
  onVendorAction?: (opts: {
    action:
      | 'reclaim_hoe'
      | 'buy_hoe'
      | 'buy_seed'
      | 'sell_crop'
      | 'sell_all_crops'
      | 'sell_cart'
      | 'buy_pixobyte';
    itemId?: number;
    qty?: number;
    currency?: 'gems' | 'alterbits' | 'digibits';
    cart?: Array<{ itemId: number; qty: number }>;
  }) => void;
  onConfigureDoor?: (tx: number, ty: number, targetX: number, targetY: number, label?: string) => void;
  onUseDoor?: (tx: number, ty: number) => void;
  onNexusTeleport?: (targetX: number, targetY: number, label?: string) => void;
  entitiesSnapshot?: WorldEntitiesSnapshot | null;
  onRefreshEntities?: () => void;
  onTeleportEntity?: (opts: {
    entityKind: 'player' | 'npc';
    entityId: string;
    targetTx?: number;
    targetTy?: number;
    summon?: boolean;
  }) => void;
  orientation?: DeviceOrientation;
  zoomMultiplier?: number;
  onChangeZoomMultiplier?: (multiplier: number) => void;
  contextAction?: SmartContextAction | null;
  onTriggerContextAction?: () => void;
  showGhostPreview?: boolean;
  showReachRing?: boolean;
  onToggleGhostPreview?: () => void;
  onToggleReachRing?: () => void;
  onApplyShifterOrb?: (tx: number, ty: number, orbItemId: number) => void;
}

type ActivePanel =
  | 'none'
  | 'backpack'
  | 'chat'
  | 'store'
  | 'profile'
  | 'exchange'
  | 'admin';

interface PunchJoystickProps {
  selectedItemId: number;
  isPortrait: boolean;
  onChange: (active: boolean, dx: number, dy: number) => void;
}

const PunchJoystick: React.FC<PunchJoystickProps> = ({ selectedItemId, isPortrait, onChange }) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobElRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [active, setActive] = useState(false);

  const setKnobTransform = (x: number, y: number) => {
    if (knobElRef.current) {
      knobElRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
  };

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const maxOffset = Math.max(14, Math.round(rect.width * 0.25));
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const rawX = clientX - cx;
    const rawY = clientY - cy;
    const dist = Math.hypot(rawX, rawY);
    const radius = Math.max(18, rect.width * 0.36);
    const clampedDist = Math.min(dist, radius);
    const scale = dist > 0.001 ? clampedDist / dist : 0;
    const normX = (rawX * scale) / radius;
    const normY = (rawY * scale) / radius;
    setKnobTransform(normX * maxOffset, normY * maxOffset);
    onChange(true, normX, normY);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setActive(false);
    setKnobTransform(0, 0);
    onChange(false, 0, 0);
  };

  return (
    <div
      ref={baseRef}
      data-testid="punch-joystick"
      role="slider"
      aria-label="Punch Joystick"
      aria-valuetext={active ? 'Active' : 'Idle'}
      onPointerDown={(e) => {
        if (pointerIdRef.current !== null) return;
        pointerIdRef.current = e.pointerId;
        setActive(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore synthetic pointer capture failure
        }
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        resetStick();
      }}
      onPointerCancel={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        resetStick();
      }}
      className={`relative ${
        isPortrait ? 'w-14 h-14' : 'w-[68px] h-[68px]'
      } rounded-[12px] border-[2px] flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing backdrop-blur-[8px] shadow-[0_4px_14px_rgba(3,7,18,0.45)] transition-colors ${
        active
          ? 'bg-[#0ea5e9]/[0.28] border-[#38bdf8]'
          : 'bg-[#0a162b]/[0.72] border-[#38bdf8]/60'
      }`}
    >
      {/* Directional ring crosshair guides */}
      <div className="pointer-events-none absolute inset-2 rounded-[9px] border border-dashed border-[#38bdf8]/40" />
      <span className="pointer-events-none absolute top-1 text-[8px] font-bold text-[#7dd3fc] leading-none">▲</span>
      <span className="pointer-events-none absolute bottom-1 text-[8px] font-bold text-[#7dd3fc] leading-none">▼</span>
      <span className="pointer-events-none absolute left-1.5 text-[8px] font-bold text-[#7dd3fc] leading-none">◀</span>
      <span className="pointer-events-none absolute right-1.5 text-[8px] font-bold text-[#7dd3fc] leading-none">▶</span>

      {/* Movable thumb knob */}
      <div
        ref={knobElRef}
        className={`pointer-events-none ${
          isPortrait ? 'w-8 h-8' : 'w-10 h-10'
        } rounded-xl border-2 flex flex-col items-center justify-center shadow-[0_2px_8px_rgba(2,132,199,0.5)] will-change-transform ${
          active
            ? 'bg-[#0ea5e9] border-[#e0f2fe]'
            : 'bg-[#0369a1] border-[#38bdf8]/80'
        }`}
        style={{
          transform: 'translate3d(0px, 0px, 0)',
        }}
      >
        <img
          src={getItemIconUrl(selectedItemId)}
          alt="Action"
          className={`${isPortrait ? 'w-4 h-4' : 'w-5 h-5'} pixelated`}
          referrerPolicy="no-referrer"
        />
        <span
          className={`${
            isPortrait ? 'text-[7px]' : 'text-[8px]'
          } font-bold uppercase tracking-wider text-[#fff2ec] leading-none mt-0.5`}
        >
          {selectedItemId === ITEM_IDS.FIST
            ? 'Punch'
            : selectedItemId === ITEM_IDS.WRENCH
              ? 'Use'
              : getItemDef(selectedItemId)?.toolKind === 'hoe'
                ? 'Plow'
                : getItemDef(selectedItemId)?.toolKind === 'rod'
                  ? 'Fish'
                  : getItemDef(selectedItemId)?.toolKind === 'pickaxe'
                    ? 'Mine'
                    : getItemDef(selectedItemId)?.category === 'consumable'
                      ? 'Use'
                      : 'Place'}
        </span>
      </div>
    </div>
  );
};

const RoleBadgeIcon: React.FC<{
  kind: 'admin' | 'owner' | 'guest';
  className?: string;
}> = ({ kind, className = 'w-4 h-4 shrink-0' }) => {
  if (kind === 'admin') {
    return (
      <svg
        viewBox="0 0 20 20"
        className={className}
        aria-label="Administrator"
      >
        <circle cx="10" cy="10" r="8.5" fill="#2a0f18" stroke="#ff9f1c" strokeWidth="2" />
        <rect x="5" y="11" width="10" height="2.2" fill="#fde047" />
        <rect x="5" y="7" width="2.2" height="4.5" fill="#fde047" />
        <rect x="8.9" y="5.8" width="2.2" height="5.6" fill="#fde047" />
        <rect x="12.8" y="7" width="2.2" height="4.5" fill="#fde047" />
        <rect x="6.8" y="9" width="6.4" height="2.2" fill="#fde047" />
        <rect x="9.1" y="9.1" width="1.8" height="1.8" fill="#38e8d8" />
      </svg>
    );
  }
  if (kind === 'owner') {
    return (
      <svg viewBox="0 0 18 18" className={className} aria-label="World Owner">
        <circle cx="9" cy="9" r="7.5" fill="#132336" stroke="#facc15" strokeWidth="1.8" />
        <rect x="5" y="9.5" width="8" height="2.2" fill="#fde047" />
        <rect x="5" y="6.8" width="2" height="2.8" fill="#fde047" />
        <rect x="8" y="6.2" width="2" height="3.4" fill="#fde047" />
        <rect x="11" y="6.8" width="2" height="2.8" fill="#fde047" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 18 18" className={className} aria-label="Explorer">
      <circle cx="9" cy="9" r="7.5" fill="#132336" stroke="#94a3b8" strokeWidth="1.8" />
      <polygon points="9,5.3 12.7,9 9,12.7 5.3,9" fill="#cbd5e1" />
    </svg>
  );
};

const PixelArrowIcon: React.FC<{
  direction: 'left' | 'right' | 'up';
  className?: string;
}> = ({ direction, className = 'w-8 h-8' }) => {
  if (direction === 'up') {
    return (
      <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
        <rect x="7" y="2" width="2" height="2" fill="currentColor" />
        <rect x="5" y="4" width="6" height="2" fill="currentColor" />
        <rect x="3" y="6" width="10" height="2" fill="currentColor" />
        <rect x="2" y="8" width="12" height="2" fill="currentColor" />
        <rect x="6" y="10" width="4" height="4" fill="currentColor" />
      </svg>
    );
  }
  if (direction === 'left') {
    return (
      <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
        <rect x="2" y="7" width="2" height="2" fill="currentColor" />
        <rect x="4" y="5" width="2" height="6" fill="currentColor" />
        <rect x="6" y="3" width="2" height="10" fill="currentColor" />
        <rect x="8" y="2" width="2" height="12" fill="currentColor" />
        <rect x="10" y="6" width="4" height="4" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="12" y="7" width="2" height="2" fill="currentColor" />
      <rect x="10" y="5" width="2" height="6" fill="currentColor" />
      <rect x="8" y="3" width="2" height="10" fill="currentColor" />
      <rect x="6" y="2" width="2" height="12" fill="currentColor" />
      <rect x="2" y="6" width="4" height="4" fill="currentColor" />
    </svg>
  );
};

export const GameHud: React.FC<GameHudProps> = ({
  mode,
  playerId,
  playerName,
  role,
  gameConfig,
  onUpdateGameConfig,
  onAdminAction,
  adminWorldEdit = false,
  adminBrushItemId = null,
  onToggleAdminWorldEdit,
  worldName,
  ownedWorldName = null,
  worldOwner,
  worldOwnerId = null,
  worldXp = 0,
  worldLevel = 1,
  worldCoreTokens = 0,
  worldHasFurnaceExpansion = false,
  worldHasVaultboxExpansion = false,
  worldHasFishArchiveExpansion = false,
  vaultboxPlacementActive = false,
  fishArchivePlacementActive = false,
  playerCount,
  coords,
  gems,
  alterbits = 0,
  pixobytes = 0,
  xp,
  level,
  cropMasteryXp = 0,
  cropMasteryLevel = 1,
  farmablockMasteryXp = 0,
  farmablockMasteryLevel = 1,
  publicProfile = null,
  onDismissPublicProfile,
  inventory,
  equipped,
  stats,
  claimedAchievements,
  friends,
  incomingRequests,
  favoriteWorlds: _favoriteWorlds,
  recentWorlds: _recentWorlds,
  hotbarItemIds,
  selectedItemId,
  onSelectItem,
  onTapPrimarySlot,
  onAssignHotbar,
  muted,
  onToggleMute,
  touchEnabled,
  onToggleTouch,
  onTouchMove,
  onTouchJump,
  onTouchPunch: _onTouchPunch,
  onTouchPunchStick,
  onPause,
  onResume,
  onRespawn,
  onReturnToHub,
  onLeaveWorld,
  worlds,
  onRefreshWorlds,
  onJoinWorld,
  onCreateWorld,
  onToggleFavoriteWorld: _onToggleFavoriteWorld,
  chatMessages,
  onSendChat,
  onChatTyping,
  systemLogs = [],
  onClearSystemLogs,
  onSpliceSeeds: _onSpliceSeeds,
  onBuyGemStore,
  onEquipWearable,
  onClaimAchievement,
  onFriendAction,
  onConfigureLock,
  onConfigureVending,
  onBuyVending,
  onConfigureSign,
  inspectInfo,
  onDismissInspect,
  toastMessage,
  connected,
  onReconnectNow,
  worldKind = 'standard',
  mineExpiresAt = null,
  activeBuffs,
  unclaimedWl,
  exchange,
  fishingSnapshot,
  selectedBaitId,
  onSelectBait,
  onFishingInputLeft,
  onFishingInputRight,
  onFishingSteerAxis,
  onFishingActionPress,
  onFishingCancelWaiting,
  onSubscribeFishingFrame,
  caughtFishSummary = null,
  onDismissCaughtFish,
  onExitMineShaft,
  onUseConsumable,
  onConfigureFurnace,
  onConfigureBfg,
  onExchangeAction,
  onUpgradeMatteragen,
  onClaimMatteragen,
  onUnlockWorldCoreFurnace,
  onStartWorldCoreVaultboxPlacement,
  onCancelWorldCoreVaultboxPlacement,
  onStartWorldCoreFishArchivePlacement,
  onCancelWorldCoreFishArchivePlacement,
  onEnterMyWorld,
  onConfigureDisplayBlock,
  onConfigureGuestbook,
  onConfigureFishArchive,
  onTrashInventoryItem: _onTrashInventoryItem,
  onDropInventoryItem,
  maxInventorySlots = MAX_INVENTORY_SLOTS,
  onUpgradeInventorySlots,
  onConfigureVaultbox,
  hasClaimedStarterLootbox: _hasClaimedStarterLootbox = false,
  onVendorAction,
  onConfigureDoor,
  onUseDoor,
  onNexusTeleport,
  entitiesSnapshot = null,
  onRefreshEntities,
  onTeleportEntity,
  orientation,
  zoomMultiplier = DEFAULT_ZOOM_MULTIPLIER,
  onChangeZoomMultiplier,
  contextAction: _contextAction = null,
  onTriggerContextAction: _onTriggerContextAction,
  showGhostPreview = true,
  showReachRing = true,
  onToggleGhostPreview,
  onToggleReachRing,
  onApplyShifterOrb,
}) => {
  void _hasClaimedStarterLootbox;
  void _favoriteWorlds;
  void _recentWorlds;
  void _onToggleFavoriteWorld;
  void _onTrashInventoryItem;
  void _contextAction;
  void _onTriggerContextAction;
  const trackedOrientation = useViewportOrientation();
  const activeOrientation: DeviceOrientation = orientation ?? trackedOrientation;
  const isPortrait = activeOrientation === 'portrait';
  const isFishingActive = fishingSnapshot.phase !== 'IDLE_READY';
  const [activePanel, setActivePanel] = useState<ActivePanel>('none');

  // Release any held touch movement/jump/punch states when fishing starts and hides nav controls
  useEffect(() => {
    if (!isFishingActive) return;
    onTouchMove('left', false);
    onTouchMove('right', false);
    onTouchJump(false);
    onTouchPunchStick(false, 0, 0);
  }, [isFishingActive, onTouchMove, onTouchJump, onTouchPunchStick]);
  const [showPanelView, setShowPanelView] = useState<boolean>(true);
  const [zoomOpen, setZoomOpen] = useState<boolean>(false);
  const zoomContainerRef = useRef<HTMLDivElement | null>(null);
  const [, setTextureRev] = useState<number>(0);
  const [newWorldName, setNewWorldName] = useState('');
  const [useTerraBlast, setUseTerraBlast] = useState(false);
  const [chatSubTab, setChatSubTab] = useState<'world' | 'system'>('world');
  const [unreadSystemCount, setUnreadSystemCount] = useState<number>(0);
  const [unreadSystemTone, setUnreadSystemTone] = useState<'info' | 'gold' | 'emerald' | 'ruby'>('info');
  const lastSeenSystemSignatureRef = useRef<string>('');
  const [invView, setInvView] = useState<'backpack' | 'wardrobe'>('backpack');
  const [wardrobeAssortmentSlot, setWardrobeAssortmentSlot] = useState<'bait' | null>(null);
  const [confirmClearInv, setConfirmClearInv] = useState<boolean>(false);
  const [selectedInvSlotKey, setSelectedInvSlotKey] = useState<{
    itemId: number;
    rodInstanceId?: string;
    fishInstanceId?: string;
  } | null>(null);
  const [assignSlot, setAssignSlot] = useState<number>(1);
  const [storeCategory, setStoreCategory] = useState<StoreSection>('seeds');
  const [profileTab, setProfileTab] = useState<'wallet' | 'achievements' | 'wardrobe'>('wallet');
  void _onSpliceSeeds;
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isViewingSystemTab = activePanel === 'chat' && chatSubTab === 'system';

  useEffect(() => {
    if (systemLogs.length === 0) {
      lastSeenSystemSignatureRef.current = '';
      return;
    }
    const latest = systemLogs[systemLogs.length - 1];
    const sig = `${latest.id}:${latest.count}:${systemLogs.length}`;
    if (!lastSeenSystemSignatureRef.current) {
      lastSeenSystemSignatureRef.current = sig;
      if (!isViewingSystemTab) {
        setUnreadSystemCount((c) => c + 1);
        setUnreadSystemTone(latest.tone);
      }
      return;
    }
    if (sig !== lastSeenSystemSignatureRef.current) {
      lastSeenSystemSignatureRef.current = sig;
      if (!isViewingSystemTab) {
        setUnreadSystemCount((c) => Math.min(99, c + 1));
        setUnreadSystemTone(latest.tone);
      }
    }
  }, [systemLogs, isViewingSystemTab]);

  useEffect(() => {
    if (isViewingSystemTab && unreadSystemCount > 0) {
      setUnreadSystemCount(0);
    }
  }, [isViewingSystemTab, unreadSystemCount]);

  useEffect(() => {
    preloadEnhancedGeneratorSprites();
    return subscribeTextureUpdates(() => setTextureRev((rev) => rev + 1));
  }, []);

  useEffect(() => {
    if (!zoomOpen) return;
    const handleOutside = (e: Event) => {
      if (zoomContainerRef.current && !zoomContainerRef.current.contains(e.target as Node)) {
        setZoomOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false);
    };
    document.addEventListener('pointerdown', handleOutside, true);
    document.addEventListener('mousedown', handleOutside, true);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handleOutside, true);
      document.removeEventListener('mousedown', handleOutside, true);
      window.removeEventListener('keydown', handleKey);
    };
  }, [zoomOpen]);

  useEffect(() => {
    const syncFullscreenState = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFullscreenState);
    syncFullscreenState();
    return () => document.removeEventListener('fullscreenchange', syncFullscreenState);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      // The browser/device may deny fullscreen; reflect the actual state.
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
  };

  // Inspector local form state
  const [editorInput, setEditorInput] = useState('');
  const [signDraft, setSignDraft] = useState('');
  const [vmItemId, setVmItemId] = useState<number>(ITEM_IDS.GP_DIRT);
  const [vmStockQty, setVmStockQty] = useState<number>(5);
  const [vmPriceItemId, setVmPriceItemId] = useState<number>(ITEM_IDS.GP_RED_BRICKS);
  const [vmPriceQty, setVmPriceQty] = useState<number>(1);
  const [doorTargetX, setDoorTargetX] = useState<number>(25);
  const [doorTargetY, setDoorTargetY] = useState<number>(27);
  const [doorLabel, setDoorLabel] = useState<string>('');

  // Crop Trader dialogue, Buy menu, and Sell cart state
  const [traderView, setTraderView] = useState<'dialogue' | 'buy' | 'sell'>('dialogue');
  const [expandedSeedId, setExpandedSeedId] = useState<number | null>(null);
  const [buyQtyInput, setBuyQtyInput] = useState<string>('1');
  const [selectedSellItemId, setSelectedSellItemId] = useState<number | null>(null);
  const [sellPromptMode, setSellPromptMode] = useState<'choice' | 'custom'>('choice');
  const [sellCustomInput, setSellCustomInput] = useState<string>('1');
  const [sellCart, setSellCart] = useState<Record<number, number>>({});

  useEffect(() => {
    if (
      worldKind !== 'mine_shaft' &&
      activeBuffs.length === 0 &&
      !inspectInfo?.matteragenEngine &&
      !inspectInfo?.atmMachine
    ) {
      return;
    }
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [worldKind, activeBuffs.length, inspectInfo?.matteragenEngine, inspectInfo?.atmMachine]);

  useEffect(() => {
    setTraderView('dialogue');
    setExpandedSeedId(null);
    setBuyQtyInput('1');
    setSelectedSellItemId(null);
    setSellPromptMode('choice');
    setSellCustomInput('1');
    setSellCart({});
  }, [inspectInfo?.tx, inspectInfo?.ty, inspectInfo?.isGreensVendor]);

  useEffect(() => {
    if (inspectInfo?.signText !== undefined && inspectInfo?.signText !== null) {
      setSignDraft(inspectInfo.signText);
    }
    if (inspectInfo?.vendingMachine) {
      const vm = inspectInfo.vendingMachine;
      if (vm.stockItemId > 0) setVmItemId(vm.stockItemId);
      if (vm.priceItemId > 0) setVmPriceItemId(vm.priceItemId);
      if (vm.priceQty > 0) setVmPriceQty(vm.priceQty);
    }
    if (inspectInfo?.doorLink) {
      setDoorTargetX(inspectInfo.doorLink.targetX);
      setDoorTargetY(inspectInfo.doorLink.targetY);
      setDoorLabel(inspectInfo.doorLink.label ?? '');
    } else if (inspectInfo?.isDoor) {
      setDoorTargetX(coords.tx);
      setDoorTargetY(coords.ty);
      setDoorLabel('');
    }
  }, [inspectInfo, coords.tx, coords.ty]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        if (mode === 'paused') {
          return;
        }
        if (publicProfile && onDismissPublicProfile) {
          e.preventDefault();
          onDismissPublicProfile();
          return;
        }
        if (inspectInfo) {
          e.preventDefault();
          onDismissInspect();
          return;
        }
        if (activePanel !== 'none') {
          e.preventDefault();
          setActivePanel('none');
          return;
        }
      }
      if (mode !== 'playing') return;
      if (e.code === 'KeyB' || e.code === 'KeyI') {
        e.preventDefault();
        setActivePanel((cur) => (cur === 'backpack' ? 'none' : 'backpack'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, publicProfile, onDismissPublicProfile, inspectInfo, onDismissInspect, activePanel]);

  const liveBuffs = activeBuffs.filter((b) => b.expiresAt > nowMs);
  const mineRemainingSec =
    worldKind === 'mine_shaft' && mineExpiresAt
      ? Math.max(0, Math.ceil((mineExpiresAt - nowMs) / 1000))
      : null;
  const mineTimerText =
    mineRemainingSec !== null
      ? `${Math.floor(mineRemainingSec / 60)}:${String(mineRemainingSec % 60).padStart(2, '0')}`
      : null;

  const nextXp = xpForNextLevel(level);
  const selectedDef = getItemDef(selectedItemId);
  const wearablesInBag = inventory.filter(
    (s) => isWardrobeItem(s.itemId) && s.qty > 0
  );
  const tradeablesInBag = inventory.filter((s) => {
    const d = getItemDef(s.itemId);
    return d && d.tradeable && s.qty > 0 && s.itemId !== ITEM_IDS.FIST && s.itemId !== ITEM_IDS.WRENCH;
  });
  const bagSlotsUsed = countStandardBackpackSlots(inventory);
  const wardrobeSlotsUsed = countWardrobeSlots(inventory);

  const togglePanel = (panel: ActivePanel) => {
    setConfirmClearInv(false);
    setActivePanel((cur) => (cur === panel ? 'none' : panel));
  };

  const getQty = (itemId: number) => inventory.find((s) => s.itemId === itemId)?.qty ?? 0;

  const activeLock = inspectInfo?.shareLock ?? null;
  const isAdminBypass = role === 'admin' && adminWorldEdit;
  const isLockOwner = activeLock?.ownerId === playerId || isAdminBypass;
  const myRealms = worlds.filter((world) => world.ownerId === playerId);

  return (
    <div
      data-testid="game-hud-root"
      data-orientation={activeOrientation}
      className={`fixed inset-0 z-10 pointer-events-none flex flex-col justify-between ${
        isPortrait ? 'p-1.5' : 'p-2.5'
      }`}
    >
      {/* Top Perimeter Bar (Orientation-aware status + World Chat below top-left + Menu button) */}
      <div className={`flex items-start justify-between ${isPortrait ? 'gap-1.5' : 'gap-2'}`}>
        {/* Top-left Column: Recompartmentalized Profile Box + Separated Tight-Fit Gem Box + Chat & Friends */}
        <div
          className={`flex flex-col items-start gap-1.5 min-w-0 ${
            isPortrait ? 'max-w-[calc(100vw-8.5rem)]' : 'max-w-[calc(100vw-11rem)]'
          }`}
        >
          {showPanelView && (
            <div
              data-testid="hud-panel-view"
              className="hud-profile-stem-wrapper animate-hud-slide-down max-w-full"
            >
              {/* Compact Top-Left Inner Profile Cell Only (Icon + Nameplate) */}
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-profile-button"
                aria-label="Profile"
                aria-expanded={activePanel === 'profile'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  togglePanel('profile');
                }}
                className={`relative flex items-center gap-1.5 rounded-t-[9px] rounded-br-[9px] rounded-bl-none backdrop-blur-md px-2.5 py-1.5 transition-all cursor-pointer ${
                  isPortrait ? 'min-w-[138px]' : 'min-w-[162px]'
                } ${role === 'admin' ? 'hud-admin-namebox' : 'hud-metallic-player'} ${
                  activePanel === 'profile'
                    ? role === 'admin'
                      ? 'ring-2 ring-[#f59e0b]/60'
                      : 'ring-2 ring-[#38bdf8]/50'
                    : 'hover:brightness-[1.06]'
                }`}
              >
                <div
                  data-testid="hud-profile-icon-box"
                  className="flex items-center justify-center shrink-0"
                >
                  <RoleBadgeIcon
                    kind={role === 'admin' ? 'admin' : worldOwner === playerId ? 'owner' : 'guest'}
                    className={isPortrait ? 'w-5 h-5 shrink-0' : 'w-6 h-6 shrink-0'}
                  />
                </div>
                <div
                  data-testid="hud-profile-nameplate-box"
                  className="flex-1 min-w-0 flex items-center"
                >
                  <span
                    className={`hud-nameplate-text ${
                      isPortrait ? 'text-[16px]' : 'text-[18px]'
                    } font-extrabold tracking-wide ${
                      role === 'admin' ? 'text-[#fde047]' : 'text-[#ffffff]'
                    } whitespace-nowrap truncate leading-none`}
                  >
                    {playerName}
                  </span>
                </div>
              </button>

              {/* Merged Left-Edge Backgroundless Gem Frame Stemming from Profile Cell Above */}
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-gemstore-button"
                aria-label={`Gem Store (${formatHudNumber(gems)} Gems)`}
                aria-expanded={activePanel === 'store'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  togglePanel('store');
                }}
                className={`hud-profile-stem-gem ${
                  role === 'admin' ? 'hud-profile-stem-gem--admin' : ''
                } whitespace-nowrap ${
                  activePanel === 'store' ? '!border-[#38bdf8] ring-1 ring-[#38bdf8]/40' : ''
                }`}
              >
                <RedGemIcon className="w-4 h-4 shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" />
                <AnimatedCurrencyValue
                  value={gems}
                  testId="hud-gem-ticker"
                  className="text-[12px] alteria-type-numeric font-bold text-[#f8fafc] leading-none [text-shadow:0_1px_3px_rgba(0,0,0,0.92),0_0_6px_rgba(4,9,20,0.85)]"
                />
              </button>
            </div>
          )}

          {/* World Chat + Icon-Only Friends Button */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-chat-button"
              aria-label="World Chat"
              aria-expanded={activePanel === 'chat'}
              onClick={(e) => {
                e.currentTarget.blur();
                togglePanel('chat');
              }}
              className={`pixel-btn relative !h-7 !px-2.5 gap-1 !text-[10px] !rounded-[8px] ${
                activePanel === 'chat' ? 'pixel-btn-primary' : ''
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0 text-[#ecf6ff]" />
              <span>Chat</span>
              {unreadSystemCount > 0 && (
                <span
                  data-testid="hud-chat-system-unread-badge"
                  className="inline-flex items-center gap-1 ml-0.5 px-1 py-0.2 rounded-[5px] bg-[#060d1b] border border-[#38bdf8]/60 text-[8px] font-mono-num font-bold text-[#ecf6ff]"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      unreadSystemTone === 'gold'
                        ? 'bg-[#facc15]'
                        : unreadSystemTone === 'emerald'
                        ? 'bg-[#34d399]'
                        : unreadSystemTone === 'ruby'
                        ? 'bg-[#fb7185]'
                        : 'bg-[#38bdf8]'
                    }`}
                  />
                  <span>{unreadSystemCount}</span>
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Top-right: Mine Exit / Status + Minimal Zoom Drag Control + Menu Button */}
        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          {worldKind === 'mine_shaft' && (
            <button
              type="button"
              data-testid="leave-mine-button"
              onClick={onExitMineShaft}
              className="h-8 sm:h-9 px-2.5 rounded-[9px] bg-[#3b2506]/90 hover:bg-[#4f3108] backdrop-blur-md border border-[#f5b942] text-[#fde68a] flex items-center gap-1 font-mono-num font-bold text-xs shadow-md cursor-pointer whitespace-nowrap"
            >
              <Timer className="w-3.5 h-3.5 shrink-0" />
              <span>{mineTimerText ?? 'Mine'}</span>
              <span className="text-[10px] uppercase">Exit</span>
            </button>
          )}
          {!connected && (
            <button
              type="button"
              onClick={onReconnectNow}
              className="px-2.5 py-1 rounded-[8px] bg-[#450a0a]/90 hover:bg-[#7f1d1d] backdrop-blur-md border border-[#f87171] text-[10px] font-bold text-[#fecaca] cursor-pointer whitespace-nowrap"
            >
              Retry
            </button>
          )}

          {/* Upper-Right Minimal Zoom Icon & Continuous Drag Bar */}
          <div
            ref={zoomContainerRef}
            className="relative flex items-center justify-end shrink-0"
          >
            {!zoomOpen ? (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-zoom-toggle"
                aria-label="Zoom"
                aria-expanded={false}
                title={`Zoom (${Math.round(zoomMultiplier * 100)}%)`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setZoomOpen(true);
                }}
                className="pixel-box !rounded-[8px] w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-[#ecf6ff] hover:text-[#38bdf8] cursor-pointer shrink-0"
              >
                <ZoomIn className="w-3.5 h-3.5 shrink-0" />
              </button>
            ) : (
              <div
                data-testid="hud-zoom-popover"
                className="pixel-box !rounded-[9px] h-8 sm:h-9 px-2 flex items-center gap-2 shrink-0"
              >
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Collapse Zoom"
                  onClick={() => setZoomOpen(false)}
                  className="text-[#ecf6ff] hover:text-[#38bdf8] cursor-pointer shrink-0 flex items-center justify-center"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  data-testid="hud-zoom-slider"
                  aria-label="Camera Zoom"
                  min={MIN_ZOOM_MULTIPLIER}
                  max={MAX_ZOOM_MULTIPLIER}
                  step={0.01}
                  value={zoomMultiplier}
                  onChange={(e) => onChangeZoomMultiplier?.(clampZoomMultiplier(e.target.value))}
                  className="hud-zoom-slider"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="hud-zoom-reset"
                  title="Reset zoom to 100%"
                  onClick={() => onChangeZoomMultiplier?.(DEFAULT_ZOOM_MULTIPLIER)}
                  className="text-[10px] font-mono-num font-bold text-[#96b7d8] hover:text-[#ecf6ff] cursor-pointer shrink-0 min-w-[30px] text-right"
                >
                  {Math.round(zoomMultiplier * 100)}%
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-menu-button"
            aria-label="Menu"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className={`pixel-btn pixel-btn-wood relative ${
              isPortrait ? '!h-8 !px-2.5' : '!h-9 !px-3'
            } gap-1.5 !text-xs !rounded-[9px]`}
          >
            <Menu className="w-3.5 h-3.5 text-[#ecf6ff]" />
            <span>Menu</span>
            {incomingRequests.length > 0 && (
              <span className="w-4 h-4 rounded-[5px] bg-[#dc2626] border border-[#fca5a5]/70 text-[9px] font-mono-num font-bold text-white flex items-center justify-center">
                {incomingRequests.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Active Timed Culinary Buffs + First-Login NEXUS Nudge + Fishing Reel CTA + Toast + Inspector */}
      <div className="flex flex-col items-center gap-2 pointer-events-none">
        {worldName === 'NEXUS' && myRealms.length === 0 && (
          <div
            data-testid="nexus-first-login-nudge"
            className="pixel-box px-3.5 py-1.5 text-[11px] font-bold text-[#ecf6ff] text-center max-w-[92vw]"
          >
            Welcome to NEXUS! Head East (→) to the Realm Steward Deck to conjure your 50×40 personal world and open your Starter Supply Lootbox!
          </div>
        )}
        {liveBuffs.length > 0 && (
          <div className="pixel-box flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1 text-[10px] font-mono-num text-[#5eead4]">
            {liveBuffs.map((b) => {
              const remSec = Math.max(0, Math.ceil((b.expiresAt - nowMs) / 1000));
              const m = Math.floor(remSec / 60);
              const s = String(remSec % 60).padStart(2, '0');
              return (
                <span key={b.buffType} className="font-bold">
                  {b.label} +{b.bonusPct}% ({m}:{s})
                </span>
              );
            })}
          </div>
        )}

        <FishingMinigameHud
          snapshot={fishingSnapshot}
          rodEquipped={Boolean(
            selectedDef?.toolKind === 'rod' ||
              (equipped.hand && getItemDef(equipped.hand)?.toolKind === 'rod')
          )}
          inventory={inventory}
          selectedBaitId={selectedBaitId}
          fishingSystem={gameConfig.fishing?.system}
          isPortrait={isPortrait}
          touchEnabled={touchEnabled}
          onSelectBait={onSelectBait}
          onInputLeftChange={onFishingInputLeft}
          onInputRightChange={onFishingInputRight}
          onSteerAxisChange={onFishingSteerAxis}
          onActionPress={onFishingActionPress}
          onCancelWaiting={onFishingCancelWaiting}
          onSubscribeFrame={onSubscribeFishingFrame}
          caughtFishSummary={caughtFishSummary}
          onDismissCaughtFish={onDismissCaughtFish}
        />

        {toastMessage && (
          <div className="pixel-wood-box text-[#fde68a] text-xs font-bold px-3.5 py-1.5 border-[#f5b942]/70">
            {toastMessage}
          </div>
        )}
        {inspectInfo?.isPixobyteDigichange && (
          <Suspense fallback={<HudLazyFallback label="Loading Bytomerge Terminal..." />}>
            <BytomergeTerminalModal
              gems={gems}
              alterbits={alterbits}
              pixobytes={pixobytes}
              inventory={inventory}
              unclaimedWl={unclaimedWl}
              coreTokens={worldCoreTokens}
              onBuyPixobyte={(qty) =>
                onVendorAction?.({
                  action: 'buy_pixobyte',
                  qty,
                  currency: 'digibits',
                })
              }
              onClose={onDismissInspect}
            />
          </Suspense>
        )}
        {inspectInfo && !inspectInfo.isPixobyteDigichange && (
          <div
            key={`${inspectInfo.tx},${inspectInfo.ty},${inspectInfo.fgId}`}
            className={`pointer-events-auto pixel-box hud-window-enter p-2.5 ${
              inspectInfo.isGreensVendor && traderView === 'buy'
                ? 'w-64'
                : inspectInfo.isGreensVendor
                  ? 'w-72'
                  : 'w-80'
            } max-w-[92vw] max-h-[calc(100dvh-12rem)] overflow-y-auto text-xs text-[#ecf6ff] flex flex-col gap-2`}
          >
            <div className="pixel-box-header -mx-2.5 -mt-2.5 px-2.5 py-1.5 flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                {inspectInfo.isGreensVendor && traderView !== 'dialogue' && (
                  <button
                    type="button"
                    data-testid="trader-back-button"
                    onClick={() => {
                      if (isOpeningFrameTickLocked()) return;
                      openingFrameTick();
                      setTraderView('dialogue');
                      setExpandedSeedId(null);
                      setSelectedSellItemId(null);
                    }}
                    className="px-1.5 py-0.5 rounded-[5px] bg-[#0c1d36] border border-[#36628f] text-[10px] font-pixel text-[#ecf6ff] hover:border-[#38bdf8] cursor-pointer shrink-0"
                  >
                    ←
                  </button>
                )}
                <span className="ui-pixel-heading text-[11px] text-[#ecf6ff] truncate">
                  {inspectInfo.isGreensVendor
                    ? traderView === 'buy'
                      ? 'Buy Goods'
                      : traderView === 'sell'
                        ? 'Sell Crops'
                        : 'Crop Trader'
                    : `${inspectInfo.fgName} (${inspectInfo.tx}, ${inspectInfo.ty})`}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {inspectInfo.isGreensVendor && (
                  <span
                    data-testid="trader-header-balance-pill"
                    className="px-2.5 py-0.5 rounded-full bg-[#071122]/90 border border-[#2c537e] inline-flex items-center gap-1 font-mono-num font-bold text-[11px] text-[#ecf6ff] shrink-0"
                    title="Current Balance"
                  >
                    <AnimatedCurrencyValue
                      value={alterbits}
                      testId="trader-alterbits-ticker"
                    />
                    <DigiBitsIcon className="w-3.5 h-3.5 shrink-0" />
                  </span>
                )}
                <WindowCloseButton
                  size="sm"
                  testId="inspect-close-btn"
                  ariaLabel="Close Inspector"
                  onClick={() => {
                    if (isOpeningFrameTickLocked()) return;
                    openingFrameTick();
                    onDismissInspect();
                  }}
                />
              </div>
            </div>

            {/* NEXUS Single Multi-Way Navigational Door Window */}
            {inspectInfo.isNexusDoor && (
              <div
                data-testid="nexus-multiway-door-window"
                className="border-t border-[#2c537e]/60 pt-2 flex flex-col gap-2 hud-subview-enter"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-pixel text-[11px] text-[#38bdf8]">
                    NEXUS GATEWAY
                  </h3>
                  <span className="px-1.5 py-0.5 rounded-[6px] bg-[#0a2744] border border-[#38bdf8]/55 text-[9px] font-mono-num font-bold text-[#7dd3fc]">
                    TELEPORT
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  {NEXUS_DOOR_DESTINATIONS.map((dest) => (
                    <button
                      key={dest.id}
                      type="button"
                      data-testid={`nexus-door-dest-${dest.id}`}
                      onClick={() => {
                        if (isOpeningFrameTickLocked()) return;
                        openingFrameTick(6);
                        onNexusTeleport?.(dest.tx, dest.ty, dest.label);
                        onDismissInspect();
                      }}
                      className="pixel-slot p-2 text-left flex items-center justify-between gap-2 cursor-pointer hover:!border-[#38bdf8] transition-colors"
                    >
                      <span className="font-pixel text-[10px] text-[#ecf6ff]">
                        {dest.label}
                      </span>
                      <span className="text-[9px] font-mono-num text-[#7dd3fc] font-bold">
                        ({dest.tx}, {dest.ty})
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Player-World Background Door Data Editor (Wrench & authorized builders only) */}
            {inspectInfo.isDoor && !inspectInfo.isNexusDoor && inspectInfo.canEditDoor && (
              <div
                data-testid="gateway-door-panel"
                className="border-t border-[#2c537e]/60 pt-2 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel text-[10px] text-[#38bdf8]">
                    DOOR DATA
                  </span>
                  <span className="text-[10px] font-mono-num text-[#fde68a] font-bold">
                    {inspectInfo.doorLink
                      ? `(${inspectInfo.doorLink.targetX}, ${inspectInfo.doorLink.targetY})`
                      : 'Unlinked'}
                  </span>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onConfigureDoor?.(
                      inspectInfo.tx,
                      inspectInfo.ty,
                      doorTargetX,
                      doorTargetY,
                      doorLabel.trim() || undefined
                    );
                  }}
                  className="hud-subpanel p-2 flex flex-col gap-1.5"
                >
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="flex flex-col gap-0.5 text-[10px] text-[#96b7d8] font-semibold">
                      <span>Target X</span>
                      <input
                        type="number"
                        min={0}
                        max={99}
                        value={doorTargetX}
                        onChange={(e) => setDoorTargetX(Number(e.target.value))}
                        className="hud-input px-2 py-1 text-xs font-mono-num"
                      />
                    </label>
                    <label className="flex flex-col gap-0.5 text-[10px] text-[#96b7d8] font-semibold">
                      <span>Target Y</span>
                      <input
                        type="number"
                        min={0}
                        max={59}
                        value={doorTargetY}
                        onChange={(e) => setDoorTargetY(Number(e.target.value))}
                        className="hud-input px-2 py-1 text-xs font-mono-num"
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    maxLength={32}
                    value={doorLabel}
                    onChange={(e) => setDoorLabel(e.target.value)}
                    placeholder="Label (optional)"
                    className="hud-input px-2 py-1 text-xs"
                  />
                  <button
                    type="submit"
                    data-testid="save-gateway-door-btn"
                    className="pixel-btn pixel-btn-primary w-full !py-1 !text-[10px]"
                  >
                    Save Link
                  </button>
                </form>
              </div>
            )}

            {/* Share Lock Permissions Panel */}
            {activeLock && (
              <div className="border-t border-[#2c537e]/60 pt-2 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#5eead4]">
                    {getItemDef(activeLock.itemId)?.name ?? 'Share Lock'} · {activeLock.width}×{activeLock.height}
                  </span>
                  <span className="text-[10px] text-[#7dd3fc] font-bold">{activeLock.ownerName}</span>
                </div>
                <div className="flex flex-col gap-1">
                  {Object.entries(activeLock.access ?? {}).length === 0 ? (
                    <span className="text-[11px] text-[#96b7d8]">No shared editors.</span>
                  ) : Object.entries(activeLock.access ?? {}).map(([targetId, grant]) => (
                    <div key={targetId} className="pixel-slot p-2 flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#ecf6ff]">{grant.playerName}</span>
                        {isLockOwner && <button type="button" onClick={() => onConfigureLock(inspectInfo.tx, inspectInfo.ty, { removeEditorId: targetId })} className="text-[#fca5a5] hover:text-[#fecaca] font-bold cursor-pointer">Revoke</button>}
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {(['build', 'break', 'interact'] as const).map((permission) => (
                          <button key={permission} type="button" disabled={!isLockOwner}
                            onClick={() => onConfigureLock(inspectInfo.tx, inspectInfo.ty, { permissionTargetId: targetId, permissions: { [permission]: !grant.permissions[permission] } })}
                            className={`px-1 py-1 rounded-[7px] border text-[10px] font-bold capitalize ${grant.permissions[permission] ? 'bg-[#052e16]/85 border-[#34d399]/70 text-[#6ee7b7]' : 'bg-[#450a0a]/80 border-[#f87171]/60 text-[#fca5a5]'} ${isLockOwner ? 'cursor-pointer' : 'cursor-default'}`}>
                            {permission}: {grant.permissions[permission] ? 'On' : 'Off'}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                {isLockOwner && (
                  <form onSubmit={(e) => { e.preventDefault(); if (editorInput.trim()) { onConfigureLock(inspectInfo.tx, inspectInfo.ty, { addEditorName: editorInput.trim() }); setEditorInput(''); } }} className="flex gap-1.5">
                    <input type="text" value={editorInput} onChange={(e) => setEditorInput(e.target.value)} placeholder="Username..." className="hud-input flex-1 min-w-0 px-2 py-1 text-xs" />
                    <button type="submit" className="pixel-btn pixel-btn-emerald !px-2.5 !py-1 !text-[10px]">Grant</button>
                  </form>
                )}
              </div>
            )}

            {/* Nexus Landlord: personal realm management */}
            {inspectInfo.isLandlord && worldName === 'NEXUS' && (
              <div className="border-t border-[#2c537e]/60 pt-2 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-pixel text-[11px] text-[#fde68a]">REALM STEWARD</h3>
                  <button type="button" onClick={onRefreshWorlds} className="text-[10px] text-[#38bdf8] hover:text-[#7dd3fc] font-bold cursor-pointer">Refresh</button>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-[#5eead4]">My Realm ({myRealms.length}/1)</span>
                  <span className="text-[10px] text-[#96b7d8]">50×40 Personal World</span>
                </div>
                {myRealms.map((realm) => (
                  <button key={realm.name} type="button" onClick={() => onJoinWorld(realm.name)}
                    className="pixel-slot flex items-center justify-between p-2 text-left cursor-pointer hover:!border-[#38bdf8]">
                    <span className="font-bold text-[#ecf6ff]">{realm.name}</span>
                    <span className="text-[10px] text-[#7dd3fc] font-mono-num font-bold">{realm.playerCount}/10 · Enter</span>
                  </button>
                ))}
                {myRealms.length === 0 && (
                  <form onSubmit={(e) => { e.preventDefault(); if (newWorldName.trim()) { onCreateWorld(newWorldName.trim(), useTerraBlast); setNewWorldName(''); setUseTerraBlast(false); } }}
                    className="border-t border-[#2c537e]/50 pt-2 flex flex-col gap-1.5">
                    <input value={newWorldName} onChange={(e) => setNewWorldName(e.target.value.toUpperCase())}
                      maxLength={20} placeholder="Realm name..."
                      className="hud-input w-full px-2 py-1.5 text-xs uppercase" />
                    {getQty(ITEM_IDS.WORLD_BLAST) > 0 && (
                      <label className="flex items-center gap-2 text-[11px] text-[#c4b5fd] font-semibold">
                        <input type="checkbox" checked={useTerraBlast} onChange={(e) => setUseTerraBlast(e.target.checked)} />
                        World Blast ({getQty(ITEM_IDS.WORLD_BLAST)})
                      </label>
                    )}
                    <button type="submit" disabled={!newWorldName.trim() || (useTerraBlast && getQty(ITEM_IDS.WORLD_BLAST) < 1)}
                      className="pixel-btn pixel-btn-emerald w-full disabled:opacity-40 !text-[10px]">
                      Create Realm
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* WorldCore: Streamlined View + Lv.5 Furnace Expansion */}
            {inspectInfo.isWorldCore && inspectInfo.worldLock && (() => {
              const nextWorldXp = worldXpForNextLevel(worldLevel);
              const worldXpPct = Math.min(100, Math.round((worldXp / Math.max(1, nextWorldXp)) * 100));
              const isOwner = inspectInfo.worldLock.ownerId === playerId;
              const canUnlockFurnace = isOwner && alterbits >= 2500 && worldCoreTokens >= 3;
              return (
                <div
                  data-testid="world-view-panel"
                  className="border-t border-[#2c537e]/60 pt-2 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-pixel text-[11px] text-[#fde68a]">WORLDCORE</h3>
                    <span
                      data-testid="world-level-badge"
                      className="px-1.5 py-0.5 rounded-[6px] bg-[#3b2506]/80 border border-[#f5b942]/60 text-[10px] font-mono-num font-bold text-[#fde68a]"
                    >
                      WORLD LVL {formatHudNumber(worldLevel)}
                    </span>
                  </div>

                  {/* World XP Bar */}
                  <div className="hud-subpanel p-2 flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[#5eead4]">World XP</span>
                      <span
                        data-testid="world-xp-readout"
                        className="font-mono-num font-bold text-[#fde68a]"
                      >
                        {formatHudNumber(worldXp)} / {formatHudNumber(nextWorldXp)}
                      </span>
                    </div>
                    <div className="h-2 rounded-[6px] bg-[#060d1b] border border-[#2c537e] overflow-hidden">
                      <div
                        className="h-full rounded-[4px] bg-[#f5b942] transition-[width] duration-200"
                        style={{ width: `${worldXpPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Core Tokens Counter */}
                  <div
                    data-testid="world-core-tokens-card"
                    className="rounded-[8px] bg-[#0a2540]/85 border border-[#38bdf8]/50 px-2 py-1.5 flex items-center justify-between gap-2"
                  >
                    <span className="font-pixel text-[10px] text-[#ecf6ff]">Core Tokens</span>
                    <span
                      data-testid="world-core-tokens"
                      className="px-2 py-0.5 rounded-[6px] bg-[#060d1b] border border-[#38bdf8]/60 font-mono-num text-xs font-bold text-[#7dd3fc]"
                    >
                      {formatHudNumber(worldCoreTokens)}
                    </span>
                  </div>

                  <div className="pixel-slot px-2 py-1.5 text-[11px] text-[#96b7d8] flex items-center justify-between">
                    <span>Owner: <strong className="text-[#ecf6ff]">{inspectInfo.worldLock.ownerName}</strong></span>
                    <span className="font-mono-num text-[#7dd3fc] font-bold">{playerCount}/10</span>
                  </div>

                  {/* WorldCore Expansion: revealed strictly at World Level 5+, zero teaser prior */}
                  {worldLevel >= 5 && !worldHasFurnaceExpansion && (
                    <button
                      type="button"
                      data-testid="worldcore-expansion-btn"
                      disabled={!canUnlockFurnace}
                      onClick={() => onUnlockWorldCoreFurnace?.()}
                      className="pixel-btn pixel-btn-gold w-full disabled:opacity-45 !py-1.5 !text-[10px] gap-1"
                    >
                      <span>WorldCore Expansion: Furnace (2,500</span>
                      <DigiBitsIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>· 3 Core Tokens)</span>
                    </button>
                  )}

                  {/* Second Hidden WorldCore Expansion: Lv.7 Vaultbox Upgrade (1,750 Digibits) */}
                  {worldLevel >= VAULTBOX_UPGRADE_MIN_LEVEL && !worldHasVaultboxExpansion && (() => {
                    const canUnlockVaultbox = isOwner && alterbits >= VAULTBOX_UPGRADE_DIGIBITS_COST;
                    return (
                      <button
                        type="button"
                        data-testid="worldcore-vaultbox-upgrade-btn"
                        disabled={!canUnlockVaultbox}
                        onClick={() => {
                          onStartWorldCoreVaultboxPlacement?.();
                          onDismissInspect();
                        }}
                        className="pixel-btn pixel-btn-gold w-full disabled:opacity-45 !py-1.5 !text-[10px] gap-1"
                      >
                        <span>
                          WorldCore Expansion: Vaultbox ({formatHudNumber(VAULTBOX_UPGRADE_DIGIBITS_COST)}
                        </span>
                        <DigiBitsIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>)</span>
                      </button>
                    );
                  })()}

                  {/* Third Hidden WorldCore Expansion: Lv.10 Endless Fish Archive (25 Pixobytes) */}
                  {worldLevel >= FISH_ARCHIVE_UPGRADE_MIN_LEVEL && !worldHasFishArchiveExpansion && (() => {
                    const canUnlockFishArchive = isOwner && pixobytes >= FISH_ARCHIVE_UPGRADE_PIXOBYTES_COST;
                    return (
                      <button
                        type="button"
                        data-testid="worldcore-fish-archive-upgrade-btn"
                        disabled={!canUnlockFishArchive}
                        onClick={() => {
                          onStartWorldCoreFishArchivePlacement?.();
                          onDismissInspect();
                        }}
                        className="pixel-btn pixel-btn-primary w-full disabled:opacity-45 !py-1.5 !text-[10px] gap-1"
                      >
                        <span>
                          WorldCore Expansion: Fish Archive ({formatHudNumber(FISH_ARCHIVE_UPGRADE_PIXOBYTES_COST)}
                        </span>
                        <PixobyteIcon size={14} className="shrink-0" />
                        <span>)</span>
                      </button>
                    );
                  })()}
                </div>
              );
            })()}

            {/* Crop Trader: Dialogue Screen -> 1. Buy Menu / 2. Sell Menu */}
            {inspectInfo.isGreensVendor && (() => {
              const harvestedCropsInBag = inventory.filter(
                (s) => isCropItem(s.itemId) && s.qty > 0
              );

              if (traderView === 'dialogue') {
                return (
                  <div
                    key="trader-dialogue"
                    data-testid="greens-vendor-panel"
                    className="pt-1 flex flex-col gap-2 hud-subview-enter"
                  >
                    {/* Trader Dialogue Box */}
                    <div className="hud-subpanel p-2 flex items-start gap-2">
                      <img
                        src={getItemIconUrl(ITEM_IDS.GREENS_VENDOR_NPC)}
                        alt="Crop Trader"
                        className="w-9 h-9 pixelated shrink-0 rounded-[7px] bg-[#071122] border border-[#2c537e] p-1"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="font-pixel text-[10px] text-[#6ee7b7]">
                          Crop Trader
                        </span>
                        <p className="text-[11px] text-[#ecf6ff] leading-snug">
                          &ldquo;Welcome, <strong className="font-bold text-[#7dd3fc]">{playerName}</strong>! Looking for seeds to plant or ready to trade in your harvest?&rdquo;
                        </p>
                      </div>
                    </div>

                    {/* Player Dialogue Selections */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-[#96b7d8] px-0.5">
                        {playerName}
                      </span>
                      <button
                        type="button"
                        data-testid="trader-dialogue-buy"
                        onClick={() => {
                          if (isOpeningFrameTickLocked()) return;
                          openingFrameTick();
                          setExpandedSeedId(null);
                          setBuyQtyInput('1');
                          setTraderView('buy');
                        }}
                        className="pixel-slot px-3 py-1.5 text-left font-bold text-[11px] text-[#ecf6ff] hover:!border-[#38bdf8] hover:!bg-[#0c2644] transition-colors cursor-pointer"
                      >
                        1. I&apos;m here to Buy
                      </button>
                      <button
                        type="button"
                        data-testid="trader-dialogue-sell"
                        onClick={() => {
                          if (isOpeningFrameTickLocked()) return;
                          openingFrameTick();
                          setSelectedSellItemId(null);
                          setSellPromptMode('choice');
                          setSellCustomInput('1');
                          setTraderView('sell');
                        }}
                        className="pixel-slot px-3 py-1.5 text-left font-bold text-[11px] text-[#ecf6ff] hover:!border-[#38bdf8] hover:!bg-[#0c2644] transition-colors cursor-pointer"
                      >
                        2. I&apos;m here to sell
                      </button>
                    </div>
                  </div>
                );
              }

              if (traderView === 'buy') {
                const parsedQty = Math.max(
                  1,
                  Math.min(200, Math.floor(Number(buyQtyInput) || 1))
                );
                return (
                  <div
                    key="trader-buy"
                    data-testid="greens-vendor-panel"
                    className="pt-0.5 flex flex-col gap-1 max-w-[14.75rem] w-full mx-auto max-h-72 overflow-y-auto pr-0.5 hud-subview-enter"
                  >
                    {CROP_SPECS.map((crop) => {
                      const seedDef = getItemDef(crop.seedId);
                      const isExpanded = expandedSeedId === crop.seedId;
                      const unitPrice = crop.seedAlterbitPrice;
                      const totalCost = parsedQty * unitPrice;
                      return (
                        <div
                          key={crop.seedId}
                          data-testid={`vendor-seed-${crop.keyBase}`}
                          onClick={() => {
                            if (isOpeningFrameTickLocked()) return;
                            openingFrameTick();
                            if (isExpanded) {
                              setExpandedSeedId(null);
                            } else {
                              setExpandedSeedId(crop.seedId);
                              setBuyQtyInput('1');
                            }
                          }}
                          className={`pixel-slot px-1.5 py-1 flex flex-col gap-1 cursor-pointer transition-colors ${
                            isExpanded
                              ? '!border-[#38bdf8] !bg-[#0c2644]'
                              : 'hover:!border-[#38bdf8]'
                          }`}
                        >
                          {/* Minimized Offer Row: Compact Icon, Name, Price per Unit */}
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1 min-w-0">
                              <img
                                src={getItemIconUrl(crop.seedId)}
                                alt={seedDef?.name ?? crop.name}
                                className="w-4 h-4 pixelated shrink-0"
                                referrerPolicy="no-referrer"
                              />
                              <span className="font-bold text-[#ecf6ff] text-[10px] leading-tight truncate">
                                {seedDef?.name ?? `${crop.name} Seed`}
                              </span>
                            </div>
                            <span className="px-1.5 py-0.2 rounded-full bg-[#071122] border border-[#2c537e] inline-flex items-center gap-0.5 font-mono-num font-bold text-[10px] text-[#ecf6ff] shrink-0">
                              <span>{formatHudNumber(unitPrice)}</span>
                              <DigiBitsIcon className="w-3 h-3 shrink-0" />
                            </span>
                          </div>

                          {/* Single-Bar Height Expansion: Custom Amount Pillbox first, followed by "Buy For" button with framed Total Cost pill */}
                          {isExpanded && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="pt-1 border-t border-[#2c537e]/60 flex items-center gap-1 cursor-default hud-row-expand"
                            >
                              {/* 1. Custom Amount Pillbox */}
                              <div className="rounded-full bg-[#060d1b] border border-[#38bdf8]/65 px-2 py-0.5 flex items-center justify-center shrink-0">
                                <input
                                  type="number"
                                  data-testid={`vendor-buy-qty-${crop.keyBase}`}
                                  min={1}
                                  max={200}
                                  value={buyQtyInput}
                                  onChange={(e) => setBuyQtyInput(e.target.value)}
                                  placeholder="Qty"
                                  aria-label="Custom Amount"
                                  className="w-10 bg-transparent text-[10px] font-mono-num font-bold text-[#ecf6ff] text-center focus:outline-none"
                                />
                              </div>

                              {/* 2. "Buy For" Button with Low-Opacity Framed Total Cost Pill */}
                              <button
                                type="button"
                                data-testid={`vendor-buy-confirm-${crop.keyBase}`}
                                onClick={() => {
                                  if (isOpeningFrameTickLocked()) return;
                                  openingFrameTick();
                                  onVendorAction?.({
                                    action: 'buy_seed',
                                    itemId: crop.seedId,
                                    qty: parsedQty,
                                    currency: 'digibits',
                                  });
                                }}
                                className="pixel-btn pixel-btn-emerald flex-1 min-w-0 !py-0.5 !px-1.5 !text-[9px] font-mono-num flex items-center justify-between gap-1"
                              >
                                <span className="font-bold text-[9px] whitespace-nowrap">
                                  Buy For
                                </span>
                                <span
                                  data-testid={`vendor-buy-total-pill-${crop.keyBase}`}
                                  className="px-2 py-0.5 rounded-full bg-[#061812]/80 border border-[#34d399]/60 text-[#ecfdf5] font-mono-num font-bold text-[10px] inline-flex items-center gap-0.5 shrink-0"
                                >
                                  <span>{formatHudNumber(totalCost)}</span>
                                  <DigiBitsIcon className="w-3 h-3 shrink-0" />
                                </span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              }

              // traderView === 'sell'
              const selectedSlot =
                selectedSellItemId !== null
                  ? harvestedCropsInBag.find((s) => s.itemId === selectedSellItemId) ?? null
                  : null;
              const selectedDef = selectedSlot ? getItemDef(selectedSlot.itemId) : undefined;

              const cartEntries = harvestedCropsInBag
                .map((slot) => {
                  const cartQty = Math.min(slot.qty, Math.max(0, Math.floor(sellCart[slot.itemId] ?? 0)));
                  if (cartQty <= 0) return null;
                  const def = getItemDef(slot.itemId);
                  const unitDb = def?.cropSellAlterbits ?? 2;
                  return {
                    itemId: slot.itemId,
                    name: def?.name ?? 'Crop',
                    qty: cartQty,
                    unitDb,
                    lineDb: cartQty * unitDb,
                  };
                })
                .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

              const totalCartDb = cartEntries.reduce((sum, item) => sum + item.lineDb, 0);

              return (
                <div
                  data-testid="greens-vendor-panel"
                  className="pt-1 flex flex-col gap-2"
                >
                  {/* Inventory-Shaped Grid of Sellable Player Items Only */}
                  <div className="hud-subpanel p-2 flex flex-col gap-1.5">
                    {harvestedCropsInBag.length === 0 ? (
                      <div className="py-4 text-center text-[11px] text-[#96b7d8]">
                        No sellable crops in inventory.
                      </div>
                    ) : (
                      <div
                        data-testid="trader-sell-inventory-grid"
                        className="grid grid-cols-4 gap-1.5"
                      >
                        {harvestedCropsInBag.map((slot) => {
                          const def = getItemDef(slot.itemId);
                          const inCartQty = Math.min(
                            slot.qty,
                            Math.max(0, Math.floor(sellCart[slot.itemId] ?? 0))
                          );
                          const isSelected = selectedSellItemId === slot.itemId;
                          return (
                            <button
                              key={slot.itemId}
                              type="button"
                              data-testid={`trader-sell-slot-${slot.itemId}`}
                              onClick={() => {
                                if (isOpeningFrameTickLocked()) return;
                                openingFrameTick();
                                setSelectedSellItemId(slot.itemId);
                                setSellPromptMode('choice');
                                setSellCustomInput(String(inCartQty > 0 ? inCartQty : slot.qty));
                              }}
                              className={`pixel-slot aspect-square relative p-1.5 flex items-center justify-center cursor-pointer transition-colors ${
                                isSelected
                                  ? '!border-[#38bdf8] ring-2 ring-[#38bdf8]/40 !bg-[#0c3559]'
                                  : inCartQty > 0
                                    ? '!border-[#34d399] !bg-[#052e16]/75'
                                    : 'hover:!border-[#38bdf8]'
                              }`}
                            >
                              <img
                                src={getItemIconUrl(slot.itemId)}
                                alt={def?.name ?? 'Crop'}
                                className="w-7 h-7 pixelated object-contain"
                                referrerPolicy="no-referrer"
                              />
                              <span className="absolute bottom-1 right-1 px-1 py-0.2 rounded-full bg-[#060d1b]/95 border border-[#2c537e] text-[#ecf6ff] text-[9px] font-mono-num font-bold leading-tight">
                                {formatHudNumber(slot.qty)}X
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Prompt when a sellable inventory slot is clicked: Sell All vs Custom Amount */}
                    {selectedSlot && (
                      <div
                        data-testid="trader-sell-item-prompt"
                        className="pt-1.5 border-t border-[#2c537e]/60 flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-[#ecf6ff] truncate">
                            {selectedDef?.name ?? 'Crop'}
                          </span>
                          <span className="font-mono-num text-[10px] text-[#96b7d8]">
                            Owned: {formatHudNumber(selectedSlot.qty)}
                          </span>
                        </div>
                        {sellPromptMode === 'choice' ? (
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              data-testid="trader-sell-all-choice"
                              onClick={() => {
                                if (isOpeningFrameTickLocked()) return;
                                openingFrameTick();
                                setSellCart((prev) => ({
                                  ...prev,
                                  [selectedSlot.itemId]: selectedSlot.qty,
                                }));
                                setSelectedSellItemId(null);
                              }}
                              className="pixel-btn pixel-btn-emerald !py-1 !text-[10px]"
                            >
                              Sell All
                            </button>
                            <button
                              type="button"
                              data-testid="trader-sell-custom-choice"
                              onClick={() => {
                                if (isOpeningFrameTickLocked()) return;
                                openingFrameTick();
                                setSellPromptMode('custom');
                                setSellCustomInput('1');
                              }}
                              className="pixel-btn !py-1 !text-[10px]"
                            >
                              Custom Amount
                            </button>
                          </div>
                        ) : (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const clamped = Math.max(
                                1,
                                Math.min(
                                  selectedSlot.qty,
                                  Math.floor(Number(sellCustomInput) || 1)
                                )
                              );
                              setSellCart((prev) => ({
                                ...prev,
                                [selectedSlot.itemId]: clamped,
                              }));
                              setSelectedSellItemId(null);
                            }}
                            className="flex items-center gap-1.5"
                          >
                            <input
                              type="number"
                              data-testid="trader-sell-custom-input"
                              min={1}
                              max={selectedSlot.qty}
                              value={sellCustomInput}
                              onChange={(e) => setSellCustomInput(e.target.value)}
                              className="hud-input flex-1 min-w-0 px-2 py-1 text-xs font-mono-num text-center"
                            />
                            <button
                              type="submit"
                              data-testid="trader-sell-custom-confirm"
                              className="pixel-btn pixel-btn-emerald !px-2.5 !py-1 !text-[10px]"
                            >
                              Add
                            </button>
                          </form>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Selling Cart & Total Order Calculation */}
                  <div
                    data-testid="trader-selling-cart"
                    className="hud-subpanel p-2 flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[#ecf6ff]">Selling Cart</span>
                      <span className="inline-flex items-center gap-1 font-mono-num font-bold text-[#6ee7b7]">
                        <span>{formatHudNumber(totalCartDb)}</span>
                        <DigiBitsIcon className="w-3.5 h-3.5 shrink-0" />
                      </span>
                    </div>

                    {cartEntries.length === 0 ? (
                      <span className="text-[10px] text-[#96b7d8]">
                        Click a crop above to add it to your selling cart.
                      </span>
                    ) : (
                      <>
                        <div className="flex flex-col gap-1 max-h-32 overflow-y-auto pr-0.5">
                          {cartEntries.map((entry) => (
                            <div
                              key={entry.itemId}
                              className="pixel-slot px-2 py-1 flex items-center justify-between gap-2 text-[11px]"
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <img
                                  src={getItemIconUrl(entry.itemId)}
                                  alt={entry.name}
                                  className="w-4 h-4 pixelated shrink-0"
                                  referrerPolicy="no-referrer"
                                />
                                <span className="font-bold text-[#ecf6ff] truncate">
                                  {entry.name}
                                </span>
                                <span className="font-mono-num font-bold text-[#fde68a] shrink-0">
                                  ×{formatHudNumber(entry.qty)}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="inline-flex items-center gap-0.5 font-mono-num font-bold text-[#6ee7b7]">
                                  <span>{formatHudNumber(entry.lineDb)}</span>
                                  <DigiBitsIcon className="w-3 h-3 shrink-0" />
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Remove ${entry.name} from cart`}
                                  onClick={() =>
                                    setSellCart((prev) => {
                                      const next = { ...prev };
                                      delete next[entry.itemId];
                                      return next;
                                    })
                                  }
                                  className="text-[10px] font-bold text-[#fca5a5] hover:text-[#fecaca] cursor-pointer px-0.5"
                                >
                                  ×
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          data-testid="vendor-sell-cart-submit"
                          onClick={() => {
                            if (isOpeningFrameTickLocked()) return;
                            openingFrameTick();
                            onVendorAction?.({
                              action: 'sell_cart',
                              cart: cartEntries.map((c) => ({
                                itemId: c.itemId,
                                qty: c.qty,
                              })),
                            });
                            setSellCart({});
                            setSelectedSellItemId(null);
                          }}
                          className="pixel-btn pixel-btn-gold w-full !py-1 !px-2.5 !text-[11px] font-mono-num flex items-center justify-between gap-1.5"
                        >
                          <span className="font-bold">Sell Cart</span>
                          <span className="px-2 py-0.5 rounded-full bg-[#2a1804]/85 border border-[#f5b942]/65 text-[#fef3c7] font-mono-num font-bold text-[10px] inline-flex items-center gap-1">
                            <span>+{formatHudNumber(totalCartDb)}</span>
                            <DigiBitsIcon className="w-3.5 h-3.5 shrink-0" />
                          </span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Personal Vending Machine Panel */}
            {inspectInfo.vendingMachine && (
              <div className="border-t border-[#2c537e]/60 pt-2 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#5eead4]">Vending Shop</span>
                  <span className="text-[11px] text-[#96b7d8]">
                    By {inspectInfo.vendingMachine.ownerName}
                  </span>
                </div>

                {inspectInfo.vendingMachine.stockItemId > 0 && inspectInfo.vendingMachine.stockQty > 0 ? (
                  <div className="pixel-slot flex items-center justify-between p-2">
                    <div className="flex items-center gap-2">
                      <img
                        src={getItemIconUrl(inspectInfo.vendingMachine.stockItemId)}
                        alt="Stock"
                        className="w-7 h-7 pixelated"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <div className="font-bold text-[#ecf6ff]">
                          {getItemDef(inspectInfo.vendingMachine.stockItemId)?.name} (×
                          {formatHudNumber(inspectInfo.vendingMachine.stockQty)} left)
                        </div>
                        <div className="text-[11px] text-[#fde68a] font-semibold">
                          Price: {formatHudNumber(inspectInfo.vendingMachine.priceQty)}×{' '}
                          {getItemDef(inspectInfo.vendingMachine.priceItemId)?.name}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onBuyVending(inspectInfo.tx, inspectInfo.ty, 1)}
                      className="pixel-btn pixel-btn-emerald !px-2.5 !py-1 !text-[10px]"
                    >
                      Buy 1
                    </button>
                  </div>
                ) : (
                  <div className="pixel-slot text-[11px] text-[#96b7d8] p-2">
                    This Vending Machine is currently out of stock.
                  </div>
                )}

                {(inspectInfo.vendingMachine.ownerId === playerId || isAdminBypass) && (
                  <div className="flex flex-col gap-1.5 border-t border-[#2c537e]/60 pt-2">
                    <span className="text-[11px] font-bold text-[#fde68a]">Owner Management</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={vmItemId}
                        onChange={(e) => setVmItemId(Number(e.target.value))}
                        className="hud-input px-1.5 py-1 text-[11px]"
                      >
                        {tradeablesInBag.map((s, idx) => (
                          <option key={s.rodInstanceId ?? `${s.itemId}-${idx}`} value={s.itemId}>
                            {getItemDef(s.itemId)?.name} ({formatHudNumber(s.qty)})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={vmStockQty}
                        onChange={(e) => setVmStockQty(Math.max(1, Number(e.target.value)))}
                        placeholder="Qty to stock"
                        className="hud-input px-2 py-1 text-[11px] font-mono-num"
                      />
                      <select
                        value={vmPriceItemId}
                        onChange={(e) => setVmPriceItemId(Number(e.target.value))}
                        className="hud-input px-1.5 py-1 text-[11px]"
                      >
                        <option value={ITEM_IDS.GP_RED_BRICKS}>Price in: Red Bricks</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={vmPriceQty}
                        onChange={(e) => setVmPriceQty(Math.max(1, Number(e.target.value)))}
                        placeholder="Price per 1"
                        className="hud-input px-2 py-1 text-[11px] font-mono-num"
                      />
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onConfigureVending(inspectInfo.tx, inspectInfo.ty, {
                            action: 'stock',
                            stockItemId: vmItemId,
                            stockQty: vmStockQty,
                            priceItemId: vmPriceItemId,
                            priceQty: vmPriceQty,
                          })
                        }
                        className="pixel-btn flex-1 !py-1 !text-[10px]"
                      >
                        Stock Machine
                      </button>
                      {(inspectInfo.vendingMachine.stockQty > 0 ||
                        inspectInfo.vendingMachine.earningsQty > 0) && (
                        <button
                          type="button"
                          onClick={() =>
                            onConfigureVending(inspectInfo.tx, inspectInfo.ty, { action: 'withdraw' })
                          }
                          className="pixel-btn pixel-btn-gold flex-1 !py-1 !text-[10px]"
                        >
                          Withdraw ({formatHudNumber(inspectInfo.vendingMachine.earningsQty)} earned)
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Signboard Editor (authorized users only) */}
            {inspectInfo.signText !== undefined && inspectInfo.signText !== null && inspectInfo.canEditSign !== false && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onConfigureSign(inspectInfo.tx, inspectInfo.ty, signDraft);
                }}
                className="border-t border-[#2c537e]/60 pt-2 flex flex-col gap-1.5"
              >
                <span className="text-[11px] font-bold text-[#fde68a]">Signboard Message</span>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    maxLength={80}
                    value={signDraft}
                    onChange={(e) => setSignDraft(e.target.value)}
                    placeholder="Write message on sign..."
                    className="hud-input flex-1 px-2 py-1 text-xs"
                  />
                  <button
                    type="submit"
                    className="pixel-btn pixel-btn-emerald !px-2.5 !py-1 !text-[10px]"
                  >
                    Save
                  </button>
                </div>
              </form>
            )}

            {/* Stone Furnace Panel */}
            {inspectInfo.furnace && (
              <Suspense fallback={<HudLazyFallback label="Loading Furnace..." />}>
                <FurnacePanel
                  furnace={inspectInfo.furnace}
                  inventory={inventory}
                  onCraft={(recipeId) =>
                    onConfigureFurnace(inspectInfo.tx, inspectInfo.ty, { action: 'craft', recipeId })
                  }
                  onCollect={() =>
                    onConfigureFurnace(inspectInfo.tx, inspectInfo.ty, { action: 'collect' })
                  }
                />
              </Suspense>
            )}

            {/* BFG Auto-Collector Panel */}
            {inspectInfo.bfgCollector && (
              <Suspense fallback={<HudLazyFallback label="Loading Collector..." />}>
                <BfgPanel
                  bfg={inspectInfo.bfgCollector}
                  canManage={
                    inspectInfo.bfgCollector.ownerId === playerId ||
                    inspectInfo.worldLock?.ownerId === playerId ||
                    isAdminBypass
                  }
                  onToggle={() =>
                    onConfigureBfg(inspectInfo.tx, inspectInfo.ty, { action: 'toggle' })
                  }
                  onWithdraw={() =>
                    onConfigureBfg(inspectInfo.tx, inspectInfo.ty, { action: 'withdraw' })
                  }
                />
              </Suspense>
            )}

            {/* Matteragen Engine Panel (Claim via Interact UI + -5% time/upgrade) */}
            {inspectInfo.matteragenEngine && (() => {
              const eng = inspectInfo.matteragenEngine;
              const engDef = getItemDef(eng.typeId);
              const branch = getMatteragenBranch(eng.typeId);
              const intervalMs = getEffectiveMatteragenIntervalMs(eng.typeId, eng.level);
              const elapsedMs = Math.max(0, nowMs - (eng.lastHarvestMs || eng.placedAtMs || nowMs));
              const remSec = Math.max(0, Math.ceil((intervalMs - elapsedMs) / 1000));
              const remMin = Math.floor(remSec / 60);
              const remS = remSec % 60;
              const pct = Math.min(100, Math.round((elapsedMs / Math.max(1, intervalMs)) * 100));
              const nextCost = MATTERAGEN_UPGRADE_COSTS[eng.level];
              return (
                <div
                  data-testid="matteragen-panel"
                  className="border-t border-[#2c537e]/60 pt-2 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel text-[10px] text-[#38bdf8]">
                      {engDef?.name ?? 'Matteragen Engine'}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-[6px] bg-[#3b2506]/80 border border-[#f5b942]/60 text-[10px] font-mono-num font-bold text-[#fde68a]">
                      LV. {eng.level}/5
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[#96b7d8]">
                    <span className="uppercase font-bold text-[#ecf6ff]">{branch}</span>
                    {eng.level > 1 && (
                      <span className="font-mono-num font-bold text-[#6ee7b7]">
                        -{(eng.level - 1) * 5}% time
                      </span>
                    )}
                  </div>
                  {eng.isReady ? (
                    <div className="rounded-[8px] bg-[#052e16]/80 border border-[#34d399]/70 p-2 flex flex-col gap-2">
                      <div className="flex flex-wrap gap-1.5 text-[11px] font-mono-num text-[#6ee7b7]">
                        {(eng.storedDrops ?? []).map((d, idx) => (
                          <span
                            key={idx}
                            className="flex items-center gap-1 rounded-[6px] bg-[#071122] px-1.5 py-0.5 border border-[#34d399]/60 text-[#ecf6ff]"
                          >
                            <img
                              src={getItemIconUrl(d.itemId)}
                              alt={getItemDef(d.itemId)?.name ?? 'Block'}
                              className="w-4 h-4 pixelated"
                              referrerPolicy="no-referrer"
                            />
                            <span>
                              {d.count}× {getItemDef(d.itemId)?.name ?? `#${d.itemId}`}
                            </span>
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        data-testid="claim-matteragen-btn"
                        onClick={() => onClaimMatteragen?.(inspectInfo.tx, inspectInfo.ty)}
                        className="pixel-btn pixel-btn-gold w-full !py-1.5 !text-[10px]"
                      >
                        Claim Yield
                      </button>
                    </div>
                  ) : (
                    <div className="hud-subpanel p-2 flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#96b7d8]">Generating</span>
                        <span className="font-mono-num font-bold text-[#38bdf8]">
                          {remMin}m {String(remS).padStart(2, '0')}s
                        </span>
                      </div>
                      <div className="h-2 rounded-[6px] bg-[#060d1b] border border-[#2c537e] overflow-hidden">
                        <div className="h-full rounded-[4px] bg-[#38bdf8] transition-[width]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[10px] rounded-[8px] bg-[#0a2540]/85 border border-[#38bdf8]/45 px-2 py-1">
                    <span className="text-[#cbdcf0] font-semibold">Core Tokens</span>
                    <span className="font-mono-num font-bold text-[#7dd3fc]">
                      {formatHudNumber(worldCoreTokens)}
                    </span>
                  </div>
                  {eng.level < 5 && nextCost ? (
                    <button
                      type="button"
                      data-testid="upgrade-matteragen-btn"
                      disabled={worldCoreTokens < nextCost}
                      onClick={() => onUpgradeMatteragen?.(inspectInfo.tx, inspectInfo.ty)}
                      className="pixel-btn pixel-btn-gold w-full disabled:opacity-45 !text-[10px]"
                    >
                      Upgrade LV. {eng.level + 1} ({formatHudNumber(nextCost)} Tokens)
                    </button>
                  ) : (
                    <span className="text-center font-pixel text-[9px] text-[#fde68a]">
                      MAX LV. 5
                    </span>
                  )}
                </div>
              );
            })()}

            {/* ATM Machine Panel */}
            {inspectInfo.atmMachine && (
              <Suspense fallback={<HudLazyFallback label="Loading ATM..." />}>
                <AtmPanel atm={inspectInfo.atmMachine} nowMs={nowMs} />
              </Suspense>
            )}

            {/* Vaultbox Player Storage Panel (Lv.7 WorldCore Background Upgrade, max 6 slots) */}
            {inspectInfo.vaultbox && (
              <Suspense fallback={<HudLazyFallback label="Loading Vaultbox..." />}>
                <VaultboxPanel
                  vaultbox={inspectInfo.vaultbox}
                  worldOwnerId={worldOwnerId ?? inspectInfo.worldLock?.ownerId ?? null}
                  playerId={playerId}
                  isAdminBypass={isAdminBypass}
                  inventory={inventory}
                  onDeposit={(itemId, qty, slotIndex, invIndex, rodInstanceId, fishInstanceId) =>
                    onConfigureVaultbox?.(inspectInfo.tx, inspectInfo.ty, {
                      action: 'deposit',
                      itemId,
                      qty,
                      slotIndex,
                      invIndex,
                      rodInstanceId,
                      fishInstanceId,
                    })
                  }
                  onWithdraw={(slotIndex, qty) =>
                    onConfigureVaultbox?.(inspectInfo.tx, inspectInfo.ty, {
                      action: 'withdraw',
                      slotIndex,
                      qty,
                    })
                  }
                />
              </Suspense>
            )}

            {/* Scenic Modulator Panel */}
            {inspectInfo.isScenicModulator && (
              <ScenicModulatorModal
                currentTheme={inspectInfo.sceneryTheme ?? 'baseline'}
                inventory={inventory}
                preselectedOrbItemId={inspectInfo.preselectedOrbItemId}
                onApplyOrb={(orbItemId) =>
                  onApplyShifterOrb?.(inspectInfo.tx, inspectInfo.ty, orbItemId)
                }
              />
            )}

            {/* Display Block Panel */}
            {inspectInfo.displayBlock && (
              <DisplayBlockModal
                displayBlock={inspectInfo.displayBlock}
                worldOwnerId={worldOwnerId ?? inspectInfo.worldLock?.ownerId ?? null}
                playerId={playerId}
                isAdminBypass={isAdminBypass}
                inventory={inventory}
                onStore={(opts) =>
                  onConfigureDisplayBlock?.(inspectInfo.tx, inspectInfo.ty, {
                    action: 'store',
                    ...opts,
                  })
                }
                onWithdraw={() =>
                  onConfigureDisplayBlock?.(inspectInfo.tx, inspectInfo.ty, {
                    action: 'withdraw',
                  })
                }
              />
            )}

            {/* Guestbook Panel */}
            {inspectInfo.guestbook && (
              <GuestbookModal
                guestbook={inspectInfo.guestbook}
                worldOwnerId={worldOwnerId ?? inspectInfo.worldLock?.ownerId ?? null}
                playerId={playerId}
                isAdminBypass={isAdminBypass}
                onPost={(message) =>
                  onConfigureGuestbook?.(inspectInfo.tx, inspectInfo.ty, {
                    action: 'post',
                    message,
                  })
                }
                onEditTitle={(title) =>
                  onConfigureGuestbook?.(inspectInfo.tx, inspectInfo.ty, {
                    action: 'edit_title',
                    title,
                  })
                }
                onDeleteEntry={(entryId) =>
                  onConfigureGuestbook?.(inspectInfo.tx, inspectInfo.ty, {
                    action: 'delete_entry',
                    entryId,
                  })
                }
                onWipe={() =>
                  onConfigureGuestbook?.(inspectInfo.tx, inspectInfo.ty, {
                    action: 'wipe',
                  })
                }
              />
            )}

            {/* Endless Fish Archive Panel */}
            {inspectInfo.fishArchive && (
              <FishArchiveModal
                fishArchive={inspectInfo.fishArchive}
                worldOwnerId={worldOwnerId ?? inspectInfo.worldLock?.ownerId ?? null}
                playerId={playerId}
                isAdminBypass={isAdminBypass}
                inventory={inventory}
                onDeposit={(opts) =>
                  onConfigureFishArchive?.(inspectInfo.tx, inspectInfo.ty, {
                    action: 'deposit',
                    ...opts,
                  })
                }
                onDepositAll={() =>
                  onConfigureFishArchive?.(inspectInfo.tx, inspectInfo.ty, {
                    action: 'deposit_all',
                  })
                }
                onWithdraw={(fishInstanceId) =>
                  onConfigureFishArchive?.(inspectInfo.tx, inspectInfo.ty, {
                    action: 'withdraw',
                    fishInstanceId,
                  })
                }
              />
            )}

            {/* Global Exchange Terminal Quick Launch */}
            {inspectInfo.isExchangeTerminal && (
              <div className="border-t border-[#2c537e]/60 pt-2 flex flex-col gap-1.5">
                <span className="text-[11px] text-[#96b7d8]">
                  Trade World Lock bundles cross-world via the Global Exchange.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onDismissInspect();
                    onExchangeAction({ action: 'list' });
                    setActivePanel('exchange');
                  }}
                  className="pixel-btn pixel-btn-gold !text-[11px]"
                >
                  Open Global Exchange
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Perimeter: Temporarily hidden during active fishing (WAITING -> LAND_READY) to clear space for fishing controls.
          - Portrait Mode: Toolbar anchored at the bottom (order-2) retaining full Landscape scaling; Touch Controls elevated directly on top of the toolbar (order-1, tight 4px gap).
          - Landscape Mode: Single bottom row [Left Controls (order-1)] — [Center Toolbar (order-2)] — [Right Controls (order-3)]. */}
      {!isFishingActive && (
      <div
        data-testid="hud-bottom-perimeter"
        data-orientation={activeOrientation}
        className={
          isPortrait
            ? 'flex flex-col items-stretch justify-end gap-1'
            : 'flex flex-row items-end justify-between gap-2'
        }
      >
        {/* Center Hotbar / Toolbar (Bottom-most in Portrait [order-2], Center in Landscape [order-2]; retains identical Landscape scaling in both states) */}
        <div
          data-testid="hud-toolbar-container"
          className="pointer-events-auto order-2 flex flex-col items-center gap-1 self-center max-w-full"
        >
          {(selectedDef || (role === 'admin' && adminWorldEdit)) && (
            <div className="pixel-box !rounded-[8px] text-[10px] font-bold text-[#ecf6ff] px-2.5 py-[2px] whitespace-nowrap max-w-[92vw] truncate">
              {selectedDef ? selectedDef.name : 'System Edit Mode'}
              {role === 'admin' && adminWorldEdit && (
                <span className="text-[#fde68a] font-bold">
                  {' '}
                  · SysEdit Active
                </span>
              )}
            </div>
          )}
          <div
            data-testid="hud-hotbar"
            className="pixel-wood-box !rounded-[9px] flex items-center gap-1 p-1 max-w-full overflow-x-auto"
          >
            {hotbarItemIds.map((itemId, idx) => {
              const isPrimarySlot = idx === 0;
              const primaryBaseToolId = isWearableHandTool(equipped.hand)
                ? equipped.hand!
                : ITEM_IDS.FIST;
              const effectiveId = isPrimarySlot
                ? selectedItemId === ITEM_IDS.WRENCH
                  ? ITEM_IDS.WRENCH
                  : primaryBaseToolId
                : itemId;
              const def = getItemDef(effectiveId);
              const invSlot = inventory.find((s) => s.itemId === effectiveId);
              const isExemptTool =
                isPrimarySlot ||
                effectiveId === ITEM_IDS.FIST ||
                effectiveId === ITEM_IDS.WRENCH;
              const qty = isExemptTool ? null : getQty(effectiveId);
              const active = isPrimarySlot
                ? selectedItemId === primaryBaseToolId || selectedItemId === ITEM_IDS.WRENCH
                : selectedItemId === effectiveId;
              const hasDurability =
                typeof invSlot?.maxDurability === 'number' && invSlot.maxDurability > 0;
              const durRatio = hasDurability
                ? Math.max(
                    0,
                    Math.min(
                      1,
                      (invSlot!.durability ?? invSlot!.maxDurability!) / invSlot!.maxDurability!
                    )
                  )
                : 1;
              const primaryToolLabel = getItemDef(primaryBaseToolId)?.name ?? 'Fist';
              return (
                <button
                  key={`${idx}-${effectiveId}`}
                  type="button"
                  tabIndex={-1}
                  data-testid={`hotbar-slot-${idx + 1}`}
                  aria-label={
                    isPrimarySlot
                      ? `Slot 1: ${
                          selectedItemId === ITEM_IDS.WRENCH
                            ? `Wrench (Tap again for ${primaryToolLabel})`
                            : `${primaryToolLabel} (Tap again for Wrench)`
                        }`
                      : `Slot ${idx + 1}: ${def?.name ?? 'Empty'}`
                  }
                  title={
                    isPrimarySlot
                      ? `${def?.name ?? primaryToolLabel} · Tap while active to toggle ${primaryToolLabel}/Wrench`
                      : def
                        ? `${def.name}${qty !== null ? ` (${formatHudNumber(qty)})` : ''}`
                        : `Slot ${idx + 1}: Empty`
                  }
                  onClick={(e) => {
                    e.currentTarget.blur();
                    if (isPrimarySlot) {
                      if (onTapPrimarySlot) onTapPrimarySlot();
                      else
                        onSelectItem(
                          selectedItemId === primaryBaseToolId ? ITEM_IDS.WRENCH : primaryBaseToolId
                        );
                      return;
                    }
                    setAssignSlot(idx);
                    if (effectiveId !== ITEM_IDS.AIR) onSelectItem(effectiveId);
                  }}
                  className={`pixel-slot relative w-[51px] h-[51px] shrink-0 flex flex-col items-center justify-center touch-none select-none cursor-pointer transition-transform ${
                    active
                      ? effectiveId === ITEM_IDS.WRENCH
                        ? '!bg-[#0c3559] !border-[#38bdf8] -translate-y-0.5 shadow-[0_0_10px_rgba(56,189,248,0.38)]'
                        : '!bg-[#3b2506]/90 !border-[#f5b942] -translate-y-0.5 shadow-[0_0_10px_rgba(245,185,66,0.34)]'
                      : ''
                  }`}
                >
                  {effectiveId !== ITEM_IDS.AIR && (
                    <img
                      src={getItemIconUrl(effectiveId)}
                      alt={def?.name ?? 'Item'}
                      className="pixelated shrink-0 w-[29px] h-[29px]"
                      referrerPolicy="no-referrer"
                    />
                  )}
                  {qty !== null && !hasDurability && (
                    <span
                      data-testid={`hotbar-item-qty-${idx + 1}`}
                      className="absolute bottom-[2px] right-[2px] rounded-full bg-[#060d1b]/95 border border-[#38bdf8]/60 px-[4px] py-[1px] text-[8px] font-mono-num font-bold text-[#ecf6ff] leading-none"
                    >
                      {formatHudNumber(qty)}x
                    </span>
                  )}
                  {hasDurability && (
                    <div className="absolute inset-x-1 bottom-0.5 h-1 rounded-full bg-[#060d1b] overflow-hidden">
                      <div
                        className={`h-full ${
                          durRatio > 0.4 ? 'bg-[#34d399]' : durRatio > 0.15 ? 'bg-[#f5b942]' : 'bg-[#f87171]'
                        }`}
                        style={{ width: `${Math.round(durRatio * 100)}%` }}
                      />
                    </div>
                  )}
                </button>
              );
            })}
            <div className="h-7 w-[1.5px] rounded-full bg-[#2c537e]/80 mx-0.5 shrink-0" />
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-backpack-button"
              aria-label="Backpack Inventory Toggle"
              aria-expanded={activePanel === 'backpack'}
              onClick={(e) => {
                e.currentTarget.blur();
                setActivePanel((cur) => (cur === 'backpack' ? 'none' : 'backpack'));
              }}
              className={`pixel-slot relative w-[51px] h-[51px] shrink-0 flex flex-col items-center justify-center gap-0.5 touch-none select-none cursor-pointer transition-transform ${
                activePanel === 'backpack'
                  ? '!bg-[#3b2506]/90 !border-[#f5b942] text-[#fde68a] -translate-y-0.5'
                  : 'text-[#ecf6ff]'
              }`}
            >
              <Backpack className="w-4 h-4" />
              <span className="text-[7px] font-pixel uppercase leading-none">Bag</span>
            </button>
          </div>
        </div>

        {/* Touch Controls: Elevated directly on top of the toolbar in Portrait (order-1); split left/right of Hotbar in Landscape */}
        <div
          data-testid="hud-touch-controls-row"
          className={
            isPortrait
              ? 'order-1 w-full flex items-end justify-between gap-2'
              : 'contents'
          }
        >
          {/* Left Touch Movement Controls */}
          <div className={`${isPortrait ? '' : 'order-1'} flex-1 flex items-end justify-start`}>
            {touchEnabled && (
              <div
                className={`pointer-events-auto flex items-center ${
                  isPortrait ? 'gap-1.5' : 'gap-2'
                }`}
                data-testid="touch-left-controls"
              >
                <button
                  type="button"
                  aria-label="Move Left"
                  onPointerDown={(e) => {
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // Ignore synthetic pointer capture failure
                    }
                    onTouchMove('left', true);
                  }}
                  onPointerUp={() => onTouchMove('left', false)}
                  onPointerCancel={() => onTouchMove('left', false)}
                  className={`hud-touch-arrow-btn ${
                    isPortrait ? 'w-14 h-14' : 'w-[68px] h-[68px]'
                  } flex items-center justify-center touch-none select-none cursor-pointer`}
                >
                  <PixelArrowIcon
                    direction="left"
                    className={isPortrait ? 'w-9 h-9' : 'w-11 h-11'}
                  />
                </button>
                <button
                  type="button"
                  aria-label="Move Right"
                  onPointerDown={(e) => {
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // Ignore synthetic pointer capture failure
                    }
                    onTouchMove('right', true);
                  }}
                  onPointerUp={() => onTouchMove('right', false)}
                  onPointerCancel={() => onTouchMove('right', false)}
                  className={`hud-touch-arrow-btn ${
                    isPortrait ? 'w-14 h-14' : 'w-[68px] h-[68px]'
                  } flex items-center justify-center touch-none select-none cursor-pointer`}
                >
                  <PixelArrowIcon
                    direction="right"
                    className={isPortrait ? 'w-9 h-9' : 'w-11 h-11'}
                  />
                </button>
              </div>
            )}
          </div>

          {/* Right Touch Punch Joystick & Jump Button */}
          <div className={`${isPortrait ? '' : 'order-3'} flex-1 flex items-end justify-end`}>
            {touchEnabled && (
              <div
                className={`pointer-events-auto flex items-end ${
                  isPortrait ? 'gap-1.5' : 'gap-2'
                }`}
                data-testid="touch-right-controls"
              >
                <PunchJoystick
                  selectedItemId={selectedItemId}
                  isPortrait={isPortrait}
                  onChange={onTouchPunchStick}
                />
                <button
                  type="button"
                  aria-label="Jump"
                  onPointerDown={(e) => {
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // Ignore synthetic pointer capture failure
                    }
                    onTouchJump(true);
                  }}
                  onPointerUp={() => onTouchJump(false)}
                  onPointerCancel={() => onTouchJump(false)}
                  className={`hud-touch-arrow-btn ${
                    isPortrait ? 'w-14 h-14' : 'w-[68px] h-[68px]'
                  } flex items-center justify-center touch-none select-none cursor-pointer`}
                >
                  <PixelArrowIcon
                    direction="up"
                    className={isPortrait ? 'w-9 h-9' : 'w-11 h-11'}
                  />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Gem Store Drawer (anchored below Top-Left Panel View + Chat row) */}
      {activePanel === 'store' && (
        <div
          className={`pointer-events-auto fixed left-2 ${
            isPortrait
              ? 'top-[98px] max-h-[calc(100dvh-13.5rem)]'
              : 'top-[106px] max-h-[calc(100dvh-10.5rem)]'
          } z-20 w-[min(22rem,calc(100vw-1rem))] pixel-box p-3 flex flex-col gap-2.5 text-[#ecf6ff]`}
        >
          <div className="pixel-box-header -mx-3 -mt-3 px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="ui-pixel-heading text-xs text-[#ecf6ff]">Gem Store</h2>
              <span className="inline-flex items-center gap-1 text-xs font-mono-num font-bold text-[#fca5a5]">
                <RedGemIcon className="w-3.5 h-3.5 shrink-0" />
                <AnimatedCurrencyValue value={gems} testId="gemstore-balance-ticker" />
              </span>
            </div>
            <WindowCloseButton
              size="sm"
              testId="store-close-btn"
              ariaLabel="Close Gem Store"
              onClick={() => setActivePanel('none')}
            />
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(['seeds', 'blocks', 'wearables'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setStoreCategory(cat)}
                className={`py-1.5 rounded-[8px] border text-[10px] font-pixel uppercase cursor-pointer whitespace-nowrap transition-colors ${
                  storeCategory === cat
                    ? 'bg-[#0c3559] border-[#38bdf8] text-[#ecf6ff]'
                    : 'bg-[#081223]/80 border-[#284a70] text-[#96b7d8] hover:text-[#ecf6ff]'
                }`}
              >
                {cat === 'seeds' ? 'Farming' : cat === 'blocks' ? 'Blocks & Tech' : 'Gear'}
              </button>
            ))}
          </div>
          <div
            key={storeCategory}
            className="flex flex-col gap-1.5 overflow-y-auto pr-1 hud-subview-enter"
          >
            {(gameConfig.storeListings ?? GEM_STORE_LISTINGS)
              .filter((l) => l.section === storeCategory)
              .map((listing) => {
                const canAfford = gems >= listing.gemPrice;
              return (
                <div
                  key={listing.id}
                  className="pixel-slot flex items-center justify-between gap-2 p-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={getItemIconUrl(listing.iconItemId)}
                      alt={listing.name}
                      className="w-7 h-7 pixelated shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#ecf6ff] leading-tight">{listing.name}</div>
                      <div className="text-[10px] text-[#96b7d8] leading-tight mt-0.5">{listing.description}</div>
                      {listing.randomPool && listing.randomPool.entries.length > 0 && (
                        <div className="text-[10px] text-[#7dd3fc] font-mono-num leading-tight mt-0.5">
                          Core + {listing.randomPool.rolls} random drops from {listing.randomPool.entries.length} items
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid={`gemstore-buy-${listing.id}`}
                    disabled={!canAfford}
                    onClick={() => {
                      if (isOpeningFrameTickLocked()) return;
                      openingFrameTick();
                      onBuyGemStore(listing.id);
                    }}
                    className="pixel-btn pixel-btn-primary disabled:opacity-40 !py-1 !px-2 !text-[10px] font-mono-num inline-flex items-center gap-1.5 shrink-0"
                  >
                    <span className="font-bold text-[9px] whitespace-nowrap">Buy For</span>
                    <span
                      data-testid={`gemstore-price-pill-${listing.id}`}
                      className="px-2 py-0.5 rounded-full bg-[#061224]/90 border border-[#38bdf8]/60 text-[#ecf6ff] font-mono-num font-bold text-[10px] inline-flex items-center gap-0.5"
                    >
                      <span>{formatHudNumber(listing.gemPrice)}</span>
                      <RedGemIcon className="w-3 h-3 shrink-0" />
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Connected Inventory UI: Backpack Layer <-> Player Wardrobe Panel */}
      {activePanel === 'backpack' && (() => {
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
          {/* Top Header Bar: Cleaned out filter buttons, keeping Wardrobe, Admin Clear, Slot Counter + Upgrade, Drop Item, Admin Delete Slot, Close ❌ */}
          <div className="pixel-wood-header -mx-3 -mt-3 px-2.5 py-2 flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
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

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Drop Item button by the close inventory ❌: drops selected item in full quantity */}
              <button
                type="button"
                data-testid="inventory-drop-item-btn"
                disabled={!activeSelectedSlot}
                onClick={() => {
                  if (!activeSelectedSlot) return;
                  onDropInventoryItem?.({
                    itemId: activeSelectedSlot.itemId,
                    qty: activeSelectedSlot.qty,
                    rodInstanceId: activeSelectedSlot.rodInstanceId,
                    fishInstanceId: activeSelectedSlot.fishInstanceId,
                  });
                }}
                title={
                  activeSelectedSlot
                    ? `Drop ${activeSelectedSlot.qty}× ${getItemDef(activeSelectedSlot.itemId)?.name ?? 'Item'} into the world`
                    : 'Select an item slot to drop into the world'
                }
                className="px-2 py-0.5 rounded-[6px] border text-[10px] font-bold cursor-pointer transition-colors bg-[#113255] hover:bg-[#194675] border-[#38bdf8]/80 text-[#e0f2fe] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
              >
                Drop Item
              </button>

              {/* Secondary Admin Delete Slot button right by Drop Item & Close ❌ */}
              {role === 'admin' && (
                <button
                  type="button"
                  data-testid="inventory-admin-delete-slot-btn"
                  disabled={!activeSelectedSlot}
                  onClick={() => {
                    if (!activeSelectedSlot) return;
                    onAdminAction({
                      action: 'delete_inventory_slot',
                      itemId: activeSelectedSlot.itemId,
                      rodInstanceId: activeSelectedSlot.rodInstanceId,
                      fishInstanceId: activeSelectedSlot.fishInstanceId,
                    });
                  }}
                  title={
                    activeSelectedSlot
                      ? `Admin: Delete selected ${getItemDef(activeSelectedSlot.itemId)?.name ?? 'item'} slot`
                      : 'Admin: Select an inventory slot to delete'
                  }
                  className="px-1.5 py-0.5 rounded-[6px] border text-[10px] font-bold cursor-pointer transition-colors bg-[#5c1111] hover:bg-[#7f1d1d] border-[#f87171]/80 text-[#ffe4e6] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  Delete Slot
                </button>
              )}

              <WindowCloseButton
                size="sm"
                testId="backpack-close-btn"
                ariaLabel="Close Backpack"
                onClick={() => {
                  setConfirmClearInv(false);
                  setWardrobeAssortmentSlot(null);
                  setActivePanel('none');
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

          {/* Expanding Top Selected Item Info Window (Occupies the freed-up top area when an inventory tile is selected) */}
          {activeSelectedSlot && activeSelectedDef && (
            <div
              data-testid="inventory-selected-item-info"
              className="rounded-[9px] border border-[#38bdf8]/65 bg-gradient-to-b from-[#0b1f3a]/95 to-[#071426]/95 px-2.5 py-2 flex items-start justify-between gap-2.5 shadow-[inset_0_1px_0_rgba(186,230,253,0.2)]"
            >
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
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
                <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-[#ecf6ff] truncate">
                      {activeSelectedDef.name}
                    </span>
                    {!activeIsFish && (activeSelectedDef.stackLimit ?? 1) > 1 && (
                      <span className="px-1.5 py-0.2 rounded-[4px] bg-[#091c34] border border-[#2b527e] text-[10px] font-mono-num font-bold text-[#7dd3fc]">
                        ×{formatHudNumber(activeSelectedSlot.qty)}
                      </span>
                    )}
                    {activeSelectedDef.farmableTier && (
                      <span className="px-1.5 py-0.2 rounded-[4px] bg-[#062a26] border border-[#2dd4bf]/70 text-[9px] font-mono-num font-bold text-[#5eead4]">
                        Tier {activeSelectedDef.farmableTier}
                      </span>
                    )}
                    {activeWardrobeCat && (
                      <span className="px-1.5 py-0.2 rounded-[4px] bg-[#1e1638] border border-[#a78bfa]/60 text-[9px] font-bold uppercase text-[#ddd6fe]">
                        {activeWardrobeCat}
                      </span>
                    )}
                    {activeSelectedDef.rarity && (
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[#fde68a]">
                        {activeSelectedDef.rarity}
                      </span>
                    )}
                  </div>

                  {/* Item-specific telemetry: Fish ([XS..XL] 0.00kg, depth, gem value), Bait, Rod, Farmablock, Durability */}
                  {activeIsFish && (() => {
                    const activeFishBadge = getFishSizeBadgeSpec(activeSelectedSlot.fishSizeTier);
                    return (
                      <div className="text-[10px] font-mono-num font-bold text-[#6ee7b7] flex items-center gap-1.5 flex-wrap">
                        <span
                          data-testid="selected-fish-size-badge"
                          className={`px-1 py-0.2 rounded-[2px] border text-[9px] font-bold leading-tight ${activeFishBadge.badgeClass}`}
                        >
                          {activeFishBadge.code}
                        </span>
                        <span>{activeFishWeightStr}</span>
                        <span>· Depth {activeSelectedSlot.caughtDepth ?? activeFishSpecies?.depth ?? 1}</span>
                        {activeFishGemVal !== null && (
                          <span className="text-[#fca5a5]">· Value: {activeFishGemVal} Gems</span>
                        )}
                      </div>
                    );
                  })()}

                  {activeBaitProfile && (
                    <div className="text-[10px] font-mono-num font-bold text-[#6ee7b7]">
                      Intended Depth {activeBaitProfile.intendedDepth} · Big Fish +
                      {Math.round(activeBaitProfile.bigFishMagnet * 100)}% · Exotic +
                      {Math.round(activeBaitProfile.exoticFilter * 100)}%
                    </div>
                  )}

                  {activeRodProfile && (
                    <div className="text-[10px] font-mono-num font-bold text-[#7dd3fc]">
                      Handling Quality: {activeRodHandlingLabel} (Lv {activeRodHandlingLv}/5) · Max Depth{' '}
                      {activeRodProfile.maxDepth}
                    </div>
                  )}

                  {typeof activeSelectedSlot.maxDurability === 'number' &&
                    activeSelectedSlot.maxDurability > 0 && (
                      <div className="text-[10px] font-mono-num text-[#fde68a]">
                        Durability:{' '}
                        {activeSelectedSlot.durability ?? activeSelectedSlot.maxDurability}/
                        {activeSelectedSlot.maxDurability}
                      </div>
                    )}

                  {activeSelectedDef.description && (
                    <p className="text-[10px] text-[#96b7d8] leading-snug line-clamp-2">
                      {activeSelectedDef.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Contextual Action Buttons inside the Selected Item Info Window */}
              <div className="flex flex-col items-end gap-1 shrink-0">
                {activeSelectedDef.category === 'consumable' &&
                  !isBaitItem(activeSelectedDef.id) &&
                  !isShifterOrbItem(activeSelectedDef.id) && (
                  <button
                    type="button"
                    data-testid="use-consumable-btn"
                    onClick={() => {
                      onUseConsumable(activeSelectedDef.id);
                      setActivePanel('none');
                    }}
                    className="pixel-btn pixel-btn-emerald !py-1 !px-2.5 !text-[10px]"
                  >
                    Use
                  </button>
                )}
                {((invView === 'wardrobe' && activeWardrobeCat) ||
                  (invView === 'backpack' && isBaitItem(activeSelectedSlot.itemId) && rodEquippedInHand)) && (
                  <button
                    type="button"
                    data-testid="wardrobe-info-equip-btn"
                    onClick={() => {
                      onEquipWearable(activeSelectedSlot.itemId);
                      if (activeWardrobeCat === 'bait' && !activeIsEquippedInWardrobe) {
                        setWardrobeAssortmentSlot(null);
                      }
                    }}
                    className={`pixel-btn !py-1 !px-2.5 !text-[10px] ${
                      activeIsEquippedInWardrobe ? 'pixel-btn-gold' : 'pixel-btn-primary'
                    }`}
                  >
                    {activeIsEquippedInWardrobe ? 'Unequip' : 'Equip'}
                  </button>
                )}
              </div>
            </div>
          )}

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
                        className="h-[58px] sm:h-[64px] w-full rounded-[8px] border border-[#284a70]/55 bg-[#060f1f]/65"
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
                          className="h-[78px] sm:h-[82px] w-full rounded-[8px] border border-[#284a70]/55 bg-[#060f1f]/65"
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
      })()}

      {/* Profile, My Wallet, Masteries, Achievements & Wardrobe Drawer */}
      {activePanel === 'profile' && (() => {
        const nextCropXp = masteryXpForNextLevel(cropMasteryLevel, 'crop');
        const cropPct = Math.min(100, Math.round((cropMasteryXp / Math.max(1, nextCropXp)) * 100));
        const nextFarmXp = masteryXpForNextLevel(farmablockMasteryLevel, 'farmablock');
        const farmPct = Math.min(100, Math.round((farmablockMasteryXp / Math.max(1, nextFarmXp)) * 100));
        return (
          <div
            className={`pointer-events-auto fixed left-2 ${
              isPortrait
                ? 'top-[98px] max-h-[calc(100dvh-13.5rem)]'
                : 'top-[106px] max-h-[calc(100dvh-10.5rem)]'
            } z-20 w-[min(22rem,calc(100vw-1rem))] pixel-box ${
              role === 'admin' ? 'hud-admin-frame' : ''
            } p-3 flex flex-col gap-2.5 text-[#ecf6ff]`}
          >
            <div
              className={`-mx-3 -mt-3 px-3 py-2 flex items-center justify-between gap-2 rounded-t-[8px] border-b ${
                role === 'admin'
                  ? 'border-[#f5b942]/45 bg-[#2a1a08]/75'
                  : 'pixel-box-header'
              }`}
            >
              <div className="flex flex-col gap-1 flex-1 min-w-0">
                <h2 className="flex items-stretch gap-1 w-full min-w-0">
                  <span
                    className={`rounded-[7px] px-2 py-1 flex-1 min-w-0 flex items-center justify-between gap-2 ${
                      role === 'admin' ? 'hud-admin-namebox' : 'hud-metallic-player'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <RoleBadgeIcon
                        kind={role === 'admin' ? 'admin' : worldOwner === playerId ? 'owner' : 'guest'}
                        className="w-6 h-6 shrink-0"
                      />
                      <span
                        className={`hud-nameplate-text text-[19px] font-bold tracking-tight leading-none truncate ${
                          role === 'admin' ? 'text-[#fde047]' : 'text-[#ffffff]'
                        }`}
                      >
                        {playerName}
                      </span>
                    </span>
                    <span
                      className={`text-xs font-mono-num font-bold leading-none shrink-0 ${
                        role === 'admin' ? 'text-[#fde68a]' : 'text-[#ecf6ff]'
                      }`}
                    >
                      Lv.{formatHudNumber(level)}
                    </span>
                  </span>
                </h2>
                <p
                  className={`text-[11px] font-mono-num px-0.5 ${
                    role === 'admin' ? 'text-[#fcd34d]' : 'text-[#96b7d8]'
                  }`}
                >
                  XP {formatHudNumber(xp)}/{formatHudNumber(nextXp)} · {claimedAchievements.length}/{ACHIEVEMENTS.length} Ach
                </p>
              </div>
              <WindowCloseButton
                size="sm"
                testId="profile-close-btn"
                ariaLabel="Close Profile"
                onClick={() => setActivePanel('none')}
              />
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                data-testid="profile-tab-wallet"
                onClick={() => setProfileTab('wallet')}
                className={`py-1 rounded-[8px] border text-[11px] font-bold cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                  profileTab === 'wallet'
                    ? 'bg-[#0c3559] border-[#38bdf8] text-[#ecf6ff]'
                    : 'bg-[#081223]/80 border-[#284a70] text-[#96b7d8] hover:text-[#ecf6ff]'
                }`}
              >
                <Wallet className="w-3 h-3" />
                <span>My Wallet</span>
              </button>
              <button
                type="button"
                data-testid="profile-tab-achievements"
                onClick={() => setProfileTab('achievements')}
                className={`py-1 rounded-[8px] border text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  profileTab === 'achievements'
                    ? 'bg-[#0c3559] border-[#38bdf8] text-[#ecf6ff]'
                    : 'bg-[#081223]/80 border-[#284a70] text-[#96b7d8] hover:text-[#ecf6ff]'
                }`}
              >
                Achievements
              </button>
              <button
                type="button"
                data-testid="profile-tab-wardrobe"
                onClick={() => setProfileTab('wardrobe')}
                className={`py-1 rounded-[8px] border text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  profileTab === 'wardrobe'
                    ? 'bg-[#0c3559] border-[#38bdf8] text-[#ecf6ff]'
                    : 'bg-[#081223]/80 border-[#284a70] text-[#96b7d8] hover:text-[#ecf6ff]'
                }`}
              >
                Gear ({wearablesInBag.length})
              </button>
            </div>

            {profileTab === 'wallet' && (
              <div data-testid="profile-wallet-panel" className="flex flex-col gap-2 overflow-y-auto pr-0.5 hud-subview-enter">
                {/* Currency Balances — Brick Pill by Brick Pill */}
                <div className="flex flex-col gap-1.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="pixel-slot p-2 flex flex-col gap-0.5">
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold text-[#fca5a5]">
                        <RedGemIcon className="w-3 h-3 shrink-0" />
                        <span>Gems</span>
                      </span>
                      <span className="text-sm font-mono-num font-bold text-[#ecf6ff]">
                        <AnimatedCurrencyValue value={gems} testId="wallet-gems-ticker" />
                      </span>
                    </div>
                    <div className="pixel-slot p-2 flex flex-col gap-0.5">
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold text-[#5eead4]">
                        <DigiBitsIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>DigiBits</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-sm font-mono-num font-bold text-[#fde68a]">
                        <AnimatedCurrencyValue value={alterbits} testId="wallet-alterbits-ticker" />
                        <DigiBitsIcon className="w-3.5 h-3.5 shrink-0" />
                      </span>
                    </div>
                  </div>
                  {pixobytes > 0 && (
                    <div
                      data-testid="profile-wallet-pixobyte-brick"
                      className="pixel-slot px-2.5 py-1.5 flex items-center justify-between gap-2 !border-[#2dd4bf]/60 !bg-[#0a2335]/85"
                    >
                      <span className="inline-flex items-center gap-1.5 text-[11px] uppercase font-bold text-[#5eead4]">
                        <PixobyteIcon size={18} className="shrink-0" />
                        <span>Pixobyte</span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#061121] border border-[#2dd4bf]/60 text-xs font-mono-num font-bold text-[#ecf6ff]">
                        <AnimatedCurrencyValue value={pixobytes} testId="wallet-pixobytes-ticker" />
                      </span>
                    </div>
                  )}
                </div>

                {/* Sub-Category Mastery Tracks */}
                <div className="hud-subpanel p-2 flex flex-col gap-2">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[#6ee7b7]">Crop Mastery</span>
                      <span className="font-mono-num font-bold text-[#ecf6ff]">
                        LVL {formatHudNumber(cropMasteryLevel)} · {formatHudNumber(cropMasteryXp)}/{formatHudNumber(nextCropXp)} XP
                      </span>
                    </div>
                    <div className="h-2 rounded-[6px] bg-[#060d1b] border border-[#2c537e] overflow-hidden">
                      <div className="h-full rounded-[4px] bg-[#34d399]" style={{ width: `${cropPct}%` }} />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[#7dd3fc]">Farmablock Mastery</span>
                      <span className="font-mono-num font-bold text-[#ecf6ff]">
                        LVL {formatHudNumber(farmablockMasteryLevel)} · {formatHudNumber(farmablockMasteryXp)}/{formatHudNumber(nextFarmXp)} XP
                      </span>
                    </div>
                    <div className="h-2 rounded-[6px] bg-[#060d1b] border border-[#2c537e] overflow-hidden">
                      <div className="h-full rounded-[4px] bg-[#38bdf8]" style={{ width: `${farmPct}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {profileTab === 'achievements' && (
              <div className="flex flex-col gap-1 overflow-y-auto pr-1">
                {ACHIEVEMENTS.map((ach) => {
                  const progress = Math.min(ach.target, stats[ach.statKey] ?? 0);
                  const claimed = claimedAchievements.includes(ach.id);
                  const ready = progress >= ach.target && !claimed;
                  return (
                    <div
                      key={ach.id}
                      className="pixel-slot flex items-center justify-between gap-2 px-2 py-1.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-bold text-[#ecf6ff] truncate">{ach.name}</div>
                        <div className="text-[10px] font-mono-num text-[#fde68a] flex items-center gap-1 flex-wrap">
                          <span>
                            {formatHudNumber(progress)}/{formatHudNumber(ach.target)} ·
                          </span>
                          <span className="inline-flex items-center gap-0.5 font-bold text-[#fca5a5]">
                            <span>+{formatHudNumber(ach.gemReward)}</span>
                            <RedGemIcon className="w-2.5 h-2.5 shrink-0" />
                          </span>
                          <span>· +{formatHudNumber(ach.xpReward)}XP</span>
                        </div>
                      </div>
                      {claimed ? (
                        <span className="px-2 py-0.5 rounded-[6px] bg-[#052e16]/80 border border-[#34d399]/65 text-[10px] font-bold text-[#6ee7b7] shrink-0">
                          Claimed
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => onClaimAchievement(ach.id)}
                          className="pixel-btn pixel-btn-emerald disabled:opacity-40 !py-1 !px-2 !text-[10px] shrink-0"
                        >
                          Claim
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {profileTab === 'wardrobe' && (
              <div className="flex flex-col gap-2 overflow-y-auto pr-1">
                {wearablesInBag.length === 0 ? (
                  <p className="text-xs text-[#96b7d8]">
                    No wearables or handheld tools owned yet.
                  </p>
                ) : (
                  wearablesInBag.map((slot, idx) => {
                    const def = getItemDef(slot.itemId);
                    if (!def) return null;
                    const slotCat = getWardrobeSlotForItem(slot.itemId);
                    const isEq = Boolean(
                      slotCat && equipped[slotCat] === slot.itemId
                    );
                    return (
                      <div
                        key={slot.rodInstanceId ?? `${slot.itemId}-${idx}`}
                        className="pixel-slot flex items-center justify-between p-2"
                      >
                        <div className="flex items-center gap-2">
                          <img
                            src={getItemIconUrl(slot.itemId)}
                            alt={def.name}
                            className="w-7 h-7 pixelated"
                            referrerPolicy="no-referrer"
                          />
                          <div>
                            <div className="text-xs font-bold text-[#ecf6ff]">{def.name}</div>
                            <div className="text-[10px] text-[#7dd3fc] uppercase">
                              {slotCat ?? 'gear'}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onEquipWearable(slot.itemId)}
                          className={`pixel-btn !py-1 !px-2.5 !text-[10px] ${
                            isEq ? 'pixel-btn-gold' : 'pixel-btn-primary'
                          }`}
                        >
                          {isEq ? 'Unequip' : 'Equip'}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* Public Player Profile Modal (opened via Wrench click on nearby player) */}
      {publicProfile && (
        <div
          data-testid="public-profile-modal"
          className="pointer-events-auto fixed inset-0 z-30 bg-[#040814]/65 backdrop-blur-[3px] flex items-center justify-center p-3"
        >
          <div
            className={`w-full max-w-xs pixel-box p-3 flex flex-col gap-2.5 text-[#ecf6ff] ${
              publicProfile.role === 'admin' ? 'hud-admin-frame' : ''
            }`}
          >
            <div
              className={`-mx-3 -mt-3 px-3 py-2 flex items-center justify-between gap-2 rounded-t-[8px] border-b ${
                publicProfile.role === 'admin'
                  ? 'border-[#f5b942]/45 bg-[#2a1a08]/75'
                  : 'pixel-box-header'
              }`}
            >
              <div
                className={`rounded-[7px] px-2.5 py-1 flex-1 min-w-0 flex items-center justify-between gap-1.5 ${
                  publicProfile.role === 'admin' ? 'hud-admin-namebox' : 'hud-metallic-player'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <RoleBadgeIcon
                    kind={publicProfile.role === 'admin' ? 'admin' : 'guest'}
                    className="w-6 h-6 shrink-0"
                  />
                  <h2
                    className={`hud-nameplate-text text-[18px] font-bold tracking-tight leading-none truncate ${
                      publicProfile.role === 'admin' ? 'text-[#fde047]' : 'text-[#ffffff]'
                    }`}
                  >
                    {publicProfile.playerName}
                  </h2>
                </div>
                <span className="px-1.5 py-0.5 rounded-[5px] bg-[#060d1b]/90 border border-[#38bdf8]/45 text-[9px] font-bold text-[#ecf6ff] shrink-0">
                  {publicProfile.role === 'admin' ? 'ADMIN' : 'EXPLORER'}
                </span>
              </div>
              <WindowCloseButton
                size="sm"
                testId="public-profile-close-btn"
                ariaLabel="Close Player Profile"
                onClick={() => onDismissPublicProfile?.()}
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <div className="pixel-slot p-2">
                <div className="text-[9px] text-[#7dd3fc] uppercase font-bold">Player Level</div>
                <div className="font-mono-num font-bold text-[#ecf6ff]">
                  LVL {formatHudNumber(publicProfile.level)}
                </div>
              </div>
              <div className="pixel-slot p-2">
                <div className="text-[9px] text-[#7dd3fc] uppercase font-bold">Achievements</div>
                <div className="font-mono-num font-bold text-[#fde68a]">
                  {publicProfile.claimedAchievementsCount}/{publicProfile.totalAchievementsCount}
                </div>
              </div>
              <div className="pixel-slot p-2">
                <div className="text-[9px] text-[#6ee7b7] uppercase font-bold">Crop Mastery</div>
                <div className="font-mono-num font-bold text-[#6ee7b7]">
                  LVL {formatHudNumber(publicProfile.cropMasteryLevel)}
                </div>
              </div>
              <div className="pixel-slot p-2">
                <div className="text-[9px] text-[#7dd3fc] uppercase font-bold">Farmablock Mastery</div>
                <div className="font-mono-num font-bold text-[#7dd3fc]">
                  LVL {formatHudNumber(publicProfile.farmablockMasteryLevel)}
                </div>
              </div>
            </div>

            {publicProfile.ownedWorldName && (
              <div className="pixel-slot p-2 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="text-[9px] text-[#96b7d8] uppercase">Personal World</div>
                  <div className="font-bold text-[#fde68a] truncate">
                    {publicProfile.ownedWorldName}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onJoinWorld(publicProfile.ownedWorldName!);
                    onDismissPublicProfile?.();
                  }}
                  className="pixel-btn pixel-btn-primary !py-1 !px-2.5 !text-[10px] shrink-0"
                >
                  Visit
                </button>
              </div>
            )}

            {publicProfile.playerId !== playerId &&
              !friends.some((f) => f.id === publicProfile.playerId) && (
                <button
                  type="button"
                  onClick={() => {
                    onFriendAction('send_request', publicProfile.playerName);
                  }}
                  className="pixel-btn pixel-btn-emerald w-full !py-1.5 !text-[10px]"
                >
                  Add Friend
                </button>
              )}
          </div>
        </div>
      )}

      {/* World Chat & System Action Log Drawer (Memoized Sub-Panel) */}
      {activePanel === 'chat' && (
        <ChatDrawer
          isPortrait={isPortrait}
          worldName={worldName}
          chatSubTab={chatSubTab}
          onChangeTab={setChatSubTab}
          unreadSystemCount={unreadSystemCount}
          unreadSystemTone={unreadSystemTone}
          onClearUnreadSystem={() => setUnreadSystemCount(0)}
          chatMessages={chatMessages}
          systemLogs={systemLogs}
          onSendChat={onSendChat}
          onChatTyping={onChatTyping}
          onClearSystemLogs={onClearSystemLogs}
          onClose={() => setActivePanel('none')}
        />
      )}

      {/* Global World Lock Exchange Drawer (Lazy-Loaded) */}
      {activePanel === 'exchange' && (
        <div className="pointer-events-auto fixed inset-x-2 top-2 bottom-2 md:inset-x-auto md:top-10 md:bottom-auto md:right-3 md:w-[min(680px,94vw)] md:h-[min(84dvh,620px)] z-30 pixel-box p-3 flex flex-col overflow-hidden">
          <Suspense fallback={<HudLazyFallback label="Loading Exchange..." />}>
            <ExchangeModal
              playerId={playerId}
              gems={gems}
              inventory={inventory}
              unclaimedWl={unclaimedWl}
              exchange={exchange}
              onRefresh={() => onExchangeAction({ action: 'list' })}
              onPostListing={(opts) => onExchangeAction({ action: 'post', ...opts })}
              onBuyListing={(listingId) => onExchangeAction({ action: 'buy', listingId })}
              onCancelListing={(listingId) => onExchangeAction({ action: 'cancel', listingId })}
              onClaimWl={() => onExchangeAction({ action: 'claim_wl' })}
              onClose={() => setActivePanel('none')}
            />
          </Suspense>
        </div>
      )}

      {/* In-World Administrator Dev Config & System World Modifier Panel (Lazy-Loaded) */}
      {activePanel === 'admin' && role === 'admin' && (
        <div
          data-testid="hud-admin-panel-wrapper"
          data-orientation={activeOrientation}
          className={`pointer-events-auto fixed z-30 pixel-box hud-admin-frame flex flex-col overflow-hidden ${
            isPortrait
              ? 'inset-x-1.5 top-1.5 bottom-1.5 p-2'
              : 'inset-x-2 top-1.5 bottom-1.5 md:inset-x-3 md:top-2 md:bottom-2 p-2 sm:p-3'
          }`}
        >
          <Suspense fallback={<HudLazyFallback label="Loading Admin Suite..." />}>
            <AdminPanel
              gameConfig={gameConfig}
              inWorld={true}
              worldName={worldName}
              coords={coords}
              inventory={inventory}
              equipped={equipped}
              adminWorldEdit={adminWorldEdit}
              adminBrushItemId={adminBrushItemId}
              onToggleAdminWorldEdit={onToggleAdminWorldEdit}
              onSaveConfig={onUpdateGameConfig}
              onAdminAction={onAdminAction}
              worlds={worlds}
              onRefreshWorlds={onRefreshWorlds}
              onWarpWorld={(target) => {
                onJoinWorld(target);
                setActivePanel('none');
              }}
              entitiesSnapshot={entitiesSnapshot}
              onRefreshEntities={onRefreshEntities}
              onTeleportEntity={onTeleportEntity}
              orientation={activeOrientation}
              onClose={() => setActivePanel('none')}
            />
          </Suspense>
        </div>
      )}

      {/* Redesigned In-Game Menu Modal (Memoized Sub-Panel) */}
      {mode === 'paused' && (
        <PauseMenuModal
          worldName={worldName}
          ownedWorldName={ownedWorldName}
          playerId={playerId}
          playerName={playerName}
          worldOwner={worldOwner}
          playerCount={playerCount}
          level={level}
          xp={xp}
          gems={gems}
          alterbits={alterbits}
          pixobytes={pixobytes}
          cropMasteryXp={cropMasteryXp}
          cropMasteryLevel={cropMasteryLevel}
          farmablockMasteryXp={farmablockMasteryXp}
          farmablockMasteryLevel={farmablockMasteryLevel}
          inventory={inventory}
          equipped={equipped}
          stats={stats}
          claimedAchievements={claimedAchievements}
          friends={friends}
          incomingRequests={incomingRequests}
          role={role}
          adminWorldEdit={Boolean(adminWorldEdit)}
          friendsCount={friends.length}
          incomingRequestsCount={incomingRequests.length}
          showPanelView={showPanelView}
          touchEnabled={touchEnabled}
          muted={muted}
          isFullscreen={isFullscreen}
          showGhostPreview={Boolean(showGhostPreview)}
          showReachRing={Boolean(showReachRing)}
          onResume={onResume}
          onRespawn={onRespawn}
          onOpenPanel={(panel) => setActivePanel(panel)}
          onClaimAchievement={onClaimAchievement}
          onEquipWearable={onEquipWearable}
          onFriendAction={onFriendAction}
          onJoinWorld={onJoinWorld}
          onEnterMyWorld={onEnterMyWorld}
          onTogglePanelView={() => setShowPanelView((v) => !v)}
          onToggleTouch={onToggleTouch}
          onToggleMute={onToggleMute}
          onToggleFullscreen={() => void toggleFullscreen()}
          onToggleGhostPreview={onToggleGhostPreview}
          onToggleReachRing={onToggleReachRing}
          onToggleAdminWorldEdit={onToggleAdminWorldEdit}
          onReturnToHub={onReturnToHub}
          onLeaveWorld={onLeaveWorld}
        />
      )}

      {/* WorldCore Lv.7 Vaultbox Interactive Placement Prompt */}
      {vaultboxPlacementActive && (
        <div
          data-testid="vaultbox-placement-banner"
          className="pointer-events-auto fixed top-16 left-1/2 -translate-x-1/2 z-30 pixel-box px-3.5 py-2 flex items-center gap-3 !border-[#34d399] shadow-lg"
        >
          <span className="text-xs font-bold text-[#6ee7b7]">
            Tap any highlighted green tile within 5 tiles of WorldCore to place Vaultbox
          </span>
          <button
            type="button"
            data-testid="vaultbox-placement-cancel"
            onClick={() => onCancelWorldCoreVaultboxPlacement?.()}
            className="pixel-btn pixel-btn-danger !py-1 !px-2.5 !text-[10px] shrink-0"
          >
            Cancel
          </button>
        </div>
      )}

      {/* WorldCore Lv.10 Fish Archive Interactive Placement Prompt */}
      {fishArchivePlacementActive && (
        <div
          data-testid="fish-archive-placement-banner"
          className="pointer-events-auto fixed top-16 left-1/2 -translate-x-1/2 z-30 pixel-box px-3.5 py-2 flex items-center gap-3 !border-[#22d3ee] shadow-lg"
        >
          <span className="text-xs font-bold text-[#67e8f9]">
            Tap any highlighted cyan tile within 5 tiles of WorldCore to place Fish Archive
          </span>
          <button
            type="button"
            data-testid="fish-archive-placement-cancel"
            onClick={() => onCancelWorldCoreFishArchivePlacement?.()}
            className="pixel-btn pixel-btn-danger !py-1 !px-2.5 !text-[10px] shrink-0"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
};
