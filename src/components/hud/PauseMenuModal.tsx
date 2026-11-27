import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Crosshair,
  Eye,
  Globe,
  LogOut,
  Maximize2,
  Paintbrush,
  Play,
  Shield,
  Sliders,
  Smartphone,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react';
import { formatHudNumber } from '../../game/format.ts';
import type { UserRole } from '../../game/network.ts';
import { RedGemIcon } from '../RedGemIcon.tsx';
import { AnimatedCurrencyValue } from '../AnimatedCurrencyValue.tsx';
import { WindowCloseButton } from '../WindowCloseButton.tsx';

export interface PauseMenuModalProps {
  worldName: string;
  playerName: string;
  playerCount: number;
  level: number;
  gems: number;
  role: UserRole;
  adminWorldEdit: boolean;
  friendsCount: number;
  incomingRequestsCount: number;
  showPanelView: boolean;
  touchEnabled: boolean;
  muted: boolean;
  isFullscreen: boolean;
  showGhostPreview: boolean;
  showReachRing: boolean;
  onResume: () => void;
  onOpenPanel: (panel: 'profile' | 'friends' | 'worlds' | 'admin') => void;
  onRefreshWorlds: () => void;
  onTogglePanelView: () => void;
  onToggleTouch: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onToggleGhostPreview?: () => void;
  onToggleReachRing?: () => void;
  onToggleAdminWorldEdit?: (enabled: boolean) => void;
  onReturnToHub: () => void;
  onLeaveWorld: () => void;
}

export const PauseMenuModal: React.FC<PauseMenuModalProps> = React.memo(
  ({
    worldName,
    playerName,
    playerCount,
    level,
    gems,
    role,
    adminWorldEdit,
    friendsCount,
    incomingRequestsCount,
    showPanelView,
    touchEnabled,
    muted,
    isFullscreen,
    showGhostPreview,
    showReachRing,
    onResume,
    onOpenPanel,
    onRefreshWorlds,
    onTogglePanelView,
    onToggleTouch,
    onToggleMute,
    onToggleFullscreen,
    onToggleGhostPreview,
    onToggleReachRing,
    onToggleAdminWorldEdit,
    onReturnToHub,
    onLeaveWorld,
  }) => {
    const [menuSection, setMenuSection] = useState<
      'root' | 'explorer' | 'options' | 'admin' | 'session'
    >('root');

    useEffect(() => {
      const onKeyDown = (e: KeyboardEvent) => {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (e.key === 'Escape') {
          e.preventDefault();
          if (menuSection !== 'root') {
            setMenuSection('root');
          } else {
            onResume();
          }
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }, [menuSection, onResume]);

    return (
      <div
        data-testid="game-menu-view"
        className="pointer-events-auto fixed inset-0 z-30 bg-[#040814]/70 backdrop-blur-[4px] flex items-center justify-center p-2.5 sm:p-4"
      >
        <div className="w-full max-w-lg max-h-[calc(100dvh-1.5rem)] overflow-y-auto pixel-wood-box hud-window-enter p-3.5 sm:p-4 flex flex-col gap-3 text-[#ecf6ff]">
          {/* Unified Header with Back navigation + Gem Ticker + Mandatory Top-Right Red Cross Close Box */}
          <div className="pixel-wood-header -mx-3.5 sm:-mx-4 -mt-3.5 sm:-mt-4 px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {menuSection !== 'root' && (
                <button
                  type="button"
                  data-testid="game-menu-back-btn"
                  onClick={() => setMenuSection('root')}
                  className="px-2 py-1 rounded-[7px] bg-[#0a1930] hover:bg-[#112a4d] border border-[#36628f] text-[10px] font-pixel text-[#ecf6ff] inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              )}
              <h2 className="ui-pixel-heading text-sm text-[#ecf6ff] truncate">
                {menuSection === 'root'
                  ? 'Game Menu'
                  : menuSection === 'explorer'
                    ? 'Explorer & Social'
                    : menuSection === 'options'
                      ? 'Options'
                      : menuSection === 'admin'
                        ? 'Admin Suite'
                        : 'Session'}
              </h2>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[7px] bg-[#060d1b]/85 border border-[#2c537e] text-[11px] font-mono-num font-bold text-[#ecf6ff]">
                <span className="text-[#96b7d8]">LVL {formatHudNumber(level)} ·</span>
                <RedGemIcon className="w-3.5 h-3.5 shrink-0" />
                <AnimatedCurrencyValue value={gems} testId="pause-menu-gems-ticker" />
              </span>
              <WindowCloseButton
                testId="game-menu-close-btn"
                ariaLabel="Close Game Menu"
                onClick={onResume}
              />
            </div>
          </div>

          {menuSection === 'root' && (
            <div key="menu-root" className="hud-subview-enter flex flex-col gap-2.5">
              {/* 1. Resume World — Primary Large Action Tile */}
              <button
                type="button"
                data-testid="menu-resume-tile"
                onClick={onResume}
                className="pixel-btn pixel-btn-emerald w-full !py-3.5 !px-4 flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-[9px] bg-[#052e16]/75 border border-[#6ee7b7]/60 flex items-center justify-center shrink-0">
                    <Play className="w-5 h-5 text-[#ecfdf5] fill-current" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-pixel text-xs uppercase tracking-wider text-white">
                      Resume World
                    </div>
                    <div className="text-[11px] font-sans font-medium text-[#d1fae5]/90 truncate mt-0.5">
                      Return to {worldName} ({playerCount} online)
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono-num uppercase tracking-wider px-2 py-0.5 rounded-[6px] bg-black/25 text-[#d1fae5] shrink-0">
                  ESC
                </span>
              </button>

              {/* 2–5. Large Category Selection Tiles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-testid="menu-category-explorer"
                  onClick={() => setMenuSection('explorer')}
                  className="pixel-slot p-3.5 text-left flex items-start gap-3 cursor-pointer hover:!border-[#38bdf8] hover:!bg-[#0d223d] transition-colors relative"
                >
                  <div className="w-10 h-10 rounded-[9px] bg-[#0a2544] border border-[#38bdf8]/55 flex items-center justify-center shrink-0 text-[#38bdf8]">
                    <Users className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-pixel text-[11px] uppercase text-[#ecf6ff]">
                        Explorer &amp; Social
                      </span>
                      {incomingRequestsCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-[5px] bg-[#dc2626] border border-[#fca5a5]/70 text-[9px] font-mono-num font-bold text-white shrink-0">
                          {incomingRequestsCount}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#96b7d8] mt-1 leading-snug">
                      Profile, Wallet, Friends &amp; World Directory
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  data-testid="menu-category-options"
                  onClick={() => setMenuSection('options')}
                  className="pixel-slot p-3.5 text-left flex items-start gap-3 cursor-pointer hover:!border-[#2dd4bf] hover:!bg-[#0b2638] transition-colors"
                >
                  <div className="w-10 h-10 rounded-[9px] bg-[#082c36] border border-[#2dd4bf]/55 flex items-center justify-center shrink-0 text-[#2dd4bf]">
                    <Sliders className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-pixel text-[11px] uppercase text-[#ecf6ff]">
                      Options
                    </div>
                    <p className="text-[11px] text-[#96b7d8] mt-1 leading-snug">
                      HUD, Touch Pad, Audio, Screen &amp; Aim Guides
                    </p>
                  </div>
                </button>

                {role === 'admin' && (
                  <button
                    type="button"
                    data-testid="menu-category-admin"
                    onClick={() => setMenuSection('admin')}
                    className="pixel-slot p-3.5 text-left flex items-start gap-3 cursor-pointer !border-[#f5b942]/60 hover:!border-[#fde047] hover:!bg-[#2a1a08]/85 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-[9px] bg-[#3b2506]/85 border border-[#f5b942]/65 flex items-center justify-center shrink-0 text-[#f5b942]">
                      <Shield className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-pixel text-[11px] uppercase text-[#fde68a]">
                          Admin
                        </span>
                        {adminWorldEdit && (
                          <span className="px-1.5 py-0.5 rounded-[5px] bg-[#052e16] border border-[#34d399]/65 text-[8px] font-mono-num font-bold text-[#6ee7b7]">
                            SYSEDIT
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#fcd34d]/80 mt-1 leading-snug">
                        Admin Dev Panel &amp; System Edit Mode
                      </p>
                    </div>
                  </button>
                )}

                <button
                  type="button"
                  data-testid="menu-category-session"
                  onClick={() => setMenuSection('session')}
                  className={`pixel-slot p-3.5 text-left flex items-start gap-3 cursor-pointer hover:!border-[#f87171]/70 hover:!bg-[#26111c]/80 transition-colors ${
                    role !== 'admin' ? 'sm:col-span-2' : ''
                  }`}
                >
                  <div className="w-10 h-10 rounded-[9px] bg-[#36111a] border border-[#f87171]/55 flex items-center justify-center shrink-0 text-[#fca5a5]">
                    <LogOut className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-pixel text-[11px] uppercase text-[#ecf6ff]">
                      Session
                    </div>
                    <p className="text-[11px] text-[#96b7d8] mt-1 leading-snug">
                      Return to World Hub or Sign Out
                    </p>
                  </div>
                </button>
              </div>
            </div>
          )}

          {menuSection === 'explorer' && (
            <div key="menu-explorer" className="hud-subview-enter flex flex-col gap-2">
              <button
                type="button"
                data-testid="menu-profile-button"
                onClick={() => {
                  onResume();
                  onOpenPanel('profile');
                }}
                className="pixel-slot p-3 flex items-center justify-between gap-3 cursor-pointer hover:!border-[#38bdf8] text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-[8px] bg-[#0a2544] border border-[#38bdf8]/50 flex items-center justify-center text-[#38bdf8] shrink-0">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-pixel text-[11px] text-[#ecf6ff]">Profile &amp; Wallet</div>
                    <div className="text-[11px] text-[#96b7d8]">
                      Currencies, Masteries, Achievements &amp; Gear
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono-num text-[#7dd3fc] font-bold shrink-0">Open →</span>
              </button>

              <button
                type="button"
                data-testid="menu-friends-button"
                onClick={() => {
                  onResume();
                  onOpenPanel('friends');
                }}
                className="pixel-slot p-3 flex items-center justify-between gap-3 cursor-pointer hover:!border-[#38bdf8] text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-[8px] bg-[#0a2544] border border-[#38bdf8]/50 flex items-center justify-center text-[#38bdf8] shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-pixel text-[11px] text-[#ecf6ff]">Friends</span>
                      {incomingRequestsCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-[5px] bg-[#dc2626] text-[9px] font-mono-num font-bold text-white">
                          {incomingRequestsCount} Pending
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#96b7d8]">
                      {friendsCount} friends · Join online realms
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono-num text-[#7dd3fc] font-bold shrink-0">Open →</span>
              </button>

              <button
                type="button"
                data-testid="menu-worlds-button"
                onClick={() => {
                  onResume();
                  onRefreshWorlds();
                  onOpenPanel('worlds');
                }}
                className="pixel-slot p-3 flex items-center justify-between gap-3 cursor-pointer hover:!border-[#38bdf8] text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-[8px] bg-[#082c36] border border-[#2dd4bf]/50 flex items-center justify-center text-[#2dd4bf] shrink-0">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-pixel text-[11px] text-[#ecf6ff]">World Directory</div>
                    <div className="text-[11px] text-[#96b7d8]">
                      Travel to public, favorite &amp; recent realms
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono-num text-[#5eead4] font-bold shrink-0">Open →</span>
              </button>
            </div>
          )}

          {menuSection === 'options' && (
            <div key="menu-options" className="hud-subview-enter grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="menu-panel-view-button"
                onClick={onTogglePanelView}
                className={`flex items-center justify-between gap-2 py-2.5 px-3 rounded-[9px] border text-xs font-bold cursor-pointer transition-colors ${
                  showPanelView
                    ? 'bg-[#0c3559] border-[#38bdf8] text-[#ecf6ff]'
                    : 'bg-[#081223]/80 border-[#284a70] text-[#96b7d8]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Eye className="w-4 h-4 shrink-0" />
                  <span>Panel View</span>
                </span>
                <span className="font-mono-num text-[10px] uppercase">{showPanelView ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                data-testid="menu-touch-pad-button"
                onClick={onToggleTouch}
                className={`flex items-center justify-between gap-2 py-2.5 px-3 rounded-[9px] border text-xs font-bold cursor-pointer transition-colors ${
                  touchEnabled
                    ? 'bg-[#0c3559] border-[#38bdf8] text-[#ecf6ff]'
                    : 'bg-[#081223]/80 border-[#284a70] text-[#96b7d8]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>Touch Pad</span>
                </span>
                <span className="font-mono-num text-[10px] uppercase">{touchEnabled ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                data-testid="menu-audio-button"
                onClick={onToggleMute}
                className={`flex items-center justify-between gap-2 py-2.5 px-3 rounded-[9px] border text-xs font-bold cursor-pointer transition-colors ${
                  muted
                    ? 'bg-[#450a0a]/85 border-[#f87171]/70 text-[#fecaca]'
                    : 'bg-[#0c3559] border-[#38bdf8] text-[#ecf6ff]'
                }`}
              >
                <span className="flex items-center gap-2">
                  {muted ? <VolumeX className="w-4 h-4 shrink-0" /> : <Volume2 className="w-4 h-4 shrink-0" />}
                  <span>Audio</span>
                </span>
                <span className="font-mono-num text-[10px] uppercase">{muted ? 'MUTED' : 'ON'}</span>
              </button>

              <button
                type="button"
                data-testid="menu-fullscreen-button"
                onClick={onToggleFullscreen}
                className={`flex items-center justify-between gap-2 py-2.5 px-3 rounded-[9px] border text-xs font-bold cursor-pointer transition-colors ${
                  isFullscreen
                    ? 'bg-[#0c3559] border-[#38bdf8] text-[#ecf6ff]'
                    : 'bg-[#081223]/80 border-[#284a70] text-[#96b7d8]'
                }`}
                aria-label="Toggle fullscreen"
              >
                <span className="flex items-center gap-2">
                  <Maximize2 className="w-4 h-4 shrink-0" />
                  <span>Fullscreen</span>
                </span>
                <span className="font-mono-num text-[10px] uppercase">{isFullscreen ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                data-testid="menu-ghost-preview-button"
                onClick={() => onToggleGhostPreview?.()}
                className={`flex items-center justify-between gap-2 py-2.5 px-3 rounded-[9px] border text-xs font-bold cursor-pointer transition-colors ${
                  showGhostPreview
                    ? 'bg-[#062d26] border-[#34d399]/75 text-[#ecfdf5]'
                    : 'bg-[#081223]/80 border-[#284a70] text-[#96b7d8]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Ghost Preview</span>
                </span>
                <span className="font-mono-num text-[10px] uppercase">{showGhostPreview ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                data-testid="menu-reach-ring-button"
                onClick={() => onToggleReachRing?.()}
                className={`flex items-center justify-between gap-2 py-2.5 px-3 rounded-[9px] border text-xs font-bold cursor-pointer transition-colors ${
                  showReachRing
                    ? 'bg-[#062d26] border-[#34d399]/75 text-[#ecfdf5]'
                    : 'bg-[#081223]/80 border-[#284a70] text-[#96b7d8]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Crosshair className="w-4 h-4 shrink-0" />
                  <span>Reach Ring</span>
                </span>
                <span className="font-mono-num text-[10px] uppercase">{showReachRing ? 'ON' : 'OFF'}</span>
              </button>
            </div>
          )}

          {menuSection === 'admin' && role === 'admin' && (
            <div key="menu-admin" className="hud-subview-enter flex flex-col gap-2.5">
              <button
                type="button"
                data-testid="menu-admin-panel-button"
                aria-label="Admin Dev Panel"
                onClick={() => {
                  onResume();
                  onOpenPanel('admin');
                }}
                className="pixel-btn pixel-btn-gold w-full !py-3 !px-3.5 flex items-center justify-between gap-3"
              >
                <span className="flex items-center gap-2.5">
                  <Shield className="w-5 h-5 shrink-0" />
                  <span className="font-pixel text-xs uppercase">Open Admin Panel</span>
                </span>
                <span className="text-[10px] font-mono-num">Worlds · Items · Entities</span>
              </button>

              <button
                type="button"
                data-testid="menu-sysedit-button"
                onClick={() => {
                  onToggleAdminWorldEdit?.(!adminWorldEdit);
                  onResume();
                }}
                className={`pixel-btn w-full !py-3 !px-3.5 flex items-center justify-between gap-3 ${
                  adminWorldEdit ? 'pixel-btn-emerald' : 'pixel-btn-wood'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Paintbrush className="w-5 h-5 shrink-0" />
                  <span className="font-pixel text-xs uppercase">SysEdit Mode</span>
                </span>
                <span className="text-[10px] font-mono-num uppercase">
                  {adminWorldEdit ? 'ACTIVE' : 'OFF'}
                </span>
              </button>
            </div>
          )}

          {menuSection === 'session' && (
            <div key="menu-session" className="hud-subview-enter flex flex-col gap-2.5">
              <div className="hud-subpanel p-3 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Compass className="w-4 h-4 text-[#38bdf8] shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold text-[#ecf6ff] truncate">Current Realm: {worldName}</div>
                    <div className="text-[11px] text-[#96b7d8] font-mono-num">
                      {playerName} · {playerCount} Explorer{playerCount === 1 ? '' : 's'}
                    </div>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="menu-return-hub-button"
                  onClick={onReturnToHub}
                  className="pixel-btn pixel-btn-primary !py-2.5 !text-xs"
                >
                  Return to World Hub
                </button>
                <button
                  type="button"
                  data-testid="menu-sign-out-button"
                  onClick={onLeaveWorld}
                  className="pixel-btn pixel-btn-danger !py-2.5 !text-xs"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
);

PauseMenuModal.displayName = 'PauseMenuModal';
