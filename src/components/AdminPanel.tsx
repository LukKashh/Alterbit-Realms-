import React, { useState, useMemo } from 'react';
import {
  CATALOG,
  isCropBlock,
  isCropItem,
  isCropSeed,
  isStandardBaselineBlock,
  type DropEntry,
  type ItemDefinition,
  type ItemRarity,
} from '../game/catalog.ts';
import { getAllCatalogItemsSorted } from '../game/catalogIndex.ts';
import {
  cloneGameConfig,
  getEffectiveItemDef,
  type GameConfig,
  type ItemConfigOverride,
} from '../game/config.ts';
import { getItemIconUrl, type EquippedWearables } from '../game/pixelArt.ts';
import type { RodHandlingQualityLevel } from '../game/fishing.ts';
import { useViewportOrientation, type DeviceOrientation } from '../game/orientation.ts';
import { AdminWorldsBrowser } from './AdminWorldsBrowser.tsx';
import { AdminDatasetPanel } from './AdminDatasetPanel.tsx';
import { AdminEntityPanel, type WorldEntitiesSnapshot } from './AdminEntityPanel.tsx';
import { AdminTextureStudio } from './AdminTextureStudio.tsx';
import { AdminFishingPanel } from './AdminFishingPanel.tsx';
import { RedGemIcon } from './RedGemIcon.tsx';
import { WindowCloseButton } from './WindowCloseButton.tsx';
import { isOpeningFrameTickLocked, openingFrameTick } from '../game/openingFrameTick.ts';
import type { InventorySlot, WorldSummary } from '../game/network.ts';
import {
  Shield,
  Search,
  Check,
  X,
  Sliders,
  Trash2,
  RotateCcw,
  AlertTriangle,
  Undo2,
  Wand2,
  Globe,
  ArrowLeft,
  Layers,
  ChevronRight,
  Users,
  Paintbrush,
  Fish,
} from 'lucide-react';

export interface AdminActionPayload {
  action:
    | 'grant_item'
    | 'grant_gems'
    | 'clear_inventory'
    | 'delete_inventory_slot'
    | 'set_rod_quality'
    | 'grow_all_trees'
    | 'reset_config'
    | 'rebuild_nexus'
    | 'sys_paint_tile'
    | 'sys_clear_tile'
    | 'sys_fill_rect'
    | 'sys_set_spawn'
    | 'sys_reset_world';
  itemId?: number;
  qty?: number;
  gems?: number;
  slotIndex?: number;
  rodInstanceId?: string;
  rodHandlingQuality?: RodHandlingQualityLevel;
  fishInstanceId?: string;
  tx?: number;
  ty?: number;
  tx2?: number;
  ty2?: number;
  layer?: 'fg' | 'bg' | 'both';
  inventoryLayer?: 'backpack' | 'wardrobe' | 'all';
}

export interface AdminPanelProps {
  gameConfig: GameConfig;
  onSaveConfig: (cfg: GameConfig) => void;
  onAdminAction?: (opts: AdminActionPayload) => void;
  inWorld?: boolean;
  worldName?: string;
  coords?: { tx: number; ty: number };
  inventory?: InventorySlot[];
  equipped?: EquippedWearables;
  adminWorldEdit?: boolean;
  adminBrushItemId?: number | null;
  onToggleAdminWorldEdit?: (enabled: boolean, brushItemId?: number | null) => void;
  worlds?: WorldSummary[];
  onRefreshWorlds?: () => void;
  onWarpWorld?: (worldName: string) => void;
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
  initialView?: 'selection' | 'catalog' | 'worlds' | 'datasets' | 'entities' | 'textures' | 'fishing';
  onClose: () => void;
}

type FilterCategory =
  | 'all'
  | 'foreground'
  | 'farmable'
  | 'crop'
  | 'seed'
  | 'background'
  | 'interactive'
  | 'wearable'
  | 'audit_non_baseline'
  | 'audit_edited'
  | 'audit_missing_drops';

interface UndoSnapshotEntry {
  itemId: number;
  hadOverride: boolean;
  previousOverride?: ItemConfigOverride;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  gameConfig,
  onSaveConfig,
  onAdminAction,
  worldName,
  coords,
  inventory = [],
  equipped,
  adminWorldEdit = false,
  adminBrushItemId = null,
  onToggleAdminWorldEdit,
  worlds = [],
  onRefreshWorlds,
  onWarpWorld,
  entitiesSnapshot = null,
  onRefreshEntities,
  onTeleportEntity,
  orientation: propOrientation,
  initialView = 'selection',
  onClose,
}) => {
  const trackedOrientation = useViewportOrientation();
  const activeOrientation: DeviceOrientation = propOrientation ?? trackedOrientation;
  const isPortrait = activeOrientation === 'portrait';

  const [adminView, setAdminView] = useState<
    'selection' | 'catalog' | 'worlds' | 'datasets' | 'entities' | 'textures' | 'fishing'
  >(initialView);
  const [textureStudioItemId, setTextureStudioItemId] = useState<number | null>(null);

  const switchAdminView = (
    nextView: 'selection' | 'catalog' | 'worlds' | 'datasets' | 'entities' | 'textures' | 'fishing'
  ) => {
    if (isOpeningFrameTickLocked()) return;
    openingFrameTick();
    setAdminView(nextView);
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<FilterCategory>('all');

  // Persistent Multi-Select state
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchConfirmPending, setBatchConfirmPending] = useState(false);

  // Batch Editor fields + Per-field Apply checkboxes
  const [applyHardness, setApplyHardness] = useState(false);
  const [batchHardness, setBatchHardness] = useState<number>(3);

  const [applyRarity, setApplyRarity] = useState(false);
  const [batchRarity, setBatchRarity] = useState<ItemRarity>('common');

  const [applyXp, setApplyXp] = useState(false);
  const [batchXp, setBatchXp] = useState<number>(1);

  const [applyGems, setApplyGems] = useState(false);
  const [batchGems, setBatchGems] = useState<number>(0);

  const [applyDrops, setApplyDrops] = useState(false);
  const [batchSelfDropMode, setBatchSelfDropMode] = useState(true);
  const [batchSelfDropChance, setBatchSelfDropChance] = useState<number>(0.125);
  const [batchSelfDropQty, setBatchSelfDropQty] = useState<number>(1);
  const [batchExtraDrops, setBatchExtraDrops] = useState<DropEntry[]>([]);
  const [batchDropSearch, setBatchDropSearch] = useState('');

  // 1-Step Per-Item Snapshot Undo
  const [lastBatchSnapshot, setLastBatchSnapshot] = useState<UndoSnapshotEntry[] | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  // Single-item inspector state
  const [inspectedItemId, setInspectedItemId] = useState<number | null>(null);
  const [editHardness, setEditHardness] = useState<number>(3);
  const [editRarity, setEditRarity] = useState<ItemRarity>('common');
  const [editXp, setEditXp] = useState<number>(1);
  const [editGems, setEditGems] = useState<number>(0);
  const [editGrowthTimeSec, setEditGrowthTimeSec] = useState<number>(30);
  const [editDrops, setEditDrops] = useState<DropEntry[]>([]);
  const [extraDropSearch, setExtraDropSearch] = useState('');

  const showToast = (msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => {
      setStatusToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const allItems = useMemo(() => {
    return getAllCatalogItemsSorted().map((item) => getEffectiveItemDef(item.id, gameConfig) ?? item);
  }, [gameConfig]);

  const isNonBaselineBlock = (item: ItemDefinition): boolean => {
    if (!isStandardBaselineBlock(item)) return false;
    const drops = item.drops ?? [];
    const hasExactSelfDrop =
      drops.length === 1 &&
      drops[0].itemId === item.id &&
      Math.abs(drops[0].chance - 0.125) < 0.0001 &&
      drops[0].minQty === 1 &&
      drops[0].maxQty === 1;
    const hasZeroGems = (item.gemValue ?? 0) === 0;
    const hasOneXp = (item.xpValue ?? 1) === 1;
    return !(hasExactSelfDrop && hasZeroGems && hasOneXp);
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      if (q && !item.name.toLowerCase().includes(q) && !String(item.id).includes(q)) {
        return false;
      }
      switch (categoryFilter) {
        case 'foreground':
          return item.category === 'foreground' && !item.farmableTier && !isCropBlock(item.id);
        case 'farmable':
          return item.category === 'farmable';
        case 'crop':
          return isCropBlock(item.id) || isCropItem(item.id) || isCropSeed(item.id);
        case 'seed':
          return item.category === 'seed';
        case 'background':
          return item.category === 'background';
        case 'interactive':
          return item.category === 'interactive';
        case 'wearable':
          return (
            item.category === 'wearable' ||
            item.category === 'tool' ||
            item.category === 'consumable'
          );
        case 'audit_non_baseline':
          return isNonBaselineBlock(item);
        case 'audit_edited':
          return Boolean(gameConfig.itemOverrides?.[item.id]);
        case 'audit_missing_drops':
          return (
            item.breakable &&
            (item.category === 'foreground' ||
              item.category === 'background' ||
              item.category === 'interactive') &&
            (!item.drops || item.drops.length === 0)
          );
        default:
          return true;
      }
    });
  }, [allItems, searchQuery, categoryFilter, gameConfig.itemOverrides]);

  const inspectedItem = useMemo(() => {
    if (inspectedItemId === null) return null;
    return getEffectiveItemDef(inspectedItemId, gameConfig) ?? CATALOG[inspectedItemId] ?? null;
  }, [inspectedItemId, gameConfig]);

  const openInspector = (item: ItemDefinition) => {
    setInspectedItemId(item.id);
    setEditHardness(item.hardness ?? 3);
    setEditRarity(item.rarity ?? 'common');
    setEditXp(item.xpValue ?? 1);
    setEditGems(item.gemValue ?? 0);
    setEditGrowthTimeSec(Math.max(5, Math.round((item.growthTimeMs ?? 30000) / 1000)));
    setEditDrops(item.drops ? item.drops.map((d) => ({ ...d })) : []);
    setExtraDropSearch('');
  };

  const handleTileTap = (item: ItemDefinition) => {
    if (multiSelectMode) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(item.id)) {
          next.delete(item.id);
        } else {
          next.add(item.id);
        }
        return next;
      });
    } else {
      openInspector(item);
    }
  };

  const handleSaveSingleItem = () => {
    if (!inspectedItem) return;
    const nextCfg = cloneGameConfig(gameConfig);
    const prevOverride = nextCfg.itemOverrides[inspectedItem.id];
    setLastBatchSnapshot([
      {
        itemId: inspectedItem.id,
        hadOverride: Boolean(prevOverride),
        previousOverride: prevOverride ? JSON.parse(JSON.stringify(prevOverride)) : undefined,
      },
    ]);

    const override: ItemConfigOverride = {
      ...(prevOverride ?? {}),
      hardness: Math.max(1, Math.round(Number(editHardness) || 1)),
      rarity: editRarity,
      xpValue: Math.max(0, Math.round(Number(editXp) || 0)),
      gemValue: Math.max(0, Math.round(Number(editGems) || 0)),
      drops: editDrops.map((d) => ({
        itemId: d.itemId,
        chance: Math.max(0, Math.min(1, Number(d.chance) || 0)),
        minQty: Math.max(1, Math.round(Number(d.minQty) || 1)),
        maxQty: Math.max(1, Math.round(Number(d.maxQty) || 1)),
      })),
    };
    if (inspectedItem.category === 'seed') {
      override.growthTimeMs = Math.max(5, Math.round(Number(editGrowthTimeSec) || 5)) * 1000;
    }

    nextCfg.itemOverrides[inspectedItem.id] = override;
    onSaveConfig(nextCfg);
    showToast(`Saved ${inspectedItem.name}`);
    setInspectedItemId(null);
  };

  const handleResetSingleItem = () => {
    if (!inspectedItem) return;
    const nextCfg = cloneGameConfig(gameConfig);
    delete nextCfg.itemOverrides[inspectedItem.id];
    onSaveConfig(nextCfg);
    showToast(`Reset ${inspectedItem.name} to default`);
    setInspectedItemId(null);
  };

  const applyStandardBaselinePreset = () => {
    setApplyHardness(false);
    setApplyRarity(false);
    setApplyXp(true);
    setBatchXp(1);
    setApplyGems(true);
    setBatchGems(0);
    setApplyDrops(true);
    setBatchSelfDropMode(true);
    setBatchSelfDropChance(0.125);
    setBatchSelfDropQty(1);
    setBatchExtraDrops([]);
    setBatchConfirmPending(false);
  };

  const openMultiSetModal = () => {
    if (selectedIds.size === 0) return;
    setBatchConfirmPending(false);
    setShowBatchModal(true);
  };

  const executeBatchUpdate = () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;

    const nextCfg = cloneGameConfig(gameConfig);
    const snapshots: UndoSnapshotEntry[] = [];

    for (const id of ids) {
      const baseDef = CATALOG[id];
      if (!baseDef) continue;
      const prevOverride = nextCfg.itemOverrides[id];
      snapshots.push({
        itemId: id,
        hadOverride: Boolean(prevOverride),
        previousOverride: prevOverride ? JSON.parse(JSON.stringify(prevOverride)) : undefined,
      });

      const updated: ItemConfigOverride = { ...(prevOverride ?? {}) };
      if (applyHardness) updated.hardness = Math.max(1, Math.round(Number(batchHardness) || 1));
      if (applyRarity) updated.rarity = batchRarity;
      if (applyXp) updated.xpValue = Math.max(0, Math.round(Number(batchXp) || 0));
      if (applyGems) updated.gemValue = Math.max(0, Math.round(Number(batchGems) || 0));
      if (applyDrops) {
        const nextDrops: DropEntry[] = [];
        if (batchSelfDropMode && batchSelfDropChance > 0) {
          const qty = Math.max(1, Math.round(Number(batchSelfDropQty) || 1));
          nextDrops.push({
            itemId: id,
            chance: Math.max(0, Math.min(1, Number(batchSelfDropChance) || 0)),
            minQty: qty,
            maxQty: qty,
          });
        }
        for (const extra of batchExtraDrops) {
          nextDrops.push({ ...extra });
        }
        updated.drops = nextDrops;
      }

      nextCfg.itemOverrides[id] = updated;
    }

    onSaveConfig(nextCfg);
    setLastBatchSnapshot(snapshots);
    setShowBatchModal(false);
    setBatchConfirmPending(false);
    setSelectedIds(new Set());
    setMultiSelectMode(false);
    showToast(`Applied batch update to ${ids.length} items`);
  };

  const handleUndoLastBatch = () => {
    if (!lastBatchSnapshot || lastBatchSnapshot.length === 0) return;
    const nextCfg = cloneGameConfig(gameConfig);
    for (const snap of lastBatchSnapshot) {
      if (!snap.hadOverride || !snap.previousOverride) {
        delete nextCfg.itemOverrides[snap.itemId];
      } else {
        nextCfg.itemOverrides[snap.itemId] = JSON.parse(JSON.stringify(snap.previousOverride));
      }
    }
    const count = lastBatchSnapshot.length;
    onSaveConfig(nextCfg);
    setLastBatchSnapshot(null);
    showToast(`Restored ${count} item(s) to previous state`);
  };

  // Filtered catalog list for adding Extra Drop Items by Name
  const extraDropMatches = useMemo(() => {
    const q = extraDropSearch.trim().toLowerCase();
    return allItems
      .filter((it) => !q || it.name.toLowerCase().includes(q) || String(it.id).includes(q))
      .slice(0, 24);
  }, [allItems, extraDropSearch]);

  const batchDropMatches = useMemo(() => {
    const q = batchDropSearch.trim().toLowerCase();
    return allItems
      .filter((it) => !q || it.name.toLowerCase().includes(q) || String(it.id).includes(q))
      .slice(0, 20);
  }, [allItems, batchDropSearch]);

  const anyBatchFieldChecked =
    applyHardness || applyRarity || applyXp || applyGems || applyDrops;

  // View 1: Server Worlds Browser Window (Single clean header with relocated world tools)
  if (adminView === 'worlds') {
    return (
      <div className="flex flex-col h-full w-full bg-[#091326] overflow-hidden rounded-[8px]">
        <div className="flex-1 min-h-0 overflow-hidden">
          <AdminWorldsBrowser
            worlds={worlds}
            worldName={worldName}
            adminWorldEdit={adminWorldEdit}
            onToggleAdminWorldEdit={() => onToggleAdminWorldEdit?.(!adminWorldEdit, adminBrushItemId)}
            onRebuildNexus={() => onAdminAction?.({ action: 'rebuild_nexus' })}
            onGrowAllPlants={() => onAdminAction?.({ action: 'grow_all_trees' })}
            onRefreshWorlds={onRefreshWorlds}
            onWarpWorld={onWarpWorld}
            onBackToMenu={() => switchAdminView('selection')}
            orientation={activeOrientation}
            onClose={onClose}
          />
        </div>
      </div>
    );
  }

  // View 1B: DataSet Value Panel Window (Single clean header)
  if (adminView === 'datasets') {
    return (
      <div className="flex flex-col h-full w-full bg-[#091326] overflow-hidden rounded-[8px]">
        <div className="flex-1 min-h-0 overflow-hidden">
          <AdminDatasetPanel
            config={gameConfig}
            onUpdateDraftDatasets={(nextDatasets) => {
              const next = cloneGameConfig(gameConfig);
              next.datasets = nextDatasets;
              onSaveConfig(next);
            }}
            onSaveConfig={onSaveConfig}
            onBackToHub={() => switchAdminView('selection')}
            orientation={activeOrientation}
            onClose={onClose}
          />
        </div>
      </div>
    );
  }

  // View 1C: Entity Management Window (Single clean header with relocated Gems & Clear Inv)
  if (adminView === 'entities') {
    return (
      <div className="flex flex-col h-full w-full bg-[#091326] overflow-hidden rounded-[8px]">
        <div className="flex-1 min-h-0 overflow-hidden">
          <AdminEntityPanel
            worldName={worldName}
            coords={coords}
            entitiesSnapshot={entitiesSnapshot}
            onRefreshEntities={onRefreshEntities}
            onGrantGems={() => onAdminAction?.({ action: 'grant_gems', gems: 500 })}
            onClearInventory={() => onAdminAction?.({ action: 'clear_inventory' })}
            onTeleportEntity={onTeleportEntity}
            orientation={activeOrientation}
            onBackToMenu={() => switchAdminView('selection')}
            onClose={onClose}
          />
        </div>
      </div>
    );
  }

  // View 1D: Live Texture Studio Window (Full pixel editor, sliders, presets, PNG upload, live sync)
  if (adminView === 'textures') {
    return (
      <div className="flex flex-col h-full w-full bg-[#091326] overflow-hidden rounded-[8px]">
        <div className="flex-1 min-h-0 overflow-hidden">
          <AdminTextureStudio
            gameConfig={gameConfig}
            onSaveConfig={onSaveConfig}
            initialItemId={textureStudioItemId}
            orientation={activeOrientation}
            onBackToMenu={() => switchAdminView('selection')}
            onClose={onClose}
          />
        </div>
      </div>
    );
  }

  // View 1E: Core Fishing System & Data Admin Panel (6 Rods, 12 Baits, D1-D6 & 20 Fish, Minigame Physics)
  if (adminView === 'fishing') {
    return (
      <div className="flex flex-col h-full w-full bg-[#091326] overflow-hidden rounded-[8px]">
        <div className="flex-1 min-h-0 overflow-hidden">
          <AdminFishingPanel
            gameConfig={gameConfig}
            inventory={inventory}
            equipped={equipped}
            onSaveConfig={onSaveConfig}
            onGrantItem={(itemId, qty, rodHandlingQuality) =>
              onAdminAction?.({ action: 'grant_item', itemId, qty, rodHandlingQuality })
            }
            onSetRodQuality={(rodInstanceId, itemId, rodHandlingQuality) =>
              onAdminAction?.({ action: 'set_rod_quality', rodInstanceId, itemId, rodHandlingQuality })
            }
            orientation={activeOrientation}
            onBackToMenu={() => switchAdminView('selection')}
            onClose={onClose}
          />
        </div>
      </div>
    );
  }

  // View 2: Admin Tools Selection Menu (Hub — Single minimal header, zero redundant quick bars)
  if (adminView === 'selection') {
    const customTextureCount = Object.values(gameConfig.itemOverrides ?? {}).filter(
      (ov) => Boolean(ov?.textureOverride?.dataUrl)
    ).length;

    return (
      <div
        data-testid="admin-tools-selection-menu"
        data-orientation={activeOrientation}
        className="flex flex-col h-full w-full bg-[#091326] text-[#ecf6ff] select-none overflow-hidden rounded-[8px]"
      >
        {/* Single Minimal Hub Header */}
        <div className="px-3 py-2 bg-[#0e1c36]/95 border-b border-[#f5b942]/45 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Shield size={16} className="text-[#f5b942] shrink-0" />
            <h2 className="alteria-type-heading text-xs sm:text-sm uppercase text-[#fde68a] truncate">
              Admin Tools Hub
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="admin-sysedit-toggle-hub"
              onClick={() => onToggleAdminWorldEdit?.(!adminWorldEdit, adminBrushItemId)}
              title="Bypass world ownership & lock restrictions to edit any world freely"
              className={`px-2 py-1 rounded-[6px] alteria-type-control text-[10px] uppercase border transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                adminWorldEdit
                  ? 'bg-[#f5b942]/24 text-[#fde68a] border-[#f5b942]'
                  : 'bg-[#132548] text-[#ecf6ff] border-[#2c537e] hover:border-[#38bdf8]/60'
              }`}
            >
              <Wand2 size={11} />
              <span>{adminWorldEdit ? 'SysEdit ON' : 'SysEdit'}</span>
            </button>

            <WindowCloseButton
              size="sm"
              testId="admin-close-btn"
              ariaLabel="Close Admin Panel"
              onClick={onClose}
            />
          </div>
        </div>

        {/* Status Toast */}
        {statusToast && (
          <div className="px-3 py-1.5 bg-[#34d399]/18 border-b border-[#34d399]/50 text-[#6ee7b7] text-[11px] font-medium flex items-center justify-between shrink-0">
            <span>{statusToast}</span>
            <button
              type="button"
              onClick={() => setStatusToast(null)}
              className="text-[#6ee7b7]/80 hover:text-[#ecf6ff] cursor-pointer"
            >
              <X size={12} />
            </button>
          </div>
        )}

        {/* Selection Menu Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 flex flex-col gap-3">
          <div
            className={`grid gap-3 ${
              isPortrait ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
            }`}
          >
            {/* TOOL 1: Item Catalogue */}
            <button
              type="button"
              data-testid="admin-select-catalogue-btn"
              onClick={() => switchAdminView('catalog')}
              className="w-full text-left p-3.5 bg-[#101f3d]/90 hover:bg-[#14294e] border border-[#34d399]/55 hover:border-[#34d399] rounded-[10px] transition-all cursor-pointer flex items-center justify-between gap-3 group"
            >
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-[9px] bg-[#34d399]/18 border border-[#34d399]/55 text-[#6ee7b7] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Layers size={22} />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="alteria-type-heading text-sm text-[#ecf6ff] group-hover:text-[#6ee7b7] transition-colors">
                      Game Item Catalogue
                    </h3>
                    <span className="alteria-type-numeric text-[10px] text-[#6ee7b7]">
                      {allItems.length} items
                    </span>
                  </div>
                  <p className="text-[11px] text-[#96b7d8] mt-1 leading-relaxed">
                    Inspect and batch-edit blocks, farmables, crops, walls, tools, and gear drop tables.
                  </p>
                </div>
              </div>
              <ChevronRight size={20} className="text-[#34d399] shrink-0 group-hover:translate-x-1 transition-transform" />
            </button>

            {/* TOOL 2: Live Texture Studio */}
            <button
              type="button"
              data-testid="admin-select-textures-btn"
              onClick={() => switchAdminView('textures')}
              className="w-full text-left p-3.5 bg-[#101f3d]/90 hover:bg-[#14294e] border border-[#f5b942]/60 hover:border-[#f5b942] rounded-[10px] transition-all cursor-pointer flex items-center justify-between gap-3 group"
            >
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-[9px] bg-[#f5b942]/18 border border-[#f5b942]/55 text-[#fde68a] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Paintbrush size={22} />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="alteria-type-heading text-sm text-[#ecf6ff] group-hover:text-[#fde68a] transition-colors">
                      Texture Studio
                    </h3>
                    {customTextureCount > 0 && (
                      <span className="alteria-type-numeric text-[10px] text-[#fde68a]">
                        {customTextureCount} live
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#96b7d8] mt-1 leading-relaxed">
                    Paint pixels, tune color sliders, apply surface presets, or upload PNGs and sync live across all players.
                  </p>
                </div>
              </div>
              <ChevronRight size={20} className="text-[#f5b942] shrink-0 group-hover:translate-x-1 transition-transform" />
            </button>

            {/* TOOL 3: DataSet Value Panel */}
            <button
              type="button"
              data-testid="admin-select-datasets-btn"
              onClick={() => switchAdminView('datasets')}
              className="w-full text-left p-3.5 bg-[#101f3d]/90 hover:bg-[#14294e] border border-[#a78bfa]/55 hover:border-[#a78bfa] rounded-[10px] transition-all cursor-pointer flex items-center justify-between gap-3 group"
            >
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-[9px] bg-[#a78bfa]/18 border border-[#a78bfa]/55 text-[#ddd6fe] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Sliders size={22} />
                </div>
                <div>
                  <h3 className="alteria-type-heading text-sm text-[#ecf6ff] group-hover:text-[#ddd6fe] transition-colors">
                    DataSet Value Panel
                  </h3>
                  <p className="text-[11px] text-[#96b7d8] mt-1 leading-relaxed">
                    Edit progression curves and level advancement tables for Player XP, Crop, Farmablock & WorldCore XP.
                  </p>
                </div>
              </div>
              <ChevronRight size={20} className="text-[#a78bfa] shrink-0 group-hover:translate-x-1 transition-transform" />
            </button>

            {/* TOOL 4: Server Worlds Browser */}
            <button
              type="button"
              data-testid="admin-select-worlds-btn"
              onClick={() => switchAdminView('worlds')}
              className="w-full text-left p-3.5 bg-[#101f3d]/90 hover:bg-[#14294e] border border-[#38bdf8]/55 hover:border-[#38bdf8] rounded-[10px] transition-all cursor-pointer flex items-center justify-between gap-3 group"
            >
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-[9px] bg-[#38bdf8]/18 border border-[#38bdf8]/55 text-[#7dd3fc] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Globe size={22} />
                </div>
                <div>
                  <h3 className="alteria-type-heading text-sm text-[#ecf6ff] group-hover:text-[#7dd3fc] transition-colors">
                    Server Worlds Browser
                  </h3>
                  <p className="text-[11px] text-[#96b7d8] mt-1 leading-relaxed">
                    Inspect persistent worlds, AdminEnter past locks, toggle SysEdit, Grow All plants, or Rebuild NEXUS.
                  </p>
                </div>
              </div>
              <ChevronRight size={20} className="text-[#38bdf8] shrink-0 group-hover:translate-x-1 transition-transform" />
            </button>

            {/* TOOL 5: Entity Management */}
            <button
              type="button"
              data-testid="admin-select-entities-btn"
              onClick={() => switchAdminView('entities')}
              className="w-full text-left p-3.5 bg-[#101f3d]/90 hover:bg-[#14294e] border border-[#2dd4bf]/55 hover:border-[#2dd4bf] rounded-[10px] transition-all cursor-pointer flex items-center justify-between gap-3 group"
            >
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-[9px] bg-[#2dd4bf]/18 border border-[#2dd4bf]/55 text-[#99f6e4] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Users size={22} />
                </div>
                <div>
                  <h3 className="alteria-type-heading text-sm text-[#ecf6ff] group-hover:text-[#99f6e4] transition-colors">
                    Entity Management
                  </h3>
                  <p className="text-[11px] text-[#96b7d8] mt-1 leading-relaxed">
                    Inspect live players &amp; world NPCs, summon or teleport by coordinates, and run player Gem / Inventory actions.
                  </p>
                </div>
              </div>
              <ChevronRight size={20} className="text-[#2dd4bf] shrink-0 group-hover:translate-x-1 transition-transform" />
            </button>

            {/* TOOL 6: Fishing System & Data */}
            <button
              type="button"
              data-testid="admin-select-fishing-btn"
              onClick={() => switchAdminView('fishing')}
              className="w-full text-left p-3.5 bg-[#101f3d]/90 hover:bg-[#14294e] border border-[#38bdf8]/60 hover:border-[#38bdf8] rounded-[10px] transition-all cursor-pointer flex items-center justify-between gap-3 group"
            >
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-[9px] bg-[#38bdf8]/18 border border-[#38bdf8]/55 text-[#7dd3fc] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Fish size={22} />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="alteria-type-heading text-sm text-[#ecf6ff] group-hover:text-[#7dd3fc] transition-colors">
                      Fishing
                    </h3>
                    <span className="alteria-type-numeric text-[10px] text-[#7dd3fc]">
                      6 depths · 20 fish
                    </span>
                  </div>
                  <p className="text-[11px] text-[#96b7d8] mt-1 leading-relaxed">
                    Tune all 6 Rods, 12 Baits &amp; Lures, D1–D6 species bite percentages, weights, size odds, and minigame physics.
                  </p>
                </div>
              </div>
              <ChevronRight size={20} className="text-[#38bdf8] shrink-0 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // VIEW 3: ITEM CATALOGUE (SINGLE CLEAN HEADER — NO REDUNDANT TOP BARS)
  // ============================================================================
  return (
    <div
      data-testid="admin-catalog-panel"
      data-orientation={activeOrientation}
      className="flex flex-col h-full w-full bg-[#091326] text-[#ecf6ff] select-none overflow-hidden rounded-[8px]"
    >
      {/* Single Clean Window Header */}
      <div className="px-3 py-2 bg-[#0e1c36]/95 border-b border-[#2c537e] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {showBatchModal ? (
            <button
              type="button"
              data-testid="admin-batch-back-btn"
              onClick={() => {
                setShowBatchModal(false);
                setBatchConfirmPending(false);
              }}
              className="px-2.5 py-1 rounded-[6px] alteria-type-control text-[10px] uppercase bg-[#38bdf8]/20 text-[#7dd3fc] border border-[#38bdf8]/60 hover:bg-[#38bdf8]/30 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft size={11} />
              Selection ({selectedIds.size})
            </button>
          ) : inspectedItem && !multiSelectMode ? (
            <button
              type="button"
              data-testid="admin-inspector-back-btn"
              onClick={() => setInspectedItemId(null)}
              className="px-2.5 py-1 rounded-[6px] alteria-type-control text-[10px] uppercase bg-[#38bdf8]/20 text-[#7dd3fc] border border-[#38bdf8]/60 hover:bg-[#38bdf8]/30 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft size={11} />
              Catalogue
            </button>
          ) : (
            <button
              type="button"
              data-testid="admin-catalog-back-to-menu"
              onClick={() => switchAdminView('selection')}
              className="px-2 py-1 rounded-[6px] alteria-type-control text-[10px] uppercase bg-[#132548] text-[#7dd3fc] border border-[#38bdf8]/45 hover:bg-[#1a3360] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft size={11} />
              Tools Hub
            </button>
          )}
          <span className="alteria-type-heading text-xs uppercase text-[#ecf6ff] truncate">
            {showBatchModal
              ? `Multi Set Batch Editor (${selectedIds.size} Items)`
              : inspectedItem && !multiSelectMode
              ? `${inspectedItem.name} (#${inspectedItem.id})`
              : `Game Item Catalogue (${filteredItems.length}/${allItems.length})`}
          </span>
        </div>

        {/* Contextual Catalogue Tools & Mandatory Close */}
        <div className="flex items-center gap-1.5 shrink-0">
          {lastBatchSnapshot && (
            <button
              type="button"
              data-testid="admin-undo-batch-btn"
              onClick={handleUndoLastBatch}
              className="px-2 py-1 rounded-[6px] alteria-type-control text-[10px] uppercase bg-[#f5b942]/20 text-[#fde68a] border border-[#f5b942]/60 hover:bg-[#f5b942]/30 flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="Undo last item or batch property update"
            >
              <Undo2 size={10} />
              <span>Undo ({lastBatchSnapshot.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onAdminAction?.({ action: 'grant_gems', gems: 500 });
              showToast('Granted +500 Gems');
            }}
            className="px-2 py-1 rounded-[6px] alteria-type-control text-[10px] uppercase bg-[#132548] text-[#fde68a] border border-[#f5b942]/45 hover:bg-[#1a3360] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            title="Grant +500 Gems to your account"
          >
            <span>+500</span>
            <RedGemIcon className="w-3 h-3 shrink-0" />
          </button>
          <button
            type="button"
            data-testid="admin-clear-inventory-btn"
            onClick={() => {
              onAdminAction?.({ action: 'clear_inventory' });
              showToast('Cleared inventory (retained Fist & Wrench)');
            }}
            className="px-2 py-1 rounded-[6px] alteria-type-control text-[10px] uppercase bg-[#f87171]/14 text-[#fca5a5] border border-[#f87171]/45 hover:bg-[#f87171]/25 hidden sm:inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            title="Clear inventory slots (keeps Fist & Wrench)"
          >
            <Trash2 size={10} />
            <span>Clear Inv</span>
          </button>
          <WindowCloseButton
            size="sm"
            testId="admin-close-btn"
            ariaLabel="Close Admin Panel"
            onClick={onClose}
          />
        </div>
      </div>

      {/* Status Toast */}
      {statusToast && (
        <div className="px-3 py-1.5 bg-[#34d399]/18 border-b border-[#34d399]/50 text-[#6ee7b7] text-[11px] font-medium flex items-center justify-between shrink-0">
          <span>{statusToast}</span>
          <button
            type="button"
            onClick={() => setStatusToast(null)}
            className="text-[#6ee7b7]/80 hover:text-[#ecf6ff] cursor-pointer"
          >
            <X size={12} />
          </button>
        </div>
      )}

      {/* ========================================================================
          STEP 2B: FULL-SCREEN MULTI-SET BATCH EDITOR SUB-VIEW
         ======================================================================== */}
      {showBatchModal ? (
        <div
          data-testid="admin-batch-modal"
          className="flex-1 min-h-0 flex flex-col bg-[#091326] overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3 text-xs">
            {/* 1-Click Standard Baseline Preset */}
            <div className="p-3 rounded-[9px] bg-[#f5b942]/16 border border-[#f5b942]/60 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold text-[#fde68a] text-xs">
                  Standard Block Baseline Preset
                </div>
                <div className="text-[11px] text-[#f5d08a]">
                  Sets 12.5% Self-Drop (1× own ID), 0 Gems, 1 XP across all {selectedIds.size} selected items
                </div>
              </div>
              <button
                type="button"
                data-testid="batch-preset-baseline-btn"
                onClick={applyStandardBaselinePreset}
                className="px-3 py-1.5 rounded-[7px] bg-[#d97706] text-white border border-[#f5b942] font-bold text-[10px] uppercase tracking-wider shrink-0 hover:bg-[#b45309] cursor-pointer"
              >
                Apply Baseline
              </button>
            </div>

            {/* Responsive Grid for Batch Fields (1 col Portrait, 2 cols Landscape) */}
            <div className={`grid gap-2.5 ${isPortrait ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {/* Hardness */}
              <div className="p-2.5 rounded-[8px] bg-[#101f3d]/90 border border-[#2c537e] flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 cursor-pointer text-[#ecf6ff]">
                  <input
                    type="checkbox"
                    checked={applyHardness}
                    onChange={(e) => setApplyHardness(e.target.checked)}
                    className="accent-[#38bdf8]"
                  />
                  <span className="font-semibold">Hardness (Hits to Break)</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  disabled={!applyHardness}
                  value={batchHardness}
                  onChange={(e) => setBatchHardness(Number(e.target.value))}
                  className="hud-input w-20 px-2 py-1 font-mono text-right disabled:opacity-45"
                />
              </div>

              {/* Rarity */}
              <div className="p-2.5 rounded-[8px] bg-[#101f3d]/90 border border-[#2c537e] flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 cursor-pointer text-[#ecf6ff]">
                  <input
                    type="checkbox"
                    checked={applyRarity}
                    onChange={(e) => setApplyRarity(e.target.checked)}
                    className="accent-[#38bdf8]"
                  />
                  <span className="font-semibold">Rarity Tier</span>
                </label>
                <select
                  disabled={!applyRarity}
                  value={batchRarity}
                  onChange={(e) => setBatchRarity(e.target.value as ItemRarity)}
                  className="hud-input w-28 px-1.5 py-1 text-xs disabled:opacity-45"
                >
                  <option value="common">Common</option>
                  <option value="uncommon">Uncommon</option>
                  <option value="rare">Rare</option>
                  <option value="epic">Epic</option>
                </select>
              </div>

              {/* XP Value */}
              <div className="p-2.5 rounded-[8px] bg-[#101f3d]/90 border border-[#2c537e] flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 cursor-pointer text-[#ecf6ff]">
                  <input
                    data-testid="batch-apply-xp"
                    type="checkbox"
                    checked={applyXp}
                    onChange={(e) => setApplyXp(e.target.checked)}
                    className="accent-[#38bdf8]"
                  />
                  <span className="font-semibold">XP Value</span>
                </label>
                <input
                  data-testid="batch-input-xp"
                  type="number"
                  min={0}
                  max={200}
                  disabled={!applyXp}
                  value={batchXp}
                  onChange={(e) => setBatchXp(Number(e.target.value))}
                  className="hud-input w-20 px-2 py-1 font-mono text-right disabled:opacity-45"
                />
              </div>

              {/* Gem Value */}
              <div className="p-2.5 rounded-[8px] bg-[#101f3d]/90 border border-[#2c537e] flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 cursor-pointer text-[#ecf6ff]">
                  <input
                    data-testid="batch-apply-gems"
                    type="checkbox"
                    checked={applyGems}
                    onChange={(e) => setApplyGems(e.target.checked)}
                    className="accent-[#38bdf8]"
                  />
                  <span className="font-semibold">Gem Drop Value</span>
                </label>
                <input
                  data-testid="batch-input-gems"
                  type="number"
                  min={0}
                  max={100}
                  disabled={!applyGems}
                  value={batchGems}
                  onChange={(e) => setBatchGems(Number(e.target.value))}
                  className="hud-input w-20 px-2 py-1 font-mono text-right disabled:opacity-45"
                />
              </div>
            </div>

            {/* Drop Table (Per-Item Self-Drop + Optional Extra Drops) */}
            <div className="p-3 rounded-[8px] bg-[#101f3d]/90 border border-[#2c537e] space-y-2.5">
              <label className="flex items-center gap-2 cursor-pointer text-[#ecf6ff]">
                <input
                  data-testid="batch-apply-drops"
                  type="checkbox"
                  checked={applyDrops}
                  onChange={(e) => setApplyDrops(e.target.checked)}
                  className="accent-[#38bdf8]"
                />
                <span className="font-bold">Overwrite Drop Table</span>
              </label>

              {applyDrops && (
                <div className="space-y-2.5 pt-2 border-t border-[#25446b]">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <label className="flex items-center gap-1.5 text-xs text-[#ecf6ff] font-semibold">
                      <input
                        type="checkbox"
                        checked={batchSelfDropMode}
                        onChange={(e) => setBatchSelfDropMode(e.target.checked)}
                        className="accent-[#34d399]"
                      />
                      Per-Item Self-Drop (Own ID)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        step="0.005"
                        min={0}
                        max={1}
                        disabled={!batchSelfDropMode}
                        value={batchSelfDropChance}
                        onChange={(e) => setBatchSelfDropChance(Number(e.target.value))}
                        className="hud-input w-20 px-2 py-1 text-xs font-mono text-right"
                      />
                      <span className="text-[10px] text-[#96b7d8] font-bold">chance (0–1)</span>
                    </div>
                  </div>

                  {/* Shared Extra Drops */}
                  {batchExtraDrops.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {batchExtraDrops.map((d, i) => {
                        const it = CATALOG[d.itemId];
                        return (
                          <div
                            key={`${d.itemId}-${i}`}
                            className="flex items-center justify-between bg-[#071122] border border-[#2c537e] px-2.5 py-1.5 rounded-[7px] text-xs"
                          >
                            <span className="truncate font-semibold text-[#ecf6ff]">
                              {it?.name || `#${d.itemId}`}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                step="0.05"
                                min={0}
                                max={1}
                                value={d.chance}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  setBatchExtraDrops((prev) =>
                                    prev.map((x, idx) =>
                                      idx === i ? { ...x, chance: v } : x
                                    )
                                  );
                                }}
                                className="hud-input w-14 px-1.5 py-0.5 font-mono text-right"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setBatchExtraDrops((prev) =>
                                    prev.filter((_, idx) => idx !== i)
                                  )
                                }
                                className="text-[#f87171] hover:text-[#fca5a5] cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Search by Name for Batch Extra Drop */}
                  <div className="relative">
                    <input
                      type="text"
                      value={batchDropSearch}
                      onChange={(e) => setBatchDropSearch(e.target.value)}
                      placeholder="Add shared extra drop by name..."
                      className="hud-input w-full px-2.5 py-1.5 text-xs"
                    />
                    {batchDropSearch.trim().length > 0 && (
                      <div className="mt-1 grid grid-cols-2 sm:grid-cols-3 gap-1 max-h-32 overflow-y-auto p-1.5 bg-[#071122] border border-[#2c537e] rounded-[8px]">
                        {batchDropMatches.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setBatchExtraDrops((prev) => [
                                ...prev,
                                { itemId: m.id, chance: 0.125, minQty: 1, maxQty: 1 },
                              ]);
                              setBatchDropSearch('');
                            }}
                            className="flex items-center gap-1.5 p-1.5 rounded-[6px] hover:bg-[#1a3360] text-left text-[11px] text-[#ecf6ff] truncate cursor-pointer"
                          >
                            <img
                              src={getItemIconUrl(m.id)}
                              alt={m.name}
                              className="w-4 h-4 object-contain"
                              style={{ imageRendering: 'pixelated' }}
                              referrerPolicy="no-referrer"
                            />
                            <span className="truncate">{m.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Confirmation Summary Banner */}
            {batchConfirmPending && (
              <div className="p-3 rounded-[8px] bg-[#f5b942]/18 border border-[#f5b942] text-xs space-y-1">
                <div className="font-bold text-[#fde68a] flex items-center gap-1.5">
                  <AlertTriangle size={14} />
                  Confirm Batch Update to {selectedIds.size} Selected Items?
                </div>
                <div className="text-[#f5d08a] text-[11px]">
                  {[
                    applyHardness ? `Hardness = ${batchHardness}` : null,
                    applyRarity ? `Rarity = ${batchRarity}` : null,
                    applyXp ? `XP = ${batchXp}` : null,
                    applyGems ? `Gems = ${batchGems}` : null,
                    applyDrops
                      ? `Drops = ${
                          batchSelfDropMode
                            ? `${(batchSelfDropChance * 100).toFixed(1)}% Self-Drop`
                            : 'Custom'
                        }`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>
            )}
          </div>

          <div className="px-3 py-2.5 bg-[#0c182f]/95 border-t border-[#2c537e] flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowBatchModal(false);
                setBatchConfirmPending(false);
              }}
              className="px-3 py-1.5 rounded-[8px] text-xs font-bold uppercase bg-[#132548] border border-[#2c537e] text-[#d4e8fb] hover:text-[#ecf6ff] hover:border-[#38bdf8]/60 cursor-pointer"
            >
              ← Back to Selection
            </button>

            {!batchConfirmPending ? (
              <button
                type="button"
                data-testid="batch-review-confirm-btn"
                disabled={!anyBatchFieldChecked}
                onClick={() => setBatchConfirmPending(true)}
                className={`px-4 py-1.5 rounded-[8px] text-xs font-bold uppercase border cursor-pointer ${
                  anyBatchFieldChecked
                    ? 'bg-[#0284c7] text-white border-[#38bdf8] hover:bg-[#0369a1]'
                    : 'bg-[#101f3d] text-[#6d8fb4] border-[#25446b] cursor-not-allowed'
                }`}
              >
                Apply to {selectedIds.size} Items
              </button>
            ) : (
              <button
                type="button"
                data-testid="batch-execute-confirm-btn"
                onClick={executeBatchUpdate}
                className="px-4 py-1.5 rounded-[8px] text-xs font-bold uppercase bg-[#059669] text-white border border-[#34d399] hover:bg-[#047857] cursor-pointer"
              >
                Confirm & Save ({selectedIds.size})
              </button>
            )}
          </div>
        </div>
      ) : inspectedItem && !multiSelectMode ? (
        /* ========================================================================
           STEP 2A: FULL-SCREEN SINGLE-ITEM INSPECTOR SUB-VIEW
           ======================================================================== */
        <div
          data-testid="admin-single-inspector"
          className="flex-1 min-h-0 flex flex-col bg-[#091326] overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
            {/* Item Identity & Quick Admin Actions Header Card */}
            <div className="p-3 rounded-[9px] bg-[#101f3d]/90 border border-[#38bdf8]/55 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-[9px] bg-[#071122] border border-[#2c537e] flex items-center justify-center shrink-0">
                  <img
                    src={getItemIconUrl(inspectedItem.id)}
                    alt={inspectedItem.name}
                    className="w-9 h-9 object-contain"
                    style={{ imageRendering: 'pixelated' }}
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-[#ecf6ff]">
                      {inspectedItem.name}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-[4px] bg-[#38bdf8]/18 border border-[#38bdf8]/50 text-[10px] font-mono font-bold text-[#7dd3fc]">
                      ID #{inspectedItem.id}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#96b7d8] uppercase tracking-wider font-semibold mt-0.5">
                    {inspectedItem.category}
                    {inspectedItem.farmableTier ? ` · Farmable Tier ${inspectedItem.farmableTier}` : ''}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  data-testid="inspector-edit-texture-btn"
                  onClick={() => {
                    setTextureStudioItemId(inspectedItem.id);
                    switchAdminView('textures');
                  }}
                  className="px-3 py-1.5 rounded-[7px] alteria-type-control text-xs uppercase bg-[#f5b942]/20 text-[#fde68a] border border-[#f5b942]/65 hover:bg-[#f5b942]/30 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Paintbrush size={12} />
                  Edit Texture
                </button>
                <button
                  type="button"
                  data-testid="inspector-grant-btn"
                  onClick={() => {
                    onAdminAction?.({
                      action: 'grant_item',
                      itemId: inspectedItem.id,
                      qty: 50,
                    });
                    showToast(`Granted 50× ${inspectedItem.name}`);
                  }}
                  className="px-3 py-1.5 rounded-[7px] text-xs font-bold uppercase bg-[#34d399]/18 text-[#6ee7b7] border border-[#34d399]/60 hover:bg-[#34d399]/28 cursor-pointer"
                >
                  +50 to Bag
                </button>
                <button
                  type="button"
                  data-testid="inspector-delete-slot-btn"
                  onClick={() => {
                    onAdminAction?.({
                      action: 'delete_inventory_slot',
                      itemId: inspectedItem.id,
                    });
                    showToast(`Deleted ${inspectedItem.name} slot from Backpack`);
                  }}
                  title="Delete this item's slot from your Backpack"
                  className="px-3 py-1.5 rounded-[7px] text-xs font-bold uppercase bg-[#f87171]/18 text-[#fca5a5] border border-[#f87171]/60 hover:bg-[#f87171]/28 cursor-pointer"
                >
                  Del Slot
                </button>
                <button
                  type="button"
                  data-testid="inspector-brush-btn"
                  onClick={() => {
                    onToggleAdminWorldEdit?.(true, inspectedItem.id);
                    showToast(`SysEdit brush set to ${inspectedItem.name}`);
                  }}
                  className="px-3 py-1.5 rounded-[7px] text-xs font-bold uppercase bg-[#38bdf8]/18 text-[#7dd3fc] border border-[#38bdf8]/60 hover:bg-[#38bdf8]/28 cursor-pointer"
                >
                  SysEdit Brush
                </button>
              </div>
            </div>

            {/* Responsive 2-Column Split in Landscape, 1-Column Stack in Portrait */}
            <div className={`grid gap-3 ${isPortrait ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
              {/* Left Column: Core Numeric Properties */}
              <div className="p-3 rounded-[9px] bg-[#101f3d]/90 border border-[#2c537e] flex flex-col gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#d4e8fb]">
                  1. Core Item Properties
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] uppercase text-[#96b7d8] font-bold mb-1">
                      Hardness (Hits)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={editHardness}
                      onChange={(e) => setEditHardness(Number(e.target.value))}
                      className="hud-input w-full px-2.5 py-1.5 text-xs font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-[#96b7d8] font-bold mb-1">
                      Rarity Tier
                    </label>
                    <select
                      value={editRarity}
                      onChange={(e) => setEditRarity(e.target.value as ItemRarity)}
                      className="hud-input w-full px-2 py-1.5 text-xs font-bold"
                    >
                      <option value="common">Common</option>
                      <option value="uncommon">Uncommon</option>
                      <option value="rare">Rare</option>
                      <option value="epic">Epic</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-[#96b7d8] font-bold mb-1">
                      XP Value
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={editXp}
                      onChange={(e) => setEditXp(Number(e.target.value))}
                      className="hud-input w-full px-2.5 py-1.5 text-xs font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-[#96b7d8] font-bold mb-1">
                      Gem Drop Value
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={editGems}
                      onChange={(e) => setEditGems(Number(e.target.value))}
                      className="hud-input w-full px-2.5 py-1.5 text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                {inspectedItem.category === 'seed' && (
                  <div className="pt-1 border-t border-[#25446b]">
                    <label className="block text-[10px] uppercase text-[#96b7d8] font-bold mb-1">
                      Seed Growth Time (Seconds)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={3600}
                      value={editGrowthTimeSec}
                      onChange={(e) => setEditGrowthTimeSec(Number(e.target.value))}
                      className="hud-input w-40 px-2.5 py-1.5 text-xs font-mono font-bold"
                    />
                  </div>
                )}
              </div>

              {/* Right Column: Drop Table & Search-by-Name Extra Item Adder */}
              <div className="p-3 rounded-[9px] bg-[#101f3d]/90 border border-[#2c537e] flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#d4e8fb]">
                    2. Drop Table ({editDrops.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditXp(1);
                      setEditGems(0);
                      setEditDrops([
                        { itemId: inspectedItem.id, chance: 0.125, minQty: 1, maxQty: 1 },
                      ]);
                    }}
                    className="px-2 py-0.5 rounded-[5px] bg-[#f5b942]/18 border border-[#f5b942]/55 text-[10px] font-bold text-[#fde68a] hover:bg-[#f5b942]/28 cursor-pointer"
                  >
                    Set 12.5% Baseline
                  </button>
                </div>

                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {editDrops.length === 0 ? (
                    <div className="py-4 text-center text-[11px] text-[#96b7d8] bg-[#071122] rounded-[6px] border border-dashed border-[#2c537e]">
                      No drops configured. Search below to add drop items.
                    </div>
                  ) : (
                    editDrops.map((drop, idx) => {
                      const dropItem = CATALOG[drop.itemId];
                      return (
                        <div
                          key={`${drop.itemId}-${idx}`}
                          className="flex items-center gap-1.5 bg-[#071122] px-2.5 py-1.5 rounded-[7px] border border-[#2c537e] text-xs"
                        >
                          {dropItem && (
                            <img
                              src={getItemIconUrl(drop.itemId)}
                              alt={dropItem.name}
                              className="w-5 h-5 object-contain"
                              style={{ imageRendering: 'pixelated' }}
                              referrerPolicy="no-referrer"
                            />
                          )}
                          <span className="flex-1 truncate font-semibold text-[#ecf6ff]">
                            {dropItem ? dropItem.name : `ID #${drop.itemId}`}
                          </span>
                          <label className="text-[10px] text-[#96b7d8] font-bold">Chance</label>
                          <input
                            type="number"
                            step="0.005"
                            min={0}
                            max={1}
                            value={drop.chance}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setEditDrops((prev) =>
                                prev.map((d, i) => (i === idx ? { ...d, chance: val } : d))
                              );
                            }}
                            className="hud-input w-16 px-1.5 py-0.5 text-xs font-mono text-right"
                          />
                          <label className="text-[10px] text-[#96b7d8] font-bold">Max</label>
                          <input
                            type="number"
                            min={1}
                            max={50}
                            value={drop.maxQty}
                            onChange={(e) => {
                              const val = Math.max(1, Number(e.target.value) || 1);
                              setEditDrops((prev) =>
                                prev.map((d, i) =>
                                  i === idx ? { ...d, minQty: 1, maxQty: val } : d
                                )
                              );
                            }}
                            className="hud-input w-12 px-1.5 py-0.5 text-xs font-mono text-right"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setEditDrops((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-[#f87171] hover:text-[#fca5a5] p-1 cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Search by Name to Add Extra Item Drop */}
                <div className="pt-1">
                  <div className="relative">
                    <Search
                      size={13}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7c9fc4]"
                    />
                    <input
                      data-testid="inspector-extra-drop-search"
                      type="text"
                      value={extraDropSearch}
                      onChange={(e) => setExtraDropSearch(e.target.value)}
                      placeholder="Add extra drop item: Search by name..."
                      className="hud-input w-full pl-8 pr-7 py-1.5 text-xs"
                    />
                    {extraDropSearch && (
                      <button
                        type="button"
                        onClick={() => setExtraDropSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-[#7c9fc4] hover:text-[#ecf6ff] cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>

                  {extraDropSearch.trim().length > 0 && (
                    <div className="mt-1.5 grid grid-cols-2 sm:grid-cols-3 gap-1 max-h-32 overflow-y-auto p-1.5 bg-[#071122] border border-[#2c537e] rounded-[8px]">
                      {extraDropMatches.map((match) => (
                        <button
                          key={match.id}
                          type="button"
                          data-testid={`inspector-add-drop-${match.id}`}
                          onClick={() => {
                            setEditDrops((prev) => [
                              ...prev,
                              { itemId: match.id, chance: 0.125, minQty: 1, maxQty: 1 },
                            ]);
                            setExtraDropSearch('');
                          }}
                          className="flex items-center gap-1.5 p-1.5 rounded-[6px] hover:bg-[#1a3360] text-left text-[11px] text-[#ecf6ff] truncate cursor-pointer"
                        >
                          <img
                            src={getItemIconUrl(match.id)}
                            alt={match.name}
                            className="w-4 h-4 object-contain shrink-0"
                            style={{ imageRendering: 'pixelated' }}
                            referrerPolicy="no-referrer"
                          />
                          <span className="truncate">{match.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Sticky Bottom Save / Reset Bar */}
          <div className="px-3 py-2.5 bg-[#0c182f]/95 border-t border-[#2c537e] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setInspectedItemId(null)}
                className="px-3 py-1.5 rounded-[7px] text-xs font-bold uppercase bg-[#132548] text-[#d4e8fb] border border-[#2c537e] hover:border-[#38bdf8]/60 hover:text-[#ecf6ff] cursor-pointer"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={handleResetSingleItem}
                className="px-3 py-1.5 rounded-[7px] text-xs font-bold uppercase bg-[#f87171]/16 text-[#fca5a5] hover:bg-[#f87171]/28 border border-[#f87171]/55 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={12} />
                Reset Default
              </button>
            </div>
            <button
              type="button"
              data-testid="inspector-save-btn"
              onClick={handleSaveSingleItem}
              className="px-5 py-1.5 rounded-[7px] text-xs font-bold uppercase bg-[#0284c7] text-white hover:bg-[#0369a1] border border-[#38bdf8] cursor-pointer"
            >
              Save Item Changes
            </button>
          </div>
        </div>
      ) : (
        /* ========================================================================
           STEP 1: CATALOGUE BROWSE, SEARCH & MULTI-SELECT GRID
           ======================================================================== */
        <>
          {/* Search Bar & Multi-Select Toggle */}
          <div className="p-2.5 bg-[#0e1c36]/90 border-b border-[#2c537e] flex flex-col gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  size={13}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7c9fc4]"
                />
                <input
                  data-testid="admin-catalog-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search items by name or ID..."
                  className="hud-input w-full pl-8 pr-7 py-1.5 text-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#7c9fc4] hover:text-[#ecf6ff] cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              <button
                type="button"
                data-testid="admin-multiselect-toggle"
                onClick={() => {
                  if (multiSelectMode) {
                    setMultiSelectMode(false);
                    setSelectedIds(new Set());
                  } else {
                    setMultiSelectMode(true);
                    setInspectedItemId(null);
                  }
                }}
                className={`px-2.5 py-1.5 rounded-[8px] text-[11px] font-bold uppercase tracking-wider border transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  multiSelectMode
                    ? 'bg-[#f5b942]/24 text-[#fde68a] border-[#f5b942]'
                    : 'bg-[#101f3d] text-[#d4e8fb] border-[#2c537e] hover:border-[#38bdf8]/70 hover:text-[#ecf6ff]'
                }`}
              >
                <Check size={12} />
                {multiSelectMode ? `Selecting (${selectedIds.size})` : 'Multi-Select'}
              </button>
            </div>

            {/* Category & Audit Filter Chips */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'foreground', label: 'Blocks' },
                  { id: 'farmable', label: 'Farmables' },
                  { id: 'crop', label: 'Crops' },
                  { id: 'seed', label: 'Seeds' },
                  { id: 'background', label: 'Walls' },
                  { id: 'interactive', label: 'Interactive' },
                  { id: 'wearable', label: 'Gear' },
                  { id: 'audit_non_baseline', label: 'Non-Baseline' },
                  { id: 'audit_edited', label: 'Edited' },
                  { id: 'audit_missing_drops', label: 'No Drops' },
                ] as { id: FilterCategory; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`admin-filter-${tab.id}`}
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`px-2 py-0.5 rounded-[6px] text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap border transition-colors cursor-pointer ${
                    categoryFilter === tab.id
                      ? 'bg-[#38bdf8]/24 text-[#ecf6ff] border-[#38bdf8]'
                      : 'bg-[#101f3d] text-[#96b7d8] border-[#2c537e] hover:text-[#ecf6ff]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Persistent Multi-Select Action Bar */}
          {multiSelectMode && (
            <div
              data-testid="admin-multiselect-bar"
              className="px-3 py-2 bg-[#f5b942]/16 border-b border-[#f5b942]/55 flex items-center justify-between gap-2 shrink-0"
            >
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold text-[#fde68a]">{selectedIds.size} selected</span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIds((prev) => {
                      const next = new Set(prev);
                      filteredItems.forEach((i) => next.add(i.id));
                      return next;
                    });
                  }}
                  className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-[6px] bg-[#132548] border border-[#2c537e] text-[#ecf6ff] hover:border-[#38bdf8]/60 cursor-pointer"
                >
                  +Filtered ({filteredItems.length})
                </button>
                {selectedIds.size > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-[6px] bg-[#132548] border border-[#2c537e] text-[#96b7d8] hover:text-[#ecf6ff] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="admin-multiset-btn"
                  disabled={selectedIds.size === 0}
                  onClick={openMultiSetModal}
                  className={`px-3 py-1 rounded-[7px] text-[11px] font-bold uppercase tracking-wider transition-colors border cursor-pointer ${
                    selectedIds.size > 0
                      ? 'bg-[#059669] text-white border-[#34d399] hover:bg-[#047857]'
                      : 'bg-[#101f3d] text-[#6d8fb4] border-[#25446b] cursor-not-allowed'
                  }`}
                >
                  Multi Set ({selectedIds.size}) →
                </button>
                <button
                  type="button"
                  data-testid="admin-multiselect-cancel"
                  onClick={() => {
                    setSelectedIds(new Set());
                    setMultiSelectMode(false);
                  }}
                  className="px-2.5 py-1 rounded-[7px] text-[11px] font-bold uppercase tracking-wider bg-[#132548] border border-[#2c537e] text-[#96b7d8] hover:text-[#ecf6ff] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Orientation-Tailored Item Grid (4 cols Portrait, 6-8 cols Landscape) */}
          <div className="flex-1 overflow-y-auto p-2.5 min-h-0">
            <div
              data-testid="admin-catalog-grid"
              className={`grid gap-1.5 ${
                isPortrait
                  ? 'grid-cols-4 sm:grid-cols-5'
                  : 'grid-cols-6 md:grid-cols-8'
              }`}
            >
              {filteredItems.map((item) => {
                const isSelected = selectedIds.has(item.id);
                const isEdited = Boolean(gameConfig.itemOverrides?.[item.id]);
                const isBrush = adminWorldEdit && adminBrushItemId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`admin-catalog-tile-${item.id}`}
                    onClick={() => handleTileTap(item)}
                    title={`${item.name} (#${item.id}) — Hits: ${item.hardness}, XP: ${item.xpValue ?? 1}, Gems: ${item.gemValue ?? 0}`}
                    className={`relative group flex flex-col items-center justify-center p-1.5 rounded-[8px] border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#f5b942]/20 border-[#f5b942] ring-1 ring-[#f5b942]'
                        : isBrush
                        ? 'bg-[#38bdf8]/20 border-[#38bdf8]'
                        : 'bg-[#101f3d]/85 border-[#25446b] hover:border-[#38bdf8]/75 hover:bg-[#15294f]'
                    }`}
                  >
                    {/* Selection Checkmark Badge */}
                    {multiSelectMode && (
                      <div
                        className={`absolute top-1 right-1 w-3.5 h-3.5 rounded-[4px] flex items-center justify-center border ${
                          isSelected
                            ? 'bg-[#d97706] border-[#f5b942] text-white'
                            : 'bg-[#071122] border-[#2c537e]'
                        }`}
                      >
                        {isSelected && <Check size={10} strokeWidth={3} />}
                      </div>
                    )}

                    {/* Admin Edited Indicator */}
                    {isEdited && !multiSelectMode && (
                      <span
                        className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#f5b942]"
                        title="Modified override active"
                      />
                    )}

                    {/* Crisp Pixel-Art Texture Icon */}
                    <div className="w-9 h-9 flex items-center justify-center">
                      <img
                        src={getItemIconUrl(item.id)}
                        alt={item.name}
                        className="w-8 h-8 object-contain"
                        style={{ imageRendering: 'pixelated' }}
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    {/* Minimized 1-line truncated name */}
                    <span className="w-full text-[9px] leading-tight text-[#ecf6ff] truncate text-center mt-1 font-semibold">
                      {item.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {filteredItems.length === 0 && (
              <div className="py-12 text-center text-xs text-[#96b7d8]">
                No items match your current filter.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default AdminPanel;
