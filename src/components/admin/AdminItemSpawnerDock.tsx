import React from 'react';
import type { ItemDefinition } from '../../game/catalog.ts';
import { getItemIconUrl } from '../../game/pixelArt.ts';
import type { WorldEntityDescriptor } from '../../game/network.ts';
import {
  canSpawnAndEquip,
  SPAWN_QTY_PRESETS,
} from './adminDirectory.ts';
import {
  PackagePlus,
  Sparkles,
  Sliders,
  Paintbrush,
  Wand2,
  Trash2,
} from 'lucide-react';

export interface AdminItemSpawnerDockProps {
  item: ItemDefinition | null;
  spawnQty: number;
  onChangeSpawnQty: (qty: number) => void;
  targetPlayerId: string;
  onChangeTargetPlayerId: (id: string) => void;
  onlinePlayers: WorldEntityDescriptor[];
  selfPlayerId?: string;
  onSpawnItem: (item: ItemDefinition, qty: number, equipAfterGrant: boolean) => void;
  onSetBrush: (item: ItemDefinition) => void;
  onOpenInspector: (item: ItemDefinition) => void;
  onOpenTextureStudio: (item: ItemDefinition) => void;
  onDeleteSlot: (item: ItemDefinition) => void;
}

export const AdminItemSpawnerDock: React.FC<AdminItemSpawnerDockProps> = ({
  item,
  spawnQty,
  onChangeSpawnQty,
  targetPlayerId,
  onChangeTargetPlayerId,
  onlinePlayers,
  selfPlayerId,
  onSpawnItem,
  onSetBrush,
  onOpenInspector,
  onOpenTextureStudio,
  onDeleteSlot,
}) => {
  if (!item) {
    return (
      <div
        data-testid="admin-spawner-dock"
        className="px-3 py-2.5 bg-[#0c182f]/95 border-t border-[#2c537e] flex items-center justify-between gap-2 shrink-0 text-[11px] text-[#96b7d8]"
      >
        <span>Click any item to spawn with custom quantity, equip immediately, or edit properties.</span>
        <span className="font-mono tabular-nums text-[10px] text-[#7dd3fc] whitespace-nowrap shrink-0">
          Double-click tile for instant spawn
        </span>
      </div>
    );
  }

  const equippable = canSpawnAndEquip(item);
  const clampedQty = Math.max(1, Math.min(999, Math.floor(spawnQty || 1)));
  const isTargetingSelf = !targetPlayerId || targetPlayerId === selfPlayerId;

  return (
    <div
      data-testid="admin-spawner-dock"
      className="px-3 py-2.5 bg-[#0c182f]/98 border-t border-[#38bdf8]/45 flex flex-col gap-2 shrink-0"
    >
      {/* Top Row: Selected Item Identity + Quantity Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-[7px] bg-[#071122] border border-[#2c537e] flex items-center justify-center shrink-0">
            <img
              src={getItemIconUrl(item.id)}
              alt={item.name}
              className="w-7 h-7 object-contain"
              style={{ imageRendering: 'pixelated' }}
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#ecf6ff] truncate">
              {item.name}
            </div>
            <div className="text-[10px] text-[#96b7d8] font-mono tabular-nums flex items-center gap-1.5 whitespace-nowrap">
              <span>#{item.id}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize font-sans">{item.wearableSlot ?? item.category}</span>
              {item.rarity && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize font-sans text-[#fde68a]">{item.rarity}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Flexible Quantity Presets + Exact Input + Target Player */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center gap-1 bg-[#071122] p-0.5 rounded-[7px] border border-[#25446b]">
            {SPAWN_QTY_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                data-testid={`spawner-qty-preset-${preset}`}
                onClick={() => onChangeSpawnQty(preset)}
                className={`px-2 py-1 rounded-[5px] text-[10px] font-mono tabular-nums font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  clampedQty === preset
                    ? 'bg-[#0284c7] text-white'
                    : 'text-[#96b7d8] hover:text-[#ecf6ff] hover:bg-[#132548]'
                }`}
              >
                ×{preset}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-1 text-[10px] text-[#96b7d8] font-semibold">
            <span>Qty</span>
            <input
              type="number"
              data-testid="spawner-qty-input"
              aria-label="Spawn Quantity"
              min={1}
              max={999}
              value={clampedQty}
              onChange={(e) => {
                const raw = Number(e.target.value);
                onChangeSpawnQty(Number.isFinite(raw) ? Math.max(1, Math.min(999, Math.floor(raw))) : 1);
              }}
              className="hud-input w-16 px-2 py-1 text-xs font-mono tabular-nums font-bold text-right"
            />
          </label>

          {onlinePlayers.length > 1 && (
            <select
              data-testid="spawner-target-select"
              aria-label="Spawn Target Player"
              value={targetPlayerId}
              onChange={(e) => onChangeTargetPlayerId(e.target.value)}
              className="hud-input px-2 py-1 text-[11px] font-semibold max-w-[130px]"
            >
              <option value="">To: Self</option>
              {onlinePlayers
                .filter((p) => p.entityId !== selfPlayerId)
                .map((p) => (
                  <option key={p.entityId} value={p.entityId}>
                    To: {p.name}
                  </option>
                ))}
            </select>
          )}
        </div>
      </div>

      {/* Bottom Row: Primary Spawn CTA + Secondary Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            data-testid="spawner-grant-btn"
            onClick={() => onSpawnItem(item, clampedQty, false)}
            className="px-3 py-1.5 rounded-[7px] text-[11px] font-bold bg-[#059669] hover:bg-[#047857] text-white border border-[#34d399] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <PackagePlus size={13} />
            <span>Spawn ×{clampedQty}</span>
          </button>

          {equippable && (
            <button
              type="button"
              data-testid="spawner-equip-btn"
              onClick={() => onSpawnItem(item, 1, true)}
              className="px-3 py-1.5 rounded-[7px] text-[11px] font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white border border-[#38bdf8] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Sparkles size={13} />
              <span>Spawn &amp; Equip</span>
            </button>
          )}

          <button
            type="button"
            data-testid="spawner-brush-btn"
            onClick={() => onSetBrush(item)}
            className="px-2.5 py-1.5 rounded-[7px] text-[11px] font-semibold bg-[#132548] hover:bg-[#1a3360] text-[#7dd3fc] border border-[#2c537e] hover:border-[#38bdf8]/60 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Wand2 size={12} />
            <span>SysEdit Brush</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            data-testid="spawner-inspect-btn"
            onClick={() => onOpenInspector(item)}
            className="px-2.5 py-1.5 rounded-[7px] text-[11px] font-semibold bg-[#132548] hover:bg-[#1a3360] text-[#ecf6ff] border border-[#2c537e] hover:border-[#38bdf8]/60 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sliders size={12} />
            <span>Edit Properties</span>
          </button>

          <button
            type="button"
            data-testid="spawner-texture-btn"
            onClick={() => onOpenTextureStudio(item)}
            className="px-2.5 py-1.5 rounded-[7px] text-[11px] font-semibold bg-[#132548] hover:bg-[#1a3360] text-[#fde68a] border border-[#f5b942]/50 hover:border-[#f5b942] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Paintbrush size={12} />
            <span>Texture</span>
          </button>

          {isTargetingSelf && (
            <button
              type="button"
              data-testid="spawner-delete-slot-btn"
              onClick={() => onDeleteSlot(item)}
              title="Delete this item's slot from your inventory"
              className="px-2 py-1.5 rounded-[7px] text-[11px] font-semibold bg-[#f87171]/14 hover:bg-[#f87171]/26 text-[#fca5a5] border border-[#f87171]/45 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Trash2 size={12} />
              <span className="hidden sm:inline">Del Slot</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
