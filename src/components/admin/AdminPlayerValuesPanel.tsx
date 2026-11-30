import React, { useState } from 'react';
import type { AdminActionPayload } from '../AdminPanel.tsx';
import type { WorldEntityDescriptor } from '../../game/network.ts';
import { RedGemIcon } from '../RedGemIcon.tsx';
import { DigiBitsIcon } from '../DigiBitsIcon.tsx';
import { PixobyteIcon } from '../PixobyteIcon.tsx';
import { Trash2, RefreshCw } from 'lucide-react';

export interface AdminPlayerValuesPanelProps {
  selfPlayerId?: string;
  selfPlayerName?: string;
  gems: number;
  alterbits: number;
  pixobytes: number;
  level: number;
  xp: number;
  cropMasteryLevel: number;
  cropMasteryXp: number;
  farmablockMasteryLevel: number;
  farmablockMasteryXp: number;
  onlinePlayers: WorldEntityDescriptor[];
  onRefreshEntities?: () => void;
  onAdminAction?: (opts: AdminActionPayload) => void;
  onNotify: (msg: string) => void;
}

export const AdminPlayerValuesPanel: React.FC<AdminPlayerValuesPanelProps> = ({
  selfPlayerId,
  selfPlayerName = 'Self',
  gems,
  alterbits,
  pixobytes,
  level,
  xp,
  cropMasteryLevel,
  cropMasteryXp,
  farmablockMasteryLevel,
  farmablockMasteryXp,
  onlinePlayers,
  onRefreshEntities,
  onAdminAction,
  onNotify,
}) => {
  const [targetPlayerId, setTargetPlayerId] = useState<string>('');
  const [gemsInput, setGemsInput] = useState<string>('500');
  const [alterbitsInput, setAlterbitsInput] = useState<string>('1000');
  const [pixobytesInput, setPixobytesInput] = useState<string>('25');
  const [levelInput, setLevelInput] = useState<string>(String(Math.max(1, level)));
  const [xpInput, setXpInput] = useState<string>('500');
  const [cropLvlInput, setCropLvlInput] = useState<string>(String(Math.max(1, cropMasteryLevel)));
  const [cropXpInput, setCropXpInput] = useState<string>('250');
  const [farmaLvlInput, setFarmaLvlInput] = useState<string>(String(Math.max(1, farmablockMasteryLevel)));
  const [farmaXpInput, setFarmaXpInput] = useState<string>('250');

  const isSelf = !targetPlayerId || targetPlayerId === selfPlayerId;
  const targetLabel = isSelf
    ? selfPlayerName
    : (onlinePlayers.find((p) => p.entityId === targetPlayerId)?.name ?? targetPlayerId);

  const sendValueChange = (
    payload: Partial<AdminActionPayload>,
    summary: string
  ) => {
    onAdminAction?.({
      action: 'modify_player_values',
      targetPlayerId: targetPlayerId || undefined,
      ...payload,
    });
    onNotify(isSelf ? summary : `${summary} (${targetLabel})`);
  };

  const parseIntVal = (raw: string, fallback = 0): number => {
    const n = Number(raw);
    return Number.isFinite(n) ? Math.floor(n) : fallback;
  };

  return (
    <div
      data-testid="admin-player-values-panel"
      className="flex-1 min-h-0 flex flex-col bg-[#091326] text-[#ecf6ff] overflow-y-auto p-3 gap-3"
    >
      {/* Target Account Selector Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#25446b]">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-[#ecf6ff]">Target Account</span>
          <select
            data-testid="admin-values-target-select"
            aria-label="Target Account"
            value={targetPlayerId}
            onChange={(e) => setTargetPlayerId(e.target.value)}
            className="hud-input px-2.5 py-1 text-xs font-semibold min-w-[180px]"
          >
            <option value="">Self ({selfPlayerName})</option>
            {onlinePlayers
              .filter((p) => p.entityId !== selfPlayerId)
              .map((p) => (
                <option key={p.entityId} value={p.entityId}>
                  {p.name} (Lv.{p.level ?? 1})
                </option>
              ))}
          </select>
          {onRefreshEntities && (
            <button
              type="button"
              onClick={onRefreshEntities}
              className="px-2 py-1 rounded-[6px] text-[11px] font-semibold bg-[#132548] hover:bg-[#1a3360] text-[#7dd3fc] border border-[#2c537e] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw size={11} />
              <span>Refresh Players</span>
            </button>
          )}
        </div>

        <div className="text-[11px] text-[#96b7d8]">
          {isSelf
            ? 'Showing live values for your account'
            : `Applying server-authoritative edits directly to ${targetLabel}`}
        </div>
      </div>

      {/* Section 1: Currencies */}
      <div className="flex flex-col gap-2">
        <div className="text-xs font-bold text-[#d4e8fb]">Currencies</div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
          {/* Gems */}
          <div className="p-3 rounded-[8px] bg-[#0e1c36] border border-[#25446b] flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ecf6ff]">
                <RedGemIcon className="w-4 h-4 shrink-0" />
                <span>Gems</span>
              </span>
              {isSelf && (
                <span
                  data-testid="admin-values-current-gems"
                  className="text-xs font-mono tabular-nums font-bold text-[#fde68a]"
                >
                  {gems.toLocaleString()}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {[100, 500, 2500, 10000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  data-testid={`admin-values-add-gems-${amt}`}
                  onClick={() =>
                    sendValueChange({ valueMode: 'add', gems: amt }, `Added +${amt.toLocaleString()} Gems`)
                  }
                  className="px-2 py-1 rounded-[6px] text-[10px] font-mono tabular-nums font-bold bg-[#132548] hover:bg-[#1c3563] text-[#fde68a] border border-[#f5b942]/45 cursor-pointer whitespace-nowrap"
                >
                  +{amt >= 1000 ? `${amt / 1000}k` : amt}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                data-testid="admin-values-gems-input"
                aria-label="Custom Gems Amount"
                value={gemsInput}
                onChange={(e) => setGemsInput(e.target.value)}
                className="hud-input flex-1 min-w-0 px-2 py-1 text-xs font-mono tabular-nums font-bold"
              />
              <button
                type="button"
                data-testid="admin-values-gems-add-btn"
                onClick={() => {
                  const v = parseIntVal(gemsInput, 0);
                  sendValueChange({ valueMode: 'add', gems: v }, `Gems ${v >= 0 ? `+${v}` : v}`);
                }}
                className="px-2.5 py-1 rounded-[6px] text-[11px] font-bold bg-[#059669] hover:bg-[#047857] text-white border border-[#34d399] cursor-pointer whitespace-nowrap"
              >
                Add
              </button>
              <button
                type="button"
                data-testid="admin-values-gems-set-btn"
                onClick={() => {
                  const v = Math.max(0, parseIntVal(gemsInput, 0));
                  sendValueChange({ valueMode: 'set', gems: v }, `Set Gems to ${v.toLocaleString()}`);
                }}
                className="px-2.5 py-1 rounded-[6px] text-[11px] font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white border border-[#38bdf8] cursor-pointer whitespace-nowrap"
              >
                Set
              </button>
            </div>
          </div>

          {/* DigiBits */}
          <div className="p-3 rounded-[8px] bg-[#0e1c36] border border-[#25446b] flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ecf6ff]">
                <DigiBitsIcon className="w-4 h-4 shrink-0" />
                <span>DigiBits</span>
              </span>
              {isSelf && (
                <span
                  data-testid="admin-values-current-digibits"
                  className="text-xs font-mono tabular-nums font-bold text-[#6ee7b7]"
                >
                  {alterbits.toLocaleString()}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {[250, 1000, 5000, 25000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() =>
                    sendValueChange({ valueMode: 'add', alterbits: amt }, `Added +${amt.toLocaleString()} DigiBits`)
                  }
                  className="px-2 py-1 rounded-[6px] text-[10px] font-mono tabular-nums font-bold bg-[#132548] hover:bg-[#1c3563] text-[#6ee7b7] border border-[#34d399]/45 cursor-pointer whitespace-nowrap"
                >
                  +{amt >= 1000 ? `${amt / 1000}k` : amt}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                data-testid="admin-values-digibits-input"
                aria-label="Custom DigiBits Amount"
                value={alterbitsInput}
                onChange={(e) => setAlterbitsInput(e.target.value)}
                className="hud-input flex-1 min-w-0 px-2 py-1 text-xs font-mono tabular-nums font-bold"
              />
              <button
                type="button"
                onClick={() => {
                  const v = parseIntVal(alterbitsInput, 0);
                  sendValueChange({ valueMode: 'add', alterbits: v }, `DigiBits ${v >= 0 ? `+${v}` : v}`);
                }}
                className="px-2.5 py-1 rounded-[6px] text-[11px] font-bold bg-[#059669] hover:bg-[#047857] text-white border border-[#34d399] cursor-pointer whitespace-nowrap"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  const v = Math.max(0, parseIntVal(alterbitsInput, 0));
                  sendValueChange({ valueMode: 'set', alterbits: v }, `Set DigiBits to ${v.toLocaleString()}`);
                }}
                className="px-2.5 py-1 rounded-[6px] text-[11px] font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white border border-[#38bdf8] cursor-pointer whitespace-nowrap"
              >
                Set
              </button>
            </div>
          </div>

          {/* Pixobytes */}
          <div className="p-3 rounded-[8px] bg-[#0e1c36] border border-[#25446b] flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ecf6ff]">
                <PixobyteIcon className="w-4 h-4 shrink-0" />
                <span>Pixobytes</span>
              </span>
              {isSelf && (
                <span
                  data-testid="admin-values-current-pixobytes"
                  className="text-xs font-mono tabular-nums font-bold text-[#7dd3fc]"
                >
                  {pixobytes.toLocaleString()}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {[5, 25, 100, 500].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() =>
                    sendValueChange({ valueMode: 'add', pixobytes: amt }, `Added +${amt} Pixobytes`)
                  }
                  className="px-2 py-1 rounded-[6px] text-[10px] font-mono tabular-nums font-bold bg-[#132548] hover:bg-[#1c3563] text-[#7dd3fc] border border-[#38bdf8]/45 cursor-pointer whitespace-nowrap"
                >
                  +{amt}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                data-testid="admin-values-pixobytes-input"
                aria-label="Custom Pixobytes Amount"
                value={pixobytesInput}
                onChange={(e) => setPixobytesInput(e.target.value)}
                className="hud-input flex-1 min-w-0 px-2 py-1 text-xs font-mono tabular-nums font-bold"
              />
              <button
                type="button"
                onClick={() => {
                  const v = parseIntVal(pixobytesInput, 0);
                  sendValueChange({ valueMode: 'add', pixobytes: v }, `Pixobytes ${v >= 0 ? `+${v}` : v}`);
                }}
                className="px-2.5 py-1 rounded-[6px] text-[11px] font-bold bg-[#059669] hover:bg-[#047857] text-white border border-[#34d399] cursor-pointer whitespace-nowrap"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  const v = Math.max(0, parseIntVal(pixobytesInput, 0));
                  sendValueChange({ valueMode: 'set', pixobytes: v }, `Set Pixobytes to ${v.toLocaleString()}`);
                }}
                className="px-2.5 py-1 rounded-[6px] text-[11px] font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white border border-[#38bdf8] cursor-pointer whitespace-nowrap"
              >
                Set
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Level, Experience & Masteries */}
      <div className="flex flex-col gap-2">
        <div className="text-xs font-bold text-[#d4e8fb]">Experience &amp; Progression</div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
          {/* Player Main Level & XP */}
          <div className="p-3 rounded-[8px] bg-[#0e1c36] border border-[#25446b] flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#ecf6ff]">Player Level &amp; XP</span>
              {isSelf && (
                <span
                  data-testid="admin-values-current-level"
                  className="text-xs font-mono tabular-nums font-bold text-[#7dd3fc]"
                >
                  Lv.{level} · {xp.toLocaleString()} XP
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {[100, 500, 2500].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  data-testid={`admin-values-add-xp-${amt}`}
                  onClick={() =>
                    sendValueChange({ valueMode: 'add', xp: amt }, `Added +${amt.toLocaleString()} XP`)
                  }
                  className="px-2 py-1 rounded-[6px] text-[10px] font-mono tabular-nums font-bold bg-[#132548] hover:bg-[#1c3563] text-[#7dd3fc] border border-[#38bdf8]/45 cursor-pointer whitespace-nowrap"
                >
                  +{amt} XP
                </button>
              ))}
              <button
                type="button"
                onClick={() => sendValueChange({ valueMode: 'add', level: 1 }, 'Added +1 Level')}
                className="px-2 py-1 rounded-[6px] text-[10px] font-mono tabular-nums font-bold bg-[#132548] hover:bg-[#1c3563] text-[#fde68a] border border-[#f5b942]/45 cursor-pointer whitespace-nowrap"
              >
                +1 Lv
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  data-testid="admin-values-level-input"
                  aria-label="Set Player Level"
                  min={1}
                  max={100}
                  value={levelInput}
                  onChange={(e) => setLevelInput(e.target.value)}
                  className="hud-input w-full px-2 py-1 text-xs font-mono tabular-nums font-bold"
                />
                <button
                  type="button"
                  data-testid="admin-values-level-set-btn"
                  onClick={() => {
                    const v = Math.max(1, parseIntVal(levelInput, 1));
                    sendValueChange({ valueMode: 'set', level: v }, `Set Level to ${v}`);
                  }}
                  className="px-2 py-1 rounded-[6px] text-[10px] font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white border border-[#38bdf8] cursor-pointer whitespace-nowrap"
                >
                  Set Lv
                </button>
              </div>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  data-testid="admin-values-xp-input"
                  aria-label="Add Player XP"
                  min={0}
                  value={xpInput}
                  onChange={(e) => setXpInput(e.target.value)}
                  className="hud-input w-full px-2 py-1 text-xs font-mono tabular-nums font-bold"
                />
                <button
                  type="button"
                  data-testid="admin-values-xp-add-btn"
                  onClick={() => {
                    const v = Math.max(0, parseIntVal(xpInput, 0));
                    sendValueChange({ valueMode: 'add', xp: v }, `Added +${v.toLocaleString()} XP`);
                  }}
                  className="px-2 py-1 rounded-[6px] text-[10px] font-bold bg-[#059669] hover:bg-[#047857] text-white border border-[#34d399] cursor-pointer whitespace-nowrap"
                >
                  +XP
                </button>
              </div>
            </div>
          </div>

          {/* Crop Mastery */}
          <div className="p-3 rounded-[8px] bg-[#0e1c36] border border-[#25446b] flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#ecf6ff]">Crop Mastery</span>
              {isSelf && (
                <span className="text-xs font-mono tabular-nums font-bold text-[#6ee7b7]">
                  Lv.{cropMasteryLevel} · {cropMasteryXp.toLocaleString()} XP
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {[100, 500].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() =>
                    sendValueChange({ valueMode: 'add', cropMasteryXp: amt }, `Added +${amt} Crop XP`)
                  }
                  className="px-2 py-1 rounded-[6px] text-[10px] font-mono tabular-nums font-bold bg-[#132548] hover:bg-[#1c3563] text-[#6ee7b7] border border-[#34d399]/45 cursor-pointer whitespace-nowrap"
                >
                  +{amt} XP
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  sendValueChange({ valueMode: 'add', cropMasteryLevel: 5 }, 'Added +5 Crop Mastery Lv')
                }
                className="px-2 py-1 rounded-[6px] text-[10px] font-mono tabular-nums font-bold bg-[#132548] hover:bg-[#1c3563] text-[#fde68a] border border-[#f5b942]/45 cursor-pointer whitespace-nowrap"
              >
                +5 Lv
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  aria-label="Set Crop Mastery Level"
                  min={1}
                  max={50}
                  value={cropLvlInput}
                  onChange={(e) => setCropLvlInput(e.target.value)}
                  className="hud-input w-full px-2 py-1 text-xs font-mono tabular-nums font-bold"
                />
                <button
                  type="button"
                  onClick={() => {
                    const v = Math.max(1, parseIntVal(cropLvlInput, 1));
                    sendValueChange({ valueMode: 'set', cropMasteryLevel: v }, `Set Crop Mastery Lv.${v}`);
                  }}
                  className="px-2 py-1 rounded-[6px] text-[10px] font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white border border-[#38bdf8] cursor-pointer whitespace-nowrap"
                >
                  Set Lv
                </button>
              </div>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  aria-label="Add Crop Mastery XP"
                  min={0}
                  value={cropXpInput}
                  onChange={(e) => setCropXpInput(e.target.value)}
                  className="hud-input w-full px-2 py-1 text-xs font-mono tabular-nums font-bold"
                />
                <button
                  type="button"
                  onClick={() => {
                    const v = Math.max(0, parseIntVal(cropXpInput, 0));
                    sendValueChange({ valueMode: 'add', cropMasteryXp: v }, `Added +${v} Crop XP`);
                  }}
                  className="px-2 py-1 rounded-[6px] text-[10px] font-bold bg-[#059669] hover:bg-[#047857] text-white border border-[#34d399] cursor-pointer whitespace-nowrap"
                >
                  +XP
                </button>
              </div>
            </div>
          </div>

          {/* Farmablock Mastery */}
          <div className="p-3 rounded-[8px] bg-[#0e1c36] border border-[#25446b] flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#ecf6ff]">Farmablock Mastery</span>
              {isSelf && (
                <span className="text-xs font-mono tabular-nums font-bold text-[#ddd6fe]">
                  Lv.{farmablockMasteryLevel} · {farmablockMasteryXp.toLocaleString()} XP
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {[100, 500].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() =>
                    sendValueChange({ valueMode: 'add', farmablockMasteryXp: amt }, `Added +${amt} Farmablock XP`)
                  }
                  className="px-2 py-1 rounded-[6px] text-[10px] font-mono tabular-nums font-bold bg-[#132548] hover:bg-[#1c3563] text-[#ddd6fe] border border-[#a78bfa]/45 cursor-pointer whitespace-nowrap"
                >
                  +{amt} XP
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  sendValueChange({ valueMode: 'add', farmablockMasteryLevel: 5 }, 'Added +5 Farmablock Mastery Lv')
                }
                className="px-2 py-1 rounded-[6px] text-[10px] font-mono tabular-nums font-bold bg-[#132548] hover:bg-[#1c3563] text-[#fde68a] border border-[#f5b942]/45 cursor-pointer whitespace-nowrap"
              >
                +5 Lv
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  aria-label="Set Farmablock Mastery Level"
                  min={1}
                  max={50}
                  value={farmaLvlInput}
                  onChange={(e) => setFarmaLvlInput(e.target.value)}
                  className="hud-input w-full px-2 py-1 text-xs font-mono tabular-nums font-bold"
                />
                <button
                  type="button"
                  onClick={() => {
                    const v = Math.max(1, parseIntVal(farmaLvlInput, 1));
                    sendValueChange(
                      { valueMode: 'set', farmablockMasteryLevel: v },
                      `Set Farmablock Mastery Lv.${v}`
                    );
                  }}
                  className="px-2 py-1 rounded-[6px] text-[10px] font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white border border-[#38bdf8] cursor-pointer whitespace-nowrap"
                >
                  Set Lv
                </button>
              </div>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  aria-label="Add Farmablock Mastery XP"
                  min={0}
                  value={farmaXpInput}
                  onChange={(e) => setFarmaXpInput(e.target.value)}
                  className="hud-input w-full px-2 py-1 text-xs font-mono tabular-nums font-bold"
                />
                <button
                  type="button"
                  onClick={() => {
                    const v = Math.max(0, parseIntVal(farmaXpInput, 0));
                    sendValueChange(
                      { valueMode: 'add', farmablockMasteryXp: v },
                      `Added +${v} Farmablock XP`
                    );
                  }}
                  className="px-2 py-1 rounded-[6px] text-[10px] font-bold bg-[#059669] hover:bg-[#047857] text-white border border-[#34d399] cursor-pointer whitespace-nowrap"
                >
                  +XP
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: Self Inventory Maintenance */}
      <div className="pt-2.5 border-t border-[#25446b] flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#d4e8fb]">Quick Inventory Cleanup (Self)</span>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              onAdminAction?.({ action: 'clear_inventory', inventoryLayer: 'backpack' });
              onNotify('Cleared Backpack slots (Wardrobe preserved)');
            }}
            className="px-2.5 py-1 rounded-[6px] text-[11px] font-semibold bg-[#132548] hover:bg-[#1a3360] text-[#fca5a5] border border-[#f87171]/45 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Trash2 size={11} />
            <span>Clear Backpack</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onAdminAction?.({ action: 'clear_inventory', inventoryLayer: 'wardrobe' });
              onNotify('Cleared Wardrobe slots (Backpack preserved)');
            }}
            className="px-2.5 py-1 rounded-[6px] text-[11px] font-semibold bg-[#132548] hover:bg-[#1a3360] text-[#fca5a5] border border-[#f87171]/45 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Trash2 size={11} />
            <span>Clear Wardrobe</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onAdminAction?.({ action: 'clear_inventory', inventoryLayer: 'all' });
              onNotify('Cleared all inventory slots (retained Fist & Wrench)');
            }}
            className="px-2.5 py-1 rounded-[6px] text-[11px] font-semibold bg-[#f87171]/16 hover:bg-[#f87171]/28 text-[#fecaca] border border-[#f87171]/60 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Trash2 size={11} />
            <span>Clear All</span>
          </button>
        </div>
      </div>
    </div>
  );
};
