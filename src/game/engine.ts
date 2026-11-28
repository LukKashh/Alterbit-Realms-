import {
  DEFAULT_VIEW_SCALE,
  MAX_PLAYER_ZOOM,
  MIN_PLAYER_ZOOM,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  TILE_SIZE,
} from './constants.ts';
import {
  clampZoomMultiplier,
  clampZoomViewIndex,
  DEFAULT_ZOOM_MULTIPLIER,
  DEFAULT_ZOOM_VIEW,
  getZoomViewPreset,
  resolveContinuousUniversalViewScale,
  type ZoomViewIndex,
} from './orientation.ts';
import {
  getTileJoinGroup,
  getTileJoinMode,
  isRecessedBackgroundWall,
  subscribeTextureUpdates,
  syncLiveTextureOverrides,
} from './textureOverrides.ts';
import {
  getEnhancedGeneratorCanvas,
  isEnhancedGeneratorItem,
  preloadEnhancedGeneratorSprites,
} from './generatorSprites.ts';
import { COSMIC_CANVAS_FONTS } from './uiTheme.ts';
import {
  ATM_MIN_INTERVAL_MS,
  CATALOG,
  getEffectiveMatteragenIntervalMs,
  getItemDef,
  isCropSeed,
  isShifterOrbItem,
  ITEM_IDS,
  type WorldSceneryTheme,
} from './catalog.ts';
import {
  cloneGameConfig,
  DEFAULT_GAME_CONFIG,
  getEffectiveItemDef,
  type GameConfig,
} from './config.ts';
import { ensureFluidArrays, type FluidDelta } from './fluids.ts';
import {
  computeAutoFloaterDepth,
  FISHING_CAST_MAX_RANGE_TILES,
  getFishVisualScale,
  getRodProfile,
  isBaitItem,
  isFishItem,
  isWithinFishingCastRange,
  measureWaterColumnDepth,
  type FishingPhase,
  type FishSizeTier,
} from './fishing.ts';
import { createPlayerBody, stepPlayerPhysics, type PlayerBody } from './physics.ts';
import {
  CRACK_STAGE_COUNT,
  getCrackOverlay,
  getEntrancePortalFrameSprite,
  getMarketStandSprite,
  getPixobyteDigichangeSprite,
  getTileSprite,
  type EquippedWearables,
} from './pixelArt.ts';
import { DIGIBITS_ICON_SRC } from '../components/DigiBitsIcon.tsx';
import { openingFrameTick } from './openingFrameTick.ts';
import {
  drawModularCharacter,
  PLAYER_LOGICAL_H,
  PLAYER_LOGICAL_W,
} from './playerSpriteHD.ts';
import {
  canBreakTile,
  canPlaceTile,
  canPlaceWorldCoreFishArchive,
  canPlaceWorldCoreVaultbox,
  canPlowTile,
  FISH_ARCHIVE_PLACEMENT_RADIUS,
  getCoveringAreaLock,
  getCoveringShareLock,
  getEntrancePortalAt,
  getMarketStandAt,
  getPixobyteDigichangeAt,
  getPlantGrowthState,
  hasEditPermission,
  inBoundsWorld,
  isDoorBlock,
  isPlayerTouchingDrop,
  isWithinReach,
  tileIndexIn,
  VAULTBOX_PLACEMENT_RADIUS,
  worldHeight,
  worldWidth,
} from './rules.ts';
import { isSystemWorld } from './expansion.ts';
import {
  generateWorld,
  VAULTBOX_SLOT_COUNT,
  type AreaLockRecord,
  type AtmMachineRecord,
  type DisplayBlockRecord,
  type DoorLinkRecord,
  type FishArchiveRecord,
  type GuestbookRecord,
  type ShareLockRecord,
  type BfgCollectorRecord,
  type FurnaceRecord,
  type MatteragenRecord,
  type PlantedTree,
  type SeedPotRecord,
  type VaultboxRecord,
  type VendingMachineRecord,
  type WorldLockRecord,
  type WorldState,
} from './worldGen.ts';
import { soundEngine } from './audio.ts';
import { BLOCKGROVE_ART_THEME } from './artTheme.ts';
import { COSMIC_AETHER_CANVAS } from './uiTheme.ts';
import type { ActiveBuff, FishingCastState, RemotePlayerState, ResumePosition, WorldDrop } from './network.ts';
import { getGemTierSpec } from './gems.ts';
import { TerrainChunkCache } from './engineChunkCache.ts';
import { sharedTileAtlas } from './tileAtlas.ts';
import { compactActiveList, ObjectPool } from './enginePool.ts';
import { renderWorldInteractionOverlay, type BrushTrailEntry } from './engineOverlay.ts';

type ParticleShape = 'shard' | 'spark' | 'ring' | 'dust' | 'plus';

interface Particle {
  active: boolean;
  shape: ParticleShape;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  endSize: number;
  gravity: number;
  drag: number;
  rot: number;
  vRot: number;
  color: string;
  accentColor: string;
}

interface TileAnim {
  kind: 'hit' | 'place';
  startedAt: number;
  durationMs: number;
  dirX: number;
  dirY: number;
  itemId: number;
}

interface WorldPopup {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface TileCrackVisual {
  hits: number;
  maxHits: number;
  expiresAt: number;
}

export interface TileInspectInfo {
  tx: number;
  ty: number;
  fgId: number;
  fgName: string;
  bgName: string;
  plantInfo?: string;
  lockInfo?: string;
  worldLock?: WorldLockRecord | null;
  areaLock?: AreaLockRecord | null;
  shareLock?: ShareLockRecord | null;
  isLandlord?: boolean;
  isGreensVendor?: boolean;
  isWorldCore?: boolean;
  vendingMachine?: VendingMachineRecord | null;
  furnace?: FurnaceRecord | null;
  bfgCollector?: BfgCollectorRecord | null;
  isExchangeTerminal?: boolean;
  isPixobyteDigichange?: boolean;
  isScenicModulator?: boolean;
  sceneryTheme?: WorldSceneryTheme;
  preselectedOrbItemId?: number | null;
  signText?: string | null;
  matteragenEngine?: MatteragenRecord | null;
  atmMachine?: AtmMachineRecord | null;
  vaultbox?: VaultboxRecord | null;
  displayBlock?: DisplayBlockRecord | null;
  guestbook?: GuestbookRecord | null;
  fishArchive?: FishArchiveRecord | null;
  bgId?: number;
  isDoor?: boolean;
  isNexusDoor?: boolean;
  doorMode?: 'use' | 'edit';
  canEditDoor?: boolean;
  canEditSign?: boolean;
  doorLink?: DoorLinkRecord | null;
}

export interface SmartContextAction {
  tx: number;
  ty: number;
  label: string;
  verb: string;
  tone: 'cyan' | 'emerald' | 'gold';
  actionKind: 'inspect' | 'door' | 'portal' | 'harvest' | 'wrench';
}

export interface EngineCallbacks {
  onMoveSync?: (state: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: 1 | -1;
    grounded: boolean;
    punching: boolean;
    placing?: boolean;
  }) => void;
  onPunchTile?: (tx: number, ty: number, toolItemId?: number, adminEdit?: boolean) => void;
  onPlaceTile?: (tx: number, ty: number, itemId: number, adminEdit?: boolean) => void;
  onPlowTile?: (tx: number, ty: number, adminEdit?: boolean) => void;
  onPickupDrop?: (dropId: string) => void;
  onInspectTile?: (info: TileInspectInfo | null) => void;
  onCoordsChange?: (tx: number, ty: number) => void;
  onCastFishing?: (tx: number, ty: number, rodItemId: number, baitItemId: number) => void;
  onFishingEarlyCancel?: () => void;
  onFishingActionPress?: () => void;
  onUseConsumable?: (itemId: number) => void;
  onHazardHit?: (hazard: 'acid' | 'spikes') => void;
  onUseDoor?: (tx: number, ty: number) => void;
  onUseEntrancePortal?: () => void;
  onPlaceWorldCoreVaultbox?: (tx: number, ty: number) => void;
  onPlaceWorldCoreFishArchive?: (tx: number, ty: number) => void;
  onInspectPlayer?: (playerId: string) => void;
  onSystemNotice?: (text: string, tone: 'info' | 'gold' | 'emerald' | 'ruby') => void;
  onContextActionChange?: (action: SmartContextAction | null) => void;
}

const MAX_PARTICLES = 280;
const MAX_POPUPS = 24;
const PUNCH_ANIM_DURATION = 0.28;
const PLACE_ANIM_DURATION = 0.24;
const PLACE_COOLDOWN = 0.24;

export class BlockgroveEngine {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private resizeObserver: ResizeObserver;

  private mode: 'title' | 'playing' | 'paused' = 'title';
  private world: WorldState;
  private localPlayerId = 'local';
  private localPlayerName = 'Explorer';
  private localShirtColor = '#3f8fd9';
  private localRole: 'player' | 'admin' = 'player';
  private localEquipped: EquippedWearables = {};
  private body: PlayerBody;
  private selectedItemId: number = ITEM_IDS.FIST;

  private remotePlayers = new Map<string, RemotePlayerState & { renderX: number; renderY: number }>();
  private drops = new Map<string, WorldDrop>();
  private cracks = new Map<string, TileCrackVisual>();
  private pickupAttempted = new Set<string>();
  private pickupRetryAt = new Map<string, number>();
  private activeBuffs: ActiveBuff[] = [];
  private activeCasts = new Map<string, FishingCastState>();
  private selectedBaitItemId: number | null = null;
  private localFishingPhase: FishingPhase = 'IDLE_READY';
  private localFishingFishRun = false;
  private catchRevealAnims = new Map<
    string,
    {
      playerId: string;
      itemId: number;
      sizeTier?: FishSizeTier;
      isInstantCatch?: boolean;
      startWorldX: number;
      startWorldY: number;
      apexWorldX: number;
      apexWorldY: number;
      elapsedSec: number;
      durationSec: number;
      handoffAtSec: number;
      handoffTriggered: boolean;
      facing: 1 | -1;
      trailAccumSec: number;
      onHandoff?: (screenX: number, screenY: number) => void;
    }
  >();
  private typingPlayers = new Set<string>();
  private chatBubbles = new Map<string, { text: string; startedAt: number; expiresAt: number }>();

  private camX = 0;
  private camY = 0;
  private skyGradient: CanvasGradient | null = null;
  private terrainChunks = new TerrainChunkCache(TILE_SIZE);
  private shakeTrauma = 0;
  private hitstopTimer = 0;
  private cssWidth = 960;
  private cssHeight = 540;
  private dpr = 1;

  private keysHeld = new Set<string>();
  private jumpJustPressed = false;
  private touchState = { left: false, right: false, down: false, jumpHeld: false, punchHeld: false };
  private punchStick = { active: false, dx: 0, dy: 0 };

  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private mouseInCanvas = false;
  private mouseDown = false;
  private activePointerId: number | null = null;
  private activePointers = new Set<number>();
  private punchTimer = 0;
  private punchAnimTimer = 0;
  private placeAnimTimer = 0;
  private landAnimTimer = 0;
  private actionFacing: 1 | -1 = 1;
  private actionAimX = 48;
  private actionAimY = 0;
  private lastSyncSent = 0;
  private lastSentMoveSig = '';
  private lastCoordTx = -1;
  private lastCoordTy = -1;
  private titlePanTime = 0;
  private stepDistanceAccum = 0;
  private gameConfig: GameConfig = cloneGameConfig(DEFAULT_GAME_CONFIG);
  private viewScale = DEFAULT_VIEW_SCALE;
  private playerZoomScale = DEFAULT_VIEW_SCALE;
  private zoomViewIndex: ZoomViewIndex = DEFAULT_ZOOM_VIEW;
  private zoomMultiplier: number = DEFAULT_ZOOM_MULTIPLIER;
  private unsubscribeTextures: (() => void) | null = null;
  private adminWorldEdit = false;
  private adminBrushItemId: number | null = null;

  private particles: Particle[] = [];
  private particleCursor = 0;
  private tileAnims = new Map<string, TileAnim>();
  private popups: WorldPopup[] = [];
  private popupPool = new ObjectPool<WorldPopup>(
    () => ({ x: 0, y: 0, vy: 0, text: '', color: '#fff', life: 0, maxLife: 1 }),
    48
  );
  private brushTrailPool = new ObjectPool<BrushTrailEntry>(
    () => ({ tx: 0, ty: 0, kind: 'place', life: 0, maxLife: 0.2 }),
    48
  );
  private playerAnnouncements: Array<{
    text: string;
    tone: 'info' | 'gold' | 'emerald' | 'ruby';
    life: number;
    maxLife: number;
  }> = [];

  private rafId: number | null = null;
  private throttleTimerId: number | null = null;
  private lastFrameMs = 0;
  private callbacks: EngineCallbacks;
  private nameplateCache = new Map<string, HTMLCanvasElement>();
  private wrenchIconTargets: Array<{ playerId: string; x: number; y: number; w: number; h: number }> = [];
  private digibitsCoinImg: HTMLImageElement | null = null;
  private lastTeleportAt = 0;
  private vaultboxPlacementMode = false;
  private fishArchivePlacementMode = false;
  private showGhostPreview = true;
  private showReachRing = true;
  private reachRingAlpha = 0;
  private lastPointerType: string = 'mouse';
  private dragStroke: {
    active: boolean;
    mode: 'place' | 'break' | 'plow' | 'interact' | null;
    lastTx: number;
    lastTy: number;
    visited: Set<string>;
    queue: Array<{ tx: number; ty: number }>;
  } = {
    active: false,
    mode: null,
    lastTx: -1,
    lastTy: -1,
    visited: new Set<string>(),
    queue: [],
  };
  private brushTrails: BrushTrailEntry[] = [];
  private currentContextAction: SmartContextAction | null = null;
  private lastContextActionKey = '';
  private portalTransition: {
    kind: 'enter' | 'leave';
    progress: number;
    duration: number;
    startX: number;
    triggered?: boolean;
  } | null = null;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.src = DIGIBITS_ICON_SRC;
      this.digibitsCoinImg = img;
    }

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'block w-full h-full pixelated touch-none';
    this.canvas.style.touchAction = 'none';
    this.canvas.dataset.testid = 'game-canvas';
    this.container.appendChild(this.canvas);

    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    this.ctx = ctx;

    this.world = generateWorld('START');
    this.terrainChunks.syncWorld(this.world.name, worldWidth(this.world), worldHeight(this.world));

    this.body = createPlayerBody(this.world.spawnX, this.world.spawnY);
    this.snapCameraToPlayer();

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        shape: 'shard',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 0.4,
        size: 4,
        endSize: 2,
        gravity: 420,
        drag: 0.98,
        rot: 0,
        vRot: 0,
        color: '#ffffff',
        accentColor: '#ffffff',
      });
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    this.handleResize();

    this.unsubscribeTextures = subscribeTextureUpdates(() => {
      this.terrainChunks.invalidateAll();
    });
    preloadEnhancedGeneratorSprites();

    this.bindEvents();
    this.lastFrameMs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private handleResize() {
    const rect = this.container.getBoundingClientRect();
    const cssW = Math.max(320, Math.floor(rect.width));
    const cssH = Math.max(200, Math.floor(rect.height));
    const dpr = Math.min(3, Math.max(1, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1));
    const physW = Math.round(cssW * dpr);
    const physH = Math.round(cssH * dpr);
    if (
      this.cssWidth !== cssW ||
      this.cssHeight !== cssH ||
      this.dpr !== dpr ||
      this.canvas.width !== physW ||
      this.canvas.height !== physH
    ) {
      this.cssWidth = cssW;
      this.cssHeight = cssH;
      this.dpr = dpr;
      this.canvas.width = physW;
      this.canvas.height = physH;
      this.ctx.imageSmoothingEnabled = false;
      const grad = this.ctx.createLinearGradient(0, 0, 0, cssH);
      grad.addColorStop(0, '#4a9ee0');
      grad.addColorStop(0.55, '#86ccf5');
      grad.addColorStop(1, '#c8ecff');
      this.skyGradient = grad;
    }
    this.applyEffectiveViewScale();
  }

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clearInputs);
    window.addEventListener('resize', this.onWindowResize);
    window.addEventListener('orientationchange', this.onWindowResize);
    window.visualViewport?.addEventListener('resize', this.onWindowResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    this.canvas.addEventListener('pointerleave', () => {
      if (!this.mouseDown) {
        this.mouseInCanvas = false;
      }
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private onWindowResize = () => {
    this.handleResize();
  };

  destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.throttleTimerId !== null) clearTimeout(this.throttleTimerId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.clearInputs);
    window.removeEventListener('resize', this.onWindowResize);
    window.removeEventListener('orientationchange', this.onWindowResize);
    window.visualViewport?.removeEventListener('resize', this.onWindowResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.unsubscribeTextures?.();
    this.unsubscribeTextures = null;
    this.terrainChunks.dispose();
    this.canvas.remove();
  }

  private onVisibilityChange = () => {
    if (document.hidden) this.clearInputs();
  };

  public clearInputs = () => {
    this.keysHeld.clear();
    this.mouseDown = false;
    this.activePointerId = null;
    this.activePointers.clear();
    this.jumpJustPressed = false;
    this.touchState = { left: false, right: false, down: false, jumpHeld: false, punchHeld: false };
    this.punchStick = { active: false, dx: 0, dy: 0 };
    this.resetDragStroke();
  };

  private resetDragStroke() {
    this.dragStroke.active = false;
    this.dragStroke.mode = null;
    this.dragStroke.lastTx = -1;
    this.dragStroke.lastTy = -1;
    this.dragStroke.visited.clear();
    this.dragStroke.queue.length = 0;
  }

  public setCanvasHelpers(opts: { showGhostPreview?: boolean; showReachRing?: boolean }) {
    if (typeof opts.showGhostPreview === 'boolean') {
      this.showGhostPreview = opts.showGhostPreview;
    }
    if (typeof opts.showReachRing === 'boolean') {
      this.showReachRing = opts.showReachRing;
    }
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.mode !== 'playing') return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if ((code === 'Space' || code === 'KeyW' || code === 'ArrowUp') && !this.keysHeld.has(code)) {
      this.jumpJustPressed = true;
    }
    this.keysHeld.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  private updatePointerCoords(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = clientX - rect.left;
    this.mouseScreenY = clientY - rect.top;
    this.mouseInCanvas = true;
  }

  private enqueueBresenhamTiles(x0: number, y0: number, x1: number, y1: number) {
    let cx = x0;
    let cy = y0;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let steps = 0;
    while (steps < 24) {
      steps++;
      const key = `${cx},${cy}`;
      const skipVisited = this.dragStroke.mode === 'place' || this.dragStroke.mode === 'plow';
      if (!skipVisited || !this.dragStroke.visited.has(key)) {
        const lastQueued = this.dragStroke.queue[this.dragStroke.queue.length - 1];
        if (!lastQueued || lastQueued.tx !== cx || lastQueued.ty !== cy) {
          this.dragStroke.queue.push({ tx: cx, ty: cy });
        }
      }
      if (cx === x1 && cy === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        cx += sx;
      }
      if (e2 < dx) {
        err += dx;
        cy += sy;
      }
    }
  }

  private resolveStrokeModeForTile(tx: number, ty: number): 'place' | 'break' | 'plow' | 'interact' {
    const activeItemId = this.getEffectiveInteractItemId();
    const def = getItemDef(activeItemId);
    if (activeItemId === ITEM_IDS.WRENCH || def?.category === 'consumable' || def?.toolKind === 'rod') {
      return 'interact';
    }
    if (inBoundsWorld(this.world, tx, ty)) {
      const idx = tileIndexIn(this.world, tx, ty);
      const fgId = this.world.fg[idx];
      const bgId = this.world.bg[idx];
      const hasDoor = isDoorBlock(fgId) || isDoorBlock(bgId);
      const hasFurnace = fgId === ITEM_IDS.STONE_FURNACE || bgId === ITEM_IDS.STONE_FURNACE;
      const targetEngine =
        fgId >= ITEM_IDS.MATTERAGEN_BOTANICAL && fgId <= ITEM_IDS.MATTERAGEN_COSMIC
          ? this.world.matteragenEngines?.[`${tx},${ty}`]
          : undefined;
      const isBreakTool = activeItemId === ITEM_IDS.FIST || def?.toolKind === 'pickaxe';
      if (!(this.adminWorldEdit && isBreakTool)) {
        if (
          (Boolean(getEntrancePortalAt(this.world, tx, ty)) && this.world.name !== 'NEXUS' && activeItemId === ITEM_IDS.FIST) ||
          (hasDoor && (this.world.name === 'NEXUS' || (Boolean(this.world.doorLinks?.[`${tx},${ty}`]) && activeItemId === ITEM_IDS.FIST))) ||
          Boolean(targetEngine?.isReady) ||
          fgId === ITEM_IDS.WORLD_CORE ||
          hasFurnace ||
          Boolean(getMarketStandAt(this.world, tx, ty))
        ) {
          return 'interact';
        }
      }
    }
    if (def?.toolKind === 'hoe') return 'plow';
    if (activeItemId === ITEM_IDS.FIST || def?.toolKind === 'pickaxe') return 'break';
    return 'place';
  }

  private onPointerMove = (e: PointerEvent) => {
    this.lastPointerType = e.pointerType;
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
    if (e.pointerType === 'mouse' || e.pointerId === this.activePointerId) {
      this.updatePointerCoords(e.clientX, e.clientY);
      if (
        this.mouseDown &&
        this.dragStroke.active &&
        this.dragStroke.mode &&
        this.dragStroke.mode !== 'interact' &&
        !this.punchStick.active &&
        this.activePointers.size <= 1
      ) {
        const { tx, ty } = this.getTargetTileFromCursor();
        if (tx !== this.dragStroke.lastTx || ty !== this.dragStroke.lastTy) {
          if (this.dragStroke.lastTx >= 0 && this.dragStroke.lastTy >= 0) {
            this.enqueueBresenhamTiles(this.dragStroke.lastTx, this.dragStroke.lastTy, tx, ty);
          } else {
            this.dragStroke.queue.push({ tx, ty });
          }
          this.dragStroke.lastTx = tx;
          this.dragStroke.lastTy = ty;
        }
      }
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.mode !== 'playing') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.lastPointerType = e.pointerType;
    this.activePointers.add(e.pointerId);
    if (this.activePointers.size > 1) {
      // Multi-touch (e.g. pinch or dual control): cancel drag brush safely
      this.resetDragStroke();
      this.mouseDown = false;
      return;
    }
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
    this.activePointerId = e.pointerId;
    this.updatePointerCoords(e.clientX, e.clientY);
    if (this.selectedItemId === ITEM_IDS.WRENCH) {
      const hitPad = 6;
      const wrenchHit = this.wrenchIconTargets.find(
        (t) =>
          this.mouseScreenX >= t.x - hitPad &&
          this.mouseScreenX <= t.x + t.w + hitPad &&
          this.mouseScreenY >= t.y - hitPad &&
          this.mouseScreenY <= t.y + t.h + hitPad
      );
      if (wrenchHit) {
        soundEngine.uiClick();
        this.callbacks.onInspectPlayer?.(wrenchHit.playerId);
        this.activePointers.delete(e.pointerId);
        this.activePointerId = null;
        this.mouseDown = false;
        return;
      }
      // Also allow clicking directly on a nearby remote player character with the Wrench
      const clickWorldX = this.mouseScreenX / this.viewScale + this.camX;
      const clickWorldY = this.mouseScreenY / this.viewScale + this.camY;
      const lCenterX = this.body.x + PLAYER_WIDTH * 0.5;
      const lCenterY = this.body.y + PLAYER_HEIGHT * 0.5;
      const maxInspectDistSq = (TILE_SIZE * 8.5) ** 2;
      for (const rp of this.remotePlayers.values()) {
        const rpCenterX = rp.renderX + PLAYER_WIDTH * 0.5;
        const rpCenterY = rp.renderY + PLAYER_HEIGHT * 0.5;
        if ((rpCenterX - lCenterX) ** 2 + (rpCenterY - lCenterY) ** 2 > maxInspectDistSq) continue;
        if (
          clickWorldX >= rp.renderX - 8 &&
          clickWorldX <= rp.renderX + PLAYER_WIDTH + 8 &&
          clickWorldY >= rp.renderY - 12 &&
          clickWorldY <= rp.renderY + PLAYER_HEIGHT + 6
        ) {
          soundEngine.uiClick();
          this.callbacks.onInspectPlayer?.(rp.id);
          this.activePointers.delete(e.pointerId);
          this.activePointerId = null;
          this.mouseDown = false;
          return;
        }
      }
    }
    this.mouseDown = true;
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture
    }
    if (!this.punchStick.active) {
      const { tx, ty } = this.getTargetTileFromCursor();
      const strokeMode = this.resolveStrokeModeForTile(tx, ty);
      this.resetDragStroke();
      this.dragStroke.active = true;
      this.dragStroke.mode = strokeMode;
      this.dragStroke.lastTx = tx;
      this.dragStroke.lastTy = ty;
      this.dragStroke.visited.add(`${tx},${ty}`);
      this.performTileInteraction(tx, ty, strokeMode);
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointerId === e.pointerId) {
      this.mouseDown = false;
      this.activePointerId = null;
      this.resetDragStroke();
      if (e.pointerType !== 'mouse') {
        this.mouseInCanvas = false;
      }
    }
  };

  public setTouchMove(dir: 'left' | 'right' | 'down', active: boolean) {
    this.touchState[dir] = active;
  }

  public setTouchJump(active: boolean) {
    if (active && !this.touchState.jumpHeld) {
      this.jumpJustPressed = true;
    }
    this.touchState.jumpHeld = active;
  }

  public setTouchPunch(active: boolean) {
    this.touchState.punchHeld = active;
    if (active) {
      this.tryInteractFacing();
    }
  }

  public setTouchPunchStick(active: boolean, dx = 0, dy = 0) {
    const mag = Math.hypot(dx, dy);
    const clampedDx = mag > 1 ? dx / mag : dx;
    const clampedDy = mag > 1 ? dy / mag : dy;
    this.punchStick = { active, dx: clampedDx, dy: clampedDy };
    this.touchState.punchHeld = active;
    if (active) {
      if (Math.abs(clampedDx) > 0.1) {
        this.body.facing = clampedDx > 0 ? 1 : -1;
        this.actionFacing = this.body.facing;
      }
      this.actionAimX = clampedDx * 60;
      this.actionAimY = clampedDy * 60;
      const { tx, ty } = this.getTargetTileFromJoystick();
      this.performTileInteraction(tx, ty);
    }
  }

  public setMode(mode: 'title' | 'playing' | 'paused') {
    this.mode = mode;
    if (mode !== 'playing') {
      this.clearInputs();
    } else {
      this.snapCameraToPlayer();
    }
  }

  public setLocalIdentity(
    id: string,
    name: string,
    shirtColor = '#3f8fd9',
    equipped?: EquippedWearables,
    role: 'player' | 'admin' = 'player'
  ) {
    this.localPlayerId = id;
    this.localPlayerName = name;
    this.localShirtColor = shirtColor;
    this.localRole = role;
    if (equipped) this.localEquipped = equipped;
  }

  public setLocalEquipped(equipped: EquippedWearables) {
    this.localEquipped = equipped;
  }

  public setSelectedItem(itemId: number) {
    this.selectedItemId = itemId;
  }

  public setAdminBrushItem(brushItemId: number | null) {
    this.adminBrushItemId = brushItemId;
  }

  public setAdminWorldEdit(enabled: boolean, brushItemId: number | null = null) {
    this.adminWorldEdit = enabled;
    this.adminBrushItemId = brushItemId;
  }

  public setVaultboxPlacementMode(enabled: boolean) {
    this.vaultboxPlacementMode = enabled;
  }

  public isVaultboxPlacementMode(): boolean {
    return this.vaultboxPlacementMode;
  }

  public setFishArchivePlacementMode(enabled: boolean) {
    this.fishArchivePlacementMode = enabled;
  }

  public isFishArchivePlacementMode(): boolean {
    return this.fishArchivePlacementMode;
  }

  public getPlayerZoomScale(): number {
    return this.playerZoomScale;
  }

  public getZoomViewIndex(): ZoomViewIndex {
    return this.zoomViewIndex;
  }

  public getZoomMultiplier(): number {
    return this.zoomMultiplier;
  }

  public getEffectiveViewScale(): number {
    return this.viewScale;
  }

  /**
   * Instant frame-cut switch between the 5 discrete FOV zoom views (1..5),
   * anchored to View 2 (System Standard Default = 1.00x).
   */
  public setZoomViewIndex(viewIndex: ZoomViewIndex) {
    const next = clampZoomViewIndex(viewIndex);
    this.zoomViewIndex = next;
    this.zoomMultiplier = getZoomViewPreset(next).multiplier;
    this.applyEffectiveViewScale();
    this.snapCameraToPlayer();
  }

  public setZoomMultiplier(multiplier: number) {
    this.zoomMultiplier = clampZoomMultiplier(multiplier);
    this.applyEffectiveViewScale();
    this.snapCameraToPlayer();
  }

  public setPlayerZoomScale(scale: number) {
    const clamped = Math.max(
      MIN_PLAYER_ZOOM,
      Math.min(MAX_PLAYER_ZOOM, Number(scale) || DEFAULT_VIEW_SCALE)
    );
    this.playerZoomScale = Math.round(clamped * 100) / 100;
    this.applyEffectiveViewScale();
  }

  private applyEffectiveViewScale() {
    const baseScale = this.gameConfig.mechanics.viewScale || DEFAULT_VIEW_SCALE;
    this.viewScale = resolveContinuousUniversalViewScale(
      this.zoomMultiplier,
      this.cssWidth || 1280,
      this.cssHeight || 720,
      baseScale
    );
    this.playerZoomScale = this.viewScale;
  }

  public applyGameConfig(cfg: GameConfig) {
    this.gameConfig = cloneGameConfig(cfg);
    syncLiveTextureOverrides(this.gameConfig);
    this.applyEffectiveViewScale();
  }

  public setActiveBuffs(buffs: ActiveBuff[]) {
    this.activeBuffs = buffs;
  }

  private getActiveBuffBonusPct(buffType: 'move_speed' | 'break_speed' | 'luck'): number {
    const now = Date.now();
    let total = 0;
    for (const b of this.activeBuffs) {
      if (b.buffType === buffType && b.expiresAt > now) {
        total += b.bonusPct;
      }
    }
    return total;
  }

  public setFishingCast(cast: FishingCastState) {
    this.activeCasts.set(cast.playerId, cast);
    this.catchRevealAnims.delete(cast.playerId);
  }

  public markFishingBite(playerId: string) {
    const c = this.activeCasts.get(playerId);
    if (c) c.biting = true;
  }

  public updateFishingProgress(playerId: string, progress: number, lineTension: number, bobberOffset: number, fightPattern: FishingCastState['fightPattern']) {
    const cast = this.activeCasts.get(playerId);
    if (!cast) return;
    cast.pullProgress = Math.max(0, Math.min(100, progress));
    cast.lineTension = Math.max(0, Math.min(1, lineTension));
    cast.bobberOffset = Math.max(-16, Math.min(16, bobberOffset));
    cast.fightPattern = fightPattern;
  }

  public removeFishingCast(playerId: string) {
    this.activeCasts.delete(playerId);
    if (playerId === this.localPlayerId) {
      this.localFishingPhase = 'IDLE_READY';
      this.localFishingFishRun = false;
    }
  }

  /**
   * Plays the 3-stage catch animation (Player rod yank + water splash + parabolic fish leap)
   * and fires `onHandoff(screenX, screenY)` right as the leaping fish reaches its apex so the
   * Fish Info Catch Window can morph seamlessly out of the world sprite.
   */
  public triggerFishingCatchReveal(opts: {
    playerId: string;
    itemId: number;
    sizeTier?: FishSizeTier;
    isInstantCatch?: boolean;
    onHandoff?: (screenX: number, screenY: number) => void;
  }) {
    const isLocal = opts.playerId === this.localPlayerId;
    const existingCast = this.activeCasts.get(opts.playerId);
    const rp = !isLocal ? this.remotePlayers.get(opts.playerId) : null;
    const pX = isLocal ? this.body.x : rp ? rp.renderX : this.body.x;
    const pY = isLocal ? this.body.y : rp ? rp.renderY : this.body.y;
    const baseFacing: 1 | -1 = isLocal ? this.body.facing : rp ? rp.facing : 1;

    const bobberTx =
      existingCast?.bobberTx ??
      Math.floor((pX + PLAYER_WIDTH * 0.5 + baseFacing * TILE_SIZE * 1.4) / TILE_SIZE);
    const bobberTy =
      existingCast?.bobberTy ?? Math.floor((pY + PLAYER_HEIGHT * 0.75) / TILE_SIZE);

    this.removeFishingCast(opts.playerId);

    const startWorldX = bobberTx * TILE_SIZE + TILE_SIZE * 0.5;
    const startWorldY = bobberTy * TILE_SIZE + TILE_SIZE * 0.36;
    const playerCenterX = pX + PLAYER_WIDTH * 0.5;
    const facing: 1 | -1 = startWorldX >= playerCenterX ? 1 : -1;
    if (isLocal) {
      this.body.facing = facing;
    }

    const apexWorldX = playerCenterX * 0.65 + startWorldX * 0.35;
    const apexWorldY = pY - 24;

    const tier = opts.sizeTier;
    const isLargeOrHuge = tier === 'large' || tier === 'huge';
    const isHuge = tier === 'huge';

    // Immediate water splash burst & droplets at bobber location
    this.spawnRing(startWorldX, startWorldY + 4, isHuge ? 34 : 24, '#e0f2fe', 0.38);
    this.spawnShards(
      startWorldX,
      startWorldY - 2,
      isLargeOrHuge ? 14 : 9,
      '#38bdf8',
      '#bae6fd',
      '#ffffff',
      -facing
    );
    this.spawnSparks(startWorldX, startWorldY - 6, isLargeOrHuge ? 10 : 6, '#fde047');

    if (isLocal) {
      this.shakeTrauma = Math.min(0.32, this.shakeTrauma + (isHuge ? 0.16 : isLargeOrHuge ? 0.11 : 0.06));
      soundEngine.jump(true);
    }

    this.catchRevealAnims.set(opts.playerId, {
      playerId: opts.playerId,
      itemId: opts.itemId,
      sizeTier: opts.sizeTier,
      isInstantCatch: opts.isInstantCatch,
      startWorldX,
      startWorldY,
      apexWorldX,
      apexWorldY,
      elapsedSec: 0,
      durationSec: 0.88,
      handoffAtSec: 0.56,
      handoffTriggered: !opts.onHandoff,
      facing,
      trailAccumSec: 0,
      onHandoff: opts.onHandoff,
    });
  }

  public setSelectedBaitItemId(baitItemId: number | null) {
    this.selectedBaitItemId = baitItemId && isBaitItem(baitItemId) ? baitItemId : null;
  }

  public setLocalFishingPhase(phase: FishingPhase, fishRunActive = false) {
    this.localFishingPhase = phase;
    this.localFishingFishRun = fishRunActive;
    if (phase === 'IDLE_READY') {
      this.activeCasts.delete(this.localPlayerId);
    }
  }

  /**
   * Returns the active fishing rod itemId ONLY when a Fishing Rod is both
   * worn in `equipped.hand` AND currently selected in Slot 1 (`selectedItemId`).
   */
  private getActiveWornFishingRodId(): number | null {
    const handId = this.localEquipped?.hand;
    if (!handId || getItemDef(handId)?.toolKind !== 'rod') return null;
    if (this.selectedItemId !== handId) return null;
    return handId;
  }

  /**
   * Returns all valid surface water tiles within <= 2 blocks of the player.
   * Shown and castable ONLY while a Fishing Rod is worn and actively selected.
   */
  private getFishableSurfaceTargets(): Array<{
    tx: number;
    ty: number;
    waterDepth: number;
    effectiveDepth: number;
  }> {
    const rodId = this.getActiveWornFishingRodId();
    if (!rodId || this.localFishingPhase !== 'IDLE_READY') return [];
    const rodProfile = getRodProfile(rodId, this.gameConfig.fishing?.system);
    const rodMaxDepth = rodProfile?.maxDepth ?? 1;
    const anchorTx = Math.floor((this.body.x + PLAYER_WIDTH * 0.5) / TILE_SIZE);
    const anchorTy = Math.floor((this.body.y + PLAYER_HEIGHT - 1) / TILE_SIZE);
    const targets: Array<{ tx: number; ty: number; waterDepth: number; effectiveDepth: number }> = [];

    for (let dy = -FISHING_CAST_MAX_RANGE_TILES; dy <= FISHING_CAST_MAX_RANGE_TILES; dy++) {
      for (let dx = -FISHING_CAST_MAX_RANGE_TILES; dx <= FISHING_CAST_MAX_RANGE_TILES; dx++) {
        const cx = anchorTx + dx;
        const cy = anchorTy + dy;
        if (!inBoundsWorld(this.world, cx, cy)) continue;
        if (!isWithinFishingCastRange(this.body, cx, cy, FISHING_CAST_MAX_RANGE_TILES)) continue;
        const scan = measureWaterColumnDepth(this.world, cx, cy);
        if (!scan.isWaterSurface || scan.fluidType !== 1 || scan.waterColumnTiles <= 0) continue;
        targets.push({
          tx: cx,
          ty: cy,
          waterDepth: scan.waterColumnTiles,
          effectiveDepth: computeAutoFloaterDepth(scan.waterColumnTiles, rodMaxDepth),
        });
      }
    }
    return targets;
  }

  public setPlayerTyping(playerId: string, isTyping: boolean) {
    if (!playerId) return;
    if (isTyping) {
      this.typingPlayers.add(playerId);
    } else {
      this.typingPlayers.delete(playerId);
    }
  }

  public showPlayerChatBubble(playerId: string, text: string, durationMs = 5000) {
    if (!playerId) return;
    const clean = text.trim().replace(/\s+/g, ' ').slice(0, 140);
    this.typingPlayers.delete(playerId);
    if (!clean) return;
    const now = Date.now();
    this.chatBubbles.set(playerId, {
      text: clean,
      startedAt: now,
      expiresAt: now + Math.max(500, durationMs),
    });
  }

  public getPlayerCommunicationState(playerId: string): {
    isTyping: boolean;
    activeBubbleText: string | null;
  } {
    const bubble = this.chatBubbles.get(playerId);
    const now = Date.now();
    const activeBubbleText = bubble && now < bubble.expiresAt ? bubble.text : null;
    return {
      isTyping: this.typingPlayers.has(playerId),
      activeBubbleText,
    };
  }

  public applyFluidDeltas(deltas: FluidDelta[]) {
    const { fluidType, fluidLevel } = ensureFluidArrays(this.world);
    for (const d of deltas) {
      if (!inBoundsWorld(this.world, d.tx, d.ty)) continue;
      const idx = tileIndexIn(this.world, d.tx, d.ty);
      fluidType[idx] = d.fluidType;
      fluidLevel[idx] = d.fluidLevel;
    }
  }

  private seamScratchCanvas: HTMLCanvasElement | null = null;

  /**
   * Draws a tile sprite and seamlessly blends away its outer 2px border along any cardinal
   * edge shared with a matching neighbor by stamping the sprite's own interior edge strip.
   * Exposed silhouette edges keep their crisp original dark outline and bevel highlights.
   */
  private drawTileWithSeamlessEdges(
    targetCtx: CanvasRenderingContext2D,
    itemId: number,
    px: number,
    py: number,
    connectTop: boolean,
    connectRight: boolean,
    connectBottom: boolean,
    connectLeft: boolean,
    clearSeamEdges = false
  ) {
    if (!connectTop && !connectRight && !connectBottom && !connectLeft) {
      sharedTileAtlas.drawTile(targetCtx, itemId, px, py, TILE_SIZE, getTileSprite);
      return;
    }

    const src = getTileSprite(itemId);
    const sw = src.width;
    const sh = src.height;
    if (sw < 12 || sh < 12) {
      sharedTileAtlas.drawTile(targetCtx, itemId, px, py, TILE_SIZE, getTileSprite);
      return;
    }

    // When clearSeamEdges is true (e.g. transparent horizontal platforms), composite on an
    // isolated 60x60 scratch canvas so clearing the 5px seam border NEVER erases the
    // background wall already painted onto targetCtx underneath!
    let ctx = targetCtx;
    let drawX = px;
    let drawY = py;
    if (clearSeamEdges && typeof document !== 'undefined') {
      if (!this.seamScratchCanvas) {
        this.seamScratchCanvas = document.createElement('canvas');
        this.seamScratchCanvas.width = TILE_SIZE;
        this.seamScratchCanvas.height = TILE_SIZE;
      }
      const sCtx = this.seamScratchCanvas.getContext('2d');
      if (sCtx) {
        sCtx.clearRect(0, 0, TILE_SIZE, TILE_SIZE);
        sCtx.imageSmoothingEnabled = false;
        ctx = sCtx;
        drawX = 0;
        drawY = 0;
      }
    }

    sharedTileAtlas.drawTile(ctx, itemId, drawX, drawY, TILE_SIZE, getTileSprite);

    // Sample the clean interior strip directly adjacent to the tile's outer border
    const borderSrc = Math.max(3, Math.round(sw * 0.085));
    const edgePx = Math.max(3, Math.round(TILE_SIZE * 0.085));
    const padL = connectLeft ? 0 : edgePx;
    const padR = connectRight ? 0 : edgePx;
    const padT = connectTop ? 0 : edgePx;
    const padB = connectBottom ? 0 : edgePx;

    if (connectTop) {
      const srcX = connectLeft ? 0 : borderSrc;
      const srcW = Math.max(1, sw - (connectLeft ? 0 : borderSrc) - (connectRight ? 0 : borderSrc));
      const dstW = Math.max(1, TILE_SIZE - padL - padR);
      if (clearSeamEdges) ctx.clearRect(drawX + padL, drawY, dstW, edgePx);
      ctx.drawImage(src, srcX, borderSrc, srcW, borderSrc, drawX + padL, drawY, dstW, edgePx);
    }
    if (connectBottom) {
      const srcX = connectLeft ? 0 : borderSrc;
      const srcW = Math.max(1, sw - (connectLeft ? 0 : borderSrc) - (connectRight ? 0 : borderSrc));
      const dstW = Math.max(1, TILE_SIZE - padL - padR);
      if (clearSeamEdges) ctx.clearRect(drawX + padL, drawY + TILE_SIZE - edgePx, dstW, edgePx);
      ctx.drawImage(
        src,
        srcX,
        sh - borderSrc * 2,
        srcW,
        borderSrc,
        drawX + padL,
        drawY + TILE_SIZE - edgePx,
        dstW,
        edgePx
      );
    }
    if (connectLeft) {
      const srcY = clearSeamEdges || connectTop ? 0 : borderSrc;
      const srcH = clearSeamEdges
        ? sh
        : Math.max(1, sh - (connectTop ? 0 : borderSrc) - (connectBottom ? 0 : borderSrc));
      const dstY = clearSeamEdges ? drawY : drawY + padT;
      const dstH = clearSeamEdges ? TILE_SIZE : Math.max(1, TILE_SIZE - padT - padB);
      if (clearSeamEdges) ctx.clearRect(drawX, dstY, edgePx, dstH);
      ctx.drawImage(src, borderSrc, srcY, borderSrc, srcH, drawX, dstY, edgePx, dstH);
    }
    if (connectRight) {
      const srcY = clearSeamEdges || connectTop ? 0 : borderSrc;
      const srcH = clearSeamEdges
        ? sh
        : Math.max(1, sh - (connectTop ? 0 : borderSrc) - (connectBottom ? 0 : borderSrc));
      const dstY = clearSeamEdges ? drawY : drawY + padT;
      const dstH = clearSeamEdges ? TILE_SIZE : Math.max(1, TILE_SIZE - padT - padB);
      if (clearSeamEdges) ctx.clearRect(drawX + TILE_SIZE - edgePx, dstY, edgePx, dstH);
      ctx.drawImage(
        src,
        sw - borderSrc * 2,
        srcY,
        borderSrc,
        srcH,
        drawX + TILE_SIZE - edgePx,
        dstY,
        edgePx,
        dstH
      );
    }

    // Fill all 4 shared corners when both adjacent cardinal edges connect so a 4-tile corner intersection never leaves a gap
    if (connectTop && connectLeft) {
      if (clearSeamEdges) ctx.clearRect(drawX, drawY, edgePx, edgePx);
      ctx.drawImage(src, borderSrc, borderSrc, borderSrc, borderSrc, drawX, drawY, edgePx, edgePx);
    }
    if (connectTop && connectRight) {
      if (clearSeamEdges) ctx.clearRect(drawX + TILE_SIZE - edgePx, drawY, edgePx, edgePx);
      ctx.drawImage(
        src,
        sw - borderSrc * 2,
        borderSrc,
        borderSrc,
        borderSrc,
        drawX + TILE_SIZE - edgePx,
        drawY,
        edgePx,
        edgePx
      );
    }
    if (connectBottom && connectLeft) {
      if (clearSeamEdges) ctx.clearRect(drawX, drawY + TILE_SIZE - edgePx, edgePx, edgePx);
      ctx.drawImage(
        src,
        borderSrc,
        sh - borderSrc * 2,
        borderSrc,
        borderSrc,
        drawX,
        drawY + TILE_SIZE - edgePx,
        edgePx,
        edgePx
      );
    }
    if (connectBottom && connectRight) {
      if (clearSeamEdges) ctx.clearRect(drawX + TILE_SIZE - edgePx, drawY + TILE_SIZE - edgePx, edgePx, edgePx);
      ctx.drawImage(
        src,
        sw - borderSrc * 2,
        sh - borderSrc * 2,
        borderSrc,
        borderSrc,
        drawX + TILE_SIZE - edgePx,
        drawY + TILE_SIZE - edgePx,
        edgePx,
        edgePx
      );
    }

    if (ctx !== targetCtx && this.seamScratchCanvas) {
      targetCtx.drawImage(this.seamScratchCanvas, px, py, TILE_SIZE, TILE_SIZE);
    }
  }

  private paintTileToContext(
    targetCtx: CanvasRenderingContext2D,
    tx: number,
    ty: number,
    px: number,
    py: number
  ) {
    const w = worldWidth(this.world);
    const h = worldHeight(this.world);
    if (tx < 0 || ty < 0 || tx >= w || ty >= h) return;
    const idx = ty * w + tx;
    const bgId = this.world.bg[idx];
    const fgId = this.world.fg[idx];
    const fgDef = CATALOG[fgId];

    const aboveFg = ty > 0 ? this.world.fg[(ty - 1) * w + tx] : ITEM_IDS.AIR;
    const belowFg = ty + 1 < h ? this.world.fg[(ty + 1) * w + tx] : ITEM_IDS.BEDROCK;
    const leftFg = tx > 0 ? this.world.fg[ty * w + (tx - 1)] : ITEM_IDS.AIR;
    const rightFg = tx + 1 < w ? this.world.fg[ty * w + (tx + 1)] : ITEM_IDS.AIR;

    const aboveSolid = aboveFg !== ITEM_IDS.AIR && CATALOG[aboveFg]?.collision === 'solid';
    const belowSolid = belowFg !== ITEM_IDS.AIR && CATALOG[belowFg]?.collision === 'solid';
    const leftSolid = leftFg !== ITEM_IDS.AIR && CATALOG[leftFg]?.collision === 'solid';
    const rightSolid = rightFg !== ITEM_IDS.AIR && CATALOG[rightFg]?.collision === 'solid';

    // Always paint the full 60x60 background wall tile whenever bgId !== BG_SKY so
    // non-fully-covering decorative, interactive, or rounded foreground blocks never expose sky gaps or shrink the wall.
    if (bgId !== ITEM_IDS.BG_SKY) {
      if (bgId === ITEM_IDS.PIXOBYTE_DIGICHANGE) {
        targetCtx.save();
        targetCtx.globalAlpha = 0.74;
        sharedTileAtlas.drawTile(targetCtx, ITEM_IDS.SCIFI_BULKHEAD_BG, px, py, TILE_SIZE, getTileSprite);
        targetCtx.restore();
        targetCtx.fillStyle = 'rgba(5, 10, 22, 0.42)';
        targetCtx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      } else if (isDoorBlock(bgId) || bgId === ITEM_IDS.STONE_FURNACE) {
        targetCtx.save();
        targetCtx.globalAlpha = 0.74;
        sharedTileAtlas.drawTile(targetCtx, ITEM_IDS.GP_ROCK_BACKGROUND, px, py, TILE_SIZE, getTileSprite);
        targetCtx.restore();
        targetCtx.fillStyle = 'rgba(5, 10, 22, 0.42)';
        targetCtx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        // Interactive door / furnace renders crisp & full opacity in front of recessed backing
        sharedTileAtlas.drawTile(targetCtx, bgId, px, py, TILE_SIZE, getTileSprite);
      } else if (bgId === ITEM_IDS.VAULTBOX || bgId === ITEM_IDS.FISH_ARCHIVE) {
        sharedTileAtlas.drawTile(targetCtx, bgId, px, py, TILE_SIZE, getTileSprite);
        targetCtx.fillStyle = 'rgba(7, 13, 22, 0.12)';
        targetCtx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      } else if (bgId === ITEM_IDS.GUESTBOOK) {
        sharedTileAtlas.drawTile(targetCtx, ITEM_IDS.GUESTBOOK, px, py, TILE_SIZE, getTileSprite);
      } else if (isRecessedBackgroundWall(bgId)) {
        // Non-interactive background walls: universal recessed opacity + seamless neighbor joining
        const bgGroup = getTileJoinGroup(bgId, 'bg');
        const aboveBg = ty > 0 ? this.world.bg[(ty - 1) * w + tx] : ITEM_IDS.BG_SKY;
        const belowBg = ty + 1 < h ? this.world.bg[(ty + 1) * w + tx] : ITEM_IDS.BG_SKY;
        const leftBg = tx > 0 ? this.world.bg[ty * w + (tx - 1)] : ITEM_IDS.BG_SKY;
        const rightBg = tx + 1 < w ? this.world.bg[ty * w + (tx + 1)] : ITEM_IDS.BG_SKY;

        targetCtx.save();
        targetCtx.globalAlpha = 0.74;
        if (bgGroup) {
          this.drawTileWithSeamlessEdges(
            targetCtx,
            bgId,
            px,
            py,
            getTileJoinGroup(aboveBg, 'bg') === bgGroup,
            getTileJoinGroup(rightBg, 'bg') === bgGroup,
            getTileJoinGroup(belowBg, 'bg') === bgGroup,
            getTileJoinGroup(leftBg, 'bg') === bgGroup
          );
        } else {
          sharedTileAtlas.drawTile(targetCtx, bgId, px, py, TILE_SIZE, getTileSprite);
        }
        targetCtx.restore();

        // Consistent cool atmospheric depth veil + directional cast shadows from solid foreground blocks
        targetCtx.fillStyle = 'rgba(5, 10, 22, 0.42)';
        targetCtx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if (aboveSolid) {
          targetCtx.fillStyle = 'rgba(4, 8, 18, 0.44)';
          targetCtx.fillRect(px, py, TILE_SIZE, 8);
        }
        if (leftSolid) {
          targetCtx.fillStyle = 'rgba(4, 8, 18, 0.28)';
          targetCtx.fillRect(px, py, 5, TILE_SIZE);
        }
        if (rightSolid) {
          targetCtx.fillStyle = 'rgba(4, 8, 18, 0.22)';
          targetCtx.fillRect(px + TILE_SIZE - 4, py, 4, TILE_SIZE);
        }
      } else {
        sharedTileAtlas.drawTile(targetCtx, bgId, px, py, TILE_SIZE, getTileSprite);
        targetCtx.fillStyle = 'rgba(5, 10, 22, 0.34)';
        targetCtx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      }
    }

    if (
      fgId !== ITEM_IDS.AIR &&
      fgId !== ITEM_IDS.WATER_SOURCE &&
      fgId !== ITEM_IDS.ACID_SOURCE &&
      fgId !== ITEM_IDS.ENTRANCE_PORTAL &&
      fgId !== ITEM_IDS.LANDLORD_NPC &&
      fgId !== ITEM_IDS.GREENS_VENDOR_NPC &&
      !isEnhancedGeneratorItem(fgId)
    ) {
      const fgGroup = getTileJoinGroup(fgId, 'fg');
      const fgJoinMode = getTileJoinMode(fgId, 'fg');
      if (fgGroup && fgJoinMode !== 'none') {
        const isHorizontalOnly = fgJoinMode === 'horizontal';
        const joinTop = isHorizontalOnly ? false : getTileJoinGroup(aboveFg, 'fg') === fgGroup;
        const joinRight = getTileJoinGroup(rightFg, 'fg') === fgGroup;
        const joinBottom = isHorizontalOnly ? false : getTileJoinGroup(belowFg, 'fg') === fgGroup;
        const joinLeft = getTileJoinGroup(leftFg, 'fg') === fgGroup;
        this.drawTileWithSeamlessEdges(
          targetCtx,
          fgId,
          px,
          py,
          joinTop,
          joinRight,
          joinBottom,
          joinLeft,
          isHorizontalOnly && !!fgDef?.transparent
        );
      } else {
        sharedTileAtlas.drawTile(targetCtx, fgId, px, py, TILE_SIZE, getTileSprite);
      }

      if (fgDef?.collision === 'solid' && !fgDef.transparent) {
        if (!aboveSolid) {
          targetCtx.fillStyle = 'rgba(255, 250, 224, 0.16)';
          targetCtx.fillRect(px, py, TILE_SIZE, 3);
        }
        if (!belowSolid) {
          targetCtx.fillStyle = 'rgba(6, 11, 18, 0.28)';
          targetCtx.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 4);
        }
      }
    }
  }

  private paintLayerTile(tx: number, ty: number) {
    this.terrainChunks.markTileDirty(tx, ty);
  }

  public updateWorldXp(
    worldXp: number,
    worldLevel: number,
    coreTokens?: number,
    hasVaultboxExpansion?: boolean,
    hasFishArchiveExpansion?: boolean
  ) {
    const prevLevel = this.world.worldLevel ?? 1;
    const prevTokens = this.world.coreTokens ?? 0;
    this.world.worldXp = worldXp;
    this.world.worldLevel = worldLevel;
    if (typeof hasVaultboxExpansion === 'boolean') {
      this.world.hasVaultboxExpansion = hasVaultboxExpansion;
    }
    if (typeof hasFishArchiveExpansion === 'boolean') {
      this.world.hasFishArchiveExpansion = hasFishArchiveExpansion;
    }
    if (typeof coreTokens === 'number') {
      this.world.coreTokens = coreTokens;
      if (coreTokens > prevTokens) {
        const px = this.body.x + PLAYER_WIDTH * 0.5;
        const py = this.body.y - 18;
        this.spawnRing(px, py, 38, '#38bdf8', 0.45);
        this.spawnSparks(px, py, 14, '#38bdf8');
        this.queuePlayerAnnouncement('+1 CORE TOKEN!', 'info');
      }
    }
    if (worldLevel > prevLevel) {
      const px = this.body.x + PLAYER_WIDTH * 0.5;
      const py = this.body.y - 12;
      this.spawnRing(px, py, 44, '#fde047', 0.55);
      this.spawnSparks(px, py, 16, '#fde047');
      this.queuePlayerAnnouncement(`WORLD LEVEL ${worldLevel}!`, 'gold');
    }
  }

  public setWorldSceneryTheme(theme: WorldSceneryTheme) {
    this.world.sceneryTheme = theme;
    const px = this.body.x + PLAYER_WIDTH * 0.5;
    const py = this.body.y + PLAYER_HEIGHT * 0.35;
    const ringColor =
      theme === 'deep_space_station'
        ? '#67e8f9'
        : theme === 'apocalyptic_asteroid_rain'
          ? '#f97316'
          : theme === 'event_horizon'
            ? '#c084fc'
            : '#38bdf8';
    this.spawnRing(px, py, 56, ringColor, 0.55);
    this.spawnSparks(px, py, 18, ringColor);
  }

  public teleportLocalPlayer(tx: number, ty: number) {
    this.lastTeleportAt = performance.now();
    this.mouseDown = false;
    this.punchTimer = 0.25;
    const nextBody = createPlayerBody(tx, ty);
    this.body.x = nextBody.x;
    this.body.y = nextBody.y;
    this.body.vx = 0;
    this.body.vy = 0;
    this.body.grounded = true;
    const px = this.body.x + PLAYER_WIDTH * 0.5;
    const py = this.body.y + PLAYER_HEIGHT * 0.5;
    this.spawnRing(px, py, 36, '#38bdf8', 0.35);
    this.spawnSparks(px, py, 12, '#7dd3fc');
    this.snapCameraToPlayer();
    this.callbacks.onMoveSync?.({
      x: this.body.x,
      y: this.body.y,
      vx: 0,
      vy: 0,
      facing: this.body.facing,
      grounded: true,
      punching: false,
      placing: false,
    });
  }

  public respawnToEntryGate() {
    const spawnX = this.world?.spawnX ?? 12;
    const spawnY = this.world?.spawnY ?? 20;
    this.teleportLocalPlayer(spawnX, spawnY);
    this.lastCoordTx = spawnX;
    this.lastCoordTy = spawnY;
    this.callbacks.onCoordsChange?.(spawnX, spawnY);
    soundEngine.uiClick();
  }

  private rebuildWorldLayer() {
    this.terrainChunks.invalidateAll();
  }

  public getWorldState(): WorldState {
    return this.world;
  }

  public getWorldRevision(): number {
    return this.world.revision ?? 0;
  }

  public getLocalPose() {
    return {
      x: this.body.x,
      y: this.body.y,
      vx: this.body.vx,
      vy: this.body.vy,
      facing: this.body.facing,
      grounded: this.body.grounded,
    };
  }

  public reconcileServerPose(pose: ResumePosition) {
    if (performance.now() - this.lastTeleportAt < 850) return;
    const dx = Math.abs(this.body.x - pose.x);
    const dy = Math.abs(this.body.y - pose.y);
    if (dx > 192 || dy > 192) {
      this.body.x = pose.x;
      this.body.y = pose.y;
      this.body.vx = pose.vx;
      this.body.vy = pose.vy;
      this.body.facing = pose.facing;
      this.body.grounded = pose.grounded;
    }
  }

  public syncPresenceAndDrops(players: RemotePlayerState[], drops: WorldDrop[]) {
    const seenIds = new Set<string>();
    for (const p of players) {
      if (p.id === this.localPlayerId) continue;
      seenIds.add(p.id);
      this.updateRemotePlayer(p);
    }
    for (const existingId of Array.from(this.remotePlayers.keys())) {
      if (!seenIds.has(existingId)) {
        this.remotePlayers.delete(existingId);
        this.activeCasts.delete(existingId);
        this.typingPlayers.delete(existingId);
        this.chatBubbles.delete(existingId);
      }
    }

    const seenDropIds = new Set<string>();
    for (const d of drops) {
      seenDropIds.add(d.id);
      this.drops.set(d.id, d);
    }
    for (const existingDropId of Array.from(this.drops.keys())) {
      if (!seenDropIds.has(existingDropId)) {
        this.drops.delete(existingDropId);
        this.pickupAttempted.delete(existingDropId);
        this.pickupRetryAt.delete(existingDropId);
      }
    }
  }

  public loadWorld(
    world: WorldState,
    players: RemotePlayerState[],
    drops: WorldDrop[],
    options?: { preserveLocalPose?: boolean }
  ) {
    const isSameWorldReconnect =
      Boolean(options?.preserveLocalPose) &&
      this.mode !== 'title' &&
      this.world?.name === world.name;
    const prevBody = isSameWorldReconnect ? { ...this.body } : null;

    this.world = world;
    this.world.areaLocks = this.world.areaLocks ?? {};
    this.world.vendingMachines = this.world.vendingMachines ?? {};
    this.world.signs = this.world.signs ?? {};
    this.world.furnaces = this.world.furnaces ?? {};
    this.world.bfgCollectors = this.world.bfgCollectors ?? {};
    this.world.seedPots = this.world.seedPots ?? {};
    this.world.matteragenEngines = this.world.matteragenEngines ?? {};
    this.world.atmMachines = this.world.atmMachines ?? {};
    this.world.vaultboxes = this.world.vaultboxes ?? {};
    this.world.displayBlocks = this.world.displayBlocks ?? {};
    this.world.guestbooks = this.world.guestbooks ?? {};
    this.world.fishArchives = this.world.fishArchives ?? {};
    this.world.doorLinks = this.world.doorLinks ?? {};
    this.world.coreTokens = this.world.coreTokens ?? 0;
    this.tileAnims.clear();
    this.popups = [];
    ensureFluidArrays(this.world);

    this.terrainChunks.syncWorld(this.world.name, worldWidth(this.world), worldHeight(this.world));
    this.terrainChunks.invalidateAll();
    this.lastSentMoveSig = '';

    const serverSelf = players.find((p) => p.id === this.localPlayerId);
    if (prevBody) {
      this.body = prevBody;
    } else if (serverSelf && options?.preserveLocalPose) {
      this.body = {
        ...createPlayerBody(world.spawnX, world.spawnY),
        x: serverSelf.x,
        y: serverSelf.y,
        vx: serverSelf.vx,
        vy: serverSelf.vy,
        facing: serverSelf.facing,
        grounded: serverSelf.grounded,
      };
    } else {
      this.body = createPlayerBody(world.spawnX, world.spawnY);
    }

    this.remotePlayers.clear();
    for (const p of players) {
      if (p.id !== this.localPlayerId) {
        this.remotePlayers.set(p.id, { ...p, renderX: p.x, renderY: p.y });
      }
    }
    this.drops.clear();
    for (const d of drops) {
      this.drops.set(d.id, d);
    }
    this.cracks.clear();
    this.pickupAttempted.clear();
    this.pickupRetryAt.clear();
    this.activeCasts.clear();
    if (!isSameWorldReconnect) {
      this.typingPlayers.clear();
      this.chatBubbles.clear();
      this.vaultboxPlacementMode = false;
      this.fishArchivePlacementMode = false;
      const hasPortal = Boolean(
        getEntrancePortalAt(this.world, this.world.spawnX, this.world.spawnY)
      );
      this.portalTransition = hasPortal
        ? { kind: 'enter', progress: 0, duration: 0.72, startX: this.body.x }
        : null;
    }
    if (!prevBody) {
      this.snapCameraToPlayer();
    }
  }

  public addRemotePlayer(p: RemotePlayerState) {
    if (p.id === this.localPlayerId) return;
    this.remotePlayers.set(p.id, { ...p, renderX: p.x, renderY: p.y });
  }

  public removeRemotePlayer(playerId: string) {
    this.remotePlayers.delete(playerId);
    this.activeCasts.delete(playerId);
    this.typingPlayers.delete(playerId);
    this.chatBubbles.delete(playerId);
  }

  public updateRemotePlayer(p: RemotePlayerState) {
    if (p.id === this.localPlayerId) return;
    const existing = this.remotePlayers.get(p.id);
    if (existing) {
      existing.x = p.x;
      existing.y = p.y;
      existing.vx = p.vx;
      existing.vy = p.vy;
      existing.facing = p.facing;
      existing.grounded = p.grounded;
      existing.punching = p.punching;
      existing.placing = p.placing;
      existing.level = p.level;
      existing.equipped = p.equipped;
      existing.role = p.role;
    } else {
      this.remotePlayers.set(p.id, { ...p, renderX: p.x, renderY: p.y });
    }
  }

  public applyTileDamaged(tx: number, ty: number, hits: number, maxHits: number) {
    const key = `${tx},${ty}`;
    this.cracks.set(key, { hits, maxHits, expiresAt: performance.now() + 4000 });
    const idx = tileIndexIn(this.world, tx, ty);
    const fgId = this.world.fg[idx];
    const plant = this.world.plants[key];
    const bgId = this.world.bg[idx];
    const targetId = fgId !== ITEM_IDS.AIR ? fgId : plant ? plant.seedId : bgId;
    const def =
      getEffectiveItemDef(fgId, this.gameConfig) ??
      (plant ? getEffectiveItemDef(plant.seedId, this.gameConfig) : undefined) ??
      getEffectiveItemDef(bgId, this.gameConfig);
    soundEngine.hitBlock(targetId, this.selectedItemId, hits / Math.max(1, maxHits));

    const cxWorld = tx * TILE_SIZE + TILE_SIZE * 0.5;
    const cyWorld = ty * TILE_SIZE + TILE_SIZE * 0.5;
    const pCx = this.body.x + PLAYER_WIDTH * 0.5;
    const pCy = this.body.y + PLAYER_HEIGHT * 0.5;
    const dirX = cxWorld >= pCx ? 1 : -1;
    const dirY = cyWorld >= pCy ? 1 : -1;

    this.tileAnims.set(key, {
      kind: 'hit',
      startedAt: performance.now(),
      durationMs: 165,
      dirX,
      dirY,
      itemId: targetId,
    });

    const primary = def?.colorPrimary ?? '#a88462';
    const secondary = def?.colorSecondary ?? primary;
    const accent = def?.colorAccent ?? '#ffffff';

    this.spawnShards(cxWorld, cyWorld, 7, primary, secondary, accent, dirX);
    this.spawnSparks(cxWorld, cyWorld, 5, accent);
    if (hits >= Math.ceil(maxHits * 0.5)) {
      this.spawnRing(cxWorld, cyWorld, 20, accent, 0.22);
    }
    this.shakeTrauma = Math.min(0.32, this.shakeTrauma + 0.06);
  }

  public applyTileUpdated(
    tx: number,
    ty: number,
    fg: number,
    bg: number,
    plant: PlantedTree | null,
    worldLock?: WorldLockRecord | null,
    areaLock?: AreaLockRecord | null,
    shareLock?: ShareLockRecord | null,
    vendingMachine?: VendingMachineRecord | null,
    signText?: string | null,
    fluidType?: number,
    fluidLevel?: number,
    furnace?: FurnaceRecord | null,
    bfgCollector?: BfgCollectorRecord | null,
    seedPot?: SeedPotRecord | null,
    matteragenEngine?: MatteragenRecord | null,
    atmMachine?: AtmMachineRecord | null,
    vaultbox?: VaultboxRecord | null,
    doorLink?: DoorLinkRecord | null,
    revision?: number,
    displayBlock?: DisplayBlockRecord | null,
    guestbook?: GuestbookRecord | null,
    fishArchive?: FishArchiveRecord | null
  ) {
    if (typeof revision === 'number' && revision > (this.world.revision ?? 0)) {
      this.world.revision = revision;
    }
    const idx = tileIndexIn(this.world, tx, ty);
    const key = `${tx},${ty}`;
    const prevFg = this.world.fg[idx];
    const prevBg = this.world.bg[idx];
    const prevPlant = this.world.plants[key];
    const prevEng = this.world.matteragenEngines?.[key];
    const prevAtm = this.world.atmMachines?.[key];

    this.world.fg[idx] = fg;
    this.world.bg[idx] = bg;

    ensureFluidArrays(this.world);
    if (fluidType !== undefined) this.world.fluidType![idx] = fluidType;
    if (fluidLevel !== undefined) this.world.fluidLevel![idx] = fluidLevel;

    if (plant) {
      this.world.plants[key] = plant;
    } else {
      delete this.world.plants[key];
    }
    if (worldLock !== undefined) {
      this.world.worldLock = worldLock;
    }
    this.world.areaLocks = this.world.areaLocks ?? {};
    if (areaLock !== undefined) {
      if (areaLock) this.world.areaLocks[key] = areaLock;
      else delete this.world.areaLocks[key];
    }
    this.world.shareLocks = this.world.shareLocks ?? {};
    if (shareLock !== undefined) {
      if (shareLock) this.world.shareLocks[key] = shareLock;
      else delete this.world.shareLocks[key];
    }
    this.world.vendingMachines = this.world.vendingMachines ?? {};
    if (vendingMachine !== undefined) {
      if (vendingMachine) this.world.vendingMachines[key] = vendingMachine;
      else delete this.world.vendingMachines[key];
    }
    this.world.furnaces = this.world.furnaces ?? {};
    if (furnace !== undefined) {
      if (furnace) this.world.furnaces[key] = furnace;
      else delete this.world.furnaces[key];
    }
    this.world.bfgCollectors = this.world.bfgCollectors ?? {};
    if (bfgCollector !== undefined) {
      if (bfgCollector) this.world.bfgCollectors[key] = bfgCollector;
      else delete this.world.bfgCollectors[key];
    }
    this.world.seedPots = this.world.seedPots ?? {};
    if (seedPot !== undefined) {
      if (seedPot) this.world.seedPots[key] = seedPot;
      else delete this.world.seedPots[key];
    }
    this.world.matteragenEngines = this.world.matteragenEngines ?? {};
    if (matteragenEngine !== undefined) {
      if (matteragenEngine) this.world.matteragenEngines[key] = matteragenEngine;
      else delete this.world.matteragenEngines[key];
    }
    this.world.atmMachines = this.world.atmMachines ?? {};
    if (atmMachine !== undefined) {
      if (atmMachine) this.world.atmMachines[key] = atmMachine;
      else delete this.world.atmMachines[key];
    }
    this.world.vaultboxes = this.world.vaultboxes ?? {};
    if (vaultbox !== undefined) {
      if (vaultbox) this.world.vaultboxes[key] = vaultbox;
      else delete this.world.vaultboxes[key];
    }
    this.world.displayBlocks = this.world.displayBlocks ?? {};
    if (displayBlock !== undefined) {
      if (displayBlock) this.world.displayBlocks[key] = displayBlock;
      else delete this.world.displayBlocks[key];
    }
    this.world.guestbooks = this.world.guestbooks ?? {};
    if (guestbook !== undefined) {
      if (guestbook) this.world.guestbooks[key] = guestbook;
      else delete this.world.guestbooks[key];
    }
    this.world.fishArchives = this.world.fishArchives ?? {};
    if (fishArchive !== undefined) {
      if (fishArchive) this.world.fishArchives[key] = fishArchive;
      else delete this.world.fishArchives[key];
    }
    this.world.signs = this.world.signs ?? {};
    if (signText !== undefined) {
      if (signText) this.world.signs[key] = signText;
      else delete this.world.signs[key];
    }
    this.world.doorLinks = this.world.doorLinks ?? {};
    if (doorLink !== undefined) {
      if (doorLink) this.world.doorLinks[key] = doorLink;
      else delete this.world.doorLinks[key];
    }

    this.paintLayerTile(tx, ty);
    this.paintLayerTile(tx, ty - 1);
    this.paintLayerTile(tx, ty + 1);
    this.cracks.delete(key);

    const cxWorld = tx * TILE_SIZE + TILE_SIZE * 0.5;
    const cyWorld = ty * TILE_SIZE + TILE_SIZE * 0.5;

    if (prevAtm?.isReady && atmMachine && !atmMachine.isReady) {
      // ATM Payout collected! Gem balance change is announced via the smooth HUD Gem ticker.
      this.spawnSparks(cxWorld, cyWorld, 18, '#fde047');
      this.spawnRing(cxWorld, cyWorld, 36, '#38e8d8', 0.34);
      this.tileAnims.set(key, {
        kind: 'hit',
        startedAt: performance.now(),
        durationMs: 180,
        dirX: 0,
        dirY: -1,
        itemId: ITEM_IDS.ATM_MACHINE,
      });
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.18);
      soundEngine.gem();
    } else if (prevEng?.isReady && matteragenEngine && !matteragenEngine.isReady) {
      // Matteragen Yield collected!
      this.spawnSparks(cxWorld, cyWorld, 16, '#34d399');
      this.spawnRing(cxWorld, cyWorld, 34, '#34d399', 0.32);
      this.queuePlayerAnnouncement('SYNTH COLLECTED!', 'emerald');
      this.tileAnims.set(key, {
        kind: 'hit',
        startedAt: performance.now(),
        durationMs: 180,
        dirX: 0,
        dirY: -1,
        itemId: matteragenEngine.typeId,
      });
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.16);
      soundEngine.unlock();
    } else if (prevFg !== ITEM_IDS.AIR && fg === ITEM_IDS.AIR) {
      const def = getItemDef(prevFg);
      this.spawnShards(
        cxWorld,
        cyWorld,
        16,
        def?.colorPrimary ?? '#9c6e49',
        def?.colorSecondary ?? '#6b4222',
        def?.colorAccent ?? '#ffffff',
        0
      );
      this.spawnSparks(cxWorld, cyWorld, 8, def?.colorAccent ?? '#ffffff');
      this.spawnDust(cxWorld, cyWorld, 6, def?.colorPrimary ?? '#9c6e49');
      this.spawnRing(cxWorld, cyWorld, 30, def?.colorAccent ?? '#ffffff', 0.28);
      this.tileAnims.delete(key);
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.26);
      this.hitstopTimer = 0.028;
      soundEngine.breakBlock(prevFg);
    } else if (prevPlant && !plant) {
      const seedDef = getItemDef(prevPlant.seedId);
      this.spawnShards(
        cxWorld,
        cyWorld,
        14,
        seedDef?.colorPrimary ?? '#5fc95a',
        seedDef?.colorSecondary ?? '#2d7a36',
        seedDef?.colorAccent ?? '#e8ffad',
        0
      );
      this.spawnSparks(cxWorld, cyWorld, 10, seedDef?.colorAccent ?? '#e8ffad');
      this.spawnRing(cxWorld, cyWorld, 28, '#82e068', 0.26);
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.18);
      soundEngine.breakBlock(prevPlant.seedId);
    } else if (prevBg !== ITEM_IDS.BG_SKY && bg === ITEM_IDS.BG_SKY) {
      const bgDef = getItemDef(prevBg);
      this.spawnShards(
        cxWorld,
        cyWorld,
        12,
        bgDef?.colorPrimary ?? '#7c6b5e',
        bgDef?.colorSecondary ?? '#52443b',
        bgDef?.colorAccent ?? '#c7b8ac',
        0
      );
      this.spawnDust(cxWorld, cyWorld, 5, bgDef?.colorPrimary ?? '#7c6b5e');
      this.spawnRing(cxWorld, cyWorld, 24, bgDef?.colorAccent ?? '#c7b8ac', 0.24);
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.18);
      soundEngine.breakBlock(prevBg);
    } else if ((prevFg === ITEM_IDS.AIR && fg !== ITEM_IDS.AIR) || (!prevPlant && plant) || (prevBg === ITEM_IDS.BG_SKY && bg !== ITEM_IDS.BG_SKY)) {
      const placedId = fg !== ITEM_IDS.AIR ? fg : plant ? plant.seedId : bg;
      const def = getItemDef(placedId);
      this.tileAnims.set(key, {
        kind: 'place',
        startedAt: performance.now(),
        durationMs: 210,
        dirX: 0,
        dirY: 1,
        itemId: placedId,
      });
      this.spawnDust(cxWorld, ty * TILE_SIZE + TILE_SIZE - 4, 6, def?.colorAccent ?? '#e2f0d9');
      this.spawnSparks(cxWorld, cyWorld, 6, def?.colorAccent ?? '#ffffff');
      this.spawnRing(cxWorld, cyWorld, 22, def?.colorAccent ?? '#ffffff', 0.22);
    } else if (fg !== ITEM_IDS.AIR) {
      const def = getItemDef(fg);
      this.spawnSparks(cxWorld, cyWorld, 5, def?.colorAccent ?? '#ffffff');
    }
  }

  public addDrop(drop: WorldDrop) {
    const prev = this.drops.get(drop.id);
    if (prev && drop.qty < prev.qty) {
      soundEngine.pickup();
      this.spawnSparks(drop.x, drop.y, 4, '#a8fff7');
    }
    this.drops.set(drop.id, drop);
    this.pickupAttempted.delete(drop.id);
  }

  public removeDrop(dropId: string) {
    const prev = this.drops.get(dropId);
    if (prev && this.pickupRetryAt.has(dropId)) {
      if (prev.isGem) {
        soundEngine.gem();
        this.spawnSparks(prev.x, prev.y, 7, '#fde047');
      } else {
        soundEngine.pickup();
        this.spawnSparks(prev.x, prev.y, 4, '#a8fff7');
      }
    }
    this.drops.delete(dropId);
    this.pickupAttempted.delete(dropId);
    this.pickupRetryAt.delete(dropId);
  }

  private getTargetTileFromCursor(): { tx: number; ty: number } {
    if (!this.mouseInCanvas) {
      return this.getTargetTileFacing();
    }
    const worldX = this.mouseScreenX / this.viewScale + this.camX;
    const worldY = this.mouseScreenY / this.viewScale + this.camY;
    return {
      tx: Math.floor(worldX / TILE_SIZE),
      ty: Math.floor(worldY / TILE_SIZE),
    };
  }

  private getTargetTileFacing(): { tx: number; ty: number } {
    const pcx = Math.floor((this.body.x + PLAYER_WIDTH * 0.5) / TILE_SIZE);
    const pcy = Math.floor((this.body.y + PLAYER_HEIGHT * 0.5) / TILE_SIZE);
    return {
      tx: Math.max(0, Math.min(worldWidth(this.world) - 1, pcx + this.body.facing)),
      ty: Math.max(0, Math.min(worldHeight(this.world) - 1, pcy)),
    };
  }

  private getTargetTileFromJoystick(): { tx: number; ty: number } {
    const mag = Math.hypot(this.punchStick.dx, this.punchStick.dy);
    if (mag < 0.18) {
      return this.getTargetTileFacing();
    }
    const dirX = this.punchStick.dx / mag;
    const dirY = this.punchStick.dy / mag;
    const pcx = (this.body.x + PLAYER_WIDTH * 0.5) / TILE_SIZE;
    const pcy = (this.body.y + PLAYER_HEIGHT * 0.5) / TILE_SIZE;
    const ptx = Math.floor(pcx);
    const pty = Math.floor(pcy);
    const playerCtx = {
      id: this.localPlayerId,
      x: this.body.x,
      y: this.body.y,
      adminWorldEdit: this.adminWorldEdit,
    };
    const reach = this.adminWorldEdit
      ? Math.max(12, this.gameConfig.mechanics.reachTiles)
      : this.gameConfig.mechanics.reachTiles;
    const w = worldWidth(this.world);
    const h = worldHeight(this.world);
    const activeItemId = this.getEffectiveInteractItemId();
    const selectedDef = getItemDef(activeItemId);
    const isBreakTool = activeItemId === ITEM_IDS.FIST || selectedDef?.toolKind === 'pickaxe';
    const strongVertical = Math.abs(dirY) > 0.78;

    const rayTiles: Array<{ tx: number; ty: number }> = [];
    let prevKey = '';
    for (let d = 0.55; d <= reach; d += 0.16) {
      const tx = Math.max(0, Math.min(w - 1, Math.floor(pcx + dirX * d)));
      const ty = Math.max(0, Math.min(h - 1, Math.floor(pcy + dirY * d)));
      const key = `${tx},${ty}`;
      if (key === prevKey) continue;
      prevKey = key;
      rayTiles.push({ tx, ty });
    }

    const inFrontTiles = rayTiles.filter(({ tx, ty }) => tx !== ptx || ty !== pty || strongVertical);
    const firstFrontTile = inFrontTiles[0] ?? this.getTargetTileFacing();

    if (isBreakTool) {
      // Pass 1: Prefer foreground blocks, plants, or interactables in front along the joystick ray
      for (const { tx, ty } of inFrontTiles) {
        const idx = tileIndexIn(this.world, tx, ty);
        const fgId = this.world.fg[idx];
        const bgId = this.world.bg[idx];
        const hasPlant = Boolean(this.world.plants[`${tx},${ty}`]);
        if (fgId !== ITEM_IDS.AIR || bgId === ITEM_IDS.STONE_FURNACE || hasPlant || getMarketStandAt(this.world, tx, ty)) {
          if (canBreakTile(this.world, playerCtx, tx, ty, reach).ok) {
            return { tx, ty };
          }
          if (
            CATALOG[fgId]?.collision === 'solid' ||
            Boolean(CATALOG[fgId]?.key.includes('sign')) ||
            Boolean(getMarketStandAt(this.world, tx, ty)) ||
            fgId === ITEM_IDS.VENDING_MACHINE ||
            fgId === ITEM_IDS.STONE_FURNACE ||
            bgId === ITEM_IDS.STONE_FURNACE ||
            fgId === ITEM_IDS.LANDLORD_NPC ||
            fgId === ITEM_IDS.GREENS_VENDOR_NPC ||
            fgId === ITEM_IDS.WORLD_CORE ||
            fgId === ITEM_IDS.SEED_POT ||
            fgId === ITEM_IDS.ATM_MACHINE ||
            fgId === ITEM_IDS.VAULTBOX
          ) {
            return { tx, ty };
          }
        }
      }
      // Pass 2: Break background tiles in front if no foreground target was hit
      for (const { tx, ty } of inFrontTiles) {
        if (canBreakTile(this.world, playerCtx, tx, ty, reach).ok) {
          return { tx, ty };
        }
      }
      // Pass 3: Fallback to player's own tile if aiming straight down/up
      if (canBreakTile(this.world, playerCtx, ptx, pty, reach).ok) {
        return { tx: ptx, ty: pty };
      }
      return firstFrontTile;
    }

    if (activeItemId === ITEM_IDS.WRENCH) {
      for (const { tx, ty } of inFrontTiles) {
        if (this.isWrenchInteractable(tx, ty)) {
          return { tx, ty };
        }
      }
      return firstFrontTile;
    }

    if (selectedDef?.toolKind === 'hoe') {
      for (const { tx, ty } of rayTiles) {
        if (canPlowTile(this.world, playerCtx, tx, ty, reach).ok) {
          return { tx, ty };
        }
      }
      return firstFrontTile;
    }

    if (selectedDef?.toolKind === 'rod') {
      for (const { tx, ty } of inFrontTiles) {
        const idx = tileIndexIn(this.world, tx, ty);
        if ((this.world.fluidLevel?.[idx] ?? 0) > 0) {
          return { tx, ty };
        }
      }
      return firstFrontTile;
    }

    // Placing blocks / seeds / backgrounds / locks / machines: prioritize tiles in front first
    for (const { tx, ty } of inFrontTiles) {
      if (canPlaceTile(this.world, playerCtx, activeItemId, tx, ty, reach).ok) {
        return { tx, ty };
      }
      const idx = tileIndexIn(this.world, tx, ty);
      const fgId = this.world.fg[idx];
      if (
        selectedDef?.category !== 'background' &&
        fgId !== ITEM_IDS.AIR &&
        CATALOG[fgId]?.collision === 'solid'
      ) {
        return firstFrontTile;
      }
    }

    for (const { tx, ty } of rayTiles) {
      if (canPlaceTile(this.world, playerCtx, activeItemId, tx, ty, reach).ok) {
        return { tx, ty };
      }
    }

    return firstFrontTile;
  }

  private getEffectiveInteractItemId(): number {
    return this.selectedItemId;
  }

  private tryInteractFacing() {
    const { tx, ty } = this.getTargetTileFacing();
    this.performTileInteraction(tx, ty, undefined, false);
  }

  private tryInteractAtCursor() {
    const { tx, ty } = this.getTargetTileFromCursor();
    this.performTileInteraction(tx, ty, undefined, true);
  }

  private getTileInteractability(tx: number, ty: number) {
    if (!inBoundsWorld(this.world, tx, ty)) {
      return {
        interactable: false,
        restricted: false,
        canEditDoor: false,
        canEditSign: false,
      };
    }
    const idx = tileIndexIn(this.world, tx, ty);
    const fgId = this.world.fg[idx];
    const bgId = this.world.bg[idx];
    const stand = getMarketStandAt(this.world, tx, ty);
    const digichange = getPixobyteDigichangeAt(this.world, tx, ty);
    const isDoor = isDoorBlock(bgId) || isDoorBlock(fgId);
    const isSign = Boolean(CATALOG[fgId]?.key.includes('sign'));
    const hasFurnace = fgId === ITEM_IDS.STONE_FURNACE || bgId === ITEM_IDS.STONE_FURNACE;
    const isMatteragen =
      fgId >= ITEM_IDS.MATTERAGEN_BOTANICAL && fgId <= ITEM_IDS.MATTERAGEN_COSMIC;
    const isSpecialBlock =
      Boolean(stand) ||
      Boolean(digichange) ||
      fgId === ITEM_IDS.WORLD_CORE ||
      fgId === ITEM_IDS.VENDING_MACHINE ||
      hasFurnace ||
      fgId === ITEM_IDS.PIXOBYTE_DIGICHANGE ||
      bgId === ITEM_IDS.PIXOBYTE_DIGICHANGE ||
      fgId === ITEM_IDS.LANDLORD_NPC ||
      fgId === ITEM_IDS.GREENS_VENDOR_NPC ||
      fgId === ITEM_IDS.ATM_MACHINE ||
      fgId === ITEM_IDS.SCENIC_MODULATOR ||
      fgId === ITEM_IDS.DISPLAY_BLOCK ||
      fgId === ITEM_IDS.VAULTBOX ||
      bgId === ITEM_IDS.VAULTBOX ||
      bgId === ITEM_IDS.GUESTBOOK ||
      bgId === ITEM_IDS.FISH_ARCHIVE ||
      isMatteragen;

    const canEditDoor = isDoor
      ? this.world.name === 'NEXUS'
        ? true
        : (!isSystemWorld(this.world.name) &&
            hasEditPermission(this.world, this.localPlayerId, tx, ty, 'build')) ||
          this.adminWorldEdit
      : false;
    const canEditSign = isSign
      ? (!isSystemWorld(this.world.name) &&
          hasEditPermission(this.world, this.localPlayerId, tx, ty, 'interact')) ||
        this.adminWorldEdit
      : false;

    if (isSpecialBlock) {
      return { interactable: true, restricted: false, canEditDoor, canEditSign };
    }
    if (isDoor) {
      return {
        interactable: canEditDoor,
        restricted: !canEditDoor,
        canEditDoor,
        canEditSign: false,
      };
    }
    if (isSign) {
      return {
        interactable: canEditSign,
        restricted: !canEditSign,
        canEditDoor: false,
        canEditSign,
      };
    }
    return { interactable: false, restricted: false, canEditDoor: false, canEditSign: false };
  }

  private isWrenchInteractable(tx: number, ty: number): boolean {
    return this.getTileInteractability(tx, ty).interactable;
  }

  public emitInspectAt(tx: number, ty: number, quiet = false, doorMode: 'use' | 'edit' = 'edit') {
    if (!inBoundsWorld(this.world, tx, ty)) return;
    const idx = tileIndexIn(this.world, tx, ty);
    const key = `${tx},${ty}`;
    const rawFgId = this.world.fg[idx];
    const bgId = this.world.bg[idx];
    const stand = getMarketStandAt(this.world, tx, ty);
    const digichange = getPixobyteDigichangeAt(this.world, tx, ty);
    const isBgVaultbox = rawFgId === ITEM_IDS.AIR && bgId === ITEM_IDS.VAULTBOX;
    const isBgFishArchive = rawFgId === ITEM_IDS.AIR && bgId === ITEM_IDS.FISH_ARCHIVE;
    const isBgGuestbook = rawFgId === ITEM_IDS.AIR && bgId === ITEM_IDS.GUESTBOOK;
    const fgId = stand
      ? stand.itemId
      : digichange
        ? ITEM_IDS.PIXOBYTE_DIGICHANGE
        : isBgVaultbox
          ? ITEM_IDS.VAULTBOX
          : isBgFishArchive
            ? ITEM_IDS.FISH_ARCHIVE
            : isBgGuestbook
              ? ITEM_IDS.GUESTBOOK
              : rawFgId;
    const fgDef = getItemDef(fgId);
    const bgDef = getItemDef(bgId);
    const hasFurnace = fgId === ITEM_IDS.STONE_FURNACE || bgId === ITEM_IDS.STONE_FURNACE;
    const isDoor = isDoorBlock(bgId) || isDoorBlock(fgId);
    const { interactable, canEditDoor, canEditSign } = this.getTileInteractability(tx, ty);
    if (!interactable) return;

    openingFrameTick(6);
    if (!quiet) soundEngine.uiClick();
    this.callbacks.onInspectTile?.({
      tx: stand ? stand.anchorX : digichange ? digichange.anchorX : tx,
      ty: stand ? stand.anchorY : digichange ? digichange.bottomY : ty,
      fgId,
      fgName:
        digichange
          ? 'Pixobyte Digichange'
          : isBgVaultbox
            ? 'Vaultbox'
            : isBgFishArchive
              ? 'Fish Archive'
              : isBgGuestbook
                ? 'Guestbook'
                : fgId === ITEM_IDS.AIR && bgId === ITEM_IDS.STONE_FURNACE
                  ? 'Stone Furnace'
                  : (fgDef?.name ?? 'Air'),
      bgName: bgDef?.name ?? 'Open Sky',
      worldLock: fgId === ITEM_IDS.WORLD_CORE ? this.world.worldLock : null,
      areaLock: getCoveringAreaLock(this.world, tx, ty),
      shareLock: this.world.shareLocks?.[key] ?? null,
      isLandlord: stand?.kind === 'landlord' || fgId === ITEM_IDS.LANDLORD_NPC,
      isGreensVendor: stand?.kind === 'greens_vendor' || fgId === ITEM_IDS.GREENS_VENDOR_NPC,
      isWorldCore: fgId === ITEM_IDS.WORLD_CORE,
      vendingMachine: fgId === ITEM_IDS.VENDING_MACHINE ? (this.world.vendingMachines?.[key] ?? null) : null,
      furnace: hasFurnace ? (this.world.furnaces?.[key] ?? null) : null,
      bfgCollector: null,
      isExchangeTerminal: false,
      isPixobyteDigichange: Boolean(digichange) || fgId === ITEM_IDS.PIXOBYTE_DIGICHANGE || bgId === ITEM_IDS.PIXOBYTE_DIGICHANGE,
      isScenicModulator: fgId === ITEM_IDS.SCENIC_MODULATOR,
      sceneryTheme: this.world.sceneryTheme ?? 'baseline',
      preselectedOrbItemId: isShifterOrbItem(this.selectedItemId) ? this.selectedItemId : null,
      signText: canEditSign && Boolean(CATALOG[fgId]?.key.includes('sign')) ? (this.world.signs?.[key] ?? '') : null,
      matteragenEngine:
        fgId >= ITEM_IDS.MATTERAGEN_BOTANICAL && fgId <= ITEM_IDS.MATTERAGEN_COSMIC
          ? (this.world.matteragenEngines?.[key] ?? null)
          : null,
      atmMachine: fgId === ITEM_IDS.ATM_MACHINE ? (this.world.atmMachines?.[key] ?? null) : null,
      vaultbox: fgId === ITEM_IDS.VAULTBOX || bgId === ITEM_IDS.VAULTBOX ? (this.world.vaultboxes?.[key] ?? null) : null,
      displayBlock:
        fgId === ITEM_IDS.DISPLAY_BLOCK
          ? (this.world.displayBlocks?.[key] ?? {
              x: tx,
              y: ty,
              ownerId: this.world.worldLock?.ownerId ?? '',
              ownerName: this.world.worldLock?.ownerName ?? 'Owner',
              item: null,
            })
          : null,
      guestbook:
        bgId === ITEM_IDS.GUESTBOOK
          ? (this.world.guestbooks?.[key] ?? {
              x: tx,
              y: ty,
              ownerId: this.world.worldLock?.ownerId ?? '',
              ownerName: this.world.worldLock?.ownerName ?? 'Owner',
              title: 'Guestbook',
              entries: [],
            })
          : null,
      fishArchive:
        fgId === ITEM_IDS.FISH_ARCHIVE || bgId === ITEM_IDS.FISH_ARCHIVE
          ? (this.world.fishArchives?.[key] ?? null)
          : null,
      bgId,
      isDoor,
      isNexusDoor: isDoor && this.world.name === 'NEXUS',
      doorMode: isDoor ? (this.world.name === 'NEXUS' ? 'use' : doorMode) : undefined,
      canEditDoor,
      canEditSign,
      doorLink: isDoor ? (this.world.doorLinks?.[key] ?? null) : null,
    });
  }

  private updateActionDirectionToTile(tx: number, ty: number) {
    const shoulderX = this.body.x + PLAYER_WIDTH * 0.5;
    const shoulderY = this.body.y + PLAYER_HEIGHT * 0.42;
    const targetX = tx * TILE_SIZE + TILE_SIZE * 0.5;
    const targetY = ty * TILE_SIZE + TILE_SIZE * 0.5;
    const dx = targetX - shoulderX;
    const dy = targetY - shoulderY;

    if (this.punchStick.active && Math.hypot(this.punchStick.dx, this.punchStick.dy) > 0.12) {
      this.actionAimX = this.punchStick.dx * 60;
      this.actionAimY = this.punchStick.dy * 60;
      if (Math.abs(this.punchStick.dx) > 0.1) {
        this.body.facing = this.punchStick.dx >= 0 ? 1 : -1;
      } else if (Math.abs(dx) > 4) {
        this.body.facing = dx >= 0 ? 1 : -1;
      }
    } else {
      this.actionAimX = dx;
      this.actionAimY = dy;
      if (Math.abs(dx) > 4) {
        this.body.facing = dx >= 0 ? 1 : -1;
      }
    }
    this.actionFacing = this.body.facing;
  }

  private performTileInteraction(
    tx: number,
    ty: number,
    lockedStrokeMode?: 'place' | 'break' | 'plow' | 'interact',
    fromDirectTileTap = true
  ) {
    if (this.portalTransition?.kind === 'leave') return;
    if (this.punchTimer > 0) return;
    if (!inBoundsWorld(this.world, tx, ty)) return;

    if (this.vaultboxPlacementMode) {
      this.punchTimer = 0.22;
      this.mouseDown = false;
      const check = canPlaceWorldCoreVaultbox(this.world, tx, ty);
      if (check.ok) {
        soundEngine.placeBlock(ITEM_IDS.VAULTBOX);
        this.vaultboxPlacementMode = false;
        this.callbacks.onPlaceWorldCoreVaultbox?.(tx, ty);
      } else {
        soundEngine.uiClick();
        this.queuePlayerAnnouncement(check.reason ?? 'Select a highlighted green tile', 'ruby');
      }
      return;
    }

    if (this.fishArchivePlacementMode) {
      this.punchTimer = 0.22;
      this.mouseDown = false;
      const check = canPlaceWorldCoreFishArchive(this.world, tx, ty);
      if (check.ok) {
        soundEngine.placeBlock(ITEM_IDS.FISH_ARCHIVE);
        this.fishArchivePlacementMode = false;
        this.callbacks.onPlaceWorldCoreFishArchive?.(tx, ty);
      } else {
        soundEngine.uiClick();
        this.queuePlayerAnnouncement(check.reason ?? 'Select a highlighted cyan tile', 'ruby');
      }
      return;
    }

    this.updateActionDirectionToTile(tx, ty);
    const playerCtx = {
      id: this.localPlayerId,
      x: this.body.x,
      y: this.body.y,
      adminWorldEdit: this.adminWorldEdit,
    };
    const reach = this.adminWorldEdit
      ? Math.max(12, this.gameConfig.mechanics.reachTiles)
      : this.gameConfig.mechanics.reachTiles;
    const activeItemId = this.getEffectiveInteractItemId();
    const selectedDef = getItemDef(activeItemId);

    if (activeItemId === ITEM_IDS.WRENCH) {
      this.punchTimer = 0.25;
      this.mouseDown = false;
      const access = this.getTileInteractability(tx, ty);
      if (access.interactable) {
        if (!this.adminWorldEdit && !isWithinReach(playerCtx, tx, ty, reach)) {
          this.queuePlayerAnnouncement('Out of reach', 'ruby');
          return;
        }
        this.emitInspectAt(tx, ty, false, 'edit');
      } else if (access.restricted) {
        soundEngine.uiClick();
        this.queuePlayerAnnouncement('Access Restricted', 'ruby');
      }
      return;
    }

    // Tapping Entrance Portal (in player/standard worlds), WorldCore, Furnace, 3x2 Market Stand, or Doorway
    const tileIdx = tileIndexIn(this.world, tx, ty);
    const targetFgId = this.world.fg[tileIdx];
    const targetBgId = this.world.bg[tileIdx];
    const targetHasDoor = isDoorBlock(targetBgId) || isDoorBlock(targetFgId);
    const targetHasFurnace = targetFgId === ITEM_IDS.STONE_FURNACE || targetBgId === ITEM_IDS.STONE_FURNACE;
    const isBreakTool = activeItemId === ITEM_IDS.FIST || selectedDef?.toolKind === 'pickaxe';
    const allowSmartInteract = !lockedStrokeMode || lockedStrokeMode === 'interact';
    if (allowSmartInteract && !(this.adminWorldEdit && isBreakTool)) {
      if (
        Boolean(getEntrancePortalAt(this.world, tx, ty)) &&
        this.world.name !== 'NEXUS' &&
        activeItemId === ITEM_IDS.FIST
      ) {
        this.punchTimer = 0.3;
        this.punchAnimTimer = PUNCH_ANIM_DURATION;
        this.mouseDown = false;
        soundEngine.uiClick();
        this.portalTransition = {
          kind: 'leave',
          progress: 0,
          duration: 0.65,
          startX: this.body.x,
          triggered: false,
        };
        return;
      }
      if (targetHasDoor && this.world.name === 'NEXUS') {
        this.punchTimer = 0.25;
        this.punchAnimTimer = PUNCH_ANIM_DURATION;
        this.mouseDown = false;
        this.emitInspectAt(tx, ty, false, 'use');
        return;
      }
      if (targetHasDoor && this.world.doorLinks?.[`${tx},${ty}`] && activeItemId === ITEM_IDS.FIST) {
        this.punchTimer = 0.25;
        this.punchAnimTimer = PUNCH_ANIM_DURATION;
        this.mouseDown = false;
        soundEngine.uiClick();
        this.callbacks.onUseDoor?.(tx, ty);
        return;
      }
      if (
        targetFgId === ITEM_IDS.WORLD_CORE ||
        targetHasFurnace ||
        (targetFgId === ITEM_IDS.AIR && targetBgId === ITEM_IDS.FISH_ARCHIVE) ||
        (targetFgId === ITEM_IDS.AIR && targetBgId === ITEM_IDS.VAULTBOX) ||
        (targetFgId === ITEM_IDS.DISPLAY_BLOCK && Boolean(this.world.displayBlocks?.[`${tx},${ty}`]?.item)) ||
        Boolean(getMarketStandAt(this.world, tx, ty))
      ) {
        this.punchTimer = 0.25;
        this.mouseDown = false;
        this.emitInspectAt(tx, ty);
        return;
      }
    }

    if (selectedDef?.category === 'consumable') {
      if (isShifterOrbItem(activeItemId)) {
        if (inBoundsWorld(this.world, tx, ty) && this.world.fg[tileIndexIn(this.world, tx, ty)] === ITEM_IDS.SCENIC_MODULATOR) {
          this.punchTimer = 0.25;
          this.mouseDown = false;
          this.emitInspectAt(tx, ty);
          return;
        }
        this.punchTimer = 0.3;
        this.mouseDown = false;
        this.callbacks.onSystemNotice?.('Tap your placed Scenic Modulator block to shift world scenery with this orb.', 'info');
        return;
      }
      this.punchTimer = 0.4;
      soundEngine.uiClick();
      this.callbacks.onUseConsumable?.(activeItemId);
      return;
    }

    if (selectedDef?.toolKind === 'hoe') {
      this.punchTimer = 0.22;
      this.punchAnimTimer = PUNCH_ANIM_DURATION;
      const check = canPlowTile(this.world, playerCtx, tx, ty, reach);
      soundEngine.swingTool(activeItemId);
      if (check.ok) {
        const cx = tx * TILE_SIZE + TILE_SIZE * 0.5;
        const cy = ty * TILE_SIZE + 8;
        this.spawnDust(cx, cy, 8, '#8b5a2b');
        this.spawnSparks(cx, cy, 5, '#fde047');
        this.pushBrushTrail(tx, ty, 'plow');
        this.callbacks.onPlowTile?.(tx, ty, this.adminWorldEdit);
      }
      return;
    }

    if (this.localFishingPhase !== 'IDLE_READY') {
      if (this.localFishingPhase === 'STRIKE_WINDOW' || this.localFishingPhase === 'LAND_READY') {
        this.punchTimer = 0.2;
        this.callbacks.onFishingActionPress?.();
      }
      return;
    }

    const activeRodId = this.getActiveWornFishingRodId();
    if (activeRodId) {
      // Strictly tap a highlighted surface water tile within 2 blocks to cast
      if (!fromDirectTileTap) {
        return;
      }
      const validTargets = this.getFishableSurfaceTargets();
      const hitTarget = validTargets.find((t) => t.tx === tx && t.ty === ty);
      if (!hitTarget) {
        return;
      }
      if (!this.selectedBaitItemId || !isBaitItem(this.selectedBaitItemId)) {
        this.punchTimer = 0.45;
        this.queuePlayerAnnouncement('Equip a Bait / Lure in your Wardrobe Bait slot to cast!', 'ruby');
        return;
      }
      this.punchTimer = 0.45;
      this.body.facing = hitTarget.tx * TILE_SIZE + TILE_SIZE * 0.5 >= this.body.x + PLAYER_WIDTH * 0.5 ? 1 : -1;
      this.callbacks.onCastFishing?.(hitTarget.tx, hitTarget.ty, activeRodId, this.selectedBaitItemId);
      return;
    }

    if (activeItemId === ITEM_IDS.FIST || selectedDef?.toolKind === 'pickaxe') {
      const baseCd = this.gameConfig.mechanics.punchCooldownMs / 1000;
      const toolFactor =
        selectedDef?.toolKind === 'pickaxe'
          ? (selectedDef.toolPower ?? 2) >= 4
            ? 0.72
            : (selectedDef.toolPower ?? 2) >= 3
              ? 0.82
              : 0.90
          : 1;
      const buffFactor = this.getActiveBuffBonusPct('break_speed') > 0 ? 0.75 : 1;
      this.punchTimer = this.adminWorldEdit ? 0.08 : Math.max(0.08, baseCd * toolFactor * buffFactor);
      this.punchAnimTimer = PUNCH_ANIM_DURATION;
      const check = canBreakTile(this.world, playerCtx, tx, ty, reach);
      soundEngine.swingTool(activeItemId);
      if (check.ok) {
        this.pushBrushTrail(tx, ty, 'break');
        this.callbacks.onPunchTile?.(tx, ty, activeItemId, this.adminWorldEdit);
      } else if (allowSmartInteract) {
        const fgId = this.world.fg[tileIndexIn(this.world, tx, ty)];
        const bgId = this.world.bg[tileIndexIn(this.world, tx, ty)];
        if (
          fgId === ITEM_IDS.VENDING_MACHINE ||
          fgId === ITEM_IDS.STONE_FURNACE ||
          fgId === ITEM_IDS.LANDLORD_NPC ||
          fgId === ITEM_IDS.GREENS_VENDOR_NPC ||
          fgId === ITEM_IDS.WORLD_CORE ||
          fgId === ITEM_IDS.DISPLAY_BLOCK ||
          bgId === ITEM_IDS.GUESTBOOK ||
          bgId === ITEM_IDS.FISH_ARCHIVE ||
          targetHasFurnace
        ) {
          this.emitInspectAt(tx, ty);
        }
      }
      return;
    }

    // Placing block / background / seed / lock / fluid / machine
    this.punchTimer = this.adminWorldEdit ? 0.09 : PLACE_COOLDOWN;
    const check = canPlaceTile(this.world, playerCtx, activeItemId, tx, ty, reach);
    if (check.ok) {
      this.placeAnimTimer = PLACE_ANIM_DURATION;
      this.pushBrushTrail(tx, ty, 'place');
      if (check.layer === 'seed') soundEngine.plant();
      else soundEngine.placeBlock(activeItemId);
      this.callbacks.onPlaceTile?.(tx, ty, activeItemId, this.adminWorldEdit);
    }
  }

  private pushBrushTrail(tx: number, ty: number, kind: 'place' | 'break' | 'plow') {
    if (this.brushTrails.length > 28) {
      const oldest = this.brushTrails.shift();
      if (oldest) this.brushTrailPool.release(oldest);
    }
    const entry = this.brushTrailPool.acquire();
    entry.tx = tx;
    entry.ty = ty;
    entry.kind = kind;
    entry.life = 0.2;
    entry.maxLife = 0.2;
    this.brushTrails.push(entry);
  }

  private detectSmartContextAt(tx: number, ty: number): SmartContextAction | null {
    if (!inBoundsWorld(this.world, tx, ty)) return null;
    const idx = tileIndexIn(this.world, tx, ty);
    const fgId = this.world.fg[idx];
    const bgId = this.world.bg[idx];
    const plant = this.world.plants[`${tx},${ty}`];

    if (plant && getPlantGrowthState(plant, Date.now()).stage === 'mature') {
      const seedName = getItemDef(plant.seedId)?.name?.replace(/\s*Seed$/i, '') ?? 'Crop';
      return {
        tx,
        ty,
        label: seedName,
        verb: 'Harvest',
        tone: 'emerald',
        actionKind: 'harvest',
      };
    }

    const portal = getEntrancePortalAt(this.world, tx, ty);
    if (portal && this.world.name !== 'NEXUS') {
      return {
        tx: portal.anchorX,
        ty: portal.topY + 1,
        label: 'Entrance Portal',
        verb: 'Leave World',
        tone: 'cyan',
        actionKind: 'portal',
      };
    }

    if (isDoorBlock(fgId) || isDoorBlock(bgId)) {
      if (this.world.name === 'NEXUS') {
        return { tx, ty, label: 'Realm Portal', verb: 'Enter', tone: 'cyan', actionKind: 'door' };
      }
      const link = this.world.doorLinks?.[`${tx},${ty}`];
      if (link) {
        return {
          tx,
          ty,
          label: link.label || 'Linked Door',
          verb: 'Warp',
          tone: 'cyan',
          actionKind: 'door',
        };
      }
    }

    if (fgId === ITEM_IDS.WORLD_CORE) {
      return { tx, ty, label: 'WorldCore', verb: 'Inspect', tone: 'gold', actionKind: 'inspect' };
    }
    if (fgId === ITEM_IDS.STONE_FURNACE || bgId === ITEM_IDS.STONE_FURNACE) {
      return { tx, ty, label: 'Stone Furnace', verb: 'Smelt', tone: 'gold', actionKind: 'inspect' };
    }
    if (fgId === ITEM_IDS.LANDLORD_NPC) {
      return { tx, ty, label: 'Realm Steward', verb: 'Talk', tone: 'cyan', actionKind: 'inspect' };
    }
    if (fgId === ITEM_IDS.GREENS_VENDOR_NPC) {
      return { tx, ty, label: 'Greens Trader', verb: 'Trade', tone: 'emerald', actionKind: 'inspect' };
    }
    if (getPixobyteDigichangeAt(this.world, tx, ty)) {
      return { tx, ty, label: 'Pixobyte Digichange', verb: 'Open', tone: 'cyan', actionKind: 'inspect' };
    }
    if (fgId === ITEM_IDS.VENDING_MACHINE) {
      return { tx, ty, label: 'Vending Machine', verb: 'Browse', tone: 'cyan', actionKind: 'inspect' };
    }
    if (fgId === ITEM_IDS.ATM_MACHINE) {
      return { tx, ty, label: 'Gem ATM', verb: 'Use', tone: 'gold', actionKind: 'inspect' };
    }
    if (fgId === ITEM_IDS.SCENIC_MODULATOR) {
      return { tx, ty, label: 'Scenic Modulator', verb: 'Shift', tone: 'cyan', actionKind: 'inspect' };
    }
    if (fgId === ITEM_IDS.DISPLAY_BLOCK) {
      return { tx, ty, label: 'Display Block', verb: 'Inspect', tone: 'cyan', actionKind: 'inspect' };
    }
    if (fgId === ITEM_IDS.VAULTBOX || (fgId === ITEM_IDS.AIR && bgId === ITEM_IDS.VAULTBOX)) {
      return { tx, ty, label: 'WorldCore Vaultbox', verb: 'Open', tone: 'gold', actionKind: 'inspect' };
    }
    if (fgId === ITEM_IDS.AIR && bgId === ITEM_IDS.FISH_ARCHIVE) {
      return { tx, ty, label: 'Fish Archive', verb: 'Open', tone: 'cyan', actionKind: 'inspect' };
    }
    if (fgId === ITEM_IDS.AIR && bgId === ITEM_IDS.GUESTBOOK) {
      return { tx, ty, label: 'Guestbook', verb: 'Sign', tone: 'emerald', actionKind: 'inspect' };
    }
    if (getMarketStandAt(this.world, tx, ty)) {
      return { tx, ty, label: 'Market Stand', verb: 'Trade', tone: 'gold', actionKind: 'inspect' };
    }
    if (fgId >= ITEM_IDS.MATTERAGEN_BOTANICAL && fgId <= ITEM_IDS.MATTERAGEN_COSMIC) {
      const eng = this.world.matteragenEngines?.[`${tx},${ty}`];
      return {
        tx,
        ty,
        label: getItemDef(fgId)?.name ?? 'Matteragen',
        verb: eng?.isReady ? 'Collect' : 'Inspect',
        tone: eng?.isReady ? 'emerald' : 'cyan',
        actionKind: 'inspect',
      };
    }
    return null;
  }

  private updateSmartContextAction() {
    if (this.mode !== 'playing' || this.vaultboxPlacementMode || this.fishArchivePlacementMode || this.portalTransition) {
      if (this.currentContextAction !== null) {
        this.currentContextAction = null;
        this.lastContextActionKey = '';
        this.callbacks.onContextActionChange?.(null);
      }
      return;
    }

    const playerCtx = {
      id: this.localPlayerId,
      x: this.body.x,
      y: this.body.y,
      adminWorldEdit: this.adminWorldEdit,
    };
    const reach = this.adminWorldEdit
      ? Math.max(12, this.gameConfig.mechanics.reachTiles)
      : this.gameConfig.mechanics.reachTiles;

    let best: SmartContextAction | null = null;

    // 1. Prioritize hovered tile if within reach
    if (this.mouseInCanvas) {
      const { tx, ty } = this.getTargetTileFromCursor();
      if (this.adminWorldEdit || isWithinReach(playerCtx, tx, ty, reach)) {
        best = this.detectSmartContextAt(tx, ty);
      }
    }

    // 2. Otherwise find the nearest reachable interactable around the player (great for mobile & keyboard)
    if (!best) {
      const pcx = (this.body.x + PLAYER_WIDTH * 0.5) / TILE_SIZE;
      const pcy = (this.body.y + PLAYER_HEIGHT * 0.5) / TILE_SIZE;
      const baseTx = Math.floor(pcx);
      const baseTy = Math.floor(pcy);
      const ww = worldWidth(this.world);
      const wh = worldHeight(this.world);
      const scanR = Math.min(3, Math.ceil(reach));
      let bestDistSq = Infinity;
      for (let dy = -scanR; dy <= scanR; dy++) {
        for (let dx = -scanR; dx <= scanR; dx++) {
          const tx = baseTx + dx;
          const ty = baseTy + dy;
          if (tx < 0 || tx >= ww || ty < 0 || ty >= wh) continue;
          if (!isWithinReach(playerCtx, tx, ty, reach)) continue;
          const cand = this.detectSmartContextAt(tx, ty);
          if (!cand) continue;
          const dSq = (tx + 0.5 - pcx) ** 2 + (ty + 0.5 - pcy) ** 2;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            best = cand;
          }
        }
      }
    }

    const nextKey = best
      ? `${best.tx},${best.ty}|${best.label}|${best.verb}|${best.tone}|${best.actionKind}`
      : '';
    if (nextKey !== this.lastContextActionKey) {
      this.lastContextActionKey = nextKey;
      this.currentContextAction = best;
      this.callbacks.onContextActionChange?.(best);
    }
  }

  public triggerContextAction() {
    const act = this.currentContextAction;
    if (!act || this.mode !== 'playing') return;
    if (act.actionKind === 'portal') {
      soundEngine.uiClick();
      this.portalTransition = {
        kind: 'leave',
        progress: 0,
        duration: 0.65,
        startX: this.body.x,
        triggered: false,
      };
      return;
    }
    if (act.actionKind === 'door') {
      soundEngine.uiClick();
      if (this.world.name === 'NEXUS') {
        this.emitInspectAt(act.tx, act.ty, false, 'use');
      } else {
        this.callbacks.onUseDoor?.(act.tx, act.ty);
      }
      return;
    }
    if (act.actionKind === 'harvest') {
      soundEngine.swingTool(ITEM_IDS.FIST);
      this.punchAnimTimer = PUNCH_ANIM_DURATION;
      this.callbacks.onPunchTile?.(act.tx, act.ty, ITEM_IDS.FIST, this.adminWorldEdit);
      return;
    }
    soundEngine.uiClick();
    this.emitInspectAt(act.tx, act.ty);
  }

  private allocParticle(): Particle {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
    return p;
  }

  private spawnShards(
    x: number,
    y: number,
    count: number,
    primary: string,
    secondary: string,
    accent: string,
    biasX: number
  ) {
    for (let i = 0; i < count; i++) {
      const p = this.allocParticle();
      p.active = true;
      p.shape = 'shard';
      p.x = x + (Math.random() - 0.5) * 16;
      p.y = y + (Math.random() - 0.5) * 16;
      const ang = Math.random() * Math.PI * 2;
      const spd = 55 + Math.random() * 165;
      p.vx = Math.cos(ang) * spd + biasX * (35 + Math.random() * 45);
      p.vy = Math.sin(ang) * spd - 95 - Math.random() * 60;
      p.maxLife = 0.34 + Math.random() * 0.32;
      p.life = p.maxLife;
      p.size = 5 + Math.floor(Math.random() * 5);
      p.endSize = 2;
      p.gravity = 520;
      p.drag = 0.965;
      p.rot = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 18;
      p.color = i % 3 === 0 ? secondary : primary;
      p.accentColor = accent;
    }
  }

  private spawnSparks(x: number, y: number, count: number, color: string) {
    for (let i = 0; i < count; i++) {
      const p = this.allocParticle();
      p.active = true;
      p.shape = 'spark';
      p.x = x + (Math.random() - 0.5) * 12;
      p.y = y + (Math.random() - 0.5) * 12;
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 180;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd - 45;
      p.maxLife = 0.18 + Math.random() * 0.22;
      p.life = p.maxLife;
      p.size = 3 + Math.floor(Math.random() * 3);
      p.endSize = 1;
      p.gravity = 160;
      p.drag = 0.92;
      p.rot = 0;
      p.vRot = 0;
      p.color = color;
      p.accentColor = '#ffffff';
    }
  }

  private spawnDust(x: number, y: number, count: number, color: string) {
    for (let i = 0; i < count; i++) {
      const p = this.allocParticle();
      p.active = true;
      p.shape = 'dust';
      p.x = x + (Math.random() - 0.5) * 18;
      p.y = y + (Math.random() - 0.5) * 8;
      p.vx = (Math.random() - 0.5) * 75;
      p.vy = -18 - Math.random() * 48;
      p.maxLife = 0.28 + Math.random() * 0.22;
      p.life = p.maxLife;
      p.size = 5 + Math.floor(Math.random() * 4);
      p.endSize = 8;
      p.gravity = -18;
      p.drag = 0.9;
      p.rot = 0;
      p.vRot = 0;
      p.color = color;
      p.accentColor = color;
    }
  }

  private spawnRing(x: number, y: number, maxRadius: number, color: string, duration = 0.26) {
    const p = this.allocParticle();
    p.active = true;
    p.shape = 'ring';
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = 0;
    p.maxLife = duration;
    p.life = duration;
    p.size = 6;
    p.endSize = maxRadius;
    p.gravity = 0;
    p.drag = 1;
    p.rot = 0;
    p.vRot = 0;
    p.color = color;
    p.accentColor = '#ffffff';
  }

  private spawnPlus(x: number, y: number, color: string) {
    const p = this.allocParticle();
    p.active = true;
    p.shape = 'plus';
    p.x = x + (Math.random() - 0.5) * 24;
    p.y = y + (Math.random() - 0.5) * 16;
    p.vx = (Math.random() - 0.5) * 14;
    p.vy = -24 - Math.random() * 20;
    p.maxLife = 0.48 + Math.random() * 0.25;
    p.life = p.maxLife;
    p.size = 5;
    p.endSize = 5;
    p.gravity = -10;
    p.drag = 0.97;
    p.rot = 0;
    p.vRot = 0;
    p.color = color;
    p.accentColor = '#ffffff';
  }

  private spawnPopup(x: number, y: number, text: string, color: string) {
    if (this.popups.length >= MAX_POPUPS) {
      const oldest = this.popups.shift();
      if (oldest) this.popupPool.release(oldest);
    }
    const pop = this.popupPool.acquire();
    pop.x = x;
    pop.y = y;
    pop.vy = -34;
    pop.text = text;
    pop.color = color;
    pop.life = 1.05;
    pop.maxLife = 1.05;
    this.popups.push(pop);
  }

  public queuePlayerAnnouncement(
    text: string,
    tone: 'info' | 'gold' | 'emerald' | 'ruby' = 'info'
  ) {
    const clean = text.trim();
    if (!clean) return;

    // Pure gem balance changes are announced exclusively by the smooth HUD balance ticker
    if (
      /^\+?\d[\d,]*\s*(G|GEMS?)\b!*$/i.test(clean) ||
      /^Granted\s+\+\d[\d,]*\s+Gems\.?$/i.test(clean)
    ) {
      return;
    }

    // If an ATM collection notice includes a Core Token transfer, log the Core Token milestone
    // while suppressing the redundant gem-only text announcement
    if (/^Collected\s+\d[\d,]*\s+Gems\s+from\s+ATM\s+Machine!/i.test(clean)) {
      if (/Core\s+Token\s+transferred\s+to\s+WorldCore/i.test(clean)) {
        this.callbacks.onSystemNotice?.('+1 Core Token transferred to WorldCore!', 'gold');
      }
      return;
    }

    // Route all remaining player action / system notices to the Chat System Log tab
    this.playerAnnouncements = [];
    this.callbacks.onSystemNotice?.(clean, tone);
  }

  private snapCameraToPlayer() {
    const viewW = (this.cssWidth || 960) / this.viewScale;
    const viewH = (this.cssHeight || 540) / this.viewScale;
    const wPx = worldWidth(this.world) * TILE_SIZE;
    const hPx = worldHeight(this.world) * TILE_SIZE;
    const targetX = this.body.x + PLAYER_WIDTH * 0.5 - viewW * 0.5;
    const targetY = this.body.y + PLAYER_HEIGHT * 0.5 - viewH * 0.54;
    this.camX = Math.max(0, Math.min(Math.max(0, wPx - viewW), targetX));
    this.camY = Math.max(0, Math.min(Math.max(0, hPx - viewH), targetY));
  }

  private loop = (nowMs: number) => {
    const frameStart = performance.now();
    const rawDt = (nowMs - this.lastFrameMs) / 1000;
    this.lastFrameMs = nowMs;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    this.update(dt, nowMs);
    this.render(nowMs);

    const frameWorkMs = performance.now() - frameStart;
    const isWebDriver = typeof navigator !== 'undefined' && navigator.webdriver;
    if (frameWorkMs > 2 || isWebDriver) {
      this.throttleTimerId = window.setTimeout(() => {
        this.rafId = requestAnimationFrame(this.loop);
      }, isWebDriver ? 110 : 24);
    } else {
      this.rafId = requestAnimationFrame(this.loop);
    }
  };

  private update(dt: number, nowMs: number) {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      const damp = Math.pow(p.drag, dt * 60);
      p.vx *= damp;
      p.vy *= damp;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
    }
    const popDrag = Math.pow(0.95, dt * 60);
    compactActiveList(
      this.popups,
      (pop) => {
        pop.life -= dt;
        if (pop.life <= 0) return false;
        pop.y += pop.vy * dt;
        pop.vy *= popDrag;
        return true;
      },
      this.popupPool
    );
    compactActiveList(this.playerAnnouncements, (ann) => {
      ann.life -= dt;
      return ann.life > 0;
    });
    compactActiveList(
      this.brushTrails,
      (tr) => {
        tr.life -= dt;
        return tr.life > 0;
      },
      this.brushTrailPool
    );
    const wantReachRing =
      this.mode === 'playing' &&
      this.showReachRing &&
      !this.vaultboxPlacementMode &&
      !this.fishArchivePlacementMode &&
      (this.mouseInCanvas || this.mouseDown || this.punchStick.active || this.touchState.punchHeld);
    const targetRingAlpha = wantReachRing ? 1 : 0;
    this.reachRingAlpha += (targetRingAlpha - this.reachRingAlpha) * Math.min(1, dt * 11);
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.4);

    const viewW = this.cssWidth / this.viewScale;
    const viewH = this.cssHeight / this.viewScale;
    const wPx = worldWidth(this.world) * TILE_SIZE;
    const hPx = worldHeight(this.world) * TILE_SIZE;
    const maxCamX = Math.max(0, wPx - viewW);
    const maxCamY = Math.max(0, hPx - viewH);

    if (this.mode === 'title') {
      this.titlePanTime += dt;
      const panCenter = (wPx - viewW) * (0.5 + 0.35 * Math.sin(this.titlePanTime * 0.14));
      this.camX = Math.max(0, Math.min(maxCamX, panCenter));
      this.camY = Math.max(0, Math.min(maxCamY, this.world.spawnY * TILE_SIZE - viewH * 0.62));
      return;
    }

    if (this.mode === 'paused') return;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    this.punchTimer = Math.max(0, this.punchTimer - dt);
    this.punchAnimTimer = Math.max(0, this.punchAnimTimer - dt);
    this.placeAnimTimer = Math.max(0, this.placeAnimTimer - dt);
    this.landAnimTimer = Math.max(0, this.landAnimTimer - dt);

    if (this.portalTransition) {
      this.portalTransition.progress = Math.min(
        1,
        this.portalTransition.progress + dt / Math.max(0.05, this.portalTransition.duration)
      );
      if (this.portalTransition.kind === 'leave') {
        const targetCenterX = this.world.spawnX * TILE_SIZE + (TILE_SIZE - PLAYER_WIDTH) * 0.5;
        const walkPhase = Math.min(1, this.portalTransition.progress / 0.55);
        this.body.x =
          this.portalTransition.startX + (targetCenterX - this.portalTransition.startX) * walkPhase;
        this.body.vx = walkPhase < 1 ? (targetCenterX >= this.portalTransition.startX ? 85 : -85) : 0;
        this.body.vy = 0;
        if (Math.abs(targetCenterX - this.portalTransition.startX) > 3) {
          this.body.facing = targetCenterX >= this.portalTransition.startX ? 1 : -1;
        }
        this.body.walkDistance += Math.abs(this.body.vx) * dt;
        if (this.portalTransition.progress >= 1 && !this.portalTransition.triggered) {
          this.portalTransition.triggered = true;
          this.callbacks.onUseEntrancePortal?.();
        }
      } else if (this.portalTransition.progress >= 1) {
        this.portalTransition = null;
      }
    }

    const isLeavingViaPortal = this.portalTransition?.kind === 'leave';

    if (!isLeavingViaPortal) {
      if (this.punchStick.active && this.punchTimer <= 0) {
        if (Math.abs(this.punchStick.dx) > 0.12) {
          this.body.facing = this.punchStick.dx > 0 ? 1 : -1;
        }
        const { tx, ty } = this.getTargetTileFromJoystick();
        this.performTileInteraction(tx, ty);
      } else if (this.mouseDown && this.punchTimer <= 0) {
        const strokeMode = this.dragStroke.mode;
        if (strokeMode === 'interact') {
          // Single-shot interact stroke; do not drag-spam
        } else if (this.dragStroke.queue.length > 0) {
          const nextTile = this.dragStroke.queue.shift()!;
          this.dragStroke.visited.add(`${nextTile.tx},${nextTile.ty}`);
          this.performTileInteraction(nextTile.tx, nextTile.ty, strokeMode ?? undefined);
        } else {
          const { tx, ty } = this.getTargetTileFromCursor();
          const key = `${tx},${ty}`;
          if (strokeMode === 'break' || !this.dragStroke.visited.has(key)) {
            this.dragStroke.visited.add(key);
            this.performTileInteraction(tx, ty, strokeMode ?? undefined);
          }
        }
      } else if (this.touchState.punchHeld && this.punchTimer <= 0) {
        this.tryInteractFacing();
      }
    }

    this.updateSmartContextAction();

    const rawLeft = this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft') || this.touchState.left;
    const rawRight = this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight') || this.touchState.right;
    const rawDown = this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown') || this.touchState.down;
    const rawJumpHeld =
      this.keysHeld.has('Space') ||
      this.keysHeld.has('KeyW') ||
      this.keysHeld.has('ArrowUp') ||
      this.touchState.jumpHeld;

    // Fishing movement rules:
    // - WAITING: player movement cancels cast early
    // - STRIKE_WINDOW / REELING / LAND_READY: lock character movement in one-handed rod stance facing bobber
    const isFishingLocked =
      this.localFishingPhase === 'STRIKE_WINDOW' ||
      this.localFishingPhase === 'REELING' ||
      this.localFishingPhase === 'LAND_READY';

    if (
      this.localFishingPhase === 'WAITING' &&
      (rawLeft || rawRight || rawJumpHeld || this.jumpJustPressed)
    ) {
      this.callbacks.onFishingEarlyCancel?.();
    }

    const left = !isLeavingViaPortal && !isFishingLocked && rawLeft;
    const right = !isLeavingViaPortal && !isFishingLocked && rawRight;
    const down = !isLeavingViaPortal && !isFishingLocked && rawDown;
    const jumpHeld = !isLeavingViaPortal && !isFishingLocked && rawJumpHeld;

    const speedBonus = this.getActiveBuffBonusPct('move_speed');
    const effMechanics =
      speedBonus > 0
        ? {
            ...this.gameConfig.mechanics,
            moveSpeed: Math.round(this.gameConfig.mechanics.moveSpeed * (1 + speedBonus / 100)),
          }
        : this.gameConfig.mechanics;

    const result = stepPlayerPhysics(
      this.body,
      this.world,
      {
        left,
        right,
        down,
        jumpHeld,
        jumpJustPressed: !isLeavingViaPortal && !isFishingLocked && this.jumpJustPressed,
      },
      dt,
      effMechanics
    );
    this.jumpJustPressed = false;

    if (isFishingLocked) {
      const localCast = this.activeCasts.get(this.localPlayerId);
      if (localCast) {
        this.body.facing =
          localCast.bobberTx * TILE_SIZE + TILE_SIZE * 0.5 >= this.body.x + PLAYER_WIDTH * 0.5
            ? 1
            : -1;
      }
      this.body.vx = 0;
    }

    // Keep player facing direction strictly consistent with any active breaking/placing action
    if (this.punchStick.active) {
      if (Math.abs(this.punchStick.dx) > 0.1) {
        this.actionFacing = this.punchStick.dx >= 0 ? 1 : -1;
      }
      this.body.facing = this.actionFacing;
      this.actionAimX = this.punchStick.dx * 60;
      this.actionAimY = this.punchStick.dy * 60;
    } else if (this.mouseDown) {
      const { tx, ty } = this.getTargetTileFromCursor();
      this.updateActionDirectionToTile(tx, ty);
      this.body.facing = this.actionFacing;
    } else if (this.punchAnimTimer > 0 || this.placeAnimTimer > 0) {
      this.body.facing = this.actionFacing;
    }

    const footTx = Math.max(0, Math.min(worldWidth(this.world) - 1, Math.floor((this.body.x + PLAYER_WIDTH * 0.5) / TILE_SIZE)));
    const footTy = Math.max(0, Math.min(worldHeight(this.world) - 1, Math.floor((this.body.y + PLAYER_HEIGHT + 2) / TILE_SIZE)));
    const bodyTy = Math.max(0, Math.min(worldHeight(this.world) - 1, Math.floor((this.body.y + PLAYER_HEIGHT * 0.7) / TILE_SIZE)));
    const groundFgId = this.world.fg[tileIndexIn(this.world, footTx, footTy)];
    const inFluid = (this.world.fluidLevel?.[tileIndexIn(this.world, footTx, bodyTy)] ?? 0) > 0;

    if (result.bounced) {
      soundEngine.jump(true);
      this.stepDistanceAccum = 0;
      this.landAnimTimer = 0;
      this.spawnDust(this.body.x + PLAYER_WIDTH * 0.5, this.body.y + PLAYER_HEIGHT - 2, 6, '#a8f794');
      this.spawnRing(this.body.x + PLAYER_WIDTH * 0.5, this.body.y + PLAYER_HEIGHT, 24, '#a8f794', 0.24);
    } else if (result.jumped) {
      soundEngine.jump(false);
      this.stepDistanceAccum = 0;
      this.landAnimTimer = 0;
      this.spawnDust(this.body.x + PLAYER_WIDTH * 0.5, this.body.y + PLAYER_HEIGHT - 2, 4, inFluid ? '#7ce2ff' : '#d6c6a8');
    } else if (result.landed) {
      soundEngine.land(groundFgId, inFluid);
      this.stepDistanceAccum = 0;
      this.landAnimTimer = 0.13;
      this.spawnDust(
        this.body.x + PLAYER_WIDTH * 0.5,
        this.body.y + PLAYER_HEIGHT - 2,
        6,
        inFluid ? '#7ce2ff' : '#d6c6a8'
      );
      if (inFluid) {
        this.spawnSparks(this.body.x + PLAYER_WIDTH * 0.5, this.body.y + PLAYER_HEIGHT - 2, 6, '#9ce8ff');
      }
    } else if (this.body.grounded && Math.abs(this.body.vx) > 28) {
      this.stepDistanceAccum += Math.abs(this.body.vx) * dt;
      if (this.stepDistanceAccum >= 34) {
        this.stepDistanceAccum %= 34;
        soundEngine.footstep(groundFgId, inFluid);
        this.spawnDust(
          this.body.x + PLAYER_WIDTH * 0.5 - this.body.facing * 6,
          this.body.y + PLAYER_HEIGHT - 2,
          2,
          inFluid ? '#7ce2ff' : '#d6c6a8'
        );
      }
    } else if (!this.body.grounded || Math.abs(this.body.vx) <= 10) {
      this.stepDistanceAccum = Math.min(this.stepDistanceAccum, 24);
    }

    if (result.hazardHit) {
      soundEngine.hazardHit(result.hazardHit);
      this.spawnSparks(
        this.body.x + PLAYER_WIDTH * 0.5,
        this.body.y + PLAYER_HEIGHT * 0.5,
        14,
        result.hazardHit === 'acid' ? '#62db3c' : '#ff8a6b'
      );
      this.body.x = this.world.spawnX * TILE_SIZE + (TILE_SIZE - PLAYER_WIDTH) * 0.5;
      this.body.y = (this.world.spawnY + 1) * TILE_SIZE - PLAYER_HEIGHT;
      this.body.vx = 0;
      this.body.vy = 0;
      this.shakeTrauma = 0.45;
      this.callbacks.onHazardHit?.(result.hazardHit);
    }

    // NEXUS Open-Sky Void Respawn Boundary
    if (
      this.world.name === 'NEXUS' &&
      this.body.y > Math.min(worldHeight(this.world) - 4, 46) * TILE_SIZE
    ) {
      this.body.x = this.world.spawnX * TILE_SIZE + (TILE_SIZE - PLAYER_WIDTH) * 0.5;
      this.body.y = (this.world.spawnY + 1) * TILE_SIZE - PLAYER_HEIGHT;
      this.body.vx = 0;
      this.body.vy = 0;
      this.spawnRing(
        this.body.x + PLAYER_WIDTH * 0.5,
        this.body.y + PLAYER_HEIGHT * 0.5,
        36,
        '#e879f9',
        0.35
      );
      this.queuePlayerAnnouncement('Returned to NEXUS Deck', 'info');
    }

    const targetCamX = Math.max(0, Math.min(maxCamX, this.body.x + PLAYER_WIDTH * 0.5 - viewW * 0.5));
    const targetCamY = Math.max(0, Math.min(maxCamY, this.body.y + PLAYER_HEIGHT * 0.5 - viewH * 0.54));
    const damp = 1 - Math.exp(-7.5 * dt);
    this.camX += (targetCamX - this.camX) * damp;
    this.camY += (targetCamY - this.camY) * damp;

    const ptx = Math.floor((this.body.x + PLAYER_WIDTH * 0.5) / TILE_SIZE);
    const pty = Math.floor((this.body.y + PLAYER_HEIGHT * 0.5) / TILE_SIZE);
    if (ptx !== this.lastCoordTx || pty !== this.lastCoordTy) {
      this.lastCoordTx = ptx;
      this.lastCoordTy = pty;
      this.callbacks.onCoordsChange?.(ptx, pty);
    }

    const rDamp = 1 - Math.exp(-16 * dt);
    for (const rp of this.remotePlayers.values()) {
      rp.renderX += (rp.x - rp.renderX) * rDamp;
      rp.renderY += (rp.y - rp.renderY) * rDamp;
    }

    // Step active fishing catch pull & water-leap animations + trigger HUD modal morph handoff
    if (this.catchRevealAnims.size > 0) {
      for (const [pid, anim] of this.catchRevealAnims.entries()) {
        anim.elapsedSec += dt;
        anim.trailAccumSec += dt;
        if (anim.elapsedSec < anim.handoffAtSec && anim.trailAccumSec >= 0.045) {
          anim.trailAccumSec = 0;
          const flyT = Math.min(1, anim.elapsedSec / anim.handoffAtSec);
          const easeT = 1 - Math.pow(1 - flyT, 3);
          const fx = anim.startWorldX + (anim.apexWorldX - anim.startWorldX) * easeT;
          const fy =
            anim.startWorldY +
            (anim.apexWorldY - anim.startWorldY) * easeT -
            Math.sin(flyT * Math.PI) * 58;
          this.spawnSparks(fx, fy, 2, flyT > 0.5 ? '#fde047' : '#bae6fd');
        }
        if (!anim.handoffTriggered && anim.elapsedSec >= anim.handoffAtSec) {
          anim.handoffTriggered = true;
          this.spawnRing(anim.apexWorldX, anim.apexWorldY, 32, '#fde047', 0.34);
          this.spawnSparks(anim.apexWorldX, anim.apexWorldY, 8, '#fde047');
          const rect = this.canvas.getBoundingClientRect();
          const screenX = rect.left + (anim.apexWorldX - this.camX) * this.viewScale;
          const screenY = rect.top + (anim.apexWorldY - this.camY) * this.viewScale;
          anim.onHandoff?.(screenX, screenY);
        }
        if (anim.elapsedSec >= anim.durationSec) {
          this.catchRevealAnims.delete(pid);
        }
      }
    }

    // Direct walk-over / body-touch drop collection (no magnetic distance pull)
    const wallNow = Date.now();
    for (const drop of this.drops.values()) {
      if (
        drop.droppedByPlayerId &&
        drop.droppedByPlayerId === this.localPlayerId &&
        drop.pickupUnlockAt &&
        wallNow < drop.pickupUnlockAt
      ) {
        continue;
      }
      const retryAt = this.pickupRetryAt.get(drop.id) ?? 0;
      if (nowMs >= retryAt && isPlayerTouchingDrop(this.body, drop)) {
        this.pickupRetryAt.set(drop.id, nowMs + 1400);
        this.callbacks.onPickupDrop?.(drop.id);
      }
    }

    const elapsedSinceSync = nowMs - this.lastSyncSent;
    if (elapsedSinceSync > 50) {
      const rx = Math.round(this.body.x * 10) / 10;
      const ry = Math.round(this.body.y * 10) / 10;
      const rvx = Math.round(this.body.vx);
      const rvy = Math.round(this.body.vy);
      const punching = this.punchAnimTimer > 0;
      const placing = this.placeAnimTimer > 0;
      const moveSig = `${rx}|${ry}|${rvx}|${rvy}|${this.body.facing}|${this.body.grounded ? 1 : 0}|${punching ? 1 : 0}|${placing ? 1 : 0}`;
      // Skip redundant network packets when completely stationary; send keepalive at most every 2.5s
      if (moveSig !== this.lastSentMoveSig || elapsedSinceSync > 2500) {
        this.lastSyncSent = nowMs;
        this.lastSentMoveSig = moveSig;
        this.callbacks.onMoveSync?.({
          x: rx,
          y: ry,
          vx: rvx,
          vy: rvy,
          facing: this.body.facing,
          grounded: this.body.grounded,
          punching,
          placing,
        });
      }
    }
  }

  private render(nowMs: number) {
    const liveDpr = Math.min(3, Math.max(1, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1));
    if (liveDpr !== this.dpr) {
      this.handleResize();
    }

    const ctx = this.ctx;
    const w = this.cssWidth;
    const h = this.cssHeight;
    const viewScale = this.viewScale;
    const viewW = w / viewScale;
    const viewH = h / viewScale;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    const shakeAmp = this.shakeTrauma * this.shakeTrauma * 6;
    const shakeX = shakeAmp > 0.1 ? (Math.random() * 2 - 1) * shakeAmp : 0;
    const shakeY = shakeAmp > 0.1 ? (Math.random() * 2 - 1) * shakeAmp : 0;

    const snapScale = this.dpr * viewScale;
    const cx = Math.round((this.camX + shakeX) * snapScale) / snapScale;
    const cy = Math.round((this.camY + shakeY) * snapScale) / snapScale;

    const wallNowMs = Date.now();
    this.wrenchIconTargets = [];

    if (this.mode === 'title') {
      this.drawTitleStarryNightBackdrop(ctx, w, h, nowMs);
      return;
    }

    // 1. Custom World Scenery Modulator Theme OR Biome-Aware Sky & Multi-Layer Parallax Backdrop
    const family = this.world.worldFamily ?? 'temperate';
    const customScenery = this.world.sceneryTheme ?? 'baseline';
    if (this.world.name === 'NEXUS') {
      // Custom NEXUS Cosmic Backdrop: Radial Hyperspace Warp Tunnel in Ultraviolet, Magenta & Ice Blue
      const nexusGrad = ctx.createLinearGradient(0, 0, 0, h);
      nexusGrad.addColorStop(0, '#060312');
      nexusGrad.addColorStop(0.5, '#110726');
      nexusGrad.addColorStop(1, '#1b0b38');
      ctx.fillStyle = nexusGrad;
      ctx.fillRect(0, 0, w, h);

      // Standstill screen-centered vanishing point with gentle ambient cosmic drift only
      const vpX = w * 0.5 + Math.sin(nowMs * 0.00025) * 14;
      const vpY = h * 0.42 + Math.cos(nowMs * 0.0002) * 10;
      const maxSpan = Math.hypot(w, h) * 0.66;
      const minDim = Math.min(w, h);

      // Deep ultraviolet & magenta radial singularity glow
      const coreGlow = ctx.createRadialGradient(vpX, vpY, 6, vpX, vpY, maxSpan);
      coreGlow.addColorStop(0, 'rgba(192, 38, 211, 0.24)');
      coreGlow.addColorStop(0.18, 'rgba(139, 92, 246, 0.16)');
      coreGlow.addColorStop(0.46, 'rgba(56, 189, 248, 0.06)');
      coreGlow.addColorStop(1, 'rgba(6, 3, 18, 0)');
      ctx.fillStyle = coreGlow;
      ctx.fillRect(0, 0, w, h);

      // Soft oblique ultraviolet & magenta nebula clouds
      const nebDrift = Math.sin(nowMs * 0.00028) * 26;
      const magCloudX = w * 0.22 + nebDrift;
      const magCloudY = h * 0.24;
      const magNeb = ctx.createRadialGradient(
        magCloudX,
        magCloudY,
        10,
        magCloudX,
        magCloudY,
        Math.max(150, w * 0.28)
      );
      magNeb.addColorStop(0, 'rgba(217, 70, 239, 0.15)');
      magNeb.addColorStop(0.55, 'rgba(126, 34, 206, 0.07)');
      magNeb.addColorStop(1, 'rgba(17, 7, 38, 0)');
      ctx.fillStyle = magNeb;
      ctx.fillRect(0, 0, w, h);

      const iceCloudX = w * 0.78 - nebDrift;
      const iceCloudY = h * 0.72;
      const iceNeb = ctx.createRadialGradient(
        iceCloudX,
        iceCloudY,
        10,
        iceCloudX,
        iceCloudY,
        Math.max(150, w * 0.28)
      );
      iceNeb.addColorStop(0, 'rgba(56, 189, 248, 0.11)');
      iceNeb.addColorStop(0.55, 'rgba(109, 40, 217, 0.06)');
      iceNeb.addColorStop(1, 'rgba(17, 7, 38, 0)');
      ctx.fillStyle = iceNeb;
      ctx.fillRect(0, 0, w, h);

      // Subtle expanding concentric warp-tunnel perspective rings
      const timeSec = nowMs * 0.001;
      ctx.save();
      ctx.lineWidth = 1.2;
      for (let ringIdx = 0; ringIdx < 5; ringIdx++) {
        const phase = (timeSec * 0.24 + ringIdx * 0.2) % 1;
        const zRing = 1.0 - phase * 0.92;
        const rx = (minDim * 0.11) / zRing;
        const ry = rx * 0.86;
        if (rx > maxSpan * 1.15) continue;
        const ringAlpha = Math.sin(phase * Math.PI) * 0.11;
        ctx.strokeStyle =
          ringIdx % 2 === 0
            ? `rgba(232, 121, 249, ${ringAlpha.toFixed(3)})`
            : `rgba(56, 189, 248, ${ringAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(vpX, vpY, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Faint twinkling deep-space pinprick stars in the cosmic void
      for (let s = 0; s < 36; s++) {
        const sxStar = (((s * 197 + 43) % 997) / 997) * w;
        const syStar = (((s * 353 + 71) % 991) / 991) * h;
        const twinkle = 0.22 + 0.38 * (0.5 + 0.5 * Math.sin(timeSec * 2.1 + s * 1.7));
        ctx.fillStyle =
          s % 3 === 0
            ? `rgba(186, 230, 253, ${twinkle.toFixed(3)})`
            : s % 3 === 1
              ? `rgba(240, 171, 252, ${(twinkle * 0.9).toFixed(3)})`
              : `rgba(255, 255, 255, ${(twinkle * 0.75).toFixed(3)})`;
        const sz = s % 7 === 0 ? 2 : 1;
        ctx.fillRect(Math.floor(sxStar), Math.floor(syStar), sz, sz);
      }

      // 96 Deterministic Light-Speed Radial Warp Streaks (zero per-frame allocations)
      // Calm core fade keeps foreground NPCs, terminals, and signs crisp and readable.
      const baseProj = minDim * 0.085;
      const calmRadius = minDim * 0.14;
      ctx.lineCap = 'round';
      for (let i = 0; i < 96; i++) {
        const angle = i * 2.399963229728653 + ((i % 7) - 3) * 0.045;
        const speed = 0.24 + (i % 9) * 0.032;
        const phase = (timeSec * speed + (i * 0.61803398875)) % 1;
        const zHead = 1.0 - phase * 0.955; // 1.0 -> 0.045
        const streakDepth = 0.06 + phase * 0.17 + (i % 5) * 0.015;
        const zTail = Math.min(1.06, zHead + streakDepth);

        const rHead = baseProj / zHead;
        const rTail = baseProj / zTail;
        if (rTail > maxSpan * 1.15) continue;

        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const x1 = vpX + cosA * rTail;
        const y1 = vpY + sinA * rTail;
        const x2 = vpX + cosA * rHead;
        const y2 = vpY + sinA * rHead;

        // Smooth fade-in past central deck area so streaks accelerate toward the outer frame
        const radialRamp = Math.max(0, Math.min(1, (rHead - calmRadius * 0.45) / (calmRadius * 1.15)));
        const edgeFade = rHead > maxSpan * 0.92 ? Math.max(0, 1 - (rHead - maxSpan * 0.92) / (maxSpan * 0.25)) : 1;
        const alpha = (0.14 + phase * 0.72) * radialRamp * edgeFade;
        if (alpha <= 0.02) continue;

        const mod = i % 10;
        if (mod < 5) {
          // Crisp Ice Blue (#bae6fd / #38bdf8)
          ctx.strokeStyle =
            mod % 2 === 0
              ? `rgba(186, 230, 253, ${alpha.toFixed(3)})`
              : `rgba(56, 189, 248, ${(alpha * 0.92).toFixed(3)})`;
        } else if (mod < 9) {
          // Vibrant Magenta / Ultraviolet Plasma (#f0abfc / #e879f9)
          ctx.strokeStyle =
            mod % 2 === 0
              ? `rgba(240, 171, 252, ${(alpha * 0.9).toFixed(3)})`
              : `rgba(232, 121, 249, ${(alpha * 0.85).toFixed(3)})`;
        } else {
          // Pure white-hot starlight streak
          ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.95).toFixed(3)})`;
        }

        ctx.lineWidth = phase > 0.72 ? 2.2 : phase > 0.42 ? 1.5 : 1.0;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Crisp glowing leading starlight tip on fast foreground streaks
        if (phase > 0.62 && radialRamp > 0.5) {
          ctx.fillStyle = `rgba(240, 249, 255, ${(alpha * 0.95).toFixed(3)})`;
          ctx.fillRect(Math.round(x2) - 1, Math.round(y2) - 1, 2, 2);
        }
      }
      ctx.restore();
    } else if (customScenery === 'deep_space_station') {
      this.drawDeepSpaceStationBackdrop(ctx, w, h, nowMs);
    } else if (customScenery === 'apocalyptic_asteroid_rain') {
      this.drawApocalypticAsteroidRainBackdrop(ctx, w, h, nowMs);
    } else if (customScenery === 'event_horizon') {
      this.drawEventHorizonBackdrop(ctx, w, h, nowMs);
    } else if (this.world.worldKind === 'mine_shaft' || family === 'cave_blast') {
      const caveGrad = ctx.createLinearGradient(0, 0, 0, h);
      caveGrad.addColorStop(0, '#090d16');
      caveGrad.addColorStop(0.55, '#141d2e');
      caveGrad.addColorStop(1, '#22182b');
      ctx.fillStyle = caveGrad;
      ctx.fillRect(0, 0, w, h);

      // Standstill distant subterranean pillars & glowing crystal veins
      ctx.fillStyle = 'rgba(26, 36, 56, 0.55)';
      for (let i = 0; i < 10; i++) {
        const px = ((i * 220) % (w + 260)) - 40;
        ctx.fillRect(px, 0, 44, h);
        ctx.fillStyle = 'rgba(140, 247, 238, 0.14)';
        ctx.fillRect(px + 18, (i * 83) % Math.max(120, h - 80), 6, 28);
        ctx.fillStyle = 'rgba(26, 36, 56, 0.55)';
      }
    } else if (family === 'arctic_tundra') {
      const arcticGrad = ctx.createLinearGradient(0, 0, 0, h);
      arcticGrad.addColorStop(0, '#0b1d33');
      arcticGrad.addColorStop(0.48, '#1b4468');
      arcticGrad.addColorStop(1, '#79bedb');
      ctx.fillStyle = arcticGrad;
      ctx.fillRect(0, 0, w, h);

      // Shimmering Aurora Borealis ribbons (ambient sky motion only)
      for (let band = 0; band < 3; band++) {
        const ay = 46 + band * 28 + Math.sin(nowMs * 0.0012 + band) * 8;
        ctx.fillStyle = band === 1 ? 'rgba(140, 247, 238, 0.16)' : 'rgba(87, 200, 135, 0.15)';
        ctx.fillRect(0, Math.round(ay), w, 14);
      }

      // Standstill snow-capped alpine peaks
      ctx.fillStyle = 'rgba(42, 78, 112, 0.52)';
      for (let i = 0; i < 12; i++) {
        const mx = i * 195 - 40;
        const my = Math.floor(h * 0.55 + (i % 3) * 22);
        ctx.beginPath();
        ctx.moveTo(mx - 70, h);
        ctx.lineTo(mx + 75, my);
        ctx.lineTo(mx + 220, h);
        ctx.closePath();
        ctx.fill();
      }
    } else if (family === 'desert_blast') {
      const desertGrad = ctx.createLinearGradient(0, 0, 0, h);
      desertGrad.addColorStop(0, '#b84b29');
      desertGrad.addColorStop(0.52, '#e6923a');
      desertGrad.addColorStop(1, '#ffe39f');
      ctx.fillStyle = desertGrad;
      ctx.fillRect(0, 0, w, h);

      // Standstill blazing desert sun with coronal rings
      const sunX = Math.round(w * 0.76);
      const sunY = Math.round(Math.max(58, h * 0.18));
      ctx.fillStyle = 'rgba(255, 244, 184, 0.22)';
      ctx.fillRect(sunX - 42, sunY - 42, 84, 84);
      ctx.fillStyle = '#fff5bd';
      ctx.fillRect(sunX - Math.round(TILE_SIZE * 0.5), sunY - Math.round(TILE_SIZE * 0.5), TILE_SIZE, TILE_SIZE);

      // Standstill layered red-sandstone mesas
      ctx.fillStyle = 'rgba(156, 68, 42, 0.38)';
      for (let i = 0; i < 10; i++) {
        const mx = i * 220 - 30;
        const my = Math.floor(h * 0.62 + (i % 3) * 18);
        ctx.fillRect(mx, my, 150, h - my);
        ctx.fillStyle = 'rgba(224, 126, 69, 0.28)';
        ctx.fillRect(mx + 12, my, 126, 8);
        ctx.fillStyle = 'rgba(156, 68, 42, 0.38)';
      }
    } else {
      ctx.fillStyle = this.skyGradient ?? '#7ec8f2';
      ctx.fillRect(0, 0, w, h);

      // Standstill warm pixel sun with soft coronal glow rings
      const sunX = Math.round(w * 0.78);
      const sunY = Math.round(Math.max(54, h * 0.16));
      ctx.fillStyle = 'rgba(255, 248, 196, 0.18)';
      ctx.fillRect(sunX - 38, sunY - 38, 76, 76);
      ctx.fillStyle = 'rgba(255, 242, 166, 0.35)';
      ctx.fillRect(sunX - 26, sunY - 26, 52, 52);
      ctx.fillStyle = '#fff9d2';
      ctx.fillRect(sunX - 16, sunY - 16, 32, 32);

      // Standstill far misty mountain range
      ctx.fillStyle = 'rgba(58, 112, 156, 0.26)';
      for (let i = 0; i < 12; i++) {
        const mx = i * 220 - 40;
        const my = Math.floor(h * 0.53 + (i % 3) * 20);
        ctx.beginPath();
        ctx.moveTo(mx - 80, h);
        ctx.lineTo(mx + 90, my);
        ctx.lineTo(mx + 260, h);
        ctx.closePath();
        ctx.fill();
      }

      // Standstill mid-ground ridged mountains
      for (let i = 0; i < 12; i++) {
        const mx = i * 190 - 30;
        const my = Math.floor(h * 0.63 + ((i + 1) % 3) * 18);
        ctx.fillStyle = 'rgba(42, 88, 128, 0.34)';
        ctx.beginPath();
        ctx.moveTo(mx - 60, h);
        ctx.lineTo(mx + 80, my);
        ctx.lineTo(mx + 220, h);
        ctx.closePath();
        ctx.fill();
      }

      // 3-tone sculpted pixel clouds (ambient gentle sky drift only, fixed against player movement)
      for (let i = 0; i < 8; i++) {
        const cloudX = Math.floor(((i * 250 + nowMs * 0.008) % (w + 320)) - 150);
        const cloudY = Math.floor(84 + (i % 3) * 44);
        ctx.fillStyle = 'rgba(182, 214, 240, 0.65)';
        ctx.fillRect(cloudX + 4, cloudY + 14, 96, 8);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
        ctx.fillRect(cloudX, cloudY, 96, 16);
        ctx.fillRect(cloudX + 18, cloudY - 12, 58, 14);
        ctx.fillRect(cloudX + 32, cloudY - 18, 30, 8);
        ctx.fillStyle = 'rgba(255, 253, 235, 0.95)';
        ctx.fillRect(cloudX + 18, cloudY - 12, 58, 3);
      }
    }

    // Upscaled crisp nearest-neighbor world pass
    ctx.save();
    ctx.scale(viewScale, viewScale);
    ctx.imageSmoothingEnabled = false;

    // 3. Dirty-chunk terrain cache (16×16 tiles per offscreen canvas, atlas-backed)
    const minVisibleTx = Math.max(0, Math.floor(cx / TILE_SIZE));
    const maxVisibleTx = Math.min(worldWidth(this.world) - 1, Math.ceil((cx + viewW) / TILE_SIZE));
    const minVisibleTy = Math.max(0, Math.floor(cy / TILE_SIZE));
    const maxVisibleTy = Math.min(worldHeight(this.world) - 1, Math.ceil((cy + viewH) / TILE_SIZE));
    this.terrainChunks.renderVisibleChunks(
      ctx,
      worldWidth(this.world),
      worldHeight(this.world),
      minVisibleTx,
      maxVisibleTx,
      minVisibleTy,
      maxVisibleTy,
      cx,
      cy,
      (chunkCtx, tx, ty, localX, localY) => {
        this.paintTileToContext(chunkCtx, tx, ty, localX, localY);
      }
    );

    // 3a. Share Locks retired

    // 3b. Water & Acid fluid blocks render on the frontmost world layer (after players) so players pass behind translucent water
    const ww = worldWidth(this.world);
    const wh = worldHeight(this.world);
    const tx0 = Math.max(0, Math.floor(cx / TILE_SIZE));
    const tx1 = Math.min(ww - 1, Math.ceil((cx + viewW) / TILE_SIZE));
    const ty0 = Math.max(0, Math.floor(cy / TILE_SIZE));
    const ty1 = Math.min(wh - 1, Math.ceil((cy + viewH) / TILE_SIZE));

    // 3c. Per-tile impact hit flash / squash & placement spring-pop animations
    for (const [key, anim] of this.tileAnims.entries()) {
      const elapsed = nowMs - anim.startedAt;
      if (elapsed >= anim.durationMs) {
        this.tileAnims.delete(key);
        continue;
      }
      const t = Math.max(0, Math.min(1, elapsed / anim.durationMs));
      const [atxStr, atyStr] = key.split(',');
      const sx = Number(atxStr) * TILE_SIZE - cx;
      const sy = Number(atyStr) * TILE_SIZE - cy;
      if (sx + TILE_SIZE < 0 || sy + TILE_SIZE < 0 || sx > viewW || sy > viewH) continue;

      const animSprite = isEnhancedGeneratorItem(anim.itemId)
        ? (getEnhancedGeneratorCanvas(anim.itemId, 240) ?? getTileSprite(anim.itemId))
        : getTileSprite(anim.itemId);
      const useHighDpiAnim = isEnhancedGeneratorItem(anim.itemId);

      if (anim.kind === 'hit') {
        const recoil = Math.sin(t * Math.PI) * 3.5;
        const dx = anim.dirX * recoil;
        const dy = anim.dirY * recoil * 0.6;
        const flashAlpha = (1 - t) * 0.42;
        ctx.save();
        if (useHighDpiAnim) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
        }
        ctx.translate(sx + dx, sy + dy);
        ctx.drawImage(animSprite, 0, 0, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha})`;
        ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
        ctx.restore();
      } else {
        // Elastic pop from 1.24 -> 0.96 -> 1.0
        const spring = 1 + Math.sin(t * Math.PI) * (1 - t) * 0.28;
        const flashAlpha = (1 - t) * 0.35;
        ctx.save();
        if (useHighDpiAnim) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
        }
        ctx.translate(sx + TILE_SIZE * 0.5, sy + TILE_SIZE * 0.5);
        ctx.scale(spring, 2 - spring * 0.95);
        ctx.drawImage(animSprite, -TILE_SIZE * 0.5, -TILE_SIZE * 0.5, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = `rgba(255, 250, 224, ${flashAlpha})`;
        ctx.fillRect(-TILE_SIZE * 0.5, -TILE_SIZE * 0.5, TILE_SIZE, TILE_SIZE);
        ctx.restore();
      }
    }

    // 4. Dynamic planted trees, machine status cues, vending machine stock & damage cracks
    for (const key in this.world.plants) {
      const plant = this.world.plants[key];
      const sx = plant.x * TILE_SIZE - cx;
      const sy = plant.y * TILE_SIZE - cy;
      if (sx >= -TILE_SIZE && sx <= viewW && sy >= -TILE_SIZE && sy <= viewH) {
        this.drawPlantedTree(ctx, plant, sx, sy, nowMs, wallNowMs);
        if (wallNowMs >= plant.maturityAt && Math.random() < 0.03) {
          this.spawnPlus(plant.x * TILE_SIZE + TILE_SIZE * 0.5, plant.y * TILE_SIZE + 12, '#b8f58c');
        }
      }
    }

    if (this.world.furnaces) {
      for (const f of Object.values(this.world.furnaces)) {
        const sx = f.x * TILE_SIZE - cx;
        const sy = f.y * TILE_SIZE - cy;
        if (sx >= -TILE_SIZE && sx <= viewW && sy >= -TILE_SIZE && sy <= viewH) {
          if (f.recipeId || f.readyOutputItemId > 0) {
            const pulse = 0.55 + 0.35 * Math.sin(nowMs * 0.01);
            ctx.fillStyle = f.readyOutputItemId > 0
              ? `rgba(130, 224, 104, ${pulse})`
              : `rgba(255, 138, 48, ${pulse})`;
            ctx.fillRect(sx + 16, sy + 24, 16, 12);
          }
        }
      }
    }

    if (this.world.bfgCollectors) {
      for (const bfg of Object.values(this.world.bfgCollectors)) {
        if (!bfg.active) continue;
        const sx = bfg.x * TILE_SIZE - cx;
        const sy = bfg.y * TILE_SIZE - cy;
        if (sx >= -TILE_SIZE && sx <= viewW && sy >= -TILE_SIZE && sy <= viewH) {
          const pulse = 0.5 + 0.35 * Math.sin(nowMs * 0.008);
          ctx.fillStyle = `rgba(56, 232, 216, ${pulse})`;
          ctx.fillRect(sx + 18, sy + 12, 12, 12);
        }
      }
    }

    if (this.world.vendingMachines) {
      for (const key in this.world.vendingMachines) {
        const vm = this.world.vendingMachines[key];
        if (vm.stockItemId > 0 && vm.stockQty > 0) {
          const sx = vm.x * TILE_SIZE - cx;
          const sy = vm.y * TILE_SIZE - cy;
          if (sx >= -TILE_SIZE && sx <= viewW && sy >= -TILE_SIZE && sy <= viewH) {
            ctx.drawImage(getTileSprite(vm.stockItemId), sx + 10, sy + 9, 18, 18);
          }
        }
      }
    }

    for (const [key, crack] of this.cracks.entries()) {
      if (nowMs >= crack.expiresAt) {
        this.cracks.delete(key);
        continue;
      }
      const [txStr, tyStr] = key.split(',');
      let sx = Number(txStr) * TILE_SIZE - cx;
      let sy = Number(tyStr) * TILE_SIZE - cy;
      const anim = this.tileAnims.get(key);
      if (anim && anim.kind === 'hit') {
        const t = Math.min(1, (nowMs - anim.startedAt) / anim.durationMs);
        const kick = Math.sin(t * Math.PI) * 2.2;
        sx += anim.dirX * kick;
        sy += anim.dirY * kick;
      }
      const stage = Math.max(
        1,
        Math.min(CRACK_STAGE_COUNT, Math.ceil((crack.hits / Math.max(1, crack.maxHits)) * CRACK_STAGE_COUNT))
      );
      ctx.drawImage(getCrackOverlay(stage), sx, sy, TILE_SIZE, TILE_SIZE);
    }

    // 5. Collectible Drops (+20% upscaled floating appearance)
    for (const drop of this.drops.values()) {
      const bob = Math.sin(nowMs * 0.0055 + drop.x * 0.35 + drop.y * 0.2) * 2.8;
      if (drop.isGem) {
        const qty = drop.qty || 1;
        const gemSpec = getGemTierSpec(qty);
        const sz = gemSpec.size;
        const { darkColor, baseColor, lightColor, sparkColor } = gemSpec;

        const half = Math.floor(sz / 2);
        const gx = Math.floor(drop.x - cx - half);
        const gy = Math.floor(drop.y - cy - half + bob);

        // Ground shadow
        ctx.fillStyle = 'rgba(4, 8, 14, 0.40)';
        ctx.fillRect(gx + 1, Math.floor(drop.y - cy + half), sz - 2, 2);

        // Gem silhouette (brilliant octagon/diamond cut)
        ctx.fillStyle = '#090d16';
        ctx.fillRect(gx + 2, gy, sz - 4, sz);
        ctx.fillRect(gx, gy + 2, sz, sz - 4);
        ctx.fillRect(gx + 1, gy + 1, sz - 2, sz - 2);

        // Deep facet shadows (left & bottom)
        ctx.fillStyle = darkColor;
        ctx.fillRect(gx + 1, gy + 2, Math.max(2, Math.floor(sz * 0.28)), sz - 4);
        ctx.fillRect(gx + 2, gy + sz - 2, sz - 4, Math.max(2, Math.floor(sz * 0.28)));

        // Mid base color facets
        ctx.fillStyle = baseColor;
        ctx.fillRect(
          gx + Math.floor(sz * 0.28),
          gy + 1,
          Math.max(2, sz - Math.floor(sz * 0.28) - 2),
          sz - 2
        );

        // Brilliant crown highlight (top right)
        ctx.fillStyle = lightColor;
        ctx.fillRect(
          gx + Math.floor(sz * 0.35),
          gy + 1,
          Math.max(2, Math.floor(sz * 0.42)),
          Math.max(2, Math.floor(sz * 0.42))
        );

        // Sparkling glint (animated)
        const glintPhase = Math.sin(nowMs * 0.008 + drop.x * 1.5) > 0.2;
        if (glintPhase) {
          ctx.fillStyle = sparkColor;
          ctx.fillRect(gx + Math.floor(sz * 0.42), gy + 1, 2, 2);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(gx + Math.floor(sz * 0.45), gy + 1, 1, 1);
        }
      } else {
        const dropDef = getItemDef(drop.itemId);
        const isSolidFullBlock =
          (dropDef?.category === 'foreground' || dropDef?.category === 'background') &&
          !dropDef?.transparent;

        if (!isSolidFullBlock) {
          // Non-block / non-background / hollow-background items: +20% (24 -> 29px), fishes scale across 5 visual size states
          const iconSize = isFishItem(drop.itemId)
            ? Math.max(16, Math.round(30 * getFishVisualScale(drop.fishSizeTier)))
            : 29;
          const dx = Math.floor(drop.x - cx - iconSize * 0.5);
          const dy = Math.floor(drop.y - cy - iconSize * 0.5 + bob);
          ctx.fillStyle = 'rgba(6, 12, 20, 0.30)';
          ctx.fillRect(dx + 3, Math.floor(drop.y - cy + 12), Math.max(8, iconSize - 6), 3);

          ctx.drawImage(getTileSprite(drop.itemId), dx, dy, iconSize, iconSize);

          if (drop.qty > 1) {
            const label = drop.qty > 999 ? '999+' : String(drop.qty);
            ctx.font = COSMIC_CANVAS_FONTS.mono(8, 700);
            const badgeW = Math.max(12, Math.ceil(ctx.measureText(label).width) + 4);
            const badgeX = dx + iconSize - badgeW + 2;
            const badgeY = dy + iconSize - 9;
            ctx.fillStyle = '#0d1520';
            ctx.fillRect(badgeX - 1, badgeY - 1, badgeW + 2, 10);
            ctx.fillStyle = '#e8f2fa';
            ctx.fillRect(badgeX, badgeY, badgeW, 8);
            ctx.fillStyle = '#142233';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, badgeX + badgeW / 2, badgeY + 4);
            ctx.textAlign = 'start';
            ctx.textBaseline = 'alphabetic';
          }
        } else {
          // Solid full-tile foreground/background blocks: +20% crisp 24x24 block drop
          const blockSize = 24;
          const dx = Math.floor(drop.x - cx - blockSize * 0.5);
          const dy = Math.floor(drop.y - cy - blockSize * 0.5 + bob);
          ctx.fillStyle = 'rgba(6, 12, 20, 0.35)';
          ctx.fillRect(dx + 2, Math.floor(drop.y - cy + 11), blockSize - 4, 3);

          ctx.fillStyle = '#090d16';
          ctx.fillRect(dx, dy, blockSize, blockSize);
          ctx.drawImage(getTileSprite(drop.itemId), dx + 1, dy + 1, blockSize - 2, blockSize - 2);

          if (drop.qty > 1) {
            const label = drop.qty > 999 ? '999+' : String(drop.qty);
            ctx.font = COSMIC_CANVAS_FONTS.mono(8, 700);
            const badgeW = Math.max(12, Math.ceil(ctx.measureText(label).width) + 4);
            const badgeX = dx + blockSize - badgeW + 2;
            const badgeY = dy + blockSize - 9;
            ctx.fillStyle = '#0d1520';
            ctx.fillRect(badgeX - 1, badgeY - 1, badgeW + 2, 10);
            ctx.fillStyle = '#e8f2fa';
            ctx.fillRect(badgeX, badgeY, badgeW, 8);
            ctx.fillStyle = '#142233';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, badgeX + badgeW / 2, badgeY + 4);
            ctx.textAlign = 'start';
            ctx.textBaseline = 'alphabetic';
          }
        }
      }
    }

    const queuedEntityTags: Array<{ name: string; screenX: number; screenY: number }> = [];
    const queuedPlayerTags: Array<{
      playerId: string;
      name: string;
      role: 'player' | 'admin';
      access: 'owner' | 'shared' | 'guest';
      screenX: number;
      screenY: number;
      isRemote: boolean;
      worldDistSq: number;
    }> = [];

    // 5b. 3×2 Market Stands (Landlord Steward & Fresh Greens Vendor), 1×2 Pixobyte Digichange Background Terminals & WorldCore in-world presence cues
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = Math.max(0, tx0 - 1); tx <= Math.min(ww - 1, tx1 + 1); tx++) {
        const tileIdx = ty * ww + tx;
        const fgId = this.world.fg[tileIdx];
        const bgId = this.world.bg[tileIdx];

        if (
          bgId === ITEM_IDS.PIXOBYTE_DIGICHANGE &&
          (ty + 1 >= wh || this.world.bg[(ty + 1) * ww + tx] !== ITEM_IDS.PIXOBYTE_DIGICHANGE)
        ) {
          const termSprite = getPixobyteDigichangeSprite();
          const termX = tx * TILE_SIZE - cx;
          const termY = (ty - 1) * TILE_SIZE - cy;
          const termW = TILE_SIZE;
          const termH = TILE_SIZE * 2;
          ctx.drawImage(termSprite, termX, termY, termW, termH);

          const termPulse = 0.32 + Math.sin(nowMs * 0.005 + tx) * 0.14;
          ctx.strokeStyle = `rgba(45, 212, 191, ${termPulse})`;
          ctx.lineWidth = 2;
          ctx.strokeRect(termX + 2, termY + 1, termW - 4, termH - 2);

          queuedEntityTags.push({
            name: 'PIXOBYTE DIGICHANGE · BYTOMERGE (WRENCH)',
            screenX: (termX + termW * 0.5) * viewScale,
            screenY: (termY - 4) * viewScale,
          });
        }

        if (fgId === ITEM_IDS.LANDLORD_NPC || fgId === ITEM_IDS.GREENS_VENDOR_NPC) {
          const isLandlord = fgId === ITEM_IDS.LANDLORD_NPC;
          const standSprite = getMarketStandSprite(isLandlord ? 'landlord' : 'greens_vendor');
          const standX = (tx - 1) * TILE_SIZE - cx;
          const standY = (ty - 1) * TILE_SIZE - cy;
          const standW = TILE_SIZE * 3;
          const standH = TILE_SIZE * 2;
          ctx.drawImage(standSprite, standX, standY, standW, standH);
          if (
            !isLandlord &&
            this.digibitsCoinImg &&
            this.digibitsCoinImg.complete &&
            this.digibitsCoinImg.naturalWidth > 0
          ) {
            ctx.drawImage(
              this.digibitsCoinImg,
              Math.round(standX + standW * 0.5 - 11),
              Math.round(standY + standH * 0.78 - 11),
              22,
              22
            );
          }

          const glowPulse = 0.26 + Math.sin(nowMs * 0.004 + tx) * 0.12;
          ctx.strokeStyle = isLandlord
            ? `rgba(255, 225, 140, ${glowPulse})`
            : `rgba(110, 231, 183, ${glowPulse})`;
          ctx.lineWidth = 2;
          ctx.strokeRect(standX - 1, standY - 1, standW + 2, standH + 2);

          queuedEntityTags.push({
            name: isLandlord
              ? 'LANDLORD · REALM STEWARD'
              : 'FRESH GREENS VENDOR · CROPS & DIGIBITS',
            screenX: (standX + standW * 0.5) * viewScale,
            screenY: (standY - 4) * viewScale,
          });
        }
      }
    }
    if (this.world.worldLock && this.world.worldLock.lockItemId === ITEM_IDS.WORLD_CORE) {
      const wcx = this.world.worldLock.x;
      const wcy = this.world.worldLock.y;
      const csx = wcx * TILE_SIZE - cx;
      const csy = wcy * TILE_SIZE - cy;
      const pulse = 0.35 + Math.sin(nowMs * 0.005) * 0.18;
      ctx.strokeStyle = `rgba(244, 196, 95, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(csx - 1, csy - 1, TILE_SIZE + 2, TILE_SIZE + 2);
      queuedEntityTags.push({
        name: `WORLD CORE · LV.${this.world.worldLevel ?? 1} (TAP)`,
        screenX: (csx + TILE_SIZE * 0.5) * viewScale,
        screenY: (csy - 2) * viewScale,
      });
    }

    // 5c. Custom High-DPI Matteragen Engine Generators (Tiers I–V, IDs 551..555)
    // Rendered directly in the live HiDPI world pass from their 240x240 aspect-locked canvases
    // so they bypass 60x60 chunk-cache quantization and stay razor-sharp at every zoom level.
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const fgId = this.world.fg[ty * ww + tx];
        if (!isEnhancedGeneratorItem(fgId)) continue;
        if (this.tileAnims.has(`${tx},${ty}`)) continue;
        const genSprite = getEnhancedGeneratorCanvas(fgId, 240) ?? getTileSprite(fgId);
        ctx.drawImage(genSprite, tx * TILE_SIZE - cx, ty * TILE_SIZE - cy, TILE_SIZE, TILE_SIZE);
      }
    }
    ctx.restore();

    // Matteragen Engine in-world status & readiness cues
    // Glows are confined cleanly inside the open central crystal chamber so the
    // enhanced generator artwork and Roman numeral crest (I..V) stay crisp.
    if (this.world.matteragenEngines) {
      for (const engine of Object.values(this.world.matteragenEngines)) {
        const esx = engine.x * TILE_SIZE - cx;
        const esy = engine.y * TILE_SIZE - cy;
        if (esx + TILE_SIZE < 0 || esx > viewW || esy + TILE_SIZE < 0 || esy > viewH) continue;

        const corePulse = 0.4 + 0.3 * Math.sin(nowMs * 0.006 + engine.x * 2 + engine.y);
        const chamberX = esx + 19;
        const chamberY = esy + 23;
        const chamberW = TILE_SIZE - 38;
        const chamberH = 17;
        if (engine.isReady) {
          if (Math.random() < 0.05) {
            this.spawnPlus(engine.x * TILE_SIZE + TILE_SIZE * 0.5, engine.y * TILE_SIZE + 8, '#6ee7b7');
          }
          ctx.fillStyle = `rgba(52, 211, 153, ${corePulse * 0.65})`;
          ctx.fillRect(chamberX, chamberY, chamberW, chamberH);
          ctx.strokeStyle = 'rgba(110, 231, 183, 0.85)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(esx + 1, esy + 1, TILE_SIZE - 2, TILE_SIZE - 2);

          const bounce = Math.sin(nowMs * 0.007) * 3;
          ctx.font = COSMIC_CANVAS_FONTS.display(9, 700);
          const text = 'PUNCH TO COLLECT!';
          const tw = ctx.measureText(text).width;
          const bx = Math.round(esx + TILE_SIZE / 2 - tw / 2 - 5);
          const by = Math.round(esy - 13 + bounce);
          ctx.fillStyle = '#064e3b';
          ctx.fillRect(bx - 1, by - 1, tw + 10, 15);
          ctx.fillStyle = '#10b981';
          ctx.fillRect(bx, by, tw + 8, 13);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(text, bx + 4, by + 10);
        } else {
          ctx.fillStyle = `rgba(56, 189, 248, ${corePulse * 0.35})`;
          ctx.fillRect(chamberX + 2, chamberY + 2, chamberW - 4, chamberH - 4);

          ctx.font = COSMIC_CANVAS_FONTS.mono(8, 700);
          const lvlText = `LV.${engine.level || 1}`;
          const ltw = ctx.measureText(lvlText).width;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
          ctx.fillRect(esx + 2, esy + TILE_SIZE - 13, ltw + 6, 11);
          ctx.fillStyle = '#38bdf8';
          ctx.fillText(lvlText, esx + 5, esy + TILE_SIZE - 5);
        }
      }
    }

    // 5d. ATM Machine & Vaultbox in-world cues
    if (this.world.atmMachines) {
      for (const atm of Object.values(this.world.atmMachines)) {
        const asx = atm.x * TILE_SIZE - cx;
        const asy = atm.y * TILE_SIZE - cy;
        if (asx + TILE_SIZE < 0 || asx > viewW || asy + TILE_SIZE < 0 || asy > viewH) continue;

        const ledPulse = 0.45 + 0.35 * Math.sin(nowMs * 0.007 + atm.x * 1.7);
        if (atm.isReady) {
          if (Math.random() < 0.06) {
            this.spawnPlus(atm.x * TILE_SIZE + TILE_SIZE * 0.5, atm.y * TILE_SIZE + 8, '#fde047');
          }
          ctx.strokeStyle = `rgba(253, 224, 71, ${0.55 + ledPulse * 0.4})`;
          ctx.lineWidth = 2;
          ctx.strokeRect(asx + 1, asy + 1, TILE_SIZE - 2, TILE_SIZE - 2);

          const bounce = Math.sin(nowMs * 0.0075) * 3;
          ctx.font = COSMIC_CANVAS_FONTS.display(9, 700);
          const text = `PUNCH: +${atm.storedGems} G!`;
          const tw = ctx.measureText(text).width;
          const bx = Math.round(asx + TILE_SIZE / 2 - tw / 2 - 5);
          const by = Math.round(asy - 14 + bounce);
          ctx.fillStyle = '#422006';
          ctx.fillRect(bx - 1, by - 1, tw + 10, 15);
          ctx.fillStyle = '#eab308';
          ctx.fillRect(bx, by, tw + 8, 13);
          ctx.fillStyle = '#fefce8';
          ctx.fillText(text, bx + 4, by + 10);
        }
      }
    }

    if (this.world.vaultboxes) {
      for (const vb of Object.values(this.world.vaultboxes)) {
        const vsx = vb.x * TILE_SIZE - cx;
        const vsy = vb.y * TILE_SIZE - cy;
        if (vsx + TILE_SIZE < 0 || vsx > viewW || vsy + TILE_SIZE < 0 || vsy > viewH) continue;
        const used = vb.slots.filter(Boolean).length;
        if (used > 0) {
          ctx.font = COSMIC_CANVAS_FONTS.mono(8, 700);
          const tag = `${used}/${VAULTBOX_SLOT_COUNT}`;
          const tw = ctx.measureText(tag).width;
          ctx.fillStyle = 'rgba(9, 14, 23, 0.86)';
          ctx.fillRect(vsx + 2, vsy + 2, tw + 6, 11);
          ctx.fillStyle = '#fde047';
          ctx.fillText(tag, vsx + 5, vsy + 10);
        }
      }
    }

    if (this.world.displayBlocks) {
      for (const db of Object.values(this.world.displayBlocks)) {
        const idx = tileIndexIn(this.world, db.x, db.y);
        if (this.world.fg[idx] !== ITEM_IDS.DISPLAY_BLOCK) continue;
        const dsx = db.x * TILE_SIZE - cx;
        const dsy = db.y * TILE_SIZE - cy;
        if (dsx + TILE_SIZE < 0 || dsx > viewW || dsy + TILE_SIZE < 0 || dsy > viewH) continue;
        if (db.item) {
          const sprite = getTileSprite(db.item.itemId);
          if (sprite) {
            const pad = Math.round(TILE_SIZE * 0.19);
            const innerSize = TILE_SIZE - pad * 2;
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(sprite, dsx + pad, dsy + pad, innerSize, innerSize);
            // Subtle glass front specular glint over displayed item
            ctx.fillStyle = 'rgba(224, 242, 254, 0.18)';
            ctx.fillRect(dsx + 6, dsy + 6, 3, TILE_SIZE - 14);
            ctx.fillRect(dsx + 9, dsy + 6, 12, 2);
            ctx.restore();
          }
        }
      }
    }

    if (this.world.guestbooks) {
      for (const gb of Object.values(this.world.guestbooks)) {
        const idx = tileIndexIn(this.world, gb.x, gb.y);
        if (this.world.bg[idx] !== ITEM_IDS.GUESTBOOK) continue;
        const gsx = gb.x * TILE_SIZE - cx;
        const gsy = gb.y * TILE_SIZE - cy;
        if (gsx + TILE_SIZE < 0 || gsx > viewW || gsy + TILE_SIZE < 0 || gsy > viewH) continue;
        const count = gb.entries?.length ?? 0;
        if (count > 0) {
          ctx.font = COSMIC_CANVAS_FONTS.mono(8, 700);
          const tag = `${count}`;
          const tw = ctx.measureText(tag).width;
          ctx.fillStyle = 'rgba(14, 18, 30, 0.88)';
          ctx.fillRect(gsx + TILE_SIZE - tw - 8, gsy + TILE_SIZE - 13, tw + 6, 11);
          ctx.fillStyle = '#fef08a';
          ctx.fillText(tag, gsx + TILE_SIZE - tw - 5, gsy + TILE_SIZE - 5);
        }
      }
    }

    if (this.world.fishArchives) {
      for (const fa of Object.values(this.world.fishArchives)) {
        const idx = tileIndexIn(this.world, fa.x, fa.y);
        if (this.world.bg[idx] !== ITEM_IDS.FISH_ARCHIVE) continue;
        const fsx = fa.x * TILE_SIZE - cx;
        const fsy = fa.y * TILE_SIZE - cy;
        if (fsx + TILE_SIZE < 0 || fsx > viewW || fsy + TILE_SIZE < 0 || fsy > viewH) continue;
        const total = fa.fishes?.length ?? 0;
        ctx.font = COSMIC_CANVAS_FONTS.mono(8, 700);
        const tag = `${total}`;
        const tw = ctx.measureText(tag).width;
        ctx.fillStyle = 'rgba(7, 16, 30, 0.88)';
        ctx.fillRect(fsx + 2, fsy + 2, tw + 6, 11);
        ctx.fillStyle = '#67e8f9';
        ctx.fillText(tag, fsx + 5, fsy + 10);
      }
    }

    // 5e. 1x2 Entrance Portal back vortex (behind players)
    const activePortal = getEntrancePortalAt(this.world, this.world.spawnX, this.world.spawnY);
    if (activePortal) {
      this.drawEntrancePortalEntity(ctx, activePortal.anchorX, activePortal.topY, cx, cy, nowMs, 'back');
    }

    // 6. Remote players
    for (const rp of this.remotePlayers.values()) {
      ctx.fillStyle = 'rgba(6, 12, 20, 0.34)';
      ctx.fillRect(Math.round(rp.renderX - cx + 6), Math.round(rp.renderY - cy + PLAYER_HEIGHT - 3), PLAYER_WIDTH - 12, 5);
      const rpCast = this.activeCasts.get(rp.id);
      const rpReveal = this.catchRevealAnims.get(rp.id);
      const rpYankActive = Boolean(rpReveal && rpReveal.elapsedSec < 0.56);
      const rpFishState: 'none' | 'hold' | 'reel' | 'yank' = rpYankActive
        ? 'yank'
        : rpCast
          ? rpCast.biting
            ? 'reel'
            : 'hold'
          : 'none';
      const topY = this.drawCharacter(
        ctx,
        rp.renderX - cx,
        rp.renderY - cy,
        rp.facing,
        rp.vx,
        rp.vy,
        rp.grounded,
        rp.punching,
        Boolean(rp.placing),
        rp.shirtColor,
        nowMs * 0.014,
        nowMs,
        rp.punching ? ((nowMs % 320) / 320) : 0,
        rp.equipped,
        'punch',
        false,
        rpFishState,
        0.5,
        undefined,
        undefined,
        rpReveal ? Math.min(1, rpReveal.elapsedSec / 0.56) : 0
      );
      const rpCenterX = rp.renderX + PLAYER_WIDTH * 0.5;
      const rpCenterY = rp.renderY + PLAYER_HEIGHT * 0.5;
      const lCenterX = this.body.x + PLAYER_WIDTH * 0.5;
      const lCenterY = this.body.y + PLAYER_HEIGHT * 0.5;
      queuedPlayerTags.push({
        playerId: rp.id,
        name: rp.name,
        role: rp.role === 'admin' ? 'admin' : 'player',
        access: this.getPlayerWorldAccess(rp.id),
        screenX: (rpCenterX - cx) * viewScale,
        screenY: topY * viewScale,
        isRemote: true,
        worldDistSq: (rpCenterX - lCenterX) ** 2 + (rpCenterY - lCenterY) ** 2,
      });
    }

    // 7. Local player, nearby Sign banner & targeting reticle (3-block reach check)
    const queuedSignBanners: Array<{ text: string; screenX: number; screenY: number }> = [];
    if ((this.mode as string) !== 'title') {
      ctx.fillStyle = 'rgba(6, 12, 20, 0.36)';
      ctx.fillRect(
        Math.round(this.body.x - cx + 6),
        Math.round(this.body.y - cy + PLAYER_HEIGHT - 3),
        PLAYER_WIDTH - 12,
        5
      );
      const punchProgress =
        this.punchAnimTimer > 0
          ? Math.max(0, Math.min(1, 1 - this.punchAnimTimer / PUNCH_ANIM_DURATION))
          : 0;
      const placeProgress =
        this.placeAnimTimer > 0
          ? Math.max(0, Math.min(1, 1 - this.placeAnimTimer / PLACE_ANIM_DURATION))
          : 0;
      const selDef = getItemDef(this.selectedItemId);
      const actionKind: 'punch' | 'mine' =
        selDef?.toolKind === 'pickaxe' || this.selectedItemId === ITEM_IDS.WRENCH ? 'mine' : 'punch';
      const localCast = this.activeCasts.get(this.localPlayerId);
      const localReveal = this.catchRevealAnims.get(this.localPlayerId);
      const localYankActive = Boolean(localReveal && localReveal.elapsedSec < 0.56);
      const localFishState: 'none' | 'hold' | 'reel' | 'yank' = localYankActive
        ? 'yank'
        : localCast
          ? this.localFishingPhase === 'REELING' || this.localFishingPhase === 'LAND_READY' || localCast.biting
            ? 'reel'
            : 'hold'
          : 'none';
      const ptState = this.portalTransition;
      let portalVisualOffsetX = 0;
      let portalVisualScale = 1;
      let portalVisualAlpha = 1;
      if (ptState) {
        if (ptState.kind === 'leave') {
          const env = Math.max(0, Math.min(1, (ptState.progress - 0.35) / 0.65));
          portalVisualScale = 1 - env * 0.28;
          portalVisualAlpha = Math.max(0.08, 1 - env * 0.92);
        } else {
          const emerge = Math.max(0, Math.min(1, (ptState.progress - 0.18) / 0.56));
          const easeOut = 1 - (1 - emerge) * (1 - emerge);
          portalVisualOffsetX = (easeOut - 0.15) * 14 * this.body.facing;
          portalVisualScale = 0.78 + 0.22 * easeOut;
          portalVisualAlpha = Math.min(1, 0.25 + emerge * 0.75);
        }
      }

      ctx.save();
      if (portalVisualAlpha < 0.99 || Math.abs(portalVisualScale - 1) > 0.005) {
        const pCenterX = this.body.x + portalVisualOffsetX - cx + PLAYER_WIDTH * 0.5;
        const pCenterY = this.body.y - cy + PLAYER_HEIGHT * 0.5;
        ctx.globalAlpha = portalVisualAlpha;
        ctx.translate(pCenterX, pCenterY);
        ctx.scale(portalVisualScale, portalVisualScale);
        ctx.translate(-pCenterX, -pCenterY);
      }
      const localTopY = this.drawCharacter(
        ctx,
        this.body.x + portalVisualOffsetX - cx,
        this.body.y - cy,
        this.body.facing,
        this.body.vx,
        this.body.vy,
        this.body.grounded,
        this.punchAnimTimer > 0,
        this.placeAnimTimer > 0,
        this.localShirtColor,
        this.body.walkDistance * 0.165,
        nowMs,
        punchProgress,
        this.localEquipped,
        actionKind,
        this.landAnimTimer > 0,
        localFishState,
        placeProgress,
        this.actionAimX,
        this.actionAimY,
        localReveal ? Math.min(1, localReveal.elapsedSec / 0.56) : 0
      );
      ctx.restore();

      if (activePortal) {
        this.drawEntrancePortalEntity(ctx, activePortal.anchorX, activePortal.topY, cx, cy, nowMs, 'front');
      }

      // 7a. Front-Layer Passable Translucent Water & Acid Blocks (rendered in front of players with 8-neighbor & 4-corner seamless merging)
      const getFluidKindAt = (qtx: number, qty: number): 0 | 1 | 2 => {
        if (qtx < 0 || qtx >= ww || qty < 0 || qty >= wh) return 0;
        const qIdx = qty * ww + qtx;
        const qFg = this.world.fg[qIdx];
        if (qFg === ITEM_IDS.WATER_SOURCE) return 1;
        if (qFg === ITEM_IDS.ACID_SOURCE) return 2;
        const qTyp = this.world.fluidType?.[qIdx] ?? 0;
        const qLvl = this.world.fluidLevel?.[qIdx] ?? 0;
        if (qLvl > 0 && (qTyp === 1 || qTyp === 2)) return qTyp;
        return 0;
      };

      ctx.save();
      for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
          const fTyp = getFluidKindAt(tx, ty);
          if (fTyp === 0) continue;

          const fx = Math.round(tx * TILE_SIZE - cx);
          const fy = Math.round(ty * TILE_SIZE - cy);
          const isAcid = fTyp === 2;

          const joinN = getFluidKindAt(tx, ty - 1) === fTyp;
          const joinS = getFluidKindAt(tx, ty + 1) === fTyp;
          const joinW = getFluidKindAt(tx - 1, ty) === fTyp;
          const joinE = getFluidKindAt(tx + 1, ty) === fTyp;
          const joinNW = getFluidKindAt(tx - 1, ty - 1) === fTyp;
          const joinNE = getFluidKindAt(tx + 1, ty - 1) === fTyp;
          const joinSW = getFluidKindAt(tx - 1, ty + 1) === fTyp;
          const joinSE = getFluidKindAt(tx + 1, ty + 1) === fTyp;

          // Full-tile translucent body fill (zero gap across all 4 edges & all 4 corners when merged)
          ctx.fillStyle = isAcid ? 'rgba(34, 154, 48, 0.50)' : 'rgba(14, 132, 212, 0.48)';
          ctx.fillRect(fx, fy, TILE_SIZE, TILE_SIZE);

          // Subsurface depth tint gradient
          ctx.fillStyle = isAcid ? 'rgba(20, 108, 34, 0.20)' : 'rgba(7, 89, 148, 0.20)';
          ctx.fillRect(fx, fy + (joinN ? 0 : 12), TILE_SIZE, joinN ? TILE_SIZE : TILE_SIZE - 12);

          // Continuous animated internal caustics across merged water volume
          const waveA = Math.round(Math.sin(nowMs * 0.0035 + tx * 0.8 + ty * 0.6) * 5);
          const waveB = Math.round(Math.cos(nowMs * 0.003 - tx * 0.65 + ty * 0.9) * 5);
          ctx.fillStyle = isAcid ? 'rgba(190, 242, 100, 0.24)' : 'rgba(186, 230, 253, 0.24)';
          ctx.fillRect(fx + 8 + waveA, fy + 16, 18, 3);
          ctx.fillRect(fx + 32 + waveB, fy + 38, 16, 3);
          ctx.fillStyle = isAcid ? 'rgba(236, 252, 203, 0.16)' : 'rgba(224, 242, 254, 0.16)';
          ctx.fillRect(fx + 20 - waveB, fy + 27, 14, 2);

          const rimThickness = 3;
          const outlineColor = isAcid ? 'rgba(20, 83, 45, 0.72)' : 'rgba(12, 74, 110, 0.68)';
          const highlightColor = isAcid ? 'rgba(163, 230, 53, 0.68)' : 'rgba(125, 211, 252, 0.68)';
          const crestColor = isAcid ? 'rgba(217, 249, 157, 0.88)' : 'rgba(224, 242, 254, 0.88)';

          // Top exposed surface wave & meniscus foam (only when not connected to fluid above)
          if (!joinN) {
            const surfWave = Math.round(Math.sin(nowMs * 0.0055 + tx * 0.95) * 1.5);
            const crestY = Math.max(0, surfWave);
            ctx.fillStyle = crestColor;
            ctx.fillRect(fx, fy + crestY, TILE_SIZE, 3);
            ctx.fillStyle = highlightColor;
            ctx.fillRect(fx, fy + crestY + 3, TILE_SIZE, 3);
          }

          // Bottom exposed rim
          if (!joinS) {
            ctx.fillStyle = outlineColor;
            ctx.fillRect(fx, fy + TILE_SIZE - rimThickness, TILE_SIZE, rimThickness);
            ctx.fillStyle = highlightColor;
            ctx.fillRect(fx, fy + TILE_SIZE - rimThickness - 1, TILE_SIZE, 1);
          }

          // Left exposed rim
          if (!joinW) {
            ctx.fillStyle = outlineColor;
            ctx.fillRect(fx, fy, rimThickness, TILE_SIZE);
            ctx.fillStyle = highlightColor;
            ctx.fillRect(fx + rimThickness, fy, 1, TILE_SIZE);
          }

          // Right exposed rim
          if (!joinE) {
            ctx.fillStyle = outlineColor;
            ctx.fillRect(fx + TILE_SIZE - rimThickness, fy, rimThickness, TILE_SIZE);
            ctx.fillStyle = highlightColor;
            ctx.fillRect(fx + TILE_SIZE - rimThickness - 1, fy, 1, TILE_SIZE);
          }

          // Inner concave corner accents ONLY when 2 cardinal neighbors are fluid but the diagonal is NOT fluid.
          // When all 4 tiles around a corner are fluid (joinN && joinW && joinNW), NO corner border is drawn,
          // completely eliminating any corner gap at 4-tile intersections.
          if (joinN && joinW && !joinNW) {
            ctx.fillStyle = outlineColor;
            ctx.fillRect(fx, fy, rimThickness, rimThickness);
            ctx.fillStyle = highlightColor;
            ctx.fillRect(fx + rimThickness, fy + rimThickness, 1, 1);
          }
          if (joinN && joinE && !joinNE) {
            ctx.fillStyle = outlineColor;
            ctx.fillRect(fx + TILE_SIZE - rimThickness, fy, rimThickness, rimThickness);
            ctx.fillStyle = highlightColor;
            ctx.fillRect(fx + TILE_SIZE - rimThickness - 1, fy + rimThickness, 1, 1);
          }
          if (joinS && joinW && !joinSW) {
            ctx.fillStyle = outlineColor;
            ctx.fillRect(fx, fy + TILE_SIZE - rimThickness, rimThickness, rimThickness);
            ctx.fillStyle = highlightColor;
            ctx.fillRect(fx + rimThickness, fy + TILE_SIZE - rimThickness - 1, 1, 1);
          }
          if (joinS && joinE && !joinSE) {
            ctx.fillStyle = outlineColor;
            ctx.fillRect(fx + TILE_SIZE - rimThickness, fy + TILE_SIZE - rimThickness, rimThickness, rimThickness);
            ctx.fillStyle = highlightColor;
            ctx.fillRect(fx + TILE_SIZE - rimThickness - 1, fy + TILE_SIZE - rimThickness - 1, 1, 1);
          }
        }
      }
      ctx.restore();

      queuedPlayerTags.push({
        playerId: this.localPlayerId,
        name: this.localPlayerName,
        role: this.localRole,
        access: this.getPlayerWorldAccess(this.localPlayerId),
        screenX: (this.body.x + portalVisualOffsetX - cx + PLAYER_WIDTH * 0.5) * viewScale,
        screenY: localTopY * viewScale,
        isRemote: false,
        worldDistSq: 0,
      });

      // Signboard display:
      // 1) Static pixel-art directional text labels on NEXUS navigational WOODEN_SIGN & Multi-Way Door blocks
      // 2) Full signboard floating banner ONLY when standing directly on the sign block
      if (this.world.signs) {
        const ptx = (this.body.x + PLAYER_WIDTH * 0.5) / TILE_SIZE;
        const pty = (this.body.y + PLAYER_HEIGHT * 0.5) / TILE_SIZE;
        const playerTileX = Math.floor(ptx);
        const playerTileY = Math.floor(pty);
        for (const key in this.world.signs) {
          const text = this.world.signs[key];
          if (!text) continue;
          const [sxStr, syStr] = key.split(',');
          const stx = Number(sxStr);
          const sty = Number(syStr);

          // Static pixel-art text label rendered directly above NEXUS directional signs
          if (
            this.world.name === 'NEXUS' &&
            (text === '← Fresh Greens' ||
              text === 'Realm Steward →' ||
              text === '↑ Trading Loft' ||
              text === '↑ Global Exchange' ||
              text === '↑ Exchange & Digichange')
          ) {
            const sx = stx * TILE_SIZE - cx;
            const sy = sty * TILE_SIZE - cy;
            if (sx + TILE_SIZE >= -60 && sx <= viewW + 60 && sy + TILE_SIZE >= -30 && sy <= viewH + 30) {
              ctx.font = COSMIC_CANVAS_FONTS.mono(8, 700);
              const tw = Math.ceil(ctx.measureText(text).width);
              const pw = tw + 8;
              const ph = 12;
              const px = Math.round(sx + TILE_SIZE * 0.5 - pw * 0.5);
              const py = Math.round(sy - 10);
              ctx.fillStyle = '#15082e';
              ctx.fillRect(px - 1, py - 1, pw + 2, ph + 2);
              ctx.fillStyle = '#2a1154';
              ctx.fillRect(px, py, pw, ph);
              ctx.fillStyle = '#38bdf8';
              ctx.fillRect(px + 1, py + 1, pw - 2, 1);
              ctx.fillStyle = '#f0f9ff';
              ctx.fillText(text, px + 4, py + 9);
            }
          }

          // Sign banner display range: ONLY when standing on the sign block
          if (playerTileX === stx && playerTileY === sty) {
            queuedSignBanners.push({
              text,
              screenX: (stx * TILE_SIZE - cx + TILE_SIZE * 0.5) * viewScale,
              screenY: (sty * TILE_SIZE - cy) * viewScale,
            });
          }
        }
      }

      // NEXUS Multi-Way Navigational Doorway pixel-art cue (Main Deck Core & Upper Terminal Loft)
      if (this.world.name === 'NEXUS') {
        const doorCoords: Array<[number, number]> = [
          [52, 29],
          [50, 23],
        ];
        for (const [dtx, dty] of doorCoords) {
          const idx = dty * ww + dtx;
          if (isDoorBlock(this.world.bg[idx]) || isDoorBlock(this.world.fg[idx])) {
            const dsx = dtx * TILE_SIZE - cx;
            const dsy = dty * TILE_SIZE - cy;
            if (dsx + TILE_SIZE >= 0 && dsx <= viewW && dsy + TILE_SIZE >= 0 && dsy <= viewH) {
              const pulse = 0.5 + 0.28 * Math.sin(nowMs * 0.005 + dtx);
              ctx.strokeStyle = `rgba(232, 121, 249, ${pulse})`;
              ctx.lineWidth = 2;
              ctx.strokeRect(dsx + 2, dsy + 2, TILE_SIZE - 4, TILE_SIZE - 2);
              queuedEntityTags.push({
                name: 'NEXUS GATEWAY (TAP)',
                screenX: (dsx + TILE_SIZE * 0.5) * viewScale,
                screenY: (dsy - 16) * viewScale,
              });
            }
          }
        }
      }

      // Highlighted 2-block surface water tiles with animated pixel-art fish hook icon
      // Shown ONLY when a Fishing Rod is both worn in Hand AND selected in Slot 1 during IDLE_READY.
      if (this.localFishingPhase === 'IDLE_READY' && this.getActiveWornFishingRodId()) {
        const targets = this.getFishableSurfaceTargets();
        const hover = this.mouseInCanvas ? this.getTargetTileFromCursor() : null;
        const hasBait = Boolean(this.selectedBaitItemId && isBaitItem(this.selectedBaitItemId));
        for (const spot of targets) {
          const isHovered = Boolean(hover && hover.tx === spot.tx && hover.ty === spot.ty);
          const txLeft = Math.round(spot.tx * TILE_SIZE - cx);
          const tyTop = Math.round(spot.ty * TILE_SIZE - cy);
          const lx = txLeft + TILE_SIZE * 0.5;
          const phaseOffset = spot.tx * 0.7 + spot.ty * 0.4;
          const bob = Math.sin(nowMs * 0.0058 + phaseOffset) * 2.4;
          const ly = tyTop + 10 + bob;

          ctx.save();
          // Highlighted surface water tile frame
          ctx.fillStyle = hasBait
            ? isHovered
              ? 'rgba(56, 189, 248, 0.28)'
              : 'rgba(52, 211, 153, 0.14)'
            : isHovered
              ? 'rgba(248, 113, 113, 0.24)'
              : 'rgba(248, 113, 113, 0.12)';
          ctx.fillRect(txLeft + 1, tyTop + 1, TILE_SIZE - 2, TILE_SIZE - 2);

          ctx.strokeStyle = hasBait
            ? isHovered
              ? 'rgba(125, 211, 252, 0.98)'
              : 'rgba(52, 211, 153, 0.78)'
            : 'rgba(248, 113, 113, 0.78)';
          ctx.lineWidth = isHovered ? 2 : 1.3;
          ctx.strokeRect(txLeft + 1.5, tyTop + 1.5, TILE_SIZE - 3, TILE_SIZE - 3);

          // Gentle water surface ripple oval
          ctx.strokeStyle = hasBait ? 'rgba(167, 243, 208, 0.75)' : 'rgba(252, 165, 165, 0.65)';
          ctx.lineWidth = 1.1;
          const rippleRx = 7.5 + Math.sin(nowMs * 0.0065 + phaseOffset) * 1.4;
          ctx.beginPath();
          ctx.ellipse(lx, tyTop + TILE_SIZE - 7, rippleRx, 2.6, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Animated metallic pixel-art fish hook icon floating on top of the tile
          const hx = Math.round(lx);
          const hy = Math.round(ly);
          // Dark outline halo for high contrast against sky/water
          ctx.strokeStyle = '#08111f';
          ctx.lineWidth = 4.2;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(hx + 2, hy - 6);
          ctx.lineTo(hx + 2, hy + 4);
          ctx.arc(hx - 1.5, hy + 4, 3.5, 0, Math.PI, false);
          ctx.lineTo(hx - 5, hy + 1.5);
          ctx.stroke();

          // Bright metallic hook body (cyan-silver when ready with bait, rose when missing bait)
          ctx.strokeStyle = hasBait ? (isHovered ? '#e0f2fe' : '#a7f3d0') : '#fca5a5';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(hx + 2, hy - 6);
          ctx.lineTo(hx + 2, hy + 4);
          ctx.arc(hx - 1.5, hy + 4, 3.5, 0, Math.PI, false);
          ctx.lineTo(hx - 5, hy + 1.5);
          ctx.stroke();

          // Hook eyelet ring at top & tiny barb spark
          ctx.fillStyle = '#08111f';
          ctx.beginPath();
          ctx.arc(hx + 2, hy - 7.5, 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = hasBait ? '#38bdf8' : '#f87171';
          ctx.beginPath();
          ctx.arc(hx + 2, hy - 7.5, 1.4, 0, Math.PI * 2);
          ctx.fill();

          // Barb tip highlight
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(hx - 6, hy + 1, 2, 2);

          // Compact depth indicator when hovered so water tiles remain clean
          if (isHovered) {
            const depthText =
              spot.waterDepth > spot.effectiveDepth
                ? `D${spot.effectiveDepth}/${spot.waterDepth}`
                : `D${spot.effectiveDepth}`;
            ctx.font = COSMIC_CANVAS_FONTS.mono(9, 700);
            ctx.textAlign = 'center';
            const tw = ctx.measureText(depthText).width + 8;
            ctx.fillStyle = 'rgba(8, 16, 30, 0.90)';
            ctx.fillRect(Math.round(lx - tw * 0.5), Math.round(tyTop - 15), Math.round(tw), 12);
            ctx.fillStyle = hasBait ? '#7dd3fc' : '#fca5a5';
            ctx.fillText(depthText, Math.round(lx), Math.round(tyTop - 6));
          }
          ctx.restore();
        }
      }

      // Fishing lines + bobbers + water ripples + bold green STRIKE logo
      for (const cast of this.activeCasts.values()) {
        const isLocal = cast.playerId === this.localPlayerId;
        const isReeling = isLocal
          ? this.localFishingPhase === 'REELING' || this.localFishingPhase === 'LAND_READY'
          : Boolean(cast.biting);
        const isStrike = isLocal
          ? this.localFishingPhase === 'STRIKE_WINDOW'
          : Boolean(cast.biting);
        const isFishRun = isLocal && this.localFishingFishRun;

        let rodX = 0;
        let rodY = 0;
        let headX = 0;
        let headY = 0;
        const rodOffX = isReeling ? 21 : 24;
        const rodOffY = isReeling ? 25 : 29;
        if (isLocal) {
          rodX = this.body.x + PLAYER_WIDTH * 0.5 + this.body.facing * rodOffX - cx;
          rodY = this.body.y + rodOffY - cy;
          headX = this.body.x + PLAYER_WIDTH * 0.5 - cx;
          headY = this.body.y - 14 - cy;
        } else {
          const rp = this.remotePlayers.get(cast.playerId);
          if (!rp) continue;
          rodX = rp.renderX + PLAYER_WIDTH * 0.5 + rp.facing * rodOffX - cx;
          rodY = rp.renderY + rodOffY - cy;
          headX = rp.renderX + PLAYER_WIDTH * 0.5 - cx;
          headY = rp.renderY - 14 - cy;
        }

        const bobX = cast.bobberTx * TILE_SIZE + TILE_SIZE * 0.5 - cx;
        const splashWave = isStrike || isReeling ? Math.sin(nowMs * 0.042) * 4.5 : Math.sin(nowMs * 0.007) * 2;
        const bobY = cast.bobberTy * TILE_SIZE + TILE_SIZE * 0.44 + splashWave - cy;

        // Animated water surface ripple rings around bobber
        ctx.save();
        const ripplePeriod = isStrike || isReeling ? 520 : 1400;
        const rippleT = (nowMs % ripplePeriod) / ripplePeriod;
        ctx.strokeStyle = isFishRun
          ? `rgba(251, 191, 36, ${Math.max(0, 0.85 - rippleT * 0.85)})`
          : `rgba(186, 230, 253, ${Math.max(0, 0.65 - rippleT * 0.65)})`;
        ctx.lineWidth = isStrike || isReeling ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.ellipse(bobX, bobY + 4, 6 + rippleT * (isStrike || isReeling ? 18 : 10), 2.5 + rippleT * 4, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Fishing line curve (slack when waiting, taut during reeling, amber pulse on Fish Run)
        ctx.strokeStyle = isFishRun ? '#fbbf24' : isReeling ? '#6ee7b7' : '#e2e8f0';
        ctx.lineWidth = isFishRun ? 2.2 : isReeling ? 1.8 : 1.2;
        ctx.beginPath();
        ctx.moveTo(rodX, rodY);
        const midX = (rodX + bobX) * 0.5;
        const midY = (rodY + bobY) * 0.5 + (isReeling ? 2 : 9);
        ctx.quadraticCurveTo(midX, midY, bobX, bobY);
        ctx.stroke();

        // Bobber floater
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(Math.round(bobX - 5), Math.round(bobY - 5), 10, 10);
        ctx.fillStyle = isStrike ? '#22c55e' : isFishRun ? '#f59e0b' : '#ef4444';
        ctx.fillRect(Math.round(bobX - 3), Math.round(bobY - 3), 6, 4);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(Math.round(bobX - 3), Math.round(bobY + 1), 6, 3);

        // Bold high-visibility green "STRIKE" logo directly above player's head in STRIKE_WINDOW
        if (isStrike) {
          const pulseScale = 1 + Math.sin(nowMs * 0.025) * 0.08;
          ctx.translate(headX, headY - 10);
          ctx.scale(pulseScale, pulseScale);
          ctx.font = COSMIC_CANVAS_FONTS.display(15, 700);
          ctx.textAlign = 'center';
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#052e16';
          ctx.strokeText('STRIKE!', 0, 0);
          ctx.fillStyle = '#4ade80';
          ctx.fillText('STRIKE!', 0, 0);
        }
        ctx.restore();
      }

      // Caught Fish Yank + Parabolic Leap + Glow Morph out of water
      for (const anim of this.catchRevealAnims.values()) {
        const isLocal = anim.playerId === this.localPlayerId;
        const rp = !isLocal ? this.remotePlayers.get(anim.playerId) : null;
        const pX = isLocal ? this.body.x : rp ? rp.renderX : anim.apexWorldX;
        const pY = isLocal ? this.body.y : rp ? rp.renderY : anim.apexWorldY + 24;

        const flyT = Math.min(1, anim.elapsedSec / anim.handoffAtSec);
        const easeT = 1 - Math.pow(1 - flyT, 3);
        const worldX = anim.startWorldX + (anim.apexWorldX - anim.startWorldX) * easeT;
        const arcLift = Math.sin(flyT * Math.PI) * 58;
        const worldY = anim.startWorldY + (anim.apexWorldY - anim.startWorldY) * easeT - arcLift;

        const fishScreenX = worldX - cx;
        const fishScreenY = worldY - cy;

        ctx.save();
        // Snapping fishing line pulled taut back to rod tip during initial yank phase
        if (anim.elapsedSec < 0.34) {
          const lineAlpha = Math.max(0, 1 - anim.elapsedSec / 0.34);
          const rodTipX = pX + PLAYER_WIDTH * 0.5 + anim.facing * 12 - cx;
          const rodTipY = pY - 6 - cy;
          ctx.strokeStyle = `rgba(254, 240, 138, ${lineAlpha * 0.9})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(rodTipX, rodTipY);
          ctx.quadraticCurveTo(
            (rodTipX + fishScreenX) * 0.5,
            (rodTipY + fishScreenY) * 0.5 - 6,
            fishScreenX,
            fishScreenY
          );
          ctx.stroke();
        }

        // Cross-fade into golden-cyan aura during modal morph handoff window
        const postHandoff = anim.elapsedSec > anim.handoffAtSec;
        const fadeOut = postHandoff
          ? Math.max(0, 1 - (anim.elapsedSec - anim.handoffAtSec) / Math.max(0.05, anim.durationSec - anim.handoffAtSec))
          : 1;
        const visualScale = anim.isInstantCatch ? 0.85 : getFishVisualScale(anim.sizeTier);
        const drawSize = 46 * visualScale * (0.85 + 0.35 * easeT) * (postHandoff ? 1 + (1 - fadeOut) * 0.35 : 1);
        const flopAngle =
          flyT < 1
            ? Math.sin(anim.elapsedSec * 22) * 0.28 * (1 - flyT * 0.45) - 0.18 * (1 - flyT)
            : 0;

        // Luminous underwater-to-sky aura behind leaping fish
        ctx.globalAlpha = fadeOut * 0.45;
        ctx.fillStyle = postHandoff ? '#fde047' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(fishScreenX, fishScreenY, drawSize * 0.56, 0, Math.PI * 2);
        ctx.fill();

        // Caught Fish Texture sprite scaled to exact Size Tier
        const fishSprite = getTileSprite(anim.itemId);
        if (fishSprite && fadeOut > 0.02) {
          ctx.globalAlpha = fadeOut;
          ctx.translate(fishScreenX, fishScreenY);
          ctx.rotate(flopAngle);
          if (anim.facing === -1) {
            ctx.scale(-1, 1);
          }
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(fishSprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
        }
        ctx.restore();
      }

      // Directional tool swing slash arc when punching/mining
      if (this.punchAnimTimer > 0) {
        const pt = 1 - Math.max(0, Math.min(1, this.punchAnimTimer / PUNCH_ANIM_DURATION));
        const aimMag = Math.max(1, Math.hypot(this.actionAimX, this.actionAimY));
        const dirX = this.actionAimX / aimMag;
        const dirY = this.actionAimY / aimMag;
        const baseAng = Math.atan2(dirY, dirX);
        const arcCx = this.body.x + PLAYER_WIDTH * 0.5 + dirX * 20 - cx;
        const arcCy = this.body.y + PLAYER_HEIGHT * 0.42 + dirY * 18 - cy;
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - pt) * 0.8);
        ctx.strokeStyle = actionKind === 'mine' ? '#8cf7ee' : '#fef08a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(arcCx, arcCy, 16 + pt * 4, baseAng - 0.85 + pt * 0.35, baseAng + 0.85 + pt * 0.35);
        ctx.stroke();
        ctx.restore();
      }

      // 7b. World Canvas Interaction Suite: Reach Ring, Brush Trails, Smart Interactable Highlight, Ghost Preview & Reticle
      const activeItemId = this.getEffectiveInteractItemId();
      const activeItemDef = getItemDef(activeItemId);
      const playerCtx = {
        id: this.localPlayerId,
        x: this.body.x,
        y: this.body.y,
        adminWorldEdit: this.adminWorldEdit,
      };
      const reach = this.adminWorldEdit
        ? Math.max(12, this.gameConfig.mechanics.reachTiles)
        : this.gameConfig.mechanics.reachTiles;

      const hasAimTarget =
        !this.vaultboxPlacementMode &&
        !this.fishArchivePlacementMode &&
        (this.mouseInCanvas || this.punchStick.active || this.mouseDown);
      const aimTarget = hasAimTarget
        ? this.punchStick.active
          ? this.getTargetTileFromJoystick()
          : this.getTargetTileFromCursor()
        : null;
      renderWorldInteractionOverlay({
        ctx,
        world: this.world,
        cx,
        cy,
        nowMs,
        bodyX: this.body.x,
        bodyY: this.body.y,
        playerCtx,
        reach,
        adminWorldEdit: this.adminWorldEdit,
        vaultboxPlacementMode: this.vaultboxPlacementMode,
        fishArchivePlacementMode: this.fishArchivePlacementMode,
        reachRingAlpha: this.reachRingAlpha,
        showGhostPreview: this.showGhostPreview,
        activeItemId,
        activeItemDef,
        brushTrails: this.brushTrails,
        currentContextAction: this.currentContextAction,
        aimTarget,
        cracks: this.cracks,
      });

      // Highlight all reachable interactable tiles when Wrench mode is active
      if (activeItemId === ITEM_IDS.WRENCH) {
        const pcx = Math.floor((this.body.x + PLAYER_WIDTH * 0.5) / TILE_SIZE);
        const pcy = Math.floor((this.body.y + PLAYER_HEIGHT * 0.5) / TILE_SIZE);
        const radiusTiles = Math.ceil(reach) + 1;
        const xStart = Math.max(0, pcx - radiusTiles);
        const xEnd = Math.min(ww - 1, pcx + radiusTiles);
        const yStart = Math.max(0, pcy - radiusTiles);
        const yEnd = Math.min(wh - 1, pcy + radiusTiles);
        const pulse = 0.72 + Math.sin(nowMs * 0.008) * 0.22;

        ctx.save();
        for (let hy = yStart; hy <= yEnd; hy++) {
          for (let hx = xStart; hx <= xEnd; hx++) {
            if (!this.adminWorldEdit && !isWithinReach(playerCtx, hx, hy, reach)) continue;
            const access = this.getTileInteractability(hx, hy);
            if (!access.interactable) continue;
            const rx = hx * TILE_SIZE - cx;
            const ry = hy * TILE_SIZE - cy;
            ctx.fillStyle = access.restricted
              ? COSMIC_AETHER_CANVAS.coralSoft
              : `rgba(56, 189, 248, ${0.15 * pulse})`;
            ctx.fillRect(rx + 2, ry + 2, TILE_SIZE - 4, TILE_SIZE - 4);
            ctx.strokeStyle = access.restricted
              ? COSMIC_AETHER_CANVAS.coral
              : `rgba(56, 189, 248, ${0.9 * pulse})`;
            ctx.lineWidth = 2;
            ctx.strokeRect(rx + 1.5, ry + 1.5, TILE_SIZE - 3, TILE_SIZE - 3);
          }
        }
        ctx.restore();
      }

      if (this.vaultboxPlacementMode && this.world.worldLock) {
        const coreX = this.world.worldLock.x;
        const coreY = this.world.worldLock.y;
        const pulse = 0.65 + Math.sin(nowMs * 0.008) * 0.25;
        ctx.save();
        for (
          let hy = Math.max(0, coreY - VAULTBOX_PLACEMENT_RADIUS);
          hy <= Math.min(wh - 1, coreY + VAULTBOX_PLACEMENT_RADIUS);
          hy++
        ) {
          for (
            let hx = Math.max(0, coreX - VAULTBOX_PLACEMENT_RADIUS);
            hx <= Math.min(ww - 1, coreX + VAULTBOX_PLACEMENT_RADIUS);
            hx++
          ) {
            if (!canPlaceWorldCoreVaultbox(this.world, hx, hy).ok) continue;
            const rx = hx * TILE_SIZE - cx;
            const ry = hy * TILE_SIZE - cy;
            ctx.fillStyle = `rgba(34, 197, 94, ${0.22 * pulse})`;
            ctx.fillRect(rx + 2, ry + 2, TILE_SIZE - 4, TILE_SIZE - 4);
            ctx.strokeStyle = `rgba(74, 222, 128, ${0.95 * pulse})`;
            ctx.lineWidth = 2;
            ctx.strokeRect(rx + 1.5, ry + 1.5, TILE_SIZE - 3, TILE_SIZE - 3);
          }
        }
        ctx.restore();
      }

      if (this.fishArchivePlacementMode && this.world.worldLock) {
        const coreX = this.world.worldLock.x;
        const coreY = this.world.worldLock.y;
        const pulse = 0.65 + Math.sin(nowMs * 0.008) * 0.25;
        ctx.save();
        for (
          let hy = Math.max(0, coreY - FISH_ARCHIVE_PLACEMENT_RADIUS);
          hy <= Math.min(wh - 1, coreY + FISH_ARCHIVE_PLACEMENT_RADIUS);
          hy++
        ) {
          for (
            let hx = Math.max(0, coreX - FISH_ARCHIVE_PLACEMENT_RADIUS);
            hx <= Math.min(ww - 1, coreX + FISH_ARCHIVE_PLACEMENT_RADIUS);
            hx++
          ) {
            if (!canPlaceWorldCoreFishArchive(this.world, hx, hy).ok) continue;
            const rx = hx * TILE_SIZE - cx;
            const ry = hy * TILE_SIZE - cy;
            ctx.fillStyle = `rgba(34, 211, 238, ${0.22 * pulse})`;
            ctx.fillRect(rx + 2, ry + 2, TILE_SIZE - 4, TILE_SIZE - 4);
            ctx.strokeStyle = `rgba(103, 232, 249, ${0.95 * pulse})`;
            ctx.lineWidth = 2;
            ctx.strokeRect(rx + 1.5, ry + 1.5, TILE_SIZE - 3, TILE_SIZE - 3);
          }
        }
        ctx.restore();
      }
    }

    // 8. Pooled multi-shape VFX particles & floating world popups
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      const t = 1 - Math.max(0, Math.min(1, p.life / p.maxLife));
      const alpha = Math.max(0, 1 - t);
      const pxScreen = p.x - cx;
      const pyScreen = p.y - cy;

      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.shape === 'ring') {
        const radius = p.size + (p.endSize - p.size) * (1 - (1 - t) * (1 - t));
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.2, 3 * (1 - t));
        ctx.beginPath();
        ctx.arc(pxScreen, pyScreen, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'shard') {
        const curSize = Math.max(2, p.size + (p.endSize - p.size) * t);
        const half = curSize * 0.5;
        ctx.translate(pxScreen, pyScreen);
        ctx.rotate(p.rot);
        ctx.fillStyle = '#0d1520';
        ctx.fillRect(-half - 1, -half - 1, curSize + 2, curSize + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(-half, -half, curSize, curSize);
        ctx.fillStyle = p.accentColor;
        ctx.fillRect(-half, -half, Math.max(1, curSize * 0.45), Math.max(1, curSize * 0.45));
      } else if (p.shape === 'plus') {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.floor(pxScreen - 1), Math.floor(pyScreen - 3), 2, 6);
        ctx.fillRect(Math.floor(pxScreen - 3), Math.floor(pyScreen - 1), 6, 2);
      } else if (p.shape === 'dust') {
        const curSize = p.size + (p.endSize - p.size) * t;
        ctx.globalAlpha = alpha * 0.65;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.floor(pxScreen - curSize * 0.5), Math.floor(pyScreen - curSize * 0.5), curSize, curSize);
      } else {
        // spark
        const curSize = Math.max(1.5, p.size * (1 - t * 0.5));
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.floor(pxScreen - curSize * 0.5), Math.floor(pyScreen - curSize * 0.5), curSize, curSize);
        ctx.fillStyle = p.accentColor;
        ctx.fillRect(Math.floor(pxScreen), Math.floor(pyScreen), 1.5, 1.5);
      }
      ctx.restore();
    }

    // Floating combat/gem/harvest world popups
    if (this.popups.length > 0) {
      ctx.save();
      ctx.font = COSMIC_CANVAS_FONTS.display(11, 700);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const pop of this.popups) {
        const alpha = Math.max(0, Math.min(1, pop.life / (pop.maxLife * 0.55)));
        const sx = Math.round(pop.x - cx);
        const sy = Math.round(pop.y - cy);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#090e17';
        ctx.fillText(pop.text, sx + 1, sy + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, sx, sy);
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // 9. Crisp HiDPI screen-space nameplates, player title pills, wrench inspect icons & sign banners
    if (queuedEntityTags.length > 0 || queuedPlayerTags.length > 0 || queuedSignBanners.length > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      for (const np of queuedEntityTags) {
        const nameplate = this.getNameplateCanvas(np.name);
        const nw = nameplate.width / 2;
        const nh = nameplate.height / 2;
        const tagX = Math.round(np.screenX - nw * 0.5);
        const tagY = Math.round(np.screenY - nh - 6);
        ctx.drawImage(nameplate, tagX, tagY, nw, nh);
      }

      const nearbyDistSqMax = (TILE_SIZE * 8.5) ** 2;
      const nameplateZoomScale = viewScale / DEFAULT_VIEW_SCALE;
      for (const pt of queuedPlayerTags) {
        const { canvas: tagCanvas, iconCssHeight } =
          this.getPlayerTitleCanvas(pt.name, pt.role === 'admin', pt.access);
        const cw = Math.round((tagCanvas.width / 2) * nameplateZoomScale);
        const ch = Math.round((tagCanvas.height / 2) * nameplateZoomScale);
        const tagX = Math.round(pt.screenX - cw * 0.5);
        const tagY = Math.round(pt.screenY - ch - 5 * nameplateZoomScale);
        ctx.drawImage(tagCanvas, tagX, tagY, cw, ch);

        let topAnchorY = tagY - Math.round(4 * nameplateZoomScale);
        if (!pt.isRemote) {
          const ptx = Math.floor((this.body.x + PLAYER_WIDTH * 0.5) / TILE_SIZE);
          const pty = Math.floor((this.body.y + PLAYER_HEIGHT * 0.5) / TILE_SIZE);
          const feetTy = Math.floor((this.body.y + PLAYER_HEIGHT - 4) / TILE_SIZE);
          const standingPlant =
            this.world.plants[`${ptx},${pty}`] ?? this.world.plants[`${ptx},${feetTy}`];
          if (standingPlant) {
            this.drawSeedProgressPopup(ctx, standingPlant, pt.screenX, topAnchorY, w);
            topAnchorY -= 34;
          }
          const standingEngine =
            this.world.matteragenEngines?.[`${ptx},${pty}`] ??
            this.world.matteragenEngines?.[`${ptx},${feetTy}`];
          if (standingEngine) {
            this.drawGeneratorProgressPopup(ctx, standingEngine, pt.screenX, topAnchorY, w);
            topAnchorY -= 34;
          }
          const standingAtm =
            this.world.atmMachines?.[`${ptx},${pty}`] ??
            this.world.atmMachines?.[`${ptx},${feetTy}`];
          if (standingAtm) {
            this.drawAtmProgressPopup(ctx, standingAtm, pt.screenX, topAnchorY, w);
            topAnchorY -= 34;
          }
          if (this.playerAnnouncements.length > 0) {
            this.drawPlayerAnnouncements(ctx, pt.screenX, topAnchorY, w);
            topAnchorY -= this.playerAnnouncements.length * 23;
          }
        }

        const chatBubble = this.chatBubbles.get(pt.playerId);
        if (chatBubble) {
          if (wallNowMs >= chatBubble.expiresAt) {
            this.chatBubbles.delete(pt.playerId);
          } else {
            const usedH = this.drawPlayerSpeechCloud(
              ctx,
              chatBubble.text,
              chatBubble.startedAt,
              chatBubble.expiresAt,
              wallNowMs,
              pt.screenX,
              topAnchorY,
              w
            );
            topAnchorY -= usedH + 6;
          }
        }

        if (this.typingPlayers.has(pt.playerId)) {
          this.drawPlayerTypingIndicator(ctx, nowMs, pt.screenX, topAnchorY, w);
        }

        if (
          pt.isRemote &&
          this.selectedItemId === ITEM_IDS.WRENCH &&
          pt.worldDistSq <= nearbyDistSqMax
        ) {
          const wSize = Math.max(14, Math.round(iconCssHeight * nameplateZoomScale));
          const wx = Math.round(tagX + cw + 4 * nameplateZoomScale);
          const wy = tagY;
          this.drawWrenchBadge(ctx, wx, wy, wSize);
          this.wrenchIconTargets.push({
            playerId: pt.playerId,
            x: wx,
            y: wy,
            w: wSize,
            h: wSize,
          });
        }
      }

      for (const sb of queuedSignBanners) {
        const banner = this.getSignBannerCanvas(sb.text);
        const bw = banner.width / 2;
        const bh = banner.height / 2;
        const rawBx = Math.round(sb.screenX - bw * 0.5);
        const bx = Math.max(8, Math.min(Math.max(8, w - bw - 8), rawBx));
        const by = Math.max(8, Math.round(sb.screenY - bh - 8));
        ctx.drawImage(banner, bx, by, bw, bh);
      }
      ctx.restore();
    }
  }

  private getPlayerWorldAccess(playerId: string): 'owner' | 'shared' | 'guest' {
    if (this.world.worldLock?.ownerId === playerId) return 'owner';
    if (this.world.worldLock?.editors?.includes(playerId)) return 'shared';
    for (const lock of Object.values(this.world.shareLocks ?? {})) {
      if (lock.access?.[playerId]) return 'shared';
    }
    return 'guest';
  }

  private drawWrenchBadge(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
    ctx.save();
    ctx.fillStyle = COSMIC_AETHER_CANVAS.hullTop;
    ctx.strokeStyle = COSMIC_AETHER_CANVAS.cyan;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2 - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp compact wrench icon
    const s = size * 0.28;
    const cx = x + size / 2;
    const cy = y + size / 2;
    ctx.strokeStyle = COSMIC_AETHER_CANVAS.textPrimary;
    ctx.lineWidth = Math.max(2, size * 0.14);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - s, cy + s);
    ctx.lineTo(cx + s * 0.55, cy - s * 0.55);
    ctx.stroke();
    ctx.fillStyle = COSMIC_AETHER_CANVAS.cyan;
    ctx.fillRect(Math.round(cx + s * 0.25), Math.round(cy - s * 0.95), Math.max(3, Math.round(s * 0.8)), Math.max(3, Math.round(s * 0.8)));
    ctx.restore();
  }

  private drawPlantedTree(
    ctx: CanvasRenderingContext2D,
    plant: PlantedTree,
    sx: number,
    sy: number,
    animNowMs: number,
    wallNowMs = Date.now()
  ) {
    const def = getItemDef(plant.seedId);
    const { stage } = getPlantGrowthState(plant, wallNowMs);
    const leafColor = def?.colorPrimary ?? '#4ea84e';
    const shadeLeaf = def?.colorSecondary ?? '#286b35';
    const highlight = def?.colorAccent ?? '#b8f58c';

    const scale = TILE_SIZE / 48;
    const sway = Math.round(Math.sin(animNowMs * 0.0025 + plant.x * 0.7) * (stage === 'mature' ? 2 : 1));
    const growthScale = stage === 'planted' ? 0.08 : stage === 'sprout' ? 0.28 : stage === 'young' ? 0.52 : stage === 'developing' ? 0.78 : 1;

    // Soil-sown Crop Seeds grow as distinct multi-stage vegetable/fruit crop beds
    if (isCropSeed(plant.seedId)) {
      const moundW = Math.round(36 * scale);
      const moundX = sx + Math.round((TILE_SIZE - moundW) / 2);
      ctx.fillStyle = '#151b26';
      ctx.fillRect(moundX - 1, sy + TILE_SIZE - Math.round(9 * scale), moundW + 2, Math.round(9 * scale));
      ctx.fillStyle = '#5c381c';
      ctx.fillRect(moundX, sy + TILE_SIZE - Math.round(8 * scale), moundW, Math.round(7 * scale));

      if (stage === 'planted') {
        const seedSize = Math.round(16 * scale);
        ctx.drawImage(
          getTileSprite(plant.seedId),
          Math.round(sx + (TILE_SIZE - seedSize) * 0.5),
          sy + TILE_SIZE - Math.round(16 * scale),
          seedSize,
          seedSize
        );
        return;
      }

      if (stage === 'sprout') {
        const stemX = sx + Math.round(22 * scale) + sway;
        const stemY = sy + TILE_SIZE - Math.round(18 * scale);
        ctx.fillStyle = '#151b26';
        ctx.fillRect(stemX - 1, stemY - 1, Math.round(6 * scale), Math.round(11 * scale));
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(stemX, stemY, Math.round(4 * scale), Math.round(9 * scale));
        ctx.fillStyle = '#86efac';
        ctx.fillRect(stemX - Math.round(4 * scale), stemY, Math.round(4 * scale), Math.round(3 * scale));
        ctx.fillRect(stemX + Math.round(4 * scale), stemY + 1, Math.round(4 * scale), Math.round(3 * scale));
        return;
      }

      const bushW = Math.round((14 + growthScale * 24) * scale);
      const bushH = Math.round((8 + growthScale * 22) * scale);
      const bushX = sx + Math.round((TILE_SIZE - bushW) / 2) + sway;
      const bushY = sy + TILE_SIZE - Math.round(6 * scale) - bushH;

      ctx.fillStyle = '#151b26';
      ctx.fillRect(bushX - 2, bushY - 2, bushW + 4, bushH + 4);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(bushX, bushY, bushW, bushH);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(bushX + 2, bushY + 2, Math.max(4, bushW - 4), Math.max(3, Math.floor(bushH * 0.6)));
      ctx.fillStyle = '#86efac';
      ctx.fillRect(bushX + 4, bushY + 2, Math.max(2, Math.floor(bushW * 0.5)), Math.max(2, Math.floor(bushH * 0.28)));

      if (stage === 'developing' || stage === 'mature') {
        const fruitSize = Math.round((stage === 'mature' ? 7 : 4) * scale);
        for (const [fx, fy] of [
          [bushX + Math.round(bushW * 0.2), bushY + Math.round(bushH * 0.45)],
          [bushX + Math.round(bushW * 0.52), bushY + Math.round(bushH * 0.32)],
          [bushX + Math.round(bushW * 0.72), bushY + Math.round(bushH * 0.55)],
        ]) {
          ctx.fillStyle = '#151b26';
          ctx.fillRect(fx - 1, fy - 1, fruitSize + 2, fruitSize + 2);
          ctx.fillStyle = stage === 'mature' ? leafColor : '#bef264';
          ctx.fillRect(fx, fy, fruitSize, fruitSize);
          ctx.fillStyle = highlight;
          ctx.fillRect(fx, fy, Math.max(2, Math.floor(fruitSize * 0.5)), Math.max(2, Math.floor(fruitSize * 0.5)));
        }
      }
      if (stage === 'mature') {
        const bounce = Math.sin(animNowMs * 0.008 + plant.x) * 2;
        ctx.font = COSMIC_CANVAS_FONTS.mono(8, 700);
        const tag = 'READY!';
        const tw = ctx.measureText(tag).width;
        const bx = Math.round(sx + TILE_SIZE / 2 - tw / 2 - 4);
        const by = Math.round(bushY - 14 + bounce);
        ctx.fillStyle = '#052e16';
        ctx.fillRect(bx - 1, by - 1, tw + 8, 13);
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(bx, by, tw + 6, 11);
        ctx.fillStyle = '#fef08a';
        ctx.fillText(tag, bx + 3, by + 8);
      }
      return;
    }

    const canopyW = Math.round((14 + growthScale * 26) * scale);
    const canopyH = Math.round((8 + growthScale * 20) * scale);
    const canopyX = sx + Math.round((TILE_SIZE - canopyW) / 2) + sway;
    const canopyY = sy + Math.round(38 * scale) - canopyH - Math.round(growthScale * 10 * scale);
    const potKey = `${plant.x},${plant.y}`;
    const pIdx = tileIndexIn(this.world, plant.x, plant.y);
    if (this.world.seedPots?.[potKey] || this.world.fg[pIdx] === ITEM_IDS.SEED_POT) {
      ctx.drawImage(getTileSprite(ITEM_IDS.SEED_POT), sx, sy, TILE_SIZE, TILE_SIZE);
    }

    if (stage === 'planted') {
      if (!this.world.seedPots?.[potKey] && this.world.fg[pIdx] !== ITEM_IDS.SEED_POT) {
        ctx.fillStyle = '#151b26'; ctx.fillRect(sx + Math.round(14 * scale), sy + Math.round(36 * scale), Math.round(20 * scale), Math.round(12 * scale));
        ctx.fillStyle = '#6b4222'; ctx.fillRect(sx + Math.round(16 * scale), sy + Math.round(38 * scale), Math.round(16 * scale), Math.round(8 * scale));
      }
      const seedSize = Math.round(16 * scale);
      ctx.drawImage(
        getTileSprite(plant.seedId),
        Math.round(sx + (TILE_SIZE - seedSize) * 0.5),
        sy + Math.round(26 * scale),
        seedSize,
        seedSize
      );
      return;
    }

    if (stage === 'sprout') {
      const cxStem = sx + Math.round(24 * scale) + sway;
      ctx.fillStyle = '#151b26';
      ctx.fillRect(cxStem - 2, sy + Math.round(22 * scale), Math.round(4 * scale), Math.round(16 * scale));
      ctx.fillStyle = '#7c4e2a';
      ctx.fillRect(cxStem - 1, sy + Math.round(23 * scale), Math.round(2 * scale), Math.round(14 * scale));
      ctx.fillStyle = shadeLeaf;
      ctx.fillRect(cxStem - Math.round(8 * scale), sy + Math.round(19 * scale), Math.round(16 * scale), Math.round(7 * scale));
      ctx.fillStyle = leafColor;
      ctx.fillRect(cxStem - Math.round(6 * scale), sy + Math.round(18 * scale), Math.round(12 * scale), Math.round(6 * scale));
      ctx.fillStyle = highlight;
      ctx.fillRect(cxStem - Math.round(4 * scale), sy + Math.round(19 * scale), Math.round(4 * scale), Math.round(3 * scale));
      return;
    }

    const trunkH = Math.round((9 + growthScale * 25) * scale);
    const trunkW = Math.round((3 + growthScale * 7) * scale);
    ctx.fillStyle = '#151b26'; ctx.fillRect(sx + Math.round(24 * scale) - Math.floor(trunkW / 2), sy + TILE_SIZE - trunkH, trunkW + Math.round(2 * scale), trunkH);
    ctx.fillStyle = '#6b4222'; ctx.fillRect(sx + Math.round(24 * scale) - Math.floor(trunkW / 2) + 1, sy + TILE_SIZE - trunkH + 1, trunkW, trunkH - 1);
    ctx.fillStyle = '#a36836'; ctx.fillRect(sx + Math.round(24 * scale) - Math.floor(trunkW / 2) + 1, sy + TILE_SIZE - trunkH + 2, Math.round(2 * scale), trunkH - 3);
    // Seed IDs select a stable species silhouette while each species keeps its own palette.
    const species = Math.abs(plant.seedId) % 3;
    const layers = species === 0
      ? [
          { inset: 7, y: 0, h: Math.max(3, Math.floor(canopyH * 0.38)) },
          { inset: 3, y: Math.floor(canopyH * 0.25), h: Math.max(4, Math.floor(canopyH * 0.48)) },
          { inset: 0, y: Math.floor(canopyH * 0.58), h: Math.max(3, Math.floor(canopyH * 0.42)) },
        ]
      : species === 1
        ? [
            { inset: Math.floor(canopyW * 0.34), y: 0, h: Math.max(3, Math.floor(canopyH * 0.34)) },
            { inset: Math.floor(canopyW * 0.2), y: Math.floor(canopyH * 0.25), h: Math.max(4, Math.floor(canopyH * 0.38)) },
            { inset: Math.floor(canopyW * 0.05), y: Math.floor(canopyH * 0.55), h: Math.max(3, Math.floor(canopyH * 0.45)) },
          ]
        : [
            { inset: Math.floor(canopyW * 0.24), y: 0, h: Math.max(3, Math.floor(canopyH * 0.3)) },
            { inset: Math.floor(canopyW * 0.1), y: Math.floor(canopyH * 0.22), h: Math.max(4, Math.floor(canopyH * 0.36)) },
            { inset: 0, y: Math.floor(canopyH * 0.5), h: Math.max(3, Math.floor(canopyH * 0.5)) },
          ];
    for (const layer of layers) {
      const layerW = Math.max(4, canopyW - layer.inset * 2);
      const layerX = canopyX + layer.inset;
      const layerY = canopyY + layer.y;
      ctx.fillStyle = '#151b26';
      ctx.fillRect(layerX - 2, layerY - 1, layerW + 4, layer.h + 2);
      ctx.fillStyle = shadeLeaf;
      ctx.fillRect(layerX, layerY, layerW, layer.h);
      ctx.fillStyle = leafColor;
      ctx.fillRect(layerX + 1, layerY + 1, Math.max(2, layerW - 2), Math.max(2, layer.h - 2));
    }
    ctx.fillStyle = highlight;
    ctx.fillRect(canopyX + Math.max(2, Math.floor(canopyW * 0.24)), canopyY + 2,
      Math.max(3, Math.floor(canopyW * 0.25)), Math.max(2, Math.floor(canopyH * 0.2)));
    if (stage === 'developing') {
      // Developing unripe blossom/bud dots
      ctx.fillStyle = highlight;
      ctx.fillRect(canopyX + 4, canopyY + Math.floor(canopyH * 0.5), 4, 4);
      ctx.fillRect(canopyX + canopyW - 8, canopyY + Math.floor(canopyH * 0.42), 4, 4);
    }
    if (stage === 'mature') {
      // Mature ripe fruit/crystal clusters on canopy + twinkle
      ctx.fillStyle = '#151b26';
      ctx.fillRect(canopyX + 3, canopyY + Math.floor(canopyH * 0.45), 6, 6);
      ctx.fillRect(canopyX + canopyW - 10, canopyY + Math.floor(canopyH * 0.38), 6, 6);
      ctx.fillStyle = highlight;
      ctx.fillRect(canopyX + 4, canopyY + Math.floor(canopyH * 0.45) + 1, 4, 4);
      ctx.fillRect(canopyX + canopyW - 9, canopyY + Math.floor(canopyH * 0.38) + 1, 4, 4);
      const glint = 0.35 + 0.3 * Math.sin(animNowMs * 0.005 + plant.x);
      ctx.fillStyle = `rgba(255, 255, 210, ${glint})`;
      ctx.fillRect(canopyX + Math.floor(canopyW * 0.5), canopyY + 3, 4, 4);
    }
  }

  private drawSeedProgressPopup(
    ctx: CanvasRenderingContext2D,
    plant: PlantedTree,
    centerX: number,
    bottomY: number,
    viewCssW: number
  ) {
    const wallNowMs = Date.now();
    const g = getPlantGrowthState(plant, wallNowMs);
    const seedName = getItemDef(plant.seedId)?.name ?? 'Seed';
    const remainingSec = Math.max(0, Math.ceil(g.remainingMs / 1000));
    const timerLabel =
      g.stage === 'mature' || remainingSec <= 0
        ? 'Ready to Harvest!'
        : remainingSec >= 60
          ? `${Math.floor(remainingSec / 60)}m ${remainingSec % 60}s`
          : `${remainingSec}s`;

    ctx.save();
    ctx.font = 'bold 11px "Pixelify Sans", monospace';
    const nameW = ctx.measureText(seedName).width;
    ctx.font = 'bold 10px "Pixelify Sans", monospace';
    const timerW = ctx.measureText(timerLabel).width;
    const boxW = Math.ceil(Math.max(nameW, timerW) + 16);
    const boxH = 30;
    const bx = Math.round(Math.max(6, Math.min(viewCssW - boxW - 6, centerX - boxW * 0.5)));
    const by = Math.round(Math.max(6, bottomY - boxH));

    // Unified Deep Cosmic Slate & Frosted Aether Glass Seed Progress Popup
    const grad = ctx.createLinearGradient(bx, by, bx, by + boxH);
    grad.addColorStop(0, COSMIC_AETHER_CANVAS.hullTop);
    grad.addColorStop(1, COSMIC_AETHER_CANVAS.hullBottom);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 8);
    ctx.fill();

    ctx.strokeStyle = COSMIC_AETHER_CANVAS.frostSpecular;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx + 6, by + 2.5);
    ctx.lineTo(bx + boxW - 6, by + 2.5);
    ctx.stroke();

    ctx.strokeStyle =
      g.stage === 'mature' ? COSMIC_AETHER_CANVAS.emerald : COSMIC_AETHER_CANVAS.borderPrimary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx + 1, by + 1, boxW - 2, boxH - 2, 7);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 11px "Pixelify Sans", monospace';
    ctx.fillStyle = COSMIC_AETHER_CANVAS.textPrimary;
    ctx.fillText(seedName, bx + boxW * 0.5, by + 10);

    ctx.font = 'bold 10px "Pixelify Sans", monospace';
    ctx.fillStyle =
      g.stage === 'mature' ? COSMIC_AETHER_CANVAS.emerald : COSMIC_AETHER_CANVAS.cyan;
    ctx.fillText(timerLabel, bx + boxW * 0.5, by + 22);
    ctx.restore();
  }

  private formatRemainingCycleLabel(remainingMs: number): string {
    const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
    if (totalSec <= 0) return '0s';
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
    if (mins > 0) return `${mins}m ${secs}s`;
    return `${secs}s`;
  }

  private drawGeneratorProgressPopup(
    ctx: CanvasRenderingContext2D,
    engine: MatteragenRecord,
    centerX: number,
    bottomY: number,
    viewCssW: number
  ) {
    const wallNowMs = Date.now();
    const engLevel = Math.max(1, engine.level || 1);
    const engName = `${getItemDef(engine.typeId)?.name ?? 'Generator'} · Lv.${engLevel}`;
    const intervalMs = getEffectiveMatteragenIntervalMs(engine.typeId, engLevel);
    const remainingMs = Math.max(0, engine.lastHarvestMs + intervalMs - wallNowMs);
    const isReady = Boolean(engine.isReady || remainingMs <= 0);
    const dropTotal = (engine.storedDrops ?? []).reduce((sum, d) => sum + (d?.count || 0), 0);
    const statusLabel = isReady
      ? `READY! Punch to Collect${dropTotal > 0 ? ` (${dropTotal} Items)` : ''}`
      : `Cycle: ${this.formatRemainingCycleLabel(remainingMs)}`;

    this.drawBlockProgressCard(ctx, engName, statusLabel, isReady, centerX, bottomY, viewCssW);
  }

  private drawAtmProgressPopup(
    ctx: CanvasRenderingContext2D,
    atm: AtmMachineRecord,
    centerX: number,
    bottomY: number,
    viewCssW: number
  ) {
    const wallNowMs = Date.now();
    const intervalMs = Math.max(ATM_MIN_INTERVAL_MS, atm.intervalMs || ATM_MIN_INTERVAL_MS);
    const remainingMs = Math.max(0, atm.lastHarvestMs + intervalMs - wallNowMs);
    const isReady = Boolean(atm.isReady);
    const gemsReady = Math.max(5, Math.round(atm.storedGems || 0));
    const statusLabel = isReady
      ? `READY! Punch to Collect (+${gemsReady} Gems)`
      : remainingMs <= 0
        ? 'Synthesizing Gems...'
        : `Next Payout: ${this.formatRemainingCycleLabel(remainingMs)}`;

    this.drawBlockProgressCard(ctx, 'ATM Machine', statusLabel, isReady, centerX, bottomY, viewCssW);
  }

  private drawBlockProgressCard(
    ctx: CanvasRenderingContext2D,
    titleLabel: string,
    statusLabel: string,
    isReady: boolean,
    centerX: number,
    bottomY: number,
    viewCssW: number
  ) {
    ctx.save();
    ctx.font = 'bold 11px "Pixelify Sans", monospace';
    const nameW = ctx.measureText(titleLabel).width;
    ctx.font = 'bold 10px "Pixelify Sans", monospace';
    const timerW = ctx.measureText(statusLabel).width;
    const boxW = Math.ceil(Math.max(nameW, timerW) + 18);
    const boxH = 30;
    const bx = Math.round(Math.max(6, Math.min(viewCssW - boxW - 6, centerX - boxW * 0.5)));
    const by = Math.round(Math.max(6, bottomY - boxH));

    const grad = ctx.createLinearGradient(bx, by, bx, by + boxH);
    grad.addColorStop(0, COSMIC_AETHER_CANVAS.hullTop);
    grad.addColorStop(1, COSMIC_AETHER_CANVAS.hullBottom);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 8);
    ctx.fill();

    ctx.strokeStyle = COSMIC_AETHER_CANVAS.frostSpecular;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx + 6, by + 2.5);
    ctx.lineTo(bx + boxW - 6, by + 2.5);
    ctx.stroke();

    ctx.strokeStyle = isReady ? COSMIC_AETHER_CANVAS.emerald : COSMIC_AETHER_CANVAS.borderPrimary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx + 1, by + 1, boxW - 2, boxH - 2, 7);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 11px "Pixelify Sans", monospace';
    ctx.fillStyle = COSMIC_AETHER_CANVAS.textPrimary;
    ctx.fillText(titleLabel, bx + boxW * 0.5, by + 10);

    ctx.font = 'bold 10px "Pixelify Sans", monospace';
    ctx.fillStyle = isReady ? COSMIC_AETHER_CANVAS.emerald : COSMIC_AETHER_CANVAS.cyan;
    ctx.fillText(statusLabel, bx + boxW * 0.5, by + 22);
    ctx.restore();
  }

  private drawPlayerAnnouncements(
    ctx: CanvasRenderingContext2D,
    centerX: number,
    bottomY: number,
    viewCssW: number
  ) {
    ctx.save();
    ctx.font = 'bold 11px "Pixelify Sans", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let cursorY = bottomY;
    for (let i = this.playerAnnouncements.length - 1; i >= 0; i--) {
      const ann = this.playerAnnouncements[i];
      const alpha = Math.max(0, Math.min(1, ann.life / 0.35));
      const tw = ctx.measureText(ann.text).width;
      const boxW = Math.ceil(tw + 14);
      const boxH = 20;
      const bx = Math.round(Math.max(6, Math.min(viewCssW - boxW - 6, centerX - boxW * 0.5)));
      const by = Math.round(Math.max(6, cursorY - boxH));
      const borderCol =
        ann.tone === 'gold'
          ? COSMIC_AETHER_CANVAS.gold
          : ann.tone === 'emerald'
            ? COSMIC_AETHER_CANVAS.emerald
            : ann.tone === 'ruby'
              ? COSMIC_AETHER_CANVAS.coral
              : COSMIC_AETHER_CANVAS.borderPrimary;
      const textCol =
        ann.tone === 'gold'
          ? COSMIC_AETHER_CANVAS.goldText
          : ann.tone === 'emerald'
            ? '#6ee7b7'
            : ann.tone === 'ruby'
              ? '#fecaca'
              : COSMIC_AETHER_CANVAS.textPrimary;

      ctx.globalAlpha = alpha;
      const grad = ctx.createLinearGradient(bx, by, bx, by + boxH);
      grad.addColorStop(0, COSMIC_AETHER_CANVAS.hullTop);
      grad.addColorStop(1, COSMIC_AETHER_CANVAS.hullBottom);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 7);
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx + 1, by + 1, boxW - 2, boxH - 2, 6);
      ctx.stroke();

      ctx.fillStyle = textCol;
      ctx.fillText(ann.text, bx + boxW * 0.5, by + boxH * 0.5 + 0.5);
      cursorY = by - 3;
    }
    ctx.restore();
  }

  private drawPlayerSpeechCloud(
    ctx: CanvasRenderingContext2D,
    text: string,
    startedAt: number,
    expiresAt: number,
    wallNowMs: number,
    centerX: number,
    bottomY: number,
    viewCssW: number
  ): number {
    ctx.save();
    const font = 'bold 12px "Plus Jakarta Sans", "Pixelify Sans", sans-serif';
    ctx.font = font;

    const maxTextWidth = 188;
    const words = text.split(' ');
    const lines: string[] = [];
    let current = '';

    const pushLineWithHardBreak = (token: string) => {
      let chunk = '';
      for (const ch of token) {
        const next = chunk + ch;
        if (ctx.measureText(next).width > maxTextWidth && chunk.length > 0) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk = next;
        }
      }
      return chunk;
    };

    for (const word of words) {
      if (ctx.measureText(word).width > maxTextWidth) {
        if (current) {
          lines.push(current);
          current = '';
        }
        current = pushLineWithHardBreak(word);
        continue;
      }
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxTextWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);

    const displayLines = lines.slice(0, 3);
    if (lines.length > 3) {
      const last = displayLines[2];
      displayLines[2] = last.length > 3 ? `${last.slice(0, -3)}...` : `${last}...`;
    }

    let widest = 0;
    for (const l of displayLines) {
      widest = Math.max(widest, Math.ceil(ctx.measureText(l).width));
    }

    const lineH = 15;
    const padX = 11;
    const padY = 7;
    const tailH = 6;
    const boxW = Math.max(38, widest + padX * 2);
    const boxH = displayLines.length * lineH + padY * 2;
    const bx = Math.round(Math.max(6, Math.min(viewCssW - boxW - 6, centerX - boxW * 0.5)));
    const by = Math.round(Math.max(6, bottomY - boxH - tailH));

    const elapsedMs = Math.max(0, wallNowMs - startedAt);
    const remainingMs = Math.max(0, expiresAt - wallNowMs);
    const fadeIn = Math.min(1, elapsedMs / 120);
    const fadeOut = remainingMs < 350 ? Math.max(0, remainingMs / 350) : 1;
    ctx.globalAlpha = fadeIn * fadeOut;

    // Cloud body with soft pixel-art stepped rim + cosmic frost fill
    const grad = ctx.createLinearGradient(bx, by, bx, by + boxH);
    grad.addColorStop(0, 'rgba(248, 252, 255, 0.97)');
    grad.addColorStop(1, 'rgba(224, 242, 254, 0.96)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 9);
    ctx.fill();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 9);
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(bx + 1.5, by + 1.5, boxW - 3, boxH - 3, 7.5);
    ctx.stroke();

    // Speech cloud pointer tail anchored toward player head
    const tailTipX = Math.round(Math.max(bx + 12, Math.min(bx + boxW - 12, centerX)));
    const tailBaseY = by + boxH - 1;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.97)';
    ctx.beginPath();
    ctx.moveTo(tailTipX - 5, tailBaseY);
    ctx.lineTo(tailTipX, tailBaseY + tailH);
    ctx.lineTo(tailTipX + 5, tailBaseY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tailTipX - 5, tailBaseY + 0.5);
    ctx.lineTo(tailTipX, tailBaseY + tailH);
    ctx.lineTo(tailTipX + 5, tailBaseY + 0.5);
    ctx.stroke();

    // Text lines
    ctx.font = font;
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textCenterX = bx + boxW * 0.5;
    for (let i = 0; i < displayLines.length; i++) {
      const ly = by + padY + lineH * (i + 0.5);
      ctx.fillText(displayLines[i], textCenterX, ly);
    }

    ctx.restore();
    return boxH + tailH;
  }

  private drawPlayerTypingIndicator(
    ctx: CanvasRenderingContext2D,
    nowMs: number,
    centerX: number,
    bottomY: number,
    viewCssW: number
  ): number {
    ctx.save();
    const bob = Math.sin(nowMs * 0.006) * 1.5;
    const boxW = 36;
    const boxH = 20;
    const tailH = 5;
    const bx = Math.round(Math.max(6, Math.min(viewCssW - boxW - 6, centerX - boxW * 0.5)));
    const by = Math.round(Math.max(6, bottomY - boxH - tailH + bob));

    // Pixel chatbox icon shell
    const grad = ctx.createLinearGradient(bx, by, bx, by + boxH);
    grad.addColorStop(0, COSMIC_AETHER_CANVAS.hullTop);
    grad.addColorStop(1, COSMIC_AETHER_CANVAS.hullBottom);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 7);
    ctx.fill();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1, 6.5);
    ctx.stroke();

    // Pointer tail
    const tailTipX = Math.round(Math.max(bx + 10, Math.min(bx + boxW - 10, centerX)));
    const tailBaseY = by + boxH - 1;
    ctx.fillStyle = COSMIC_AETHER_CANVAS.hullBottom;
    ctx.beginPath();
    ctx.moveTo(tailTipX - 4, tailBaseY);
    ctx.lineTo(tailTipX, tailBaseY + tailH);
    ctx.lineTo(tailTipX + 4, tailBaseY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tailTipX - 4, tailBaseY);
    ctx.lineTo(tailTipX, tailBaseY + tailH);
    ctx.lineTo(tailTipX + 4, tailBaseY);
    ctx.stroke();

    // 3 animated bouncing typing dots inside the chatbox icon
    for (let i = 0; i < 3; i++) {
      const phase = nowMs * 0.009 - i * 0.95;
      const wave = Math.max(0, Math.sin(phase));
      const dotOffsetY = -Math.round(wave * 3.2);
      const dotX = bx + 10 + i * 8;
      const dotY = by + 10 + dotOffsetY;
      ctx.fillStyle = wave > 0.35 ? '#7dd3fc' : '#e2e8f0';
      ctx.fillRect(dotX - 2, dotY - 2, 4, 4);
    }

    ctx.restore();
    return boxH + tailH;
  }

  private playerTitleCache = new Map<
    string,
    { canvas: HTMLCanvasElement; textOffsetCssX: number; textCssWidth: number; iconCssHeight: number }
  >();

  private getPlayerTitleCanvas(
    name: string,
    isAdmin: boolean,
    access: 'owner' | 'shared' | 'guest'
  ): { canvas: HTMLCanvasElement; textOffsetCssX: number; textCssWidth: number; iconCssHeight: number } {
    const displayName = name;
    const roleIconKind = isAdmin ? 'admin' : access;
    const cacheKey = `bgless_aether_v4::${displayName}::${roleIconKind}`;
    const existing = this.playerTitleCache.get(cacheKey);
    if (existing) return existing;

    const scaleBoost = isAdmin ? 1.1 : 1;
    const circleDia = Math.round(20 * scaleBoost);
    const gap = Math.round(5 * scaleBoost);
    const fontPx = Math.round(13 * scaleBoost);
    const fontStr = `bold ${fontPx}px "Pixelify Sans", monospace`;

    const tmpC = document.createElement('canvas');
    const measureCtx = tmpC.getContext('2d')!;
    measureCtx.font = fontStr;
    const textW = Math.ceil(measureCtx.measureText(displayName).width);

    // Backgroundless layout: only the circular role icon badge + high-contrast outlined username
    const rightPad = 4;
    const pillH = Math.max(circleDia + 2, fontPx + 6);
    const pillW = Math.ceil(pillH + gap + textW + rightPad);

    const c = document.createElement('canvas');
    c.width = pillW * 2;
    c.height = pillH * 2;

    const ctx = c.getContext('2d')!;
    ctx.scale(2, 2);

    const cy = pillH / 2;
    const circCx = pillH / 2;
    const circCy = cy;
    const r = Math.max(6, pillH / 2 - 2.3);

    // Draw Role Icon aligned flush inside the left circular boundary
    if (roleIconKind === 'admin') {
      ctx.fillStyle = '#2a0f18';
      ctx.beginPath();
      ctx.arc(circCx, circCy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff9f1c';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      const u = Math.max(2, Math.round(circleDia * 0.11));
      ctx.save();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(Math.round(circCx - u * 2.5), Math.round(circCy + u * 0.7), u * 5, u * 1.1);
      ctx.fillRect(Math.round(circCx - u * 2.5), Math.round(circCy - u * 1.3), u * 1.1, u * 2.2);
      ctx.fillRect(Math.round(circCx - u * 0.55), Math.round(circCy - u * 1.9), u * 1.1, u * 2.8);
      ctx.fillRect(Math.round(circCx + u * 1.4), Math.round(circCy - u * 1.3), u * 1.1, u * 2.2);
      ctx.fillRect(Math.round(circCx - u * 1.6), Math.round(circCy - u * 0.2), u * 3.2, u * 1.1);
      ctx.fillStyle = '#ff9f1c';
      ctx.fillRect(Math.round(circCx - u * 2.2), Math.round(circCy + u * 0.8), u * 4.4, u * 0.7);
      ctx.fillStyle = '#38e8d8';
      ctx.fillRect(Math.round(circCx - u * 0.4), Math.round(circCy - u * 0.2), u * 0.8, u * 0.8);
      ctx.restore();
    } else {
      const ringColor =
        roleIconKind === 'owner'
          ? '#facc15'
          : roleIconKind === 'shared'
            ? '#34d399'
            : '#94a3b8';

      ctx.fillStyle = 'rgba(19, 35, 54, 0.84)';
      ctx.beginPath();
      ctx.arc(circCx, circCy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      if (roleIconKind === 'owner') {
        ctx.fillStyle = '#fde047';
        const u = Math.max(2, Math.round(circleDia * 0.1));
        ctx.fillRect(Math.round(circCx - u * 2), Math.round(circCy + u * 0.2), u * 4, u * 1.2);
        ctx.fillRect(Math.round(circCx - u * 2), Math.round(circCy - u), u, u * 1.2);
        ctx.fillRect(Math.round(circCx - u * 0.5), Math.round(circCy - u * 1.3), u, u * 1.5);
        ctx.fillRect(Math.round(circCx + u), Math.round(circCy - u), u, u * 1.2);
      } else if (roleIconKind === 'shared') {
        ctx.fillStyle = '#6ee7b7';
        const u = Math.max(2, Math.round(circleDia * 0.1));
        ctx.fillRect(Math.round(circCx - u * 1.5), Math.round(circCy - u * 0.5), u * 3, u);
        ctx.fillRect(Math.round(circCx - u * 0.5), Math.round(circCy - u * 1.5), u, u * 3);
      } else {
        ctx.fillStyle = '#cbd5e1';
        ctx.translate(circCx, circCy);
        ctx.rotate(Math.PI / 4);
        const sq = Math.round(circleDia * 0.28);
        ctx.fillRect(-sq / 2, -sq / 2, sq, sq);
      }
      ctx.restore();
    }

    const textStartX = pillH + gap - 1;
    ctx.font = fontStr;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = '#070e18';
    const textY = cy + 0.5;
    ctx.strokeText(displayName, textStartX, textY);
    ctx.fillStyle =
      roleIconKind === 'admin'
        ? '#fde047'
        : roleIconKind === 'owner'
          ? '#fef08a'
          : roleIconKind === 'shared'
            ? '#a7f3d0'
            : '#ffffff';
    ctx.fillText(displayName, textStartX, textY);

    const result = {
      canvas: c,
      textOffsetCssX: 0,
      textCssWidth: pillW,
      iconCssHeight: pillH,
    };
    this.playerTitleCache.set(cacheKey, result);
    return result;
  }

  private getNameplateCanvas(name: string): HTMLCanvasElement {
    const cacheKey = `np_aether_v3::${name}`;
    let cached = this.nameplateCache.get(cacheKey);
    if (cached) return cached;
    const c = document.createElement('canvas');
    const tmpCtx = c.getContext('2d')!;
    tmpCtx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
    const textW = Math.ceil(tmpCtx.measureText(name).width);
    c.width = textW + 24;
    c.height = 34;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, COSMIC_AETHER_CANVAS.hullTop);
    grad.addColorStop(1, COSMIC_AETHER_CANVAS.hullBottom);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(1, 1, c.width - 2, c.height - 2, 10);
    ctx.fill();
    ctx.strokeStyle = COSMIC_AETHER_CANVAS.frostSpecular;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(10, 4);
    ctx.lineTo(c.width - 10, 4);
    ctx.stroke();
    ctx.strokeStyle = COSMIC_AETHER_CANVAS.borderPrimary;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(1.5, 1.5, c.width - 3, c.height - 3, 9);
    ctx.stroke();
    ctx.font = COSMIC_CANVAS_FONTS.display(24, 700);
    ctx.fillStyle = COSMIC_AETHER_CANVAS.textPrimary;
    ctx.textBaseline = 'middle';
    ctx.fillText(name, 12, c.height / 2 + 1);
    this.nameplateCache.set(cacheKey, c);
    return c;
  }

  private getSignBannerCanvas(text: string): HTMLCanvasElement {
    const cacheKey = `sign2x_aether_v3::${text}`;
    const cached = this.nameplateCache.get(cacheKey);
    if (cached) return cached;
    const c = document.createElement('canvas');
    const tmpCtx = c.getContext('2d')!;
    const font = 'bold 22px "Plus Jakarta Sans", sans-serif';
    tmpCtx.font = font;
    const maxLineW = 440;
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const w of words) {
      const candidate = current ? `${current} ${w}` : w;
      if (tmpCtx.measureText(candidate).width <= maxLineW || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = w;
      }
    }
    if (current) lines.push(current);

    let widest = 0;
    for (const l of lines) {
      widest = Math.max(widest, Math.ceil(tmpCtx.measureText(l).width));
    }
    const lineH = 28;
    c.width = widest + 28;
    c.height = lines.length * lineH + 16;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, COSMIC_AETHER_CANVAS.hullTop);
    grad.addColorStop(1, COSMIC_AETHER_CANVAS.hullBottom);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(1, 1, c.width - 2, c.height - 2, 12);
    ctx.fill();
    ctx.strokeStyle = COSMIC_AETHER_CANVAS.frostSpecular;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(12, 4);
    ctx.lineTo(c.width - 12, 4);
    ctx.stroke();
    ctx.strokeStyle = COSMIC_AETHER_CANVAS.borderPrimary;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(1.5, 1.5, c.width - 3, c.height - 3, 11);
    ctx.stroke();
    ctx.font = font;
    ctx.fillStyle = COSMIC_AETHER_CANVAS.textPrimary;
    lines.forEach((line, idx) => {
      ctx.fillText(line, 14, 28 + idx * lineH);
    });
    this.nameplateCache.set(cacheKey, c);
    return c;
  }

  private drawEntrancePortalEntity(
    ctx: CanvasRenderingContext2D,
    anchorX: number,
    topY: number,
    cx: number,
    cy: number,
    nowMs: number,
    layer: 'back' | 'front'
  ) {
    const px = anchorX * TILE_SIZE - cx;
    const py = topY * TILE_SIZE - cy;
    const pw = TILE_SIZE;
    const ph = TILE_SIZE * 2;
    const centerX = px + pw * 0.5;
    const centerY = py + ph * 0.54;

    const ptState = this.portalTransition;
    let surge = 0;
    if (ptState) {
      if (ptState.kind === 'enter') {
        surge = Math.sin(Math.min(1, ptState.progress) * Math.PI);
      } else {
        surge = Math.min(1, ptState.progress * 1.35);
      }
    }

    if (layer === 'back') {
      const openFactor = 0.62 + surge * 0.58;
      const spin = nowMs * (ptState ? 0.011 : 0.004);
      ctx.save();
      // Deep void behind the stone doorway aperture
      ctx.fillStyle = '#070b18';
      ctx.fillRect(px + 9, py + 14, pw - 18, ph - 18);

      // Swirling cosmic portal vortex ellipse
      const rx = 14 * Math.min(1.25, openFactor);
      const ry = 32 * Math.min(1.2, openFactor);
      const vGrad = ctx.createRadialGradient(centerX, centerY, 2, centerX, centerY, ry);
      vGrad.addColorStop(0, surge > 0.3 ? 'rgba(224, 242, 254, 0.96)' : 'rgba(165, 243, 252, 0.85)');
      vGrad.addColorStop(0.42, 'rgba(56, 189, 248, 0.78)');
      vGrad.addColorStop(0.78, 'rgba(79, 70, 229, 0.62)');
      vGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = vGrad;
      ctx.beginPath();
      ctx.ellipse(centerX, centerY, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Twirling energy arcs inside the vortex field
      for (let ring = 0; ring < 3; ring++) {
        const arcR = (0.35 + ring * 0.25) * openFactor;
        const startAng = spin * (ring % 2 === 0 ? 1 : -1.3) + ring * 2.1;
        ctx.strokeStyle =
          ring === 0
            ? 'rgba(224, 242, 254, 0.85)'
            : ring === 1
              ? 'rgba(56, 232, 216, 0.78)'
              : 'rgba(168, 85, 247, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, 13 * arcR, 29 * arcR, 0, startAng, startAng + Math.PI * 1.15);
        ctx.stroke();
      }
      // Draw the carved stone archway behind idle players so standing at spawn does not slice the character
      ctx.drawImage(getEntrancePortalFrameSprite(), px, py, pw, ph);
      ctx.restore();
      return;
    }

    // Front layer: only envelop the player with the front archway rim & swirling tendrils during active enter/leave transition
    if (!ptState) return;

    const frontFrameAlpha =
      ptState.kind === 'leave'
        ? Math.min(1, ptState.progress * 1.8)
        : Math.max(0, 1 - Math.max(0, (ptState.progress - 0.52) / 0.48));
    if (frontFrameAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = frontFrameAlpha;
      ctx.drawImage(getEntrancePortalFrameSprite(), px, py, pw, ph);
      ctx.restore();
    }

    if (surge > 0.08) {
      const spin = nowMs * 0.013;
      ctx.save();
      const envAlpha =
        ptState.kind === 'leave'
          ? Math.min(0.88, ptState.progress * 0.95)
          : Math.max(0, 0.65 * (1 - ptState.progress));
      ctx.strokeStyle = `rgba(103, 232, 249, ${envAlpha})`;
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 2; i++) {
        const ang = spin + i * Math.PI;
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, 15 * (0.75 + surge * 0.35), 34 * (0.75 + surge * 0.3), 0, ang, ang + 1.9);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawCharacter(
    ctx: CanvasRenderingContext2D,
    screenX: number,
    screenY: number,
    facing: 1 | -1,
    vx: number,
    vy: number,
    grounded: boolean,
    punching: boolean,
    placing: boolean,
    shirtColor: string,
    walkPhase: number,
    nowMs: number,
    punchProgress: number,
    equipped?: EquippedWearables,
    actionKind: 'punch' | 'mine' = 'punch',
    landing = false,
    fishingState: 'none' | 'hold' | 'reel' | 'yank' = 'none',
    placeProgress = 0.5,
    aimX?: number,
    aimY?: number,
    fishingYankProgress = 0.35
  ): number {
    const drawX = Math.round(screenX + (PLAYER_WIDTH - PLAYER_LOGICAL_W) * 0.5);
    const drawY = Math.round(screenY + PLAYER_HEIGHT - PLAYER_LOGICAL_H);

    return drawModularCharacter(ctx, drawX, drawY, {
      facing,
      vx,
      vy,
      grounded,
      punching,
      placing,
      shirtColor,
      walkPhase,
      nowMs,
      punchProgress,
      placeProgress,
      actionKind,
      aimX,
      aimY,
      landing,
      fishingState,
      fishingYankProgress,
      equipped,
    });
  }

  private drawTitleStarryNightBackdrop(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    nowMs: number
  ) {
    const t = nowMs * 0.001;
    // 1. Deep Cosmic Midnight-to-Indigo Vertical Gradient
    const spaceGrad = ctx.createLinearGradient(0, 0, 0, h);
    spaceGrad.addColorStop(0, '#020410');
    spaceGrad.addColorStop(0.38, '#08102b');
    spaceGrad.addColorStop(0.75, '#101d47');
    spaceGrad.addColorStop(1, '#16295c');
    ctx.fillStyle = spaceGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Drifting Galactic Nebula & Milky Way Band
    ctx.save();
    const nebulaDrift = Math.sin(t * 0.14) * 28;
    const drawNebula = (cx: number, cy: number, r: number, color: string) => {
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    };
    drawNebula(w * 0.22 + nebulaDrift, h * 0.3, Math.max(140, w * 0.28), 'rgba(56, 189, 248, 0.14)');
    drawNebula(w * 0.68 - nebulaDrift, h * 0.25, Math.max(170, w * 0.34), 'rgba(129, 140, 248, 0.16)');
    drawNebula(w * 0.48 + nebulaDrift * 0.5, h * 0.55, Math.max(160, w * 0.32), 'rgba(192, 132, 252, 0.11)');

    // 3. Soft Celestial Aurora Arcs across high stratosphere
    const auroraBands = [
      { y: h * 0.18, color: 'rgba(56, 189, 248, 0.11)', freq: 0.009, speed: 0.7 },
      { y: h * 0.25, color: 'rgba(45, 212, 191, 0.09)', freq: 0.012, speed: 0.52 },
      { y: h * 0.32, color: 'rgba(168, 85, 247, 0.08)', freq: 0.007, speed: 0.61 },
    ];
    for (let b = 0; b < auroraBands.length; b++) {
      const band = auroraBands[b];
      ctx.fillStyle = band.color;
      for (let x = 0; x < w; x += 20) {
        const wave = Math.sin(x * band.freq + t * band.speed + b * 1.9) * 18;
        ctx.fillRect(x, Math.round(band.y + wave), 21, 14 + b * 4);
      }
    }

    // 4. Parallax Multi-Layer Starry Night Pixel Starfield (150 stars + cross flares)
    for (let i = 0; i < 150; i++) {
      const layer = i % 3;
      const speed = layer === 0 ? 4 : layer === 1 ? 9 : 16;
      const seedX = (i * 197 + 53) % 1000;
      const seedY = (i * 313 + 97) % 1000;
      const sx = (((seedX / 1000) * w - t * speed) % (w + 16) + (w + 16)) % (w + 16) - 8;
      const sy = (seedY / 1000) * (h * 0.86);
      const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (1.8 + (i % 5) * 0.55) + i * 1.7));
      const palette =
        i % 7 === 0
          ? `rgba(125, 211, 252, ${pulse})`
          : i % 11 === 0
            ? `rgba(216, 180, 254, ${pulse})`
            : i % 13 === 0
              ? `rgba(254, 240, 138, ${pulse})`
              : `rgba(241, 245, 249, ${pulse * (layer === 0 ? 0.55 : 0.92)})`;
      ctx.fillStyle = palette;
      const pxSize = layer === 2 && i % 6 === 0 ? 3 : 2;
      const rx = Math.round(sx);
      const ry = Math.round(sy);
      ctx.fillRect(rx, ry, pxSize, pxSize);
      // Cross glint on brighter foreground stars
      if (layer === 2 && i % 9 === 0 && pulse > 0.72) {
        ctx.fillStyle = `rgba(224, 242, 254, ${pulse * 0.55})`;
        ctx.fillRect(rx - 2, ry + 1, 7, 1);
        ctx.fillRect(rx + 1, ry - 2, 1, 7);
      }
    }

    // 5. Periodic Shooting Stars / Orbital Comets
    const meteorCycle = t % 4.5;
    if (meteorCycle < 1.15) {
      const p = meteorCycle / 1.15;
      const mx = w * 0.18 + p * w * 0.44;
      const my = h * 0.1 + p * h * 0.24;
      const alpha = Math.sin(p * Math.PI);
      const tailGrad = ctx.createLinearGradient(mx - 88, my - 46, mx, my);
      tailGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      tailGrad.addColorStop(1, `rgba(224, 242, 254, ${0.9 * alpha})`);
      ctx.strokeStyle = tailGrad;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(mx - 88, my - 46);
      ctx.lineTo(mx, my);
      ctx.stroke();
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.fillRect(Math.round(mx - 2), Math.round(my - 2), 4, 4);
    }

    // 6. Luminous Ringed Exoplanet & Moon on Upper-Right Horizon
    const planetX = Math.round(w * 0.8);
    const planetY = Math.round(h * 0.23 + Math.sin(t * 0.5) * 4);
    const planetR = Math.max(28, Math.min(54, Math.round(Math.min(w, h) * 0.085)));
    // Planet back ring arc
    ctx.strokeStyle = 'rgba(165, 180, 252, 0.36)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(planetX, planetY, planetR * 1.9, planetR * 0.48, -0.28, Math.PI, Math.PI * 2);
    ctx.stroke();
    // Exoplanet sphere
    const pGrad = ctx.createRadialGradient(
      planetX - planetR * 0.35,
      planetY - planetR * 0.35,
      4,
      planetX,
      planetY,
      planetR
    );
    pGrad.addColorStop(0, '#67e8f9');
    pGrad.addColorStop(0.55, '#3b82f6');
    pGrad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(planetX, planetY, planetR, 0, Math.PI * 2);
    ctx.fill();
    // Front luminous orbital ring
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.68)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(planetX, planetY, planetR * 1.9, planetR * 0.48, -0.28, 0, Math.PI);
    ctx.stroke();
    // Small orbiting icy moon
    const moonX = planetX + Math.cos(t * 0.35) * (planetR * 2.25);
    const moonY = planetY + Math.sin(t * 0.35) * (planetR * 0.72);
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 5, 0, Math.PI * 2);
    ctx.fill();

    // 7. Distant Futuristic Sci-Fi Platformer Citadel Silhouettes & Sky-Islands
    const horizonBase = Math.round(h * 0.8);
    ctx.fillStyle = '#070e24';
    for (let i = 0; i < 8; i++) {
      const ix = Math.round(((i * (w / 6.5) - t * 6) % (w + 220) + (w + 220)) % (w + 220) - 110);
      const iw = 96 + (i % 3) * 34;
      const iy = horizonBase + (i % 2 === 0 ? -18 : 8) + Math.round(Math.sin(t * 0.9 + i) * 3);
      // Floating cyber-island plateau + inverted tapered rock keel
      ctx.fillStyle = '#0c1636';
      ctx.fillRect(ix, iy, iw, 14);
      ctx.fillRect(ix + 12, iy + 14, iw - 24, 12);
      ctx.fillRect(ix + 28, iy + 26, iw - 56, 10);
      // Energy trim along island lip
      ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(167, 139, 250, 0.42)';
      ctx.fillRect(ix + 2, iy, iw - 4, 2);
      // Distant spire tower silhouette on alternate islands
      if (i % 2 === 0) {
        const tx = ix + Math.round(iw * 0.38);
        const th = 28 + (i % 3) * 14;
        ctx.fillStyle = '#0a132e';
        ctx.fillRect(tx, iy - th, 16, th);
        ctx.fillRect(tx + 6, iy - th - 10, 4, 10);
        // Tiny blinking orbital beacon light
        const beacon = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 3.5 + i));
        ctx.fillStyle = `rgba(56, 189, 248, ${beacon})`;
        ctx.fillRect(tx + 6, iy - th - 12, 4, 3);
        ctx.fillStyle = 'rgba(192, 132, 252, 0.5)';
        ctx.fillRect(tx + 4, iy - th + 8, 3, 3);
        ctx.fillRect(tx + 9, iy - th + 15, 3, 3);
      }
    }

    // Bottom deep space atmosphere vignette
    const floorGrad = ctx.createLinearGradient(0, h * 0.72, 0, h);
    floorGrad.addColorStop(0, 'rgba(4, 9, 24, 0)');
    floorGrad.addColorStop(1, 'rgba(3, 6, 18, 0.85)');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, Math.round(h * 0.72), w, Math.round(h * 0.28) + 2);
    ctx.restore();
  }

  /**
   * SCENERY 2: Deep Space Observational Station
   * View from inside a grand glass-domed Mega Space Station overlooking starfields,
   * glowing cosmic nebulae, and a tilted spiral galaxy beyond curved observatory glass.
   */
  private drawDeepSpaceStationBackdrop(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    nowMs: number
  ) {
    const t = nowMs * 0.001;
    ctx.save();

    // 1. Deep Galactic Void Sky Gradient
    const spaceGrad = ctx.createLinearGradient(0, 0, 0, h);
    spaceGrad.addColorStop(0, '#020512');
    spaceGrad.addColorStop(0.55, '#060c24');
    spaceGrad.addColorStop(1, '#0c1636');
    ctx.fillStyle = spaceGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Iridescent Cosmic Nebula Ribbons behind the dome glass
    const nebDriftX = Math.sin(t * 0.14) * 24;
    const cyanNeb = ctx.createRadialGradient(
      w * 0.28 + nebDriftX,
      h * 0.28,
      12,
      w * 0.28 + nebDriftX,
      h * 0.28,
      Math.max(220, w * 0.42)
    );
    cyanNeb.addColorStop(0, 'rgba(34, 211, 238, 0.16)');
    cyanNeb.addColorStop(0.45, 'rgba(59, 130, 246, 0.09)');
    cyanNeb.addColorStop(1, 'rgba(6, 12, 36, 0)');
    ctx.fillStyle = cyanNeb;
    ctx.fillRect(0, 0, w, h);

    const violetNeb = ctx.createRadialGradient(
      w * 0.74 - nebDriftX,
      h * 0.42,
      10,
      w * 0.74 - nebDriftX,
      h * 0.42,
      Math.max(200, w * 0.38)
    );
    violetNeb.addColorStop(0, 'rgba(192, 132, 252, 0.18)');
    violetNeb.addColorStop(0.5, 'rgba(99, 102, 241, 0.08)');
    violetNeb.addColorStop(1, 'rgba(6, 12, 36, 0)');
    ctx.fillStyle = violetNeb;
    ctx.fillRect(0, 0, w, h);

    // 3. Prominent Tilted Spiral Galaxy shining beyond the observation glass
    const gx = w * 0.66;
    const gy = h * 0.30;
    const gScale = Math.max(58, Math.min(w, h) * 0.22);
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(-0.34);

    const coreHalo = ctx.createRadialGradient(0, 0, 2, 0, 0, gScale * 1.45);
    coreHalo.addColorStop(0, 'rgba(254, 249, 195, 0.78)');
    coreHalo.addColorStop(0.18, 'rgba(253, 186, 116, 0.36)');
    coreHalo.addColorStop(0.48, 'rgba(129, 140, 248, 0.18)');
    coreHalo.addColorStop(1, 'rgba(6, 12, 36, 0)');
    ctx.scale(1.65, 0.62);
    ctx.fillStyle = coreHalo;
    ctx.beginPath();
    ctx.arc(0, 0, gScale * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Rotating spiral arm dust lanes & luminous star knots
    for (let arm = 0; arm < 2; arm++) {
      const armOffset = arm * Math.PI + t * 0.025;
      for (let k = 1; k <= 18; k++) {
        const theta = armOffset + k * 0.26;
        const rad = (k / 18) * gScale * 1.3;
        const px = Math.cos(theta) * rad;
        const py = Math.sin(theta) * rad;
        const alpha = (1 - k / 20) * 0.52;
        ctx.fillStyle =
          k % 2 === 0
            ? `rgba(103, 232, 249, ${alpha.toFixed(3)})`
            : `rgba(216, 180, 254, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(1.5, 4.8 - k * 0.18), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 4. Deep-Field Twinkling Starlight & Distant Companion Galaxy Disk
    for (let i = 0; i < 88; i++) {
      const sx = (((i * 211 + 37) % 1009) / 1009) * w;
      const sy = (((i * 389 + 61) % 997) / 997) * (h * 0.88);
      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (1.2 + (i % 5) * 0.35) + i * 1.3));
      const sz = i % 11 === 0 ? 3 : i % 4 === 0 ? 2 : 1;
      ctx.fillStyle =
        i % 7 === 0
          ? `rgba(165, 243, 252, ${twinkle.toFixed(3)})`
          : i % 5 === 0
            ? `rgba(254, 240, 138, ${(twinkle * 0.88).toFixed(3)})`
            : `rgba(241, 245, 249, ${(twinkle * 0.9).toFixed(3)})`;
      ctx.fillRect(Math.floor(sx), Math.floor(sy), sz, sz);
      if (i % 15 === 0 && twinkle > 0.72) {
        ctx.fillStyle = `rgba(224, 242, 254, ${(twinkle * 0.45).toFixed(3)})`;
        ctx.fillRect(Math.floor(sx) - 3, Math.floor(sy) + 1, 8, 1);
        ctx.fillRect(Math.floor(sx) + 1, Math.floor(sy) - 3, 1, 8);
      }
    }

    // Secondary small edge-on Andromeda-like galaxy in upper left
    ctx.save();
    ctx.translate(w * 0.22, h * 0.20);
    ctx.rotate(0.42);
    const smallGal = ctx.createRadialGradient(0, 0, 1, 0, 0, 42);
    smallGal.addColorStop(0, 'rgba(255, 251, 235, 0.7)');
    smallGal.addColorStop(0.35, 'rgba(103, 232, 249, 0.28)');
    smallGal.addColorStop(1, 'rgba(6, 12, 36, 0)');
    ctx.scale(2.1, 0.45);
    ctx.fillStyle = smallGal;
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 5. Glass Dome Observatory Interior Framing (Mega Space Station Architecture)
    const domeCenterX = w * 0.5;
    const domeCenterY = h * 0.96;
    const domeRx = Math.max(w * 0.58, 340);
    const domeRy = Math.max(h * 0.88, 300);

    // Subtle curved glass reflection sheen streaks on observatory cupola
    const glassSheen = ctx.createLinearGradient(w * 0.18, 0, w * 0.55, h * 0.7);
    glassSheen.addColorStop(0, 'rgba(186, 230, 253, 0.055)');
    glassSheen.addColorStop(0.35, 'rgba(125, 211, 252, 0.015)');
    glassSheen.addColorStop(0.55, 'rgba(186, 230, 253, 0.045)');
    glassSheen.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = glassSheen;
    ctx.fillRect(0, 0, w, h);

    // Curved concentric latitudinal dome glass purlins
    ctx.lineCap = 'round';
    for (const scaleFactor of [0.58, 0.84, 1.04]) {
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.72)';
      ctx.lineWidth = scaleFactor > 0.95 ? 8 : 5;
      ctx.beginPath();
      ctx.ellipse(
        domeCenterX,
        domeCenterY,
        domeRx * scaleFactor,
        domeRy * scaleFactor,
        0,
        Math.PI * 1.03,
        Math.PI * 1.97
      );
      ctx.stroke();

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(
        domeCenterX,
        domeCenterY + 2,
        domeRx * scaleFactor,
        domeRy * scaleFactor,
        0,
        Math.PI * 1.03,
        Math.PI * 1.97
      );
      ctx.stroke();
    }

    // Sweeping longitudinal steel geodesic dome ribs converging toward apex keystone
    const ribCount = 7;
    const apexX = w * 0.5;
    const apexY = -h * 0.06;
    for (let r = 0; r < ribCount; r++) {
      const frac = r / (ribCount - 1) - 0.5; // -0.5 .. +0.5
      const endX = domeCenterX + frac * w * 1.18;
      const ctrlX = domeCenterX + frac * w * 0.78;
      const ctrlY = h * 0.36;

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(apexX + frac * 110, apexY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, endX, h);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(71, 85, 105, 0.65)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(apexX + frac * 110, apexY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, endX, h);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.30)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(apexX + frac * 110 - 1, apexY);
      ctx.quadraticCurveTo(ctrlX - 1, ctrlY, endX - 1, h);
      ctx.stroke();
    }

    // Lower Station Mezzanine Bulkhead Sill & Soft Telemetry Beacons
    const sillY = Math.round(h * 0.87);
    ctx.fillStyle = '#0c1324';
    ctx.fillRect(0, sillY, w, h - sillY);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, sillY, w, 6);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.fillRect(0, sillY, w, 2);

    const panelCols = Math.max(4, Math.ceil(w / 180));
    for (let c = 0; c < panelCols; c++) {
      const px = Math.round(c * (w / panelCols) + 28);
      ctx.fillStyle = '#090e1c';
      ctx.fillRect(px, sillY + 12, 86, Math.max(12, h - sillY - 18));
      const pulse = 0.45 + 0.45 * Math.sin(t * 2.2 + c * 1.4);
      ctx.fillStyle =
        c % 2 === 0
          ? `rgba(34, 211, 238, ${pulse.toFixed(3)})`
          : `rgba(129, 140, 248, ${pulse.toFixed(3)})`;
      ctx.fillRect(px + 8, sillY + 18, 12, 3);
    }

    ctx.restore();
  }

  /**
   * SCENERY 3: Apocalyptic Asteroid Rain
   * Scorched world in flames with molten crimson-amber atmosphere, rising fire embers,
   * jagged volcanic silhouettes, and animated meteors streaking downward like rain.
   */
  private drawApocalypticAsteroidRainBackdrop(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    nowMs: number
  ) {
    const t = nowMs * 0.001;
    ctx.save();

    // 1. Blazing Apocalyptic Sky Gradient (Charred Ash Zenith -> Molten Fire Horizon)
    const infernoGrad = ctx.createLinearGradient(0, 0, 0, h);
    infernoGrad.addColorStop(0, '#0d0306');
    infernoGrad.addColorStop(0.28, '#2b0809');
    infernoGrad.addColorStop(0.58, '#6b1410');
    infernoGrad.addColorStop(0.82, '#b93815');
    infernoGrad.addColorStop(1, '#ea580c');
    ctx.fillStyle = infernoGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Pulsing Thermal Firestorm Glow & Rolling Ash Smoke Clouds
    const thermalPulse = 0.24 + 0.08 * Math.sin(t * 2.1);
    const fireGlow = ctx.createRadialGradient(
      w * 0.5,
      h * 0.96,
      20,
      w * 0.5,
      h * 0.92,
      Math.max(w * 0.65, h * 0.65)
    );
    fireGlow.addColorStop(0, `rgba(253, 224, 71, ${(thermalPulse + 0.14).toFixed(3)})`);
    fireGlow.addColorStop(0.42, `rgba(249, 115, 22, ${thermalPulse.toFixed(3)})`);
    fireGlow.addColorStop(1, 'rgba(69, 10, 10, 0)');
    ctx.fillStyle = fireGlow;
    ctx.fillRect(0, 0, w, h);

    // Drifting dark volcanic ash plumes
    for (let c = 0; c < 7; c++) {
      const cx = (((c * 240 + t * 18) % (w + 340)) - 170);
      const cy = h * (0.14 + (c % 3) * 0.13);
      ctx.fillStyle = 'rgba(20, 6, 8, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 120 + (c % 3) * 32, 24 + (c % 2) * 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Animated Meteor & Asteroid Rain (18 blazing falling bodies across depth layers)
    const spanW = w + h * 0.85;
    const spanH = h + 180;
    for (let m = 0; m < 18; m++) {
      const depth = m % 3; // 0 = far, 1 = mid, 2 = close
      const speed = 0.18 + depth * 0.11 + (m % 5) * 0.03;
      const phase = (t * speed + ((m * 0.371) % 1)) % 1;
      const startX = (((m * 173 + 41) % 997) / 997) * spanW - h * 0.2;
      const mx = startX + phase * (h * 0.56);
      const my = -90 + phase * spanH;

      const tailLen = 58 + depth * 42 + (m % 4) * 14;
      const tailX = mx - tailLen * 0.54;
      const tailY = my - tailLen * 0.96;

      // Fiery plasma trail
      const trailGrad = ctx.createLinearGradient(tailX, tailY, mx, my);
      trailGrad.addColorStop(0, 'rgba(153, 27, 27, 0)');
      trailGrad.addColorStop(0.45, `rgba(234, 88, 12, ${(0.35 + depth * 0.16).toFixed(2)})`);
      trailGrad.addColorStop(0.82, `rgba(251, 146, 60, ${(0.62 + depth * 0.15).toFixed(2)})`);
      trailGrad.addColorStop(1, 'rgba(254, 249, 195, 0.96)');

      ctx.strokeStyle = trailGrad;
      ctx.lineWidth = 2 + depth * 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(mx, my);
      ctx.stroke();

      // Glowing outer heat sheath around asteroid head
      const rockR = 2.6 + depth * 2.1;
      ctx.fillStyle = `rgba(249, 115, 22, ${(0.45 + depth * 0.15).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(mx, my, rockR * 1.85, 0, Math.PI * 2);
      ctx.fill();

      // Charred rocky asteroid core + white-hot atmospheric entry edge
      ctx.fillStyle = '#3b1510';
      ctx.beginPath();
      ctx.arc(mx - rockR * 0.25, my - rockR * 0.25, rockR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(mx + rockR * 0.25, my + rockR * 0.25, rockR * 0.65, 0, Math.PI * 2);
      ctx.fill();

      // Trailing spark ember
      if (depth >= 1) {
        const sparkFrac = 0.35 + ((m * 19) % 4) * 0.12;
        ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
        ctx.fillRect(
          Math.round(mx - tailLen * 0.54 * sparkFrac - 1),
          Math.round(my - tailLen * 0.96 * sparkFrac - 2),
          2,
          2
        );
      }
    }

    // 4. Jagged Volcanic Ridge & Smoldering Fire Horizons
    ctx.fillStyle = '#1c0606';
    const ridgeCount = Math.max(8, Math.ceil(w / 140) + 1);
    for (let i = 0; i < ridgeCount; i++) {
      const rx = i * 140 - 40;
      const ry = h * (0.72 + (i % 3) * 0.045);
      ctx.beginPath();
      ctx.moveTo(rx - 30, h);
      ctx.lineTo(rx + 45, ry);
      ctx.lineTo(rx + 88, ry + 18);
      ctx.lineTo(rx + 145, ry - 10);
      ctx.lineTo(rx + 210, h);
      ctx.closePath();
      ctx.fill();
    }

    // Glowing horizon flame band & rising embers
    const flameFloor = ctx.createLinearGradient(0, h * 0.82, 0, h);
    flameFloor.addColorStop(0, 'rgba(249, 115, 22, 0)');
    flameFloor.addColorStop(0.65, 'rgba(234, 88, 12, 0.34)');
    flameFloor.addColorStop(1, 'rgba(251, 191, 36, 0.48)');
    ctx.fillStyle = flameFloor;
    ctx.fillRect(0, Math.round(h * 0.82), w, Math.round(h * 0.18) + 2);

    for (let e = 0; e < 34; e++) {
      const ep = (t * (0.22 + (e % 5) * 0.06) + e * 0.19) % 1;
      const ex =
        (((e * 197 + 29) % 991) / 991) * w + Math.sin(t * 2.5 + e) * 18;
      const ey = h - ep * (h * 0.62);
      const alpha = Math.sin(ep * Math.PI) * 0.9;
      ctx.fillStyle =
        e % 3 === 0
          ? `rgba(254, 240, 138, ${alpha.toFixed(3)})`
          : `rgba(249, 115, 22, ${alpha.toFixed(3)})`;
      const esz = e % 4 === 0 ? 3 : 2;
      ctx.fillRect(Math.round(ex), Math.round(ey), esz, esz);
    }

    ctx.restore();
  }

  /**
   * SCENERY 4: Event Horizon
   * Locked close orbital view around a gargantuan Supermassive Black Hole with
   * relativistic photon sphere, tilted Doppler-bright accretion disk, and Einstein lensing.
   */
  private drawEventHorizonBackdrop(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    nowMs: number
  ) {
    const t = nowMs * 0.001;
    ctx.save();

    // 1. Deep Relativistic Orbital Void Gradient
    const voidGrad = ctx.createLinearGradient(0, 0, 0, h);
    voidGrad.addColorStop(0, '#020107');
    voidGrad.addColorStop(0.55, '#070214');
    voidGrad.addColorStop(1, '#120624');
    ctx.fillStyle = voidGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Supermassive Singularity Geometry (centered slightly right/high of UI horizon)
    const bhX = w * 0.54;
    const bhY = h * 0.39 + Math.sin(t * 0.35) * 4;
    const bhR = Math.max(48, Math.min(w, h) * 0.145);

    // Outer Gravitational Lensing Halo
    const outerCorona = ctx.createRadialGradient(bhX, bhY, bhR * 0.85, bhX, bhY, bhR * 4.4);
    outerCorona.addColorStop(0, 'rgba(251, 146, 60, 0.34)');
    outerCorona.addColorStop(0.24, 'rgba(192, 132, 252, 0.22)');
    outerCorona.addColorStop(0.55, 'rgba(88, 28, 135, 0.12)');
    outerCorona.addColorStop(1, 'rgba(2, 1, 7, 0)');
    ctx.fillStyle = outerCorona;
    ctx.fillRect(0, 0, w, h);

    // 3. Gravitationally Lensed Background Starfield (warped tangentially around Einstein radius)
    for (let i = 0; i < 92; i++) {
      const baseSx = (((i * 233 + 17) % 1009) / 1009) * w;
      const baseSy = (((i * 397 + 53) % 997) / 997) * h;
      const dx = baseSx - bhX;
      const dy = baseSy - bhY;
      const dist = Math.hypot(dx, dy);
      if (dist < bhR * 1.12) continue;

      const lensForce = Math.min(0.65, (bhR * 1.55) / Math.max(bhR * 1.2, dist));
      const sx = bhX + dx * (1 + lensForce * 0.24);
      const sy = bhY + dy * (1 + lensForce * 0.24);
      const twinkle = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.8 + i));

      if (dist < bhR * 2.55) {
        // Warped tangential Einstein arclet near the singularity shadow
        const angle = Math.atan2(dy, dx);
        ctx.strokeStyle =
          i % 3 === 0
            ? `rgba(253, 230, 138, ${(twinkle * 0.65).toFixed(3)})`
            : `rgba(216, 180, 254, ${(twinkle * 0.55).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bhX, bhY, Math.hypot(sx - bhX, sy - bhY), angle - 0.06, angle + 0.06);
        ctx.stroke();
      } else {
        ctx.fillStyle =
          i % 6 === 0
            ? `rgba(216, 180, 254, ${twinkle.toFixed(3)})`
            : `rgba(226, 232, 240, ${(twinkle * 0.85).toFixed(3)})`;
        ctx.fillRect(Math.floor(sx), Math.floor(sy), i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1);
      }
    }

    const diskTilt = -0.19;

    // 4. Gravitationally Bent Rear Accretion Halo (Arches bending over top & bottom poles of shadow)
    ctx.save();
    ctx.translate(bhX, bhY);
    ctx.rotate(diskTilt);

    // Top lensed Einstein arch (light from rear of disk bent over the top)
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.38)';
    ctx.lineWidth = Math.max(8, bhR * 0.24);
    ctx.beginPath();
    ctx.ellipse(0, -bhR * 0.10, bhR * 1.38, bhR * 1.18, 0, Math.PI, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 146, 60, 0.72)';
    ctx.lineWidth = Math.max(5, bhR * 0.14);
    ctx.beginPath();
    ctx.ellipse(0, -bhR * 0.08, bhR * 1.24, bhR * 1.12, 0, Math.PI, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(254, 249, 195, 0.85)';
    ctx.lineWidth = Math.max(2, bhR * 0.05);
    ctx.beginPath();
    ctx.ellipse(0, -bhR * 0.06, bhR * 1.13, bhR * 1.07, 0, Math.PI, Math.PI * 2);
    ctx.stroke();

    // Bottom mirror lensed arch (underside of rear accretion disk bent underneath)
    ctx.strokeStyle = 'rgba(234, 88, 12, 0.56)';
    ctx.lineWidth = Math.max(4, bhR * 0.11);
    ctx.beginPath();
    ctx.ellipse(0, bhR * 0.08, bhR * 1.22, bhR * 1.09, 0, 0, Math.PI);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
    ctx.lineWidth = Math.max(1.5, bhR * 0.04);
    ctx.beginPath();
    ctx.ellipse(0, bhR * 0.06, bhR * 1.11, bhR * 1.04, 0, 0, Math.PI);
    ctx.stroke();

    // Rear equatorial accretion ring half
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.75)';
    ctx.lineWidth = Math.max(6, bhR * 0.18);
    ctx.beginPath();
    ctx.ellipse(0, 0, bhR * 3.15, bhR * 0.42, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 5. Event Horizon Black Shadow & Luminous Photon Ring
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(bhX, bhY, bhR, 0, Math.PI * 2);
    ctx.fill();

    // Thin razor-sharp Photon Sphere Edge
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.92)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(bhX, bhY, bhR + 1, 0, Math.PI * 2);
    ctx.stroke();

    // 6. Foreground Relativistic Accretion Disk (passes cleanly in FRONT of black singularity)
    ctx.save();
    ctx.translate(bhX, bhY);
    ctx.rotate(diskTilt);

    // Outer ultraviolet-magenta plasma dust band
    const diskGrad = ctx.createLinearGradient(-bhR * 3.5, 0, bhR * 3.5, 0);
    diskGrad.addColorStop(0, 'rgba(255, 251, 235, 0.95)'); // Doppler-bright approaching left limb
    diskGrad.addColorStop(0.24, 'rgba(251, 146, 60, 0.92)');
    diskGrad.addColorStop(0.55, 'rgba(234, 88, 12, 0.85)');
    diskGrad.addColorStop(0.84, 'rgba(168, 85, 247, 0.72)');
    diskGrad.addColorStop(1, 'rgba(88, 28, 135, 0.35)'); // Doppler-dimmed receding right limb

    ctx.strokeStyle = diskGrad;
    ctx.lineWidth = Math.max(10, bhR * 0.28);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(0, 0, bhR * 3.35, bhR * 0.44, 0, 0, Math.PI);
    ctx.stroke();

    // Inner incandescent white-gold plasma stream
    ctx.strokeStyle = 'rgba(254, 249, 195, 0.92)';
    ctx.lineWidth = Math.max(3, bhR * 0.085);
    ctx.beginPath();
    ctx.ellipse(0, 0, bhR * 2.55, bhR * 0.31, 0, 0.04, Math.PI - 0.04);
    ctx.stroke();

    // Orbiting plasma knots along front accretion belt
    for (let k = 0; k < 10; k++) {
      const orbitPhase = (t * (0.28 + (k % 3) * 0.08) + k * 0.628) % Math.PI;
      const rx = bhR * (1.55 + (k % 4) * 0.42);
      const ry = rx * 0.132;
      const kx = Math.cos(orbitPhase) * rx;
      const ky = Math.sin(orbitPhase) * ry;
      const bright = 0.45 + 0.55 * (1 - orbitPhase / Math.PI);
      ctx.fillStyle = `rgba(254, 240, 138, ${bright.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 5, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }
}
