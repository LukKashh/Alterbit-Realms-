import React, { useState } from 'react';
import { Wallet } from 'lucide-react';
import { ACHIEVEMENTS, getItemDef, type PlayerStatKey } from '../../game/catalog.ts';
import type { GameConfig } from '../../game/config.ts';
import { formatHudNumber } from '../../game/format.ts';
import type { InventorySlot, UserRole } from '../../game/network.ts';
import { getItemIconUrl, type EquippedWearables } from '../../game/pixelArt.ts';
import {
  getWardrobeSlotForItem,
  isWardrobeItem,
  masteryXpForNextLevel,
} from '../../game/rules.ts';
import { AnimatedCurrencyValue } from '../AnimatedCurrencyValue.tsx';
import { DigiBitsIcon } from '../DigiBitsIcon.tsx';
import { PixobyteIcon } from '../PixobyteIcon.tsx';
import { RedGemIcon } from '../RedGemIcon.tsx';
import { WindowCloseButton } from '../WindowCloseButton.tsx';
import { RoleBadgeIcon } from './RoleBadgeIcon.tsx';

export interface ProfileDrawerModalProps {
  isPortrait: boolean;
  playerId: string;
  playerName: string;
  role: UserRole;
  worldOwner: string | null;
  level: number;
  xp: number;
  nextXp: number;
  gems: number;
  alterbits: number;
  pixobytes: number;
  cropMasteryXp: number;
  cropMasteryLevel: number;
  farmablockMasteryXp: number;
  farmablockMasteryLevel: number;
  gameConfig: GameConfig;
  inventory: InventorySlot[];
  equipped: EquippedWearables;
  stats: Record<PlayerStatKey, number>;
  claimedAchievements: string[];
  onClaimAchievement: (achievementId: string) => void;
  onEquipWearable: (itemId: number) => void;
  onClose: () => void;
}

export const ProfileDrawerModal: React.FC<ProfileDrawerModalProps> = ({
  isPortrait,
  playerId,
  playerName,
  role,
  worldOwner,
  level,
  xp,
  nextXp,
  gems,
  alterbits,
  pixobytes,
  cropMasteryXp,
  cropMasteryLevel,
  farmablockMasteryXp,
  farmablockMasteryLevel,
  gameConfig,
  inventory,
  equipped,
  stats,
  claimedAchievements,
  onClaimAchievement,
  onEquipWearable,
  onClose,
}) => {
  const [profileTab, setProfileTab] = useState<'wallet' | 'achievements' | 'wardrobe'>('wallet');

  const wearablesInBag = inventory.filter(
    (s) => isWardrobeItem(s.itemId) && s.qty > 0
  );
  const nextCropXp = masteryXpForNextLevel(
    cropMasteryLevel,
    gameConfig?.datasets?.cropMastery ?? 'crop'
  );
  const cropPct = Math.min(100, Math.round((cropMasteryXp / Math.max(1, nextCropXp)) * 100));
  const nextFarmXp = masteryXpForNextLevel(
    farmablockMasteryLevel,
    gameConfig?.datasets?.farmablockMastery ?? 'farmablock'
  );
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
          onClick={onClose}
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
};
