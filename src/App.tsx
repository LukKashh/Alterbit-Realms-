import { useCallback, useEffect, useRef, useState } from 'react';
import { BlockgroveEngine, type SmartContextAction, type TileInspectInfo } from './game/engine.ts';
import {
  GameSocketClient,
  type ActiveBuff,
  type AuthUserProfile,
  type ChatMessage,
  type ClientMessage,
  type ConnectionStateInfo,
  type ExchangeSnapshot,
  type FishingCastState,
  type FriendEntry,
  type FriendRequestEntry,
  type InventorySlot,
  type PublicPlayerProfile,
  type UserRole,
  type WorldSummary,
} from './game/network.ts';
import { getItemDef, getSceneryThemeSpec, ITEM_IDS, type PlayerStatKey } from './game/catalog.ts';
import { clampMaxInventorySlots, MAX_INVENTORY_SLOTS, TILE_SIZE } from './game/constants.ts';
import {
  clampZoomMultiplier,
  DEFAULT_ZOOM_MULTIPLIER,
  getZoomViewPreset,
  useViewportOrientation,
} from './game/orientation.ts';
import { cloneGameConfig, DEFAULT_GAME_CONFIG, setActiveDatasetConfig, type GameConfig } from './game/config.ts';
import type { RiftTier } from './game/rifts.ts';
import { syncLiveTextureOverrides } from './game/textureOverrides.ts';
import { isFishingRodItem, isWearableHandTool, sortInventorySlots } from './game/rules.ts';
import type { EquippedWearables } from './game/pixelArt.ts';
import { TitleScreen } from './components/TitleScreen.tsx';
import { LoadingScreen } from './components/LoadingScreen.tsx';
import { ModeSelection } from './components/ModeSelection.tsx';
import { GameHud } from './components/GameHud.tsx';
import { GameActionsProvider } from './contexts/GameActionsContext.tsx';
import { LeaderboardModal } from './components/LeaderboardModal.tsx';
import type { CaughtFishSummary } from './components/hud/FishingMinigameHud.tsx';
import {
  DEFAULT_ANNOUNCEMENTS,
  type AnnouncementMutationInput,
  type GameAnnouncement,
} from './game/announcements.ts';
import { createFishingAudioHooks, soundEngine } from './game/audio.ts';
import {
  FishingMinigameController,
  formatFishWeight,
  isBaitItem,
  type FishingMinigameSnapshot,
} from './game/fishing.ts';
import { testFirestoreConnection } from './lib/firebase.ts';
import {
  publishWorldPresence,
  subscribeWorldPresence,
  cancelPendingFirestoreSync,
  cleanupTestingAccountFirestoreDocs,
  flushPendingFirestoreSync,
  scheduleUserSyncToFirestore,
  scheduleWorldSyncToFirestore,
  syncWorldToFirestore,
} from './lib/firebaseSync.ts';

type AppState = 'auth' | 'loading' | 'hub' | 'playing' | 'paused';

export interface SystemLogEntry {
  id: string;
  text: string;
  tone: 'info' | 'gold' | 'emerald' | 'ruby';
  timestamp: number;
  count: number;
}

const TOKEN_STORAGE_KEY = 'blockgrove_auth_token';
const ZOOM_VIEW_STORAGE_KEY = 'alteria_zoom_view_index';
const ZOOM_MULTIPLIER_STORAGE_KEY = 'alteria_zoom_multiplier';

function makeTxId(): string {
  return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const DEFAULT_STATS: Record<PlayerStatKey, number> = {
  blocksBroken: 0,
  blocksPlaced: 0,
  treesHarvested: 0,
  seedsSpliced: 0,
  storePurchases: 0,
  vendingTrades: 0,
  locksPlaced: 0,
  friendsAdded: 0,
  oresMined: 0,
  fishCaught: 0,
  itemsSmelted: 0,
  exchangeTrades: 0,
};



const DEFAULT_EXCHANGE: ExchangeSnapshot = {
  listings: [],
  priceStats: {},
  totalWlBurned: 0,
  totalGemsCleared: 0,
};

const EMPTY_HOTBAR = [
  ITEM_IDS.FIST,
  ITEM_IDS.AIR,
  ITEM_IDS.AIR,
  ITEM_IDS.AIR,
  ITEM_IDS.AIR,
];

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BlockgroveEngine | null>(null);
  const socketRef = useRef<GameSocketClient | null>(null);
  const modeRef = useRef<AppState>('auth');
  const playerIdRef = useRef<string>('');
  const playerNameRef = useRef<string>('Explorer');
  const isTestingAccountRef = useRef<boolean>(false);

  const [appState, setAppState] = useState<AppState>('auth');
  const [leaderboardOpen, setLeaderboardOpen] = useState<boolean>(false);
  const [loadingText, setLoadingText] = useState<{ title: string; subtitle?: string }>({
    title: 'Loading Alteria...',
    subtitle: 'Connecting to world servers',
  });
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [playerId, setPlayerId] = useState<string>('');
  const [playerName, setPlayerName] = useState<string>('Explorer');
  const [email, setEmail] = useState<string>('');
  const [role, setRole] = useState<UserRole>('player');
  const [worldName, setWorldName] = useState<string>('NEXUS');
  const [ownedWorldName, setOwnedWorldName] = useState<string | null>(null);
  const [worldOwner, setWorldOwner] = useState<string | null>(null);
  const [worldOwnerId, setWorldOwnerId] = useState<string | null>(null);
  const [worldKind, setWorldKind] = useState<'standard' | 'mine_shaft' | 'rift'>('standard');
  const [mineExpiresAt, setMineExpiresAt] = useState<number | null>(null);
  const [riftCompletions, setRiftCompletions] = useState<Record<number, number>>({});
  const [riftPermits, setRiftPermits] = useState<Record<number, boolean>>({});
  const [riftProgress, setRiftProgress] = useState<{
    riftTier: number;
    riftOresMined: number;
    riftOreQuota: number;
    riftTotalOres: number;
    riftCompleted: boolean;
  } | null>(null);
  const [playerCount, setPlayerCount] = useState<number>(1);
  const [serverRevision, setServerRevision] = useState<number>(0);
  const [coords, setCoords] = useState<{ tx: number; ty: number }>({ tx: 50, ty: 29 });
  const [gems, setGems] = useState<number>(0);
  const [alterbits, setAlterbits] = useState<number>(0);
  const [pixobytes, setPixobytes] = useState<number>(0);
  const [hasClaimedStarterLootbox, setHasClaimedStarterLootbox] = useState<boolean>(false);
  const [xp, setXp] = useState<number>(0);
  const [level, setLevel] = useState<number>(1);
  const [worldXp, setWorldXp] = useState<number>(0);
  const [worldLevel, setWorldLevel] = useState<number>(1);
  const [worldCoreTokens, setWorldCoreTokens] = useState<number>(0);
  const [worldHasFurnaceExpansion, setWorldHasFurnaceExpansion] = useState<boolean>(false);
  const [worldHasVaultboxExpansion, setWorldHasVaultboxExpansion] = useState<boolean>(false);
  const [worldHasFishArchiveExpansion, setWorldHasFishArchiveExpansion] = useState<boolean>(false);
  const [vaultboxPlacementActive, setVaultboxPlacementActive] = useState<boolean>(false);
  const [fishArchivePlacementActive, setFishArchivePlacementActive] = useState<boolean>(false);
  const [cropMasteryXp, setCropMasteryXp] = useState<number>(0);
  const [cropMasteryLevel, setCropMasteryLevel] = useState<number>(1);
  const [farmablockMasteryXp, setFarmablockMasteryXp] = useState<number>(0);
  const [farmablockMasteryLevel, setFarmablockMasteryLevel] = useState<number>(1);
  const [publicProfile, setPublicProfile] = useState<PublicPlayerProfile | null>(null);
  const [inventory, setInventory] = useState<InventorySlot[]>([
    { itemId: ITEM_IDS.FIST, qty: 1 },
    { itemId: ITEM_IDS.WRENCH, qty: 1 },
  ]);
  const [maxInventorySlots, setMaxInventorySlots] = useState<number>(MAX_INVENTORY_SLOTS);
  const [equipped, setEquipped] = useState<EquippedWearables>({});
  const [stats, setStats] = useState<Record<PlayerStatKey, number>>(DEFAULT_STATS);
  const [claimedAchievements, setClaimedAchievements] = useState<string[]>([]);
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestEntry[]>([]);
  const [favoriteWorlds, setFavoriteWorlds] = useState<string[]>(['NEXUS']);
  const [recentWorlds, setRecentWorlds] = useState<string[]>(['NEXUS']);
  const [activeBuffs, setActiveBuffs] = useState<ActiveBuff[]>([]);
  const [unclaimedWl, setUnclaimedWl] = useState<number>(0);
  const [exchangeSnapshot, setExchangeSnapshot] = useState<ExchangeSnapshot>(DEFAULT_EXCHANGE);
  const fishingControllerRef = useRef<FishingMinigameController | null>(null);
  if (!fishingControllerRef.current) {
    fishingControllerRef.current = new FishingMinigameController({
      hooks: createFishingAudioHooks(),
    });
  }
  const fishingInputRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const [fishingSnapshot, setFishingSnapshot] = useState<FishingMinigameSnapshot>(() =>
    fishingControllerRef.current!.getSnapshot()
  );
  const [caughtFishSummary, setCaughtFishSummary] = useState<CaughtFishSummary | null>(null);
  const [selectedBaitId, setSelectedBaitId] = useState<number | null>(null);
  const [hotbarItemIds, setHotbarItemIds] = useState<number[]>(EMPTY_HOTBAR);
  const [selectedItemId, setSelectedItemId] = useState<number>(ITEM_IDS.FIST);
  const [gameConfig, setGameConfig] = useState<GameConfig>(() => cloneGameConfig(DEFAULT_GAME_CONFIG));
  const [muted, setMuted] = useState<boolean>(false);
  const [touchEnabled, setTouchEnabled] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(pointer: coarse)').matches ||
        (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)
      : false
  );
  const [worlds, setWorlds] = useState<WorldSummary[]>([]);
  const [announcements, setAnnouncements] = useState<GameAnnouncement[]>(DEFAULT_ANNOUNCEMENTS);
  const [worldEntities, setWorldEntities] = useState<import('./components/AdminEntityPanel.tsx').WorldEntitiesSnapshot | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [systemLogs, setSystemLogs] = useState<SystemLogEntry[]>([]);
  const [inspectInfo, setInspectInfo] = useState<TileInspectInfo | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [connected, setConnected] = useState<boolean>(false);
  const [connectionInfo, setConnectionInfo] = useState<ConnectionStateInfo>({
    phase: 'disconnected',
    attempt: 0,
    maxAttempts: 4,
  });
  const [adminWorldEdit, setAdminWorldEdit] = useState<boolean>(false);
  const [adminBrushItemId, setAdminBrushItemId] = useState<number | null>(null);
  const orientation = useViewportOrientation();
  const [zoomMultiplier, setZoomMultiplier] = useState<number>(() => {
    try {
      const savedMult = Number(localStorage.getItem(ZOOM_MULTIPLIER_STORAGE_KEY));
      if (Number.isFinite(savedMult) && savedMult > 0) {
        return clampZoomMultiplier(savedMult);
      }
      const savedView = Number(localStorage.getItem(ZOOM_VIEW_STORAGE_KEY));
      if (Number.isFinite(savedView) && savedView >= 1 && savedView <= 5) {
        return getZoomViewPreset(savedView).multiplier;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_ZOOM_MULTIPLIER;
  });
  const [contextAction, setContextAction] = useState<SmartContextAction | null>(null);
  const [showGhostPreview, setShowGhostPreview] = useState<boolean>(() => {
    try {
      return localStorage.getItem('alteria_ghost_preview') !== '0';
    } catch {
      return true;
    }
  });
  const [showReachRing, setShowReachRing] = useState<boolean>(() => {
    try {
      return localStorage.getItem('alteria_reach_ring') !== '0';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    engineRef.current?.setCanvasHelpers({ showGhostPreview, showReachRing });
    try {
      localStorage.setItem('alteria_ghost_preview', showGhostPreview ? '1' : '0');
      localStorage.setItem('alteria_reach_ring', showReachRing ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [showGhostPreview, showReachRing]);



  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 2800);
  }, []);

  const appendSystemLog = useCallback(
    (text: string, tone: 'info' | 'gold' | 'emerald' | 'ruby') => {
      const clean = text.trim();
      if (!clean) return;
      const now = Date.now();
      setSystemLogs((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.text === clean) {
          const updated: SystemLogEntry = {
            ...last,
            tone,
            timestamp: now,
            count: last.count + 1,
          };
          return [...prev.slice(0, -1), updated];
        }
        const entry: SystemLogEntry = {
          id: `sys_${now}_${Math.random().toString(36).slice(2, 7)}`,
          text: clean,
          tone,
          timestamp: now,
          count: 1,
        };
        return [...prev.slice(-79), entry];
      });
    },
    []
  );

  const primarySlotToolId = isWearableHandTool(equipped.hand) ? equipped.hand! : ITEM_IDS.FIST;
  const primarySlotToolIdRef = useRef<number>(primarySlotToolId);
  const prevPrimarySlotToolIdRef = useRef<number>(primarySlotToolId);
  const selectedItemIdRef = useRef<number>(selectedItemId);
  primarySlotToolIdRef.current = primarySlotToolId;
  selectedItemIdRef.current = selectedItemId;

  useEffect(() => {
    const prevBase = prevPrimarySlotToolIdRef.current;
    if (prevBase === primarySlotToolId) return;
    prevPrimarySlotToolIdRef.current = primarySlotToolId;

    setHotbarItemIds((prev) => {
      if (prev[0] === ITEM_IDS.WRENCH) return prev;
      return [primarySlotToolId, ...prev.slice(1)];
    });

    setSelectedItemId((cur) => {
      if (cur === prevBase || (isWearableHandTool(cur) && cur !== primarySlotToolId)) {
        engineRef.current?.setSelectedItem(primarySlotToolId);
        return primarySlotToolId;
      }
      return cur;
    });
  }, [primarySlotToolId]);

  const syncHotbarWithInventory = useCallback((inv: InventorySlot[]) => {
    setHotbarItemIds((prev) => {
      const next = prev.slice(0, EMPTY_HOTBAR.length);
      while (next.length < EMPTY_HOTBAR.length) {
        next.push(ITEM_IDS.AIR);
      }
      const baseSlot1 = primarySlotToolIdRef.current;
      next[0] = prev[0] === ITEM_IDS.WRENCH ? ITEM_IDS.WRENCH : baseSlot1;

      // Clear hotbar quick slots 2..5 if quantity dropped to 0, pruned, or is a wearable hand tool
      for (let i = 1; i < next.length; i++) {
        const id = next[i];
        if (
          id !== ITEM_IDS.AIR &&
          (!getItemDef(id) ||
            isWearableHandTool(id) ||
            getItemDef(id)?.category === 'wearable' ||
            !inv.some((s) => s.itemId === id && s.qty > 0))
        ) {
          next[i] = ITEM_IDS.AIR;
        }
      }

      // Auto-populate empty quick slots 2..5 with placeables or consumables ONLY (never wearable hand tools)
      for (const slot of inv) {
        if (slot.qty <= 0 || slot.itemId === ITEM_IDS.FIST || slot.itemId === ITEM_IDS.WRENCH) continue;
        const def = getItemDef(slot.itemId);
        if (
          !def ||
          def.category === 'wearable' ||
          isWearableHandTool(slot.itemId) ||
          (!def.placeable && def.category !== 'consumable')
        ) {
          continue;
        }
        if (next.includes(slot.itemId)) continue;
        const emptyIdx = next.findIndex((id, idx) => idx >= 1 && id === ITEM_IDS.AIR);
        if (emptyIdx !== -1) {
          next[emptyIdx] = slot.itemId;
        }
      }
      return next;
    });
  }, []);

  const applyUserProfile = useCallback(
    (user: AuthUserProfile) => {
      playerIdRef.current = user.playerId;
      playerNameRef.current = user.playerName;
      isTestingAccountRef.current = Boolean(user.isTestingAccount);
      setPlayerId(user.playerId);
      setPlayerName(user.playerName);
      setEmail(user.email);
      setRole(user.role);
      setOwnedWorldName(user.ownedWorldName ?? null);
      setGems(user.gems);
      setAlterbits(user.alterbits ?? 0);
      setPixobytes(user.pixobytes ?? 0);
      setHasClaimedStarterLootbox(Boolean(user.hasClaimedStarterLootbox));
      setXp(user.xp);
      setLevel(user.level);
      setCropMasteryXp(user.cropMasteryXp ?? 0);
      setCropMasteryLevel(user.cropMasteryLevel ?? 1);
      setFarmablockMasteryXp(user.farmablockMasteryXp ?? 0);
      setFarmablockMasteryLevel(user.farmablockMasteryLevel ?? 1);
      const cleanInv = sortInventorySlots(
        (user.inventory ?? []).filter((s) => Boolean(getItemDef(s.itemId)))
      );
      setInventory(cleanInv);
      setMaxInventorySlots(clampMaxInventorySlots(user.maxInventorySlots));
      syncHotbarWithInventory(cleanInv);
      const safeEquipped = user.equipped ?? {};
      setEquipped(safeEquipped);
      setStats({ ...DEFAULT_STATS, ...(user.stats ?? {}) });
      setClaimedAchievements(user.claimedAchievements ?? []);
      setFriends(user.friends ?? []);
      setIncomingRequests(user.incomingRequests ?? []);
      setFavoriteWorlds(user.favoriteWorlds?.length ? user.favoriteWorlds : ['NEXUS']);
      setRecentWorlds(user.recentWorlds?.length ? user.recentWorlds : ['NEXUS']);
      const buffs = user.activeBuffs ?? [];
      setActiveBuffs(buffs);
      setUnclaimedWl(user.unclaimedWl ?? 0);
      setRiftCompletions(user.riftCompletions ?? {});
      setRiftPermits(user.riftPermits ?? {});
      engineRef.current?.setLocalIdentity(
        user.playerId,
        user.playerName,
        '#3f8fd9',
        safeEquipped,
        user.role
      );
      engineRef.current?.setActiveBuffs(buffs);
      if (user.role !== 'admin') {
        setAdminWorldEdit(false);
        setAdminBrushItemId(null);
        engineRef.current?.setAdminWorldEdit(false, null);
      }
      scheduleUserSyncToFirestore(user, socketRef.current?.getActiveWorldName() ?? '');
    },
    [syncHotbarWithInventory]
  );

  // Sync body dataset state, engine mode & menu/world theme audio
  useEffect(() => {
    modeRef.current = appState;
    document.body.dataset.state = appState;
    if (appState === 'playing') {
      engineRef.current?.setMode('playing');
      soundEngine.startWorldTheme();
    } else if (appState === 'paused') {
      engineRef.current?.setMode('paused');
      soundEngine.startMenuTheme();
    } else {
      engineRef.current?.setMode('title');
      soundEngine.startMenuTheme();
    }
  }, [appState]);
  useEffect(() => {
    engineRef.current?.setZoomMultiplier(zoomMultiplier);
    try {
      localStorage.setItem(ZOOM_MULTIPLIER_STORAGE_KEY, String(zoomMultiplier));
    } catch {
      // ignore storage errors
    }
  }, [zoomMultiplier, orientation]);

  useEffect(() => {
    setActiveDatasetConfig(gameConfig.datasets);
    syncLiveTextureOverrides(gameConfig);
  }, [gameConfig]);

  useEffect(() => {
    engineRef.current?.setVaultboxPlacementMode(vaultboxPlacementActive);
  }, [vaultboxPlacementActive]);

  useEffect(() => {
    engineRef.current?.setFishArchivePlacementMode(fishArchivePlacementActive);
  }, [fishArchivePlacementActive]);

  useEffect(() => {
    if (appState !== 'playing' && appState !== 'paused') return;
    const engine = engineRef.current;
    const socket = socketRef.current;
    if (!engine || !socket) return;
    const clientRev = engine.getWorldRevision();
    if (serverRevision - clientRev > 2) {
      const wName = engine.getWorldState().name;
      if (wName) {
        socket.joinWorld(wName, engine.getLocalPose());
      }
    }
  }, [serverRevision, appState]);


  const fetchWorldsList = useCallback(async () => {
    try {
      const res = await fetch('/api/worlds');
      if (res.ok) {
        const data = (await res.json()) as { worlds: WorldSummary[] };
        setWorlds(data.worlds);
      }
    } catch {
      // ignore transient network glitch
    }
  }, []);

  const fetchExchangeSnapshot = useCallback(async () => {
    try {
      const res = await fetch('/api/exchange');
      if (res.ok) {
        const data = (await res.json()) as { exchange: ExchangeSnapshot };
        if (data.exchange) setExchangeSnapshot(data.exchange);
      }
    } catch {
      // ignore transient network glitch
    }
  }, []);

  const fetchAnnouncements = useCallback(async () => {
    try {
      const res = await fetch('/api/announcements');
      if (res.ok) {
        const data = (await res.json()) as { announcements?: GameAnnouncement[] };
        if (Array.isArray(data.announcements)) {
          setAnnouncements(data.announcements);
        }
      }
    } catch {
      // ignore transient network glitch
    }
  }, []);

  const handleFishingInputLeft = useCallback((pressed: boolean) => {
    fishingInputRef.current.left = pressed;
    fishingControllerRef.current?.setTrackInput(
      fishingInputRef.current.left,
      fishingInputRef.current.right
    );
  }, []);

  const handleFishingInputRight = useCallback((pressed: boolean) => {
    fishingInputRef.current.right = pressed;
    fishingControllerRef.current?.setTrackInput(
      fishingInputRef.current.left,
      fishingInputRef.current.right
    );
  }, []);

  const handleFishingSteerAxis = useCallback((axis: number | null) => {
    fishingControllerRef.current?.setAnalogInput(axis);
  }, []);

  const handleFishingCancelWaiting = useCallback(() => {
    const ctrl = fishingControllerRef.current;
    if (!ctrl || ctrl.getPhase() !== 'WAITING') return;
    const res = ctrl.cancelEarly();
    fishingInputRef.current = { left: false, right: false };
    ctrl.setAnalogInput(null);
    setFishingSnapshot(res.snapshot);
    engineRef.current?.setLocalFishingPhase('IDLE_READY', false);
    socketRef.current?.send({ type: 'fishing_complete', outcome: 'cancelled' });
  }, []);

  const handleFishingActionPress = useCallback(() => {
    const ctrl = fishingControllerRef.current;
    if (!ctrl) return;
    const prevPhase = ctrl.getPhase();
    const res = ctrl.pressActionButton();
    setFishingSnapshot(res.snapshot);
    engineRef.current?.setLocalFishingPhase(res.snapshot.phase, res.snapshot.fishRunActive);

    if (prevPhase === 'STRIKE_WINDOW') {
      if (res.snapshot.lastEvent === 'lure_stolen') {
        socketRef.current?.send({ type: 'fishing_complete', outcome: 'lure_stolen' });
        engineRef.current?.queuePlayerAnnouncement('Lure stolen!', 'ruby');
      } else {
        // Notifies server that player hooked on time (instant-catch items resolve immediately on server)
        socketRef.current?.send({ type: 'fishing_hook' });
      }
      return;
    }

    if (prevPhase === 'LAND_READY' && res.snapshot.lastEvent === 'catch_landed') {
      fishingInputRef.current = { left: false, right: false };
      socketRef.current?.send({ type: 'fishing_complete', outcome: 'landed' });
    }
  }, []);

  const handleFishingActionPressRef = useRef(handleFishingActionPress);
  handleFishingActionPressRef.current = handleFishingActionPress;

  // Keep FishingMinigameController synced with Admin Panel live config
  useEffect(() => {
    if (gameConfig.fishing?.system?.minigame) {
      fishingControllerRef.current?.updateConfig(gameConfig.fishing.system.minigame);
    }
  }, [gameConfig]);

  // Sync active fishing bait directly with the Wardrobe Bait slot (only active when a Fishing Rod is equipped)
  useEffect(() => {
    const rodEquipped = isFishingRodItem(equipped.hand);
    const wardBaitId = rodEquipped && typeof equipped.bait === 'number' ? equipped.bait : null;
    const stillOwned =
      wardBaitId !== null &&
      isBaitItem(wardBaitId) &&
      inventory.some((s) => s.itemId === wardBaitId && s.qty > 0);
    const nextBaitId = stillOwned ? wardBaitId : null;
    if (nextBaitId !== selectedBaitId) {
      setSelectedBaitId(nextBaitId);
    }
    engineRef.current?.setSelectedBaitItemId(nextBaitId);
  }, [inventory, equipped.hand, equipped.bait, selectedBaitId]);

  const handleSubscribeFishingFrame = useCallback(
    (listener: (snap: FishingMinigameSnapshot) => void) => {
      const ctrl = fishingControllerRef.current;
      if (!ctrl) return () => {};
      return ctrl.subscribeFrame(listener);
    },
    []
  );

  // Step FishingMinigameController smoothly while active (WAITING / STRIKE_WINDOW / REELING / LAND_READY)
  useEffect(() => {
    if (fishingSnapshot.phase === 'IDLE_READY') return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (nowTs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowTs - lastTs) / 1000));
      lastTs = nowTs;
      const ctrl = fishingControllerRef.current;
      if (!ctrl || ctrl.getPhase() === 'IDLE_READY') return;

      const prevPhase = ctrl.getPhase();
      const res = ctrl.step(dt);
      const snap = res.snapshot;
      // Only trigger a root React state update when discrete phase/status/timer buckets change;
      // 60fps continuous fishPos/reticlePos/catchProgress updates stream directly via ctrl.subscribeFrame!
      setFishingSnapshot((prev) => {
        if (
          prev.phase !== snap.phase ||
          prev.overlapping !== snap.overlapping ||
          prev.fishRunActive !== snap.fishRunActive ||
          prev.effectiveDepth !== snap.effectiveDepth ||
          prev.bitePayload?.itemId !== snap.bitePayload?.itemId ||
          Math.round(prev.catchProgress * 100) !== Math.round(snap.catchProgress * 100) ||
          Math.ceil(prev.strikeRemainingSec * 10) !== Math.ceil(snap.strikeRemainingSec * 10)
        ) {
          return snap;
        }
        return prev;
      });
      engineRef.current?.setLocalFishingPhase(snap.phase, snap.fishRunActive);

      // Report terminal failures from local FSM to authoritative server
      if (prevPhase !== 'IDLE_READY' && snap.phase === 'IDLE_READY') {
        fishingInputRef.current = { left: false, right: false };
        setFishingSnapshot(snap);
        if (snap.lastEvent === 'missed_strike') {
          socketRef.current?.send({ type: 'fishing_complete', outcome: 'missed_strike' });
          engineRef.current?.queuePlayerAnnouncement('Missed the strike!', 'info');
        } else if (snap.lastEvent === 'line_snap') {
          socketRef.current?.send({ type: 'fishing_complete', outcome: 'line_snap' });
          engineRef.current?.queuePlayerAnnouncement('Line snapped during a Fish Run!', 'ruby');
        } else if (snap.lastEvent === 'fish_lost') {
          socketRef.current?.send({ type: 'fishing_complete', outcome: 'escaped' });
          engineRef.current?.queuePlayerAnnouncement('The fish got away!', 'ruby');
        }
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [fishingSnapshot.phase]);

  // Mount isolated Canvas2D engine + WebSocket client once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    // Sanitize legacy client localStorage state on schema v2 upgrade
    try {
      const schemaVersion = localStorage.getItem('blockgrove_client_schema_v');
      if (schemaVersion !== '2') {
        localStorage.removeItem('blockgrove_hotbar');
        localStorage.removeItem('blockgrove_last_world');
        localStorage.setItem('blockgrove_client_schema_v', '2');
      }
    } catch {
      // ignore storage errors
    }

    void testFirestoreConnection();

    const socket = new GameSocketClient();
    socketRef.current = socket;

    const engine = new BlockgroveEngine(mount, {
      onMoveSync: (state) => socket.send({ type: 'move', ...state }),
      onPunchTile: (tx, ty, toolItemId, adminEdit) =>
        socket.send({ type: 'punch_tile', tx, ty, toolItemId, ...(adminEdit ? { adminEdit: true } : {}) }),
      onPlaceTile: (tx, ty, itemId, adminEdit) =>
        socket.send({ type: 'place_tile', tx, ty, itemId, ...(adminEdit ? { adminEdit: true } : {}) }),
      onPlowTile: (tx, ty, adminEdit) =>
        socket.send({ type: 'plow_tile', tx, ty, ...(adminEdit ? { adminEdit: true } : {}) }),
      onPickupDrop: (dropId, x, y) =>
        socket.send({
          type: 'pickup_drop',
          dropId,
          ...(typeof x === 'number' && typeof y === 'number' ? { x, y } : {}),
        }),
      onInspectTile: (info) => setInspectInfo(info),
      onInspectPlayer: (targetPlayerId) =>
        socket.send({ type: 'inspect_player', targetPlayerId }),
      onCoordsChange: (tx, ty) =>
        setCoords((prev) => (prev.tx === tx && prev.ty === ty ? prev : { tx, ty })),
      onCastFishing: (tx, ty, rodItemId, baitItemId) =>
        socket.send({ type: 'cast_fishing', tx, ty, rodItemId, baitItemId }),
      onFishingEarlyCancel: () => {
        const ctrl = fishingControllerRef.current;
        if (!ctrl || ctrl.getPhase() !== 'WAITING') return;
        const res = ctrl.cancelEarly();
        fishingInputRef.current = { left: false, right: false };
        setFishingSnapshot(res.snapshot);
        engineRef.current?.setLocalFishingPhase('IDLE_READY', false);
        socket.send({ type: 'fishing_complete', outcome: 'cancelled' });
      },
      onFishingActionPress: () => {
        handleFishingActionPressRef.current();
      },
      onUseConsumable: (itemId) => socket.send({ type: 'use_consumable', itemId }),
      onUseDoor: (tx, ty) =>
        socket.send({ type: 'tile_action', kind: 'use_door', tx, ty, payload: {} }),
      onUseEntrancePortal: () => socket.send({ type: 'use_entrance_portal' }),
      onPlaceWorldCoreVaultbox: (tx, ty) => {
        setVaultboxPlacementActive(false);
        socket.send({
          type: 'tile_action',
          kind: 'unlock_worldcore_vaultbox',
          tx,
          ty,
          payload: {},
        });
      },
      onPlaceWorldCoreFishArchive: (tx, ty) => {
        setFishArchivePlacementActive(false);
        socket.send({
          type: 'tile_action',
          kind: 'place_worldcore_fish_archive',
          tx,
          ty,
          payload: {},
        });
      },
      onHazardHit: (hazard) =>
        engineRef.current?.queuePlayerAnnouncement(
          hazard === 'acid' ? 'Burned by Acid!' : 'Hit Spikes!',
          'ruby'
        ),
      onSystemNotice: (text, tone) => appendSystemLog(text, tone),
      onContextActionChange: (action) => setContextAction(action),
    });
    engineRef.current = engine;
    engine.setZoomMultiplier(zoomMultiplier);
    engine.setCanvasHelpers({ showGhostPreview, showReachRing });
    engine.setMode('title');

    let wasDisconnectedWhilePlaying = false;
    const unsubStatus = socket.onStatus((isConn) => {
      setConnected(isConn);
      if (!isConn && (modeRef.current === 'playing' || modeRef.current === 'paused')) {
        wasDisconnectedWhilePlaying = true;
        engine.setMode('paused');
      } else if (isConn && wasDisconnectedWhilePlaying) {
        wasDisconnectedWhilePlaying = false;
        if (modeRef.current === 'playing') {
          engine.setMode('playing');
        }
        showToast('Reconnected to live world state.');
      }
    });
    const unsubConnState = socket.onConnectionState((info) => {
      setConnectionInfo(info);
    });
    const unsubMsg = socket.onMessage((msg) => {
      switch (msg.type) {
        case 'welcome':
          applyUserProfile({
            playerId: msg.playerId,
            playerName: msg.playerName,
            email: msg.email,
            role: msg.role,
            ownedWorldName: msg.ownedWorldName ?? null,
            gems: msg.gems,
            alterbits: msg.alterbits ?? 0,
            pixobytes: msg.pixobytes ?? 0,
            xp: msg.xp,
            level: msg.level,
            cropMasteryXp: msg.cropMasteryXp ?? 0,
            cropMasteryLevel: msg.cropMasteryLevel ?? 1,
            farmablockMasteryXp: msg.farmablockMasteryXp ?? 0,
            farmablockMasteryLevel: msg.farmablockMasteryLevel ?? 1,
            inventory: msg.inventory,
            maxInventorySlots: msg.maxInventorySlots,
            equipped: msg.equipped,
            stats: msg.stats,
            claimedAchievements: msg.claimedAchievements,
            friends: msg.friends,
            incomingRequests: msg.incomingRequests,
            favoriteWorlds: msg.favoriteWorlds,
            recentWorlds: msg.recentWorlds,
            activeBuffs: msg.activeBuffs,
            unclaimedWl: msg.unclaimedWl,
            hasClaimedStarterLootbox: msg.hasClaimedStarterLootbox,
            fishingScore: msg.fishingScore ?? 0,
            isTestingAccount: Boolean(msg.isTestingAccount),
            riftCompletions: msg.riftCompletions ?? {},
            riftPermits: msg.riftPermits ?? {},
          });
          setActiveDatasetConfig(msg.gameConfig.datasets);
          setGameConfig(msg.gameConfig);
          engine.applyGameConfig(msg.gameConfig);
          if (msg.exchange) setExchangeSnapshot(msg.exchange);
          if (Array.isArray(msg.announcements)) setAnnouncements(msg.announcements);
          break;
        case 'pong':
          if (typeof msg.playerCount === 'number') {
            setPlayerCount(msg.playerCount);
          }
          if (
            msg.worldName &&
            typeof msg.worldRevision === 'number' &&
            (modeRef.current === 'playing' || modeRef.current === 'paused') &&
            engine.getWorldState().name === msg.worldName
          ) {
            setServerRevision((prev) => Math.max(prev, msg.worldRevision!));
            if (engine.getWorldRevision() < msg.worldRevision) {
              socket.joinWorld(msg.worldName, engine.getLocalPose());
            }
          }
          break;
        case 'action_ack':
          if (
            msg.worldName &&
            typeof msg.worldRevision === 'number' &&
            engine.getWorldState().name === msg.worldName
          ) {
            setServerRevision((prev) => Math.max(prev, msg.worldRevision!));
          }
          if (
            msg.actionType === 'move' &&
            msg.ok &&
            msg.pose &&
            msg.worldName === engine.getWorldState().name
          ) {
            engine.reconcileServerPose(msg.pose);
          }
          break;
        case 'auth_error':
          try {
            localStorage.removeItem(TOKEN_STORAGE_KEY);
          } catch {
            // ignore
          }
          setErrorMessage(msg.message);
          setAppState('auth');
          break;
        case 'config_updated':
          setActiveDatasetConfig(msg.gameConfig.datasets);
          setGameConfig(msg.gameConfig);
          engine.applyGameConfig(msg.gameConfig);
          if (msg.notice) engine.queuePlayerAnnouncement(msg.notice, 'info');
          break;
        case 'world_joined': {
          const isReconnectSameWorld =
            Boolean(msg.resumed) ||
            ((modeRef.current === 'playing' || modeRef.current === 'paused') &&
              engine.getWorldState().name === msg.world.name);
          setErrorMessage(null);
          if (!isReconnectSameWorld) {
            setInspectInfo(null);
            setPublicProfile(null);
            setWorldEntities(null);
          }
          setWorldName(msg.world.name);
          setWorldOwner(msg.world.worldLock?.ownerName ?? null);
          setWorldOwnerId(msg.world.worldLock?.ownerId ?? null);
          setWorldXp(msg.world.worldXp ?? 0);
          setWorldLevel(msg.world.worldLevel ?? 1);
          setWorldCoreTokens(msg.world.coreTokens ?? 0);
          setWorldHasFurnaceExpansion(Boolean(msg.world.hasFurnaceExpansion));
          setWorldHasVaultboxExpansion(Boolean(msg.world.hasVaultboxExpansion));
          setWorldHasFishArchiveExpansion(Boolean(msg.world.hasFishArchiveExpansion));
          if (!isReconnectSameWorld) {
            setVaultboxPlacementActive(false);
            setFishArchivePlacementActive(false);
          }
          setWorldKind(msg.world.worldKind ?? 'standard');
          setMineExpiresAt(msg.world.expiresAt ?? null);
          if (msg.world.worldKind === 'rift') {
            setRiftProgress({
              riftTier: msg.world.riftTier ?? 1,
              riftOresMined: msg.world.riftOresMined ?? 0,
              riftOreQuota: msg.world.riftOreQuota ?? 15,
              riftTotalOres: msg.world.riftTotalOres ?? 30,
              riftCompleted: Boolean(msg.world.riftCompleted),
            });
          } else {
            setRiftProgress(null);
          }
          if (fishingControllerRef.current) {
            fishingControllerRef.current.forceReset();
            fishingInputRef.current = { left: false, right: false };
            setFishingSnapshot(fishingControllerRef.current.getSnapshot());
          }
          engine.setLocalFishingPhase('IDLE_READY', false);
          setPlayerCount(msg.players.length);
          setServerRevision(msg.world.revision ?? 0);
          setChatMessages(msg.chatHistory);
          engine.loadWorld(msg.world, msg.players, msg.drops, {
            preserveLocalPose: isReconnectSameWorld,
          });
          socket.updateLocalPose(engine.getLocalPose());
          if (modeRef.current !== 'paused') {
            engine.setMode('playing');
            setAppState('playing');
          }
          scheduleWorldSyncToFirestore(msg.world);
          break;
        }
        case 'presence_sync':
          if (engine.getWorldState().name === msg.worldName) {
            engine.syncPresenceAndDrops(msg.players, msg.drops);
            setPlayerCount(msg.players.length);
            setServerRevision(msg.revision);
          }
          break;
        case 'world_error':
          if (modeRef.current === 'loading') {
            setAppState('hub');
            showToast(msg.message);
          } else if (modeRef.current === 'auth') {
            setErrorMessage(msg.message);
          } else {
            showToast(msg.message);
          }
          break;
        case 'player_joined':
          engine.addRemotePlayer(msg.player);
          setPlayerCount((c) => c + 1);
          break;
        case 'player_left':
          engine.removeRemotePlayer(msg.playerId);
          setPlayerCount((c) => Math.max(1, c - 1));
          break;
        case 'player_moved':
          engine.updateRemotePlayer(msg.player);
          break;
        case 'tile_damaged':
          engine.applyTileDamaged(msg.tx, msg.ty, msg.hits, msg.maxHits);
          break;
        case 'tile_updated':
          engine.applyTileUpdated(
            msg.tx,
            msg.ty,
            msg.fg,
            msg.bg,
            msg.plant,
            msg.worldLock,
            msg.areaLock,
            msg.shareLock,
            msg.vendingMachine,
            msg.signText,
            msg.fluidType,
            msg.fluidLevel,
            msg.furnace,
            msg.bfgCollector,
            msg.seedPot,
            msg.matteragenEngine,
            msg.atmMachine,
            msg.vaultbox,
            msg.doorLink,
            msg.revision,
            msg.displayBlock,
            msg.guestbook,
            msg.fishArchive,
            msg.oreCrusher
          );
          if (typeof msg.revision === 'number') {
            setServerRevision((prev) => Math.max(prev, msg.revision));
          }
          if (msg.worldLock !== undefined) {
            setWorldOwner(msg.worldLock?.ownerName ?? null);
            setWorldOwnerId(msg.worldLock?.ownerId ?? null);
          }
          setInspectInfo((cur) => {
            if (cur && cur.tx === msg.tx && cur.ty === msg.ty) {
              engine.emitInspectAt(msg.tx, msg.ty);
            }
            return cur;
          });
          break;
        case 'fluid_delta':
          engine.applyFluidDeltas(msg.deltas);
          break;
        case 'drop_spawned':
          engine.addDrop(msg.drop);
          break;
        case 'drop_removed':
          engine.removeDrop(msg.dropId);
          break;
        case 'profile_updated': {
          setGems(msg.gems);
          setAlterbits(msg.alterbits ?? 0);
          setPixobytes(msg.pixobytes ?? 0);
          if (msg.hasClaimedStarterLootbox !== undefined) {
            setHasClaimedStarterLootbox(Boolean(msg.hasClaimedStarterLootbox));
          }
          setXp(msg.xp);
          setLevel(msg.level);
          setCropMasteryXp(msg.cropMasteryXp ?? 0);
          setCropMasteryLevel(msg.cropMasteryLevel ?? 1);
          setFarmablockMasteryXp(msg.farmablockMasteryXp ?? 0);
          setFarmablockMasteryLevel(msg.farmablockMasteryLevel ?? 1);
          setRole(msg.role);
          setEmail(msg.email);
          if (msg.ownedWorldName !== undefined) {
            setOwnedWorldName(msg.ownedWorldName ?? null);
          }
          const cleanInv = sortInventorySlots(
            (msg.inventory ?? []).filter((s) => Boolean(getItemDef(s.itemId)))
          );
          setInventory(cleanInv);
          if (typeof msg.maxInventorySlots === 'number') {
            setMaxInventorySlots(clampMaxInventorySlots(msg.maxInventorySlots));
          }
          syncHotbarWithInventory(cleanInv);
          const safeEquipped = msg.equipped ?? {};
          setEquipped(safeEquipped);
          setStats({ ...DEFAULT_STATS, ...(msg.stats ?? {}) });
          setClaimedAchievements(msg.claimedAchievements ?? []);
          setFriends(msg.friends ?? []);
          setIncomingRequests(msg.incomingRequests ?? []);
          setFavoriteWorlds(msg.favoriteWorlds?.length ? msg.favoriteWorlds : ['NEXUS']);
          setRecentWorlds(msg.recentWorlds?.length ? msg.recentWorlds : ['NEXUS']);
          setActiveBuffs(msg.activeBuffs ?? []);
          setUnclaimedWl(msg.unclaimedWl ?? 0);
          if (msg.riftCompletions) setRiftCompletions(msg.riftCompletions);
          if (msg.riftPermits) setRiftPermits(msg.riftPermits);
          engine.setLocalEquipped(safeEquipped);
          engine.setActiveBuffs(msg.activeBuffs ?? []);
          if (msg.isTestingAccount !== undefined) {
            isTestingAccountRef.current = Boolean(msg.isTestingAccount);
          }
          if (playerIdRef.current && !isTestingAccountRef.current) {
            scheduleUserSyncToFirestore(
              {
                playerId: playerIdRef.current,
                playerName: playerNameRef.current,
                email: msg.email,
                role: msg.role,
                ownedWorldName: msg.ownedWorldName ?? null,
                gems: msg.gems,
                alterbits: msg.alterbits ?? 0,
                pixobytes: msg.pixobytes ?? 0,
                xp: msg.xp,
                level: msg.level,
                cropMasteryXp: msg.cropMasteryXp ?? 0,
                cropMasteryLevel: msg.cropMasteryLevel ?? 1,
                farmablockMasteryXp: msg.farmablockMasteryXp ?? 0,
                farmablockMasteryLevel: msg.farmablockMasteryLevel ?? 1,
                inventory: cleanInv,
                maxInventorySlots: msg.maxInventorySlots,
                equipped: safeEquipped,
                stats: { ...DEFAULT_STATS, ...(msg.stats ?? {}) },
                claimedAchievements: msg.claimedAchievements ?? [],
                friends: msg.friends ?? [],
                incomingRequests: msg.incomingRequests ?? [],
                favoriteWorlds: msg.favoriteWorlds?.length ? msg.favoriteWorlds : ['NEXUS'],
                recentWorlds: msg.recentWorlds?.length ? msg.recentWorlds : ['NEXUS'],
                activeBuffs: msg.activeBuffs ?? [],
                unclaimedWl: msg.unclaimedWl ?? 0,
                hasClaimedStarterLootbox: msg.hasClaimedStarterLootbox,
                fishingScore: msg.fishingScore ?? 0,
                isTestingAccount: isTestingAccountRef.current,
                riftCompletions: msg.riftCompletions,
                riftPermits: msg.riftPermits,
              },
              socketRef.current?.getActiveWorldName() ?? ''
            );
          }
          if (msg.notice) engine.queuePlayerAnnouncement(msg.notice, 'info');
          break;
        }
        case 'rift_progress_updated':
          if (engine.getWorldState().name === msg.worldName) {
            setRiftProgress({
              riftTier: msg.riftTier,
              riftOresMined: msg.riftOresMined,
              riftOreQuota: msg.riftOreQuota,
              riftTotalOres: msg.riftTotalOres,
              riftCompleted: msg.riftCompleted,
            });
          }
          break;
        case 'world_xp_updated':
          if (engine.getWorldState().name === msg.worldName) {
            engine.updateWorldXp(
              msg.worldXp,
              msg.worldLevel,
              msg.coreTokens,
              msg.hasVaultboxExpansion,
              msg.hasFishArchiveExpansion
            );
            setWorldXp(msg.worldXp);
            setWorldLevel(msg.worldLevel);
            if (typeof msg.coreTokens === 'number') {
              setWorldCoreTokens(msg.coreTokens);
            }
            if (typeof msg.hasFurnaceExpansion === 'boolean') {
              setWorldHasFurnaceExpansion(msg.hasFurnaceExpansion);
            }
            if (typeof msg.hasVaultboxExpansion === 'boolean') {
              setWorldHasVaultboxExpansion(msg.hasVaultboxExpansion);
              if (msg.hasVaultboxExpansion) setVaultboxPlacementActive(false);
            }
            if (typeof msg.hasFishArchiveExpansion === 'boolean') {
              setWorldHasFishArchiveExpansion(msg.hasFishArchiveExpansion);
              if (msg.hasFishArchiveExpansion) setFishArchivePlacementActive(false);
            }
          }
          break;
        case 'world_scenery_updated':
          if (engine.getWorldState().name === msg.worldName) {
            engine.setWorldSceneryTheme(msg.sceneryTheme);
            setInspectInfo((cur) =>
              cur && cur.isScenicModulator ? { ...cur, sceneryTheme: msg.sceneryTheme } : cur
            );
            const spec = getSceneryThemeSpec(msg.sceneryTheme);
            const who = msg.appliedByName ? `${msg.appliedByName} shifted` : 'World scenery shifted';
            engine.queuePlayerAnnouncement(`${who} to ${spec.name}!`, 'gold');
          }
          break;
        case 'player_profile':
          setPublicProfile(msg.profile);
          break;
        case 'player_teleported':
          engine.teleportLocalPlayer(msg.tx, msg.ty);
          socket.updateLocalPose(engine.getLocalPose());
          if (msg.notice) engine.queuePlayerAnnouncement(msg.notice, 'info');
          break;
        case 'chat_message':
          setChatMessages((prev) => [...prev.slice(-39), msg.message]);
          if (!msg.message.system && msg.message.senderId) {
            engine.showPlayerChatBubble(msg.message.senderId, msg.message.text, 5000);
          }
          break;
        case 'player_typing':
          engine.setPlayerTyping(msg.playerId, msg.isTyping);
          break;
        case 'worlds_list':
          setWorlds(msg.worlds);
          break;
        case 'world_entities':
          setWorldEntities({
            worldName: msg.worldName,
            worldWidth: msg.worldWidth,
            worldHeight: msg.worldHeight,
            adminTx: msg.adminTx,
            adminTy: msg.adminTy,
            entities: msg.entities,
            notice: msg.notice,
          });
          if (msg.notice) {
            engine.queuePlayerAnnouncement(msg.notice, 'info');
          }
          break;
        case 'fishing_started':
          engine.setFishingCast(msg.cast);
          if (msg.cast.playerId === playerIdRef.current && fishingControllerRef.current) {
            setCaughtFishSummary(null);
            const res = fishingControllerRef.current.startCast({
              bobberTx: msg.cast.bobberTx,
              bobberTy: msg.cast.bobberTy,
              effectiveDepth: msg.cast.depthLevel,
              facing: 1,
              modifiers: msg.modifiers,
              waitDurationSec: msg.waitDurationSec,
              bitePayload: msg.bitePayload ?? null,
              lureAlreadyConsumed: true,
            });
            fishingInputRef.current = { left: false, right: false };
            setFishingSnapshot(res.snapshot);
            engine.setLocalFishingPhase(res.snapshot.phase, false);
          }
          break;
        case 'fishing_progress':
          engine.updateFishingProgress(msg.playerId, msg.progress, msg.lineTension, msg.bobberOffset, msg.fightPattern);
          break;
        case 'fishing_bite':
          engine.markFishingBite(msg.playerId);
          if (msg.playerId === playerIdRef.current && fishingControllerRef.current) {
            const payload = msg.bitePayload ?? {
              kind: 'fish' as const,
              itemId: ITEM_IDS.FISH_BLUEGILL,
              name: 'Fish',
              depth: msg.effectiveDepth ?? 1,
            };
            if (msg.modifiers) {
              fishingControllerRef.current.updateModifiers(msg.modifiers);
            }
            const res = fishingControllerRef.current.triggerBite(payload);
            setFishingSnapshot(res.snapshot);
            engine.setLocalFishingPhase(res.snapshot.phase, false);
            if (res.snapshot.lastEvent === 'lure_stolen') {
              socket.send({ type: 'fishing_complete', outcome: 'lure_stolen' });
              engine.queuePlayerAnnouncement('Lure stolen on the bite!', 'ruby');
            }
          }
          break;
        case 'fishing_ended': {
          const isLocalCatcher = msg.playerId === playerIdRef.current;
          const hasCatch = Boolean(msg.caughtName && typeof msg.caughtItemId === 'number');
          const prefersReducedMotion =
            typeof window !== 'undefined' &&
            Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

          if (isLocalCatcher && fishingControllerRef.current) {
            fishingControllerRef.current.forceReset();
            fishingInputRef.current = { left: false, right: false };
            setFishingSnapshot(fishingControllerRef.current.getSnapshot());
            engine.setLocalFishingPhase('IDLE_READY', false);
          }

          if (hasCatch && typeof msg.caughtItemId === 'number' && msg.caughtName) {
            const caughtItemId = msg.caughtItemId;
            const caughtName = msg.caughtName;
            const caughtWeightGrams = msg.weightGrams;
            const caughtSizeTier = msg.sizeTier;
            const caughtDepth = msg.caughtDepth ?? 1;
            const caughtGemValue = msg.gemValue;
            const caughtInstant = msg.isInstantCatch;
            const caughtFishingScoreGain = msg.fishingScoreGain;

            const showCaughtModalAndAnnounce = (originX?: number, originY?: number) => {
              setCaughtFishSummary({
                itemId: caughtItemId,
                name: caughtName,
                weightGrams: caughtWeightGrams,
                sizeTier: caughtSizeTier,
                caughtDepth,
                gemValue: caughtGemValue,
                fishingScoreGain: caughtFishingScoreGain,
                isInstantCatch: caughtInstant,
                morphOrigin:
                  typeof originX === 'number' && typeof originY === 'number'
                    ? { x: originX, y: originY }
                    : null,
              });
              const weightLabel =
                typeof caughtWeightGrams === 'number' && caughtWeightGrams > 0
                  ? ` (${formatFishWeight(caughtWeightGrams)}${caughtSizeTier ? ` · ${caughtSizeTier}` : ''})`
                  : '';
              engine.queuePlayerAnnouncement(`Caught ${caughtName}${weightLabel}!`, 'emerald');
            };

            if (isLocalCatcher && prefersReducedMotion) {
              engine.removeFishingCast(msg.playerId);
              showCaughtModalAndAnnounce();
            } else {
              engine.triggerFishingCatchReveal({
                playerId: msg.playerId,
                itemId: caughtItemId,
                sizeTier: caughtSizeTier,
                isInstantCatch: caughtInstant,
                onHandoff: isLocalCatcher
                  ? (screenX, screenY) => showCaughtModalAndAnnounce(screenX, screenY)
                  : undefined,
              });
            }
          } else {
            engine.removeFishingCast(msg.playerId);
            if (isLocalCatcher && msg.reason && msg.reason !== 'Cancelled') {
              engine.queuePlayerAnnouncement(msg.reason, 'info');
            }
          }
          break;
        }
        case 'exchange_updated':
          setExchangeSnapshot(msg.exchange);
          break;
        case 'announcements_updated':
          if (Array.isArray(msg.announcements)) {
            setAnnouncements(msg.announcements);
          }
          if (msg.notice) {
            showToast(msg.notice);
          }
          break;
        case 'mine_shaft_expired':
          showToast(msg.message);
          break;
        case 'world_kicked': {
          const ws = engine.getWorldState();
          if (ws && ws.worldKind !== 'mine_shaft') {
            void syncWorldToFirestore(ws).catch(() => {});
          }
          setInspectInfo(null);
          setPublicProfile(null);
          setWorldEntities(null);
          if (fishingControllerRef.current) {
            fishingControllerRef.current.forceReset();
            fishingInputRef.current = { left: false, right: false };
            setFishingSnapshot(fishingControllerRef.current.getSnapshot());
          }
          engine.setLocalFishingPhase('IDLE_READY', false);
          engine.setMode('title');
          setAppState('hub');
          void fetchWorldsList();
          showToast(msg.message);
          break;
        }
        case 'session_kicked': {
          const ws = engine.getWorldState();
          if (ws && ws.worldKind !== 'mine_shaft') {
            void syncWorldToFirestore(ws).catch(() => {});
          }
          if (msg.reason === 'other_device' || msg.reason === 'session_expired') {
            try {
              localStorage.removeItem(TOKEN_STORAGE_KEY);
            } catch {
              // ignore
            }
            setInspectInfo(null);
            setPublicProfile(null);
            setWorldEntities(null);
            if (fishingControllerRef.current) {
              fishingControllerRef.current.forceReset();
              fishingInputRef.current = { left: false, right: false };
              setFishingSnapshot(fishingControllerRef.current.getSnapshot());
            }
            engine.setLocalFishingPhase('IDLE_READY', false);
            engine.setMode('title');
            setErrorMessage(msg.message);
            setAppState('auth');
          } else {
            if (modeRef.current === 'playing') {
              engine.setMode('paused');
            }
            showToast(msg.message);
          }
          break;
        }
      }
    });

    void fetchAnnouncements();

    // Restore existing session token if stored
    let savedToken: string | null = null;
    try {
      savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      savedToken = null;
    }

    if (savedToken) {
      setLoadingText({ title: 'Restoring Session...', subtitle: 'Verifying your explorer credentials' });
      setAppState('loading');
      fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${savedToken}` },
      })
        .then(async (r) => {
          if (!r.ok) throw new Error('expired');
          const data = (await r.json()) as {
            ok?: boolean;
            user?: AuthUserProfile;
            gameConfig?: GameConfig;
            announcements?: GameAnnouncement[];
          };
          if (!data.ok || !data.user || !data.gameConfig) {
            throw new Error('expired');
          }
          applyUserProfile(data.user);
          setGameConfig(data.gameConfig);
          if (Array.isArray(data.announcements)) {
            setAnnouncements(data.announcements);
          }
          engine.applyGameConfig(data.gameConfig);
          socket.connectWithToken(savedToken!);
          await Promise.all([fetchWorldsList(), fetchExchangeSnapshot(), fetchAnnouncements()]);
          const params = new URLSearchParams(window.location.search);
          if (params.get('autostart') === '1') {
            setLoadingText({ title: 'Entering NEXUS...', subtitle: 'Syncing 100×60 Sci-Fi Hub' });
            socket.joinWorld('NEXUS');
          } else {
            setAppState('hub');
          }
        })
        .catch(() => {
          try {
            localStorage.removeItem(TOKEN_STORAGE_KEY);
          } catch {
            // ignore
          }
          setAppState('auth');
        });
    }

    return () => {
      unsubStatus();
      unsubConnState();
      unsubMsg();
      socket.disconnect();
      engine.destroy();
      engineRef.current = null;
      socketRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finishAuthSuccess = useCallback(
    async (token: string, user: AuthUserProfile, cfg: GameConfig) => {
      try {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
      } catch {
        // ignore storage error
      }
      setLoadingText({ title: 'Loading World Hub...', subtitle: `Welcome back, ${user.playerName}` });
      setAppState('loading');
      applyUserProfile(user);
      setGameConfig(cfg);
      engineRef.current?.applyGameConfig(cfg);
      socketRef.current?.connectWithToken(token);
      await Promise.all([fetchWorldsList(), fetchExchangeSnapshot(), fetchAnnouncements()]);
      window.setTimeout(() => {
        setAppState((cur) => (cur === 'loading' ? 'hub' : cur));
      }, 280);
    },
    [applyUserProfile, fetchAnnouncements, fetchExchangeSnapshot, fetchWorldsList]
  );

  const handleManageAnnouncement = useCallback(
    async (opts: {
      action: 'create' | 'update' | 'delete' | 'toggle_pin';
      id?: string;
      announcement?: AnnouncementMutationInput;
    }) => {
      soundEngine.uiClick();
      let token: string | null = null;
      try {
        token = localStorage.getItem(TOKEN_STORAGE_KEY);
      } catch {
        token = null;
      }
      if (token) {
        try {
          const res = await fetch('/api/announcements', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(opts),
          });
          const data = await res.json();
          if (res.ok && data.ok && Array.isArray(data.announcements)) {
            setAnnouncements(data.announcements);
            if (data.notice) showToast(data.notice);
            return;
          }
          if (data?.message) {
            showToast(data.message);
            return;
          }
        } catch {
          // fall back to WebSocket if HTTP request fails
        }
      }
      socketRef.current?.send({
        type: 'manage_announcement',
        action: opts.action,
        id: opts.id,
        announcement: opts.announcement,
      });
    },
    [showToast]
  );

  const handleLogin = useCallback(
    async (identifier: string, password: string) => {
      setAuthSubmitting(true);
      setErrorMessage(null);
      soundEngine.uiClick();
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier, password }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setErrorMessage(data.message ?? 'Login failed.');
          return;
        }
        await finishAuthSuccess(data.token, data.user, data.gameConfig);
      } catch {
        setErrorMessage('Unable to reach server. Please try again.');
      } finally {
        setAuthSubmitting(false);
      }
    },
    [finishAuthSuccess]
  );

  const handleRegister = useCallback(
    async (regEmail: string, username: string, password: string) => {
      setAuthSubmitting(true);
      setErrorMessage(null);
      soundEngine.uiClick();
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: regEmail, username, password }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setErrorMessage(data.message ?? 'Registration failed.');
          return;
        }
        await finishAuthSuccess(data.token, data.user, data.gameConfig);
      } catch {
        setErrorMessage('Unable to reach server. Please try again.');
      } finally {
        setAuthSubmitting(false);
      }
    },
    [finishAuthSuccess]
  );

  const handleEnterWorld = useCallback(
    (targetWorldName: string) => {
      const cleanWorld = (targetWorldName || 'NEXUS').trim().toUpperCase();
      soundEngine.uiClick();
      setLoadingText({
        title: `Entering ${cleanWorld}...`,
        subtitle: 'Loading world tiles, platforms, locks & active players',
      });
      setAppState('loading');
      socketRef.current?.joinWorld(cleanWorld);
    },
    []
  );

  const handleReturnToHub = useCallback(() => {
    if (isTestingAccountRef.current) {
      cancelPendingFirestoreSync();
    } else {
      void flushPendingFirestoreSync();
    }
    socketRef.current?.leaveWorld({ cleanupTemporary: true });
    void fetchWorldsList();
    setInspectInfo(null);
    setAppState('hub');
  }, [fetchWorldsList]);

  const handleSignOut = useCallback(async () => {
    const isTesting = isTestingAccountRef.current;
    if (isTesting) {
      await cleanupTestingAccountFirestoreDocs().catch(() => {});
    } else {
      await flushPendingFirestoreSync();
    }
    socketRef.current?.leaveWorld({ cleanupTemporary: true });
    let token: string | null = null;
    try {
      token = localStorage.getItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      token = null;
    }
    if (token) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ cleanupTestingAccount: isTesting }),
      }).catch(() => {});
    }
    isTestingAccountRef.current = false;
    socketRef.current?.disconnect();
    setHotbarItemIds(EMPTY_HOTBAR);
    setSelectedItemId(ITEM_IDS.FIST);
    engineRef.current?.setSelectedItem(ITEM_IDS.FIST);
    setAdminWorldEdit(false);
    setAdminBrushItemId(null);
    engineRef.current?.setAdminWorldEdit(false, null);
    setRole('player');
    setOwnedWorldName(null);
    setLeaderboardOpen(false);
    setAppState('auth');
  }, []);

  const handleToggleAdminWorldEdit = useCallback(
    (enabled: boolean, brushItemId: number | null = null) => {
      if (role !== 'admin') return;
      setAdminWorldEdit(enabled);
      if (brushItemId && brushItemId !== ITEM_IDS.AIR) {
        setAdminBrushItemId(brushItemId);
        setSelectedItemId(brushItemId);
        engineRef.current?.setAdminWorldEdit(enabled, brushItemId);
        engineRef.current?.setSelectedItem(brushItemId);
      } else {
        setAdminBrushItemId(null);
        engineRef.current?.setAdminWorldEdit(enabled, null);
      }
      soundEngine.uiClick();
    },
    [role]
  );

  const handleSelectItem = useCallback((itemId: number) => {
    const baseSlot1 = primarySlotToolIdRef.current;
    // Prevent selecting unequipped wearable hand tools directly; Slot 1 handles the worn hand tool
    if (isWearableHandTool(itemId) && itemId !== baseSlot1) {
      return;
    }
    setAdminBrushItemId(null);
    setSelectedItemId(itemId);
    if (itemId === ITEM_IDS.WRENCH) {
      setHotbarItemIds((prev) => (prev[0] === ITEM_IDS.WRENCH ? prev : [ITEM_IDS.WRENCH, ...prev.slice(1)]));
    } else {
      setHotbarItemIds((prev) => (prev[0] === baseSlot1 ? prev : [baseSlot1, ...prev.slice(1)]));
    }
    engineRef.current?.setAdminBrushItem(null);
    engineRef.current?.setSelectedItem(itemId);
    soundEngine.uiClick();
  }, []);

  const handleTapPrimarySlot = useCallback(() => {
    const baseSlot1 = primarySlotToolIdRef.current;
    const cur = selectedItemIdRef.current;
    // Tap Slot 1 while active toggles worn Hand Tool (or Fist) <-> Wrench; tapping when inactive selects worn Hand Tool (or Fist)
    const nextId = cur === baseSlot1 ? ITEM_IDS.WRENCH : baseSlot1;
    selectedItemIdRef.current = nextId;
    setAdminBrushItemId(null);
    engineRef.current?.setAdminBrushItem(null);
    setSelectedItemId(nextId);
    setHotbarItemIds((prev) => [nextId, ...prev.slice(1)]);
    engineRef.current?.setSelectedItem(nextId);
    soundEngine.uiClick();
  }, []);

  // Global keyboard shortcuts (hotbar 1-5, Pause Esc/P, Mute M)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (modeRef.current === 'playing' || modeRef.current === 'paused') {
        if (e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          setAppState((cur) => (cur === 'playing' ? 'paused' : cur === 'paused' ? 'playing' : cur));
          return;
        }
        if (e.code === 'KeyM') {
          soundEngine.muted = !soundEngine.muted;
          setMuted(soundEngine.muted);
          return;
        }
        if (modeRef.current === 'playing' && e.code.startsWith('Digit')) {
          const num = Number(e.code.replace('Digit', ''));
          if (num === 1) {
            handleTapPrimarySlot();
          } else if (num >= 2 && num <= EMPTY_HOTBAR.length) {
            const id = hotbarItemIds[num - 1];
            if (id && id !== ITEM_IDS.AIR) handleSelectItem(id);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectItem, handleTapPrimarySlot, hotbarItemIds]);

  // Live Firestore world presence heartbeat & subscription when in a world
  useEffect(() => {
    if ((appState !== 'playing' && appState !== 'paused') || !worldName) return;

    const unsubPresence = subscribeWorldPresence(worldName, () => {
      // Presence listener keeps Firestore live collection active
    });

    const publishNow = (online: boolean) => {
      const pose = engineRef.current?.getLocalPose();
      void publishWorldPresence({
        worldName,
        playerName,
        x: pose?.x ?? coords.tx * TILE_SIZE,
        y: pose?.y ?? coords.ty * TILE_SIZE,
        level,
        online,
      }).catch(() => {});
    };

    const onPageHidePresence = () => {
      publishNow(false);
    };
    window.addEventListener('pagehide', onPageHidePresence);

    publishNow(true);
    const interval = window.setInterval(() => {
      publishNow(true);
      const ws = engineRef.current?.getWorldState();
      if (ws && ws.worldKind !== 'mine_shaft') {
        scheduleWorldSyncToFirestore(ws);
      }
    }, 8000);

    return () => {
      window.removeEventListener('pagehide', onPageHidePresence);
      window.clearInterval(interval);
      unsubPresence();
      publishNow(false);
    };
  }, [appState, coords.tx, coords.ty, level, playerName, worldName]);

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden bg-[#0b1622]">
      {/* Isolated Canvas2D World Mount */}
      <div ref={canvasMountRef} className="w-full h-full" />

      {appState === 'auth' && (
        <TitleScreen
          onLogin={handleLogin}
          onRegister={handleRegister}
          errorMessage={errorMessage}
          submitting={authSubmitting}
        />
      )}

      {appState === 'loading' && (
        <LoadingScreen title={loadingText.title} subtitle={loadingText.subtitle} />
      )}

      {appState === 'hub' && (
        <ModeSelection
          playerName={playerName}
          role={role}
          level={level}
          gems={gems}
          ownedWorldName={ownedWorldName}
          connected={connected}
          announcements={announcements}
          toastMessage={toastMessage}
          onManageAnnouncement={handleManageAnnouncement}
          onReconnectNow={() => socketRef.current?.reconnectNow()}
          onEnterWorld={handleEnterWorld}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onSignOut={handleSignOut}
        />
      )}

      {(appState === 'playing' || appState === 'paused') && (
        <GameActionsProvider
          sendMessage={(msg: ClientMessage) => socketRef.current?.send(msg)}
        >
        <GameHud
          mode={appState}
          playerId={playerId}
          playerName={playerName}
          role={role}
          gameConfig={gameConfig}
          onUpdateGameConfig={(cfg) =>
            socketRef.current?.send({ type: 'update_game_config', config: cfg })
          }
          onAdminAction={(opts) => socketRef.current?.send({ type: 'admin_action', ...opts })}
          adminWorldEdit={adminWorldEdit}
          adminBrushItemId={adminBrushItemId}
          onToggleAdminWorldEdit={handleToggleAdminWorldEdit}
          worldName={worldName}
          ownedWorldName={ownedWorldName}
          worldOwner={worldOwner}
          worldOwnerId={worldOwnerId}
          worldXp={worldXp}
          worldLevel={worldLevel}
          worldCoreTokens={worldCoreTokens}
          worldHasFurnaceExpansion={worldHasFurnaceExpansion}
          worldHasVaultboxExpansion={worldHasVaultboxExpansion}
          worldHasFishArchiveExpansion={worldHasFishArchiveExpansion}
          vaultboxPlacementActive={vaultboxPlacementActive}
          fishArchivePlacementActive={fishArchivePlacementActive}
          playerCount={playerCount}
          coords={coords}
          gems={gems}
          alterbits={alterbits}
          pixobytes={pixobytes}
          xp={xp}
          level={level}
          cropMasteryXp={cropMasteryXp}
          cropMasteryLevel={cropMasteryLevel}
          farmablockMasteryXp={farmablockMasteryXp}
          farmablockMasteryLevel={farmablockMasteryLevel}
          publicProfile={publicProfile}
          onDismissPublicProfile={() => setPublicProfile(null)}
          inventory={inventory}
          equipped={equipped}
          stats={stats}
          claimedAchievements={claimedAchievements}
          friends={friends}
          incomingRequests={incomingRequests}
          favoriteWorlds={favoriteWorlds}
          recentWorlds={recentWorlds}
          hotbarItemIds={hotbarItemIds}
          selectedItemId={selectedItemId}
          onSelectItem={handleSelectItem}
          onTapPrimarySlot={handleTapPrimarySlot}
          onAssignHotbar={(slotIndex, itemId) => {
            if (slotIndex < 1) return;
            if (isWearableHandTool(itemId) || getItemDef(itemId)?.category === 'wearable') return;
            setHotbarItemIds((prev) => {
              const next = [...prev];
              next[slotIndex] = itemId;
              return next;
            });
          }}
          muted={muted}
          onToggleMute={() => {
            soundEngine.muted = !soundEngine.muted;
            setMuted(soundEngine.muted);
          }}
          touchEnabled={touchEnabled}
          onToggleTouch={() => setTouchEnabled((t) => !t)}
          onTouchMove={(dir, active) => engineRef.current?.setTouchMove(dir, active)}
          onTouchJump={(active) => engineRef.current?.setTouchJump(active)}
          onTouchPunch={(active) => engineRef.current?.setTouchPunch(active)}
          onTouchPunchStick={(active, dx, dy) =>
            engineRef.current?.setTouchPunchStick(active, dx, dy)
          }
          onPause={() => setAppState('paused')}
          onResume={() => setAppState('playing')}
          onRespawn={() => {
            engineRef.current?.respawnToEntryGate();
            if (engineRef.current) {
              socketRef.current?.updateLocalPose(engineRef.current.getLocalPose());
            }
          }}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onReturnToHub={handleReturnToHub}
          onLeaveWorld={handleSignOut}
          worlds={worlds}
          onRefreshWorlds={() => socketRef.current?.send({ type: 'list_worlds' })}
          onJoinWorld={(name) => handleEnterWorld(name)}
          onCreateWorld={(name, terraBlast) => socketRef.current?.send({ type: 'create_world', worldName: name, terraBlast })}
          onToggleFavoriteWorld={(name) =>
            socketRef.current?.send({ type: 'toggle_favorite_world', worldName: name })
          }
          chatMessages={chatMessages}
          onSendChat={(text) => {
            engineRef.current?.setPlayerTyping(playerIdRef.current, false);
            engineRef.current?.showPlayerChatBubble(playerIdRef.current, text, 5000);
            socketRef.current?.send({ type: 'chat', text });
          }}
          onChatTyping={(isTyping) => {
            engineRef.current?.setPlayerTyping(playerIdRef.current, isTyping);
            socketRef.current?.send({ type: 'chat_typing', isTyping });
          }}
          systemLogs={systemLogs}
          onClearSystemLogs={() => setSystemLogs([])}
          onSpliceSeeds={(seedA, seedB) =>
            socketRef.current?.send({ type: 'splice_seeds', seedA, seedB })
          }
          onBuyGemStore={(listingId) =>
            socketRef.current?.send({ type: 'buy_gem_store', listingId, txId: makeTxId() })
          }
          onEquipWearable={(itemId) => socketRef.current?.send({ type: 'equip_wearable', itemId })}
          onClaimAchievement={(achievementId) =>
            socketRef.current?.send({ type: 'claim_achievement', achievementId })
          }
          onFriendAction={(action, targetNameOrId) =>
            socketRef.current?.send({ type: 'friend_action', action, targetNameOrId })
          }
          inspectInfo={inspectInfo}
          onDismissInspect={() => setInspectInfo(null)}
          toastMessage={toastMessage}
          connected={connected}
          onReconnectNow={() => socketRef.current?.reconnectNow()}
          worldKind={worldKind}
          mineExpiresAt={mineExpiresAt}
          riftCompletions={riftCompletions}
          riftPermits={riftPermits}
          riftProgress={riftProgress}
          onRiftAction={(action: 'buy_permit' | 'buy_key' | 'enter_rift', tier: RiftTier) =>
            socketRef.current?.send({ type: 'rift_action', action, tier })
          }
          activeBuffs={activeBuffs}
          unclaimedWl={unclaimedWl}
          exchange={exchangeSnapshot}
          fishingSnapshot={fishingSnapshot}
          selectedBaitId={selectedBaitId}
          onSelectBait={(baitId) => setSelectedBaitId(baitId)}
          onFishingInputLeft={handleFishingInputLeft}
          onFishingInputRight={handleFishingInputRight}
          onFishingSteerAxis={handleFishingSteerAxis}
          onFishingActionPress={handleFishingActionPress}
          onFishingCancelWaiting={handleFishingCancelWaiting}
          onSubscribeFishingFrame={handleSubscribeFishingFrame}
          caughtFishSummary={caughtFishSummary}
          onDismissCaughtFish={() => setCaughtFishSummary(null)}
          onExitMineShaft={() => socketRef.current?.send({ type: 'exit_mine_shaft' })}
          onUseConsumable={(itemId) =>
            socketRef.current?.send({ type: 'use_consumable', itemId })
          }
          onExchangeAction={(opts) =>
            socketRef.current?.send({
              type: 'exchange_action',
              ...opts,
              txId: opts.action === 'buy' || opts.action === 'post' ? makeTxId() : undefined,
            })
          }
          onStartWorldCoreVaultboxPlacement={() => {
            setFishArchivePlacementActive(false);
            setVaultboxPlacementActive(true);
          }}
          onCancelWorldCoreVaultboxPlacement={() => setVaultboxPlacementActive(false)}
          onStartWorldCoreFishArchivePlacement={() => {
            setVaultboxPlacementActive(false);
            setFishArchivePlacementActive(true);
          }}
          onCancelWorldCoreFishArchivePlacement={() => setFishArchivePlacementActive(false)}
          onEnterMyWorld={() => handleEnterWorld(ownedWorldName || 'NEXUS')}
          onTrashInventoryItem={(opts) =>
            socketRef.current?.send({ type: 'trash_inventory_item', ...opts })
          }
          onDropInventoryItem={(opts) =>
            socketRef.current?.send({ type: 'drop_inventory_item', ...opts })
          }
          maxInventorySlots={maxInventorySlots}
          onUpgradeInventorySlots={() =>
            socketRef.current?.send({ type: 'upgrade_inventory_slots' })
          }
          hasClaimedStarterLootbox={hasClaimedStarterLootbox}
          onVendorAction={(opts) =>
            socketRef.current?.send({ type: 'vendor_action', ...opts })
          }
          onNexusTeleport={(targetX, targetY, label) => {
            engineRef.current?.teleportLocalPlayer(targetX, targetY);
            if (engineRef.current) {
              socketRef.current?.updateLocalPose(engineRef.current.getLocalPose());
            }
            socketRef.current?.send({ type: 'nexus_teleport', targetX, targetY, label });
          }}
          entitiesSnapshot={worldEntities}
          onRefreshEntities={() => socketRef.current?.send({ type: 'admin_list_entities' })}
          onTeleportEntity={(opts) =>
            socketRef.current?.send({ type: 'admin_teleport_entity', ...opts })
          }
          orientation={orientation}
          zoomMultiplier={zoomMultiplier}
          onChangeZoomMultiplier={(nextMult) => setZoomMultiplier(clampZoomMultiplier(nextMult))}
          contextAction={contextAction}
          onTriggerContextAction={() => engineRef.current?.triggerContextAction()}
          showGhostPreview={showGhostPreview}
          showReachRing={showReachRing}
          onToggleGhostPreview={() => setShowGhostPreview((v) => !v)}
          onToggleReachRing={() => setShowReachRing((v) => !v)}
        />
        </GameActionsProvider>
      )}

      {/* Pixel Worlds / Growtopia-style Live Connectivity & Zero-Loss Reconnect Overlay */}
      {((appState === 'playing' || appState === 'paused') && connectionInfo.phase !== 'connected') ||
      (appState === 'hub' &&
        connectionInfo.phase === 'disconnected' &&
        (connectionInfo.reason === 'background_timeout' ||
          connectionInfo.reason === 'server_shutdown' ||
          connectionInfo.reason === 'network_lost')) ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060d18]/78 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Connection status"
        >
          <div className="w-full max-w-sm rounded-xl border-2 border-[#38bdf8]/60 bg-gradient-to-b from-[#10203a] to-[#081326] p-5 text-center shadow-[0_18px_50px_rgba(0,0,0,0.75)]">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-[#38bdf8]/40 bg-[#0b182e]">
              {connectionInfo.phase === 'reconnecting' ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#38bdf8] border-t-transparent" />
              ) : (
                <span className="font-pixel text-base text-[#fbbf24]">!</span>
              )}
            </div>
            <h2 className="font-pixel text-xs tracking-wider uppercase text-[#e2f1ff]">
              {connectionInfo.phase === 'reconnecting'
                ? `Reconnecting (${connectionInfo.attempt}/${connectionInfo.maxAttempts})`
                : connectionInfo.reason === 'background_timeout'
                  ? 'Session Paused'
                  : 'Connection Lost'}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#94b8db]">
              {connectionInfo.message ??
                (connectionInfo.phase === 'reconnecting'
                  ? 'Restoring live connection to Alteria...'
                  : 'Disconnected from live servers.')}
            </p>
            <div className="mt-3 rounded-md border border-[#34d399]/35 bg-[#06281e]/70 px-3 py-1.5 text-[11px] font-medium text-[#6ee7b7]">
              All player progress &amp; world edits are safely saved.
            </div>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => socketRef.current?.reconnectNow()}
                className="cursor-pointer rounded-lg border-2 border-[#38bdf8] bg-gradient-to-b from-[#0ea5e9] to-[#0284c7] px-4 py-2 font-pixel text-[10px] tracking-wider uppercase text-white shadow hover:brightness-110 active:translate-y-0.5"
              >
                {connectionInfo.phase === 'reconnecting' ? 'Retry Now' : 'Reconnect'}
              </button>
              {(appState === 'playing' || appState === 'paused') && (
                <button
                  type="button"
                  onClick={() => {
                    socketRef.current?.leaveWorld();
                    engineRef.current?.setMode('title');
                    setInspectInfo(null);
                    setAppState('hub');
                    socketRef.current?.reconnectNow();
                  }}
                  className="cursor-pointer rounded-lg border border-[#3b6594] bg-[#102542] px-4 py-2 font-pixel text-[10px] tracking-wider uppercase text-[#cde5ff] hover:bg-[#163258]"
                >
                  Return to Hub
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}

      <LeaderboardModal
        open={leaderboardOpen && appState !== 'auth'}
        currentPlayerId={playerId}
        currentPlayerName={playerName}
        onClose={() => setLeaderboardOpen(false)}
      />
      </main>
  );
}
